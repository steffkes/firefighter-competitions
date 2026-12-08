<template>
  <div
    v-if="headline || parts.length"
    class="registration is-size-7"
    :title="status?.details"
  >
    <strong v-if="headline" class="headline" :class="headline.color">{{
      headline.text
    }}</strong>
    <span v-if="parts.length" class="parts"
      ><template v-for="(part, index) in parts" :key="index"
        ><template v-if="index && !parts[index - 1].joined"> · </template
        ><span
          v-if="part.fill != null"
          class="fill mr-2"
          :title="part.text"
          role="img"
          :aria-label="part.text"
          ><span
            :style="{
              width: `${Math.round(part.fill * 100)}%`,
              backgroundColor: fillColor(part.fill),
            }"
          ></span></span
        ><span
          v-else
          :class="part.tag ? ['tag', part.tag, 'mr-1'] : part.color"
          >{{ part.text }}</span
        ></template
      ></span
    >
  </div>
</template>

<style scoped>
.registration {
  color: hsl(0, 0%, 29%);
}
.registration > * {
  white-space: nowrap;
}
/* the numbers wrap between their parts on narrow screens */
.registration > .parts {
  white-space: normal;
}
.parts > span {
  white-space: nowrap;
}
/* how full the event is */
.fill {
  display: inline-block;
  width: 3.5rem;
  height: 0.4rem;
  border-radius: 0.2rem;
  background-color: hsl(0, 0%, 88%);
  overflow: hidden;
  vertical-align: middle;
}
.fill > span {
  display: block;
  height: 100%;
}
.is-shrinking {
  color: hsl(14, 75%, 45%);
}
/* on one line (popups, upcoming box), separate the two halves */
.headline + .parts::before {
  content: " · ";
}
.registration[title] {
  cursor: help;
}
.is-soon {
  color: hsl(217, 71%, 45%);
}
.is-open {
  color: hsl(153, 53%, 33%);
}
.tag {
  height: 1.5em;
  font-size: inherit;
  vertical-align: baseline;
}
.tag.is-success {
  background-color: hsl(153, 53%, 90%);
  color: hsl(153, 53%, 25%);
}
.tag.is-warning {
  background-color: hsl(36, 100%, 85%);
  color: hsl(30, 90%, 28%);
}
.is-few {
  color: hsl(30, 90%, 38%);
}
.is-closed {
  color: hsl(348, 86%, 43%);
}
</style>

<script setup>
import { formatDate } from "../util";
import {
  registrationStatus,
  registrationTrend,
  fillColor,
} from "../registration";

const props = defineProps({
  competition: { type: Object, required: true },
  withOpening: { type: Boolean, default: true },
});

const status = computed(() => registrationStatus(props.competition));
const trend = computed(() => registrationTrend(props.competition));

const headline = computed(() => {
  const { kind } = status.value || {};
  if (kind === "soon" && props.withOpening) {
    return { text: "Anmeldung ab", color: "is-soon" };
  }
  if (kind === "closed") return { text: "Anmeldung zu", color: "is-closed" };
  if (kind === "open") return { text: "Anmeldung offen", color: "is-open" };
  if (kind === "few") return { text: "Anmeldung offen", color: "is-few" };
  return null;
});

const parts = computed(() => {
  const { kind, left, opens } = status.value || {};
  const count = props.competition.participants?.count;
  const { fill, week } = trend.value || {};
  return [
    kind === "soon" &&
      props.withOpening && { text: formatDate(opens), color: "is-soon" },
    kind === "few" && {
      text: `nur ${left} frei`,
      tag: "is-warning",
      joined: true,
    },
    kind === "open" &&
      left && { text: `${left} frei`, tag: "is-success", joined: true },
    fill != null && {
      text: `≈ ${Math.round(fill * 100)} % belegt`,
      fill,
      joined: true,
    },
    week < 0 && { text: `▼ ${-week} in 7 Tagen`, color: "is-shrinking" },
    count && { text: `${count} angemeldet` },
  ].filter(Boolean);
});
</script>
