<template>
  <tr
    :id="competition.id"
    :class="{
      'has-text-grey-light': competition.date.is_draft,
      'is-selected': isCurrent(competition),
      'is-canceled': competition.date.is_canceled,
      ['registration-' + status?.kind]: status,
    }"
    class="competition-row"
    @click="openDetails"
  >
    <td>
      <div class="competition-grid">
        <div class="date-cell">
          <CompetitionDate :competition="competition" :with-year="false" />
          <span
            v-if="competition.date.is_draft && !competition.date.is_canceled"
            class="tag is-light draft-tag"
            >Termin vorläufig</span
          >
        </div>
        <div>
          <CompetitionName :competition="competition" />
          <CompetitionStatus
            :competition="competition"
            :with-registration="false"
            :with-draft="false"
          />
        </div>
        <CompetitionRegistration
          class="registration-line"
          :class="{ 'is-expandable': expandable, 'is-expanded': expanded }"
          :competition="competition"
          v-bind="expandable ? expandAttrs : {}"
          @click="expandable && (expanded = !expanded)"
          @keydown.enter.space.prevent="expandable && (expanded = !expanded)"
        />
        <CompetitionTrend
          v-if="expandable && expanded"
          :id="`${competition.id}-trend`"
          class="trend-panel"
          :trend="trend"
        />
      </div>
    </td>
    <td class="details-cell">
      <NuxtLink
        :to="competitionPath(competition)"
        class="details-link"
        :aria-label="'Details zu ' + competition.name"
        title="Details"
        >›</NuxtLink
      >
    </td>
  </tr>
</template>

<style scoped>
.competition-grid {
  /* the same date column in every month's table, so the names line up;
     a multi-day range breaks into one line per day */
  display: grid;
  grid-template-columns: calc(8rem - 1.5em) 1fr;
  column-gap: 1.5em;
}
/* the registration line keeps the two columns: status under the date,
   numbers under the name */
.registration-line {
  display: contents;
}
.registration-line :deep(.headline) {
  grid-column: 1;
  text-align: right;
  margin-bottom: 0.25rem;
}
.registration-line :deep(.parts) {
  grid-column: 2;
  margin-bottom: 0.25rem;
}
.registration-line :deep(.parts)::before {
  content: none;
}
/* a line with a history opens its chart */
.is-expandable :deep(*) {
  cursor: pointer;
}
/* the chevron sticks to the last part, so it never wraps on its own */
.is-expandable :deep(.parts > span:last-child)::after {
  content: "›";
  display: inline-block;
  margin-left: 0.4em;
  font-size: 1.3em;
  line-height: 1;
  color: hsl(0, 0%, 48%);
  transition: transform 0.15s;
}
.is-expanded :deep(.parts > span:last-child)::after {
  transform: rotate(90deg);
}
.trend-panel {
  grid-column: 2;
  margin-bottom: 0.5rem;
}
.date-cell {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.date-cell :deep(span) {
  white-space: nowrap;
}
/* "Termin vorläufig" sits on its own line under the date */
.draft-tag {
  display: table;
  margin: 0.25rem 0 0.25rem auto;
  height: auto;
  padding: 0.1em 0.5em;
  font-size: 0.65rem;
}
.is-canceled .competition-name {
  text-decoration: line-through;
}
/* the whole row opens the detail page; the name still links to the
   organiser's website, the chevron is the visible (and keyboard) link */
.competition-row {
  cursor: pointer;
}
.details-cell {
  width: 1.5rem;
  padding-left: 0;
  vertical-align: middle;
  text-align: right;
}
.details-link {
  font-size: 1.5rem;
  line-height: 1;
  color: #b5b5b5;
}
.competition-row:hover .details-link {
  color: #485fc7;
}
/* a coloured edge per registration status */
.registration-soon td:first-child {
  box-shadow: inset 4px 0 0 hsl(217, 71%, 53%);
}
.registration-open td:first-child {
  box-shadow: inset 4px 0 0 hsl(153, 53%, 53%);
}
.registration-few td:first-child {
  box-shadow: inset 4px 0 0 hsl(36, 100%, 50%);
}
.registration-closed td:first-child {
  box-shadow: inset 4px 0 0 hsl(348, 86%, 61%);
}
tr:target {
  background-color: #00d1b2 !important;
  color: #fff;
}
</style>

<script setup>
import { competitionPath } from "../util";
import { registrationStatus, registrationTrend } from "../registration";

const props = defineProps(["competition"]);
const status = computed(() => registrationStatus(props.competition));

// a click in the row opens the event page; links (website, chevron) and the
// expandable registration line keep their own action
const openDetails = (event) => {
  if (event.target.closest("a, [role=button], .trend-panel")) return;
  navigateTo(competitionPath(props.competition));
};

// the chart of free places, once they have changed at least once
const trend = computed(() => registrationTrend(props.competition));
const expandable = computed(
  () => new Set(trend.value?.series.map(({ slots }) => slots)).size >= 2,
);
const expanded = ref(false);
const expandAttrs = computed(() => ({
  role: "button",
  tabindex: 0,
  "aria-expanded": String(expanded.value),
  "aria-controls": `${props.competition.id}-trend`,
}));

const getDateFromDate = (date) => date.toISOString().substring(0, 10);

const isCurrent = (competition) =>
  getDateFromDate(new Date()) >=
    getDateFromDate(new Date(competition.date.start)) &&
  getDateFromDate(new Date()) <=
    getDateFromDate(new Date(competition.date.end));
</script>
