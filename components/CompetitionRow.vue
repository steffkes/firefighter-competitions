<template>
  <tr
    :id="competition.id"
    :class="{
      'has-text-grey-light': competition.date.is_draft,
      'is-selected': isCurrent(competition),
      'is-canceled': competition.date.is_canceled,
    }"
    class="competition-row"
    @click="openDetails"
  >
    <td class="date-cell">
      <CompetitionDate :competition="competition" :with-year="false" />
    </td>
    <td>
      <CompetitionName :competition="competition" />
      <CompetitionStatus :competition="competition" />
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
.date-cell {
  /* the same width in every month's table, so the names line up; a
     multi-day range breaks into one line per day */
  width: 8rem;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.date-cell :deep(span) {
  white-space: nowrap;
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
tr:target {
  background-color: #00d1b2 !important;
  color: #fff;
}
</style>

<script setup>
import { competitionPath } from "../util";

const props = defineProps(["competition"]);

// a click on a link inside the row (website, chevron) keeps its own target
const openDetails = (event) => {
  if (event.target.closest("a")) return;
  navigateTo(competitionPath(props.competition));
};

const getDateFromDate = (date) => date.toISOString().substring(0, 10);

const isCurrent = (competition) =>
  getDateFromDate(new Date()) >=
    getDateFromDate(new Date(competition.date.start)) &&
  getDateFromDate(new Date()) <=
    getDateFromDate(new Date(competition.date.end));
</script>
