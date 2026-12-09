<template>
  <div class="trend is-size-7">
    <svg
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      role="img"
      :aria-label="`Freie Plätze: ${first.slots} am ${formatDay(first.day)}, heute ${last.slots}`"
    >
      <path :d="area" :fill="color" fill-opacity="0.15" />
      <path
        :d="line"
        fill="none"
        :stroke="color"
        stroke-width="2"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
      <circle
        :cx="x(points.length - 1)"
        :cy="y(last.slots)"
        r="3.5"
        :fill="color"
      />
    </svg>
    <div class="labels">
      <span>{{ first.slots }} am {{ formatDay(first.day) }}</span>
      <span
        ><strong>{{ last.slots }}</strong> heute</span
      >
    </div>
    <p v-if="sentence" class="mt-1">{{ sentence }}</p>
  </div>
</template>

<style scoped>
.trend {
  max-width: 340px;
  color: hsl(0, 0%, 29%);
}
svg {
  display: block;
  width: 100%;
  height: auto;
}
.labels {
  display: flex;
  justify-content: space-between;
  color: hsl(0, 0%, 48%);
}
.labels strong {
  color: inherit;
}
</style>

<script setup>
import { fillColor } from "../registration";

const WIDTH = 340;
const HEIGHT = 56;
const PAD = 4;

const props = defineProps({
  trend: { type: Object, required: true },
});

const points = computed(() => props.trend.series);
const first = computed(() => points.value[0]);
const last = computed(() => points.value[points.value.length - 1]);
const color = computed(() => fillColor(props.trend.fill));

// from zero up, so the drop reads as a share of what was left
const max = computed(() =>
  Math.max(1, ...points.value.map(({ slots }) => slots)),
);
const x = (index) =>
  PAD + (index * (WIDTH - 2 * PAD)) / Math.max(1, points.value.length - 1);
const y = (slots) => PAD + (1 - slots / max.value) * (HEIGHT - 2 * PAD);

const line = computed(() =>
  points.value
    .map(({ slots }, index) => `${index ? "L" : "M"}${x(index)},${y(slots)}`)
    .join(" "),
);
const area = computed(
  () =>
    `${line.value} L${x(points.value.length - 1)},${HEIGHT} L${x(0)},${HEIGHT} Z`,
);

const formatDay = (day) => {
  const [, month, date] = day.split("-");
  return `${date}.${month}.`;
};

const sentence = computed(() => {
  const { perDay, forecast } = props.trend;
  if (!perDay) return null;
  const pace = perDay.toLocaleString("de-DE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const prefix = `Bei diesem Tempo (≈ ${pace} Plätze pro Tag)`;
  return forecast
    ? `${prefix} voraussichtlich ausgebucht: ${forecast.label}`
    : `${prefix} reichen die Plätze bis zum Wettkampf.`;
});
</script>
