<template>
  <div ref="root" class="registration-chart">
    <svg
      v-if="width"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      role="img"
      :aria-label="ariaLabel"
      @mousemove="move"
      @mouseleave="hovered = null"
    >
      <!-- y grid -->
      <g class="axis">
        <g v-for="tick in yTicks" :key="'y' + tick">
          <line
            :x1="margin.left"
            :x2="width - margin.right"
            :y1="y(tick)"
            :y2="y(tick)"
            :class="tick ? 'grid' : 'baseline'"
          />
          <text :x="margin.left - 6" :y="y(tick) + 4" text-anchor="end">
            {{ tick }}
          </text>
        </g>
        <text
          v-for="tick in xTicks"
          :key="'x' + tick.day"
          :x="x(tick.day)"
          :y="height - 6"
          text-anchor="middle"
        >
          {{ tick.label }}
        </text>
      </g>

      <!-- registration opens / competition day -->
      <g v-for="mark in marks" :key="mark.label" class="mark">
        <line
          :x1="x(mark.day)"
          :x2="x(mark.day)"
          :y1="margin.top - 4"
          :y2="y(0)"
        />
        <text
          :x="x(mark.day) + (mark.anchor == 'end' ? -4 : 4)"
          :y="margin.top + 6"
          :text-anchor="mark.anchor"
        >
          {{ mark.label }}
        </text>
      </g>

      <g v-if="limit" class="limit">
        <line
          :x1="margin.left"
          :x2="width - margin.right"
          :y1="y(limit.value)"
          :y2="y(limit.value)"
        />
        <text
          :x="width - margin.right - 4"
          :y="y(limit.value) - 6"
          text-anchor="end"
        >
          Limit {{ limit.value }} ·
          {{
            limit.left
              ? `${limit.left} ${limit.left == 1 ? "Platz" : "Plätze"} frei`
              : "ausgebucht"
          }}
        </text>
      </g>

      <g v-if="trend" class="trend">
        <line
          :x1="x(last.day)"
          :y1="y(last.count)"
          :x2="x(trend.day)"
          :y2="y(trend.count)"
        />
        <circle :cx="x(trend.day)" :cy="y(trend.count)" r="3" />
        <text
          :x="x(trend.day) + (x(trend.day) > width - 160 ? -6 : 6)"
          :y="y(trend.count) + (trend.full ? 16 : -8)"
          :text-anchor="x(trend.day) > width - 160 ? 'end' : 'start'"
        >
          {{ trendLabel }}
        </text>
      </g>

      <path :d="area" class="area" />
      <path :d="line" class="line" />
      <circle :cx="x(last.day)" :cy="y(last.count)" r="4" class="last" />
      <text
        :x="x(last.day) + (atEnd || trend ? -6 : 7)"
        :y="y(last.count) + (atEnd ? 18 : trend ? -8 : 4)"
        class="last-label"
        :text-anchor="atEnd || trend ? 'end' : 'start'"
      >
        {{ last.count }}
      </text>

      <g v-if="hovered">
        <line
          :x1="x(hovered.day)"
          :x2="x(hovered.day)"
          :y1="margin.top"
          :y2="y(0)"
          class="crosshair"
        />
        <circle
          :cx="x(hovered.day)"
          :cy="y(hovered.count)"
          r="4"
          class="last"
        />
      </g>
    </svg>
    <div v-else class="placeholder" />

    <div
      v-if="hovered"
      class="chart-tooltip box p-2"
      :style="{ left: tooltipLeft + 'px' }"
      aria-hidden="true"
    >
      <strong>{{ hovered.count }}</strong> angemeldet
      <span class="has-text-grey">am {{ formatDay(hovered.day) }}</span>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  // [{ day: "2026-11-01", count: 184 }], sorted by day
  history: { type: Array, required: true },
  // the competition day and when registration opened (both YYYY-MM-DD)
  start: { type: String, required: true },
  opens: { type: String, default: null },
  ariaLabel: { type: String, default: "Anmeldungen im Verlauf" },
  // { value, left }: the most participants there can be, when known
  limit: { type: Object, default: null },
});

const root = ref(null);
const width = ref(0);
let observer;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    width.value = Math.floor(entry.contentRect.width);
  });
  observer.observe(root.value);
});
onBeforeUnmount(() => observer?.disconnect());

const height = computed(() => (width.value < 600 ? 170 : 210));
const margin = { top: 22, right: 14, bottom: 24, left: 36 };

const DAY = 24 * 60 * 60 * 1000;
const addDays = (day, days) =>
  new Date(Date.parse(day + "T00:00:00Z") + days * DAY)
    .toISOString()
    .substring(0, 10);
// "Anfang/Mitte/Ende Feb"
const roughDay = (day) => {
  const date = +day.substring(8, 10);
  const part = date <= 10 ? "Anfang" : date <= 20 ? "Mitte" : "Ende";
  const month = new Date(Date.parse(day + "T00:00:00Z")).toLocaleDateString(
    "de-DE",
    { month: "short", timeZone: "UTC" },
  );
  return `${part} ${month}`;
};
const time = (day) => Date.parse(day + "T00:00:00Z");

const last = computed(() => props.history.at(-1));
// from the first day we have counts for, up to the competition day (for an
// upcoming event the stretch until then stays empty), never beyond it
const from = computed(() => props.history[0].day);
const to = computed(() => props.start);

const x = (day) => {
  const span = Math.max(DAY, time(to.value) - time(from.value));
  return (
    margin.left +
    ((time(day) - time(from.value)) / span) *
      (width.value - margin.left - margin.right)
  );
};

const max = computed(() => {
  // some room above the line (and the limit), clear of the marks' labels
  const top =
    1.12 *
    Math.max(
      1,
      props.limit?.value || 0,
      ...props.history.map(({ count }) => count),
    );
  const step =
    [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => top / s <= 4) ||
    1000;
  return Math.ceil(top / step) * step;
});
const yTicks = computed(() => {
  const step = max.value / (max.value % 4 == 0 && max.value >= 8 ? 4 : 2);
  const ticks = [];
  for (let t = 0; t <= max.value; t += step) ticks.push(Math.round(t));
  return ticks;
});
const y = (count) =>
  margin.top +
  (1 - count / max.value) * (height.value - margin.top - margin.bottom);

// one label per month, fewer on narrow screens
const xTicks = computed(() => {
  const months = [];
  const start = new Date(time(from.value));
  let date = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
  );
  while (date.getTime() <= time(to.value)) {
    months.push(date.toISOString().substring(0, 10));
    date = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
  }
  const every = Math.ceil(months.length / Math.max(2, width.value / 80));
  return months
    .filter((_, index) => index % every == 0)
    .map((day) => ({
      day,
      label: new Date(time(day)).toLocaleDateString("de-DE", {
        month: "short",
        ...(day.substring(5, 7) == "01" && { year: "2-digit" }),
        timeZone: "UTC",
      }),
    }));
});

const marks = computed(() => [
  ...(props.opens && props.opens >= from.value && props.opens <= to.value
    ? [{ day: props.opens, label: "Anmeldestart", anchor: "start" }]
    : []),
  { day: props.start, label: "Wettkampf", anchor: "end" },
]);

const points = computed(() =>
  props.history.map(({ day, count }) => `${x(day)},${y(count)}`),
);
const line = computed(() => "M" + points.value.join(" L"));
const area = computed(
  () =>
    `${line.value} L${x(last.value.day)},${y(0)} L${x(props.history[0].day)},${y(0)} Z`,
);

// at the right edge (past events) the number goes below the point, clear of
// the "Wettkampf" mark
const atEnd = computed(() => x(last.value.day) > width.value - 60);

// the trend: the pace of the last 30 days (or as far back as we know),
// continued from the last count up to the limit or the competition day
const trend = computed(() => {
  if (last.value.day >= props.start) return null;
  const since = addDays(last.value.day, -30);
  const from = props.history.find(({ day }) => day >= since);
  const days = (time(last.value.day) - time(from.day)) / DAY;
  if (days < 7) return null;
  const perDay = (last.value.count - from.count) / days;
  if (perDay <= 0) return null;
  const toStart = (time(props.start) - time(last.value.day)) / DAY;
  const toLimit = props.limit
    ? (props.limit.value - last.value.count) / perDay
    : Infinity;
  if (toLimit <= toStart) {
    const day = addDays(last.value.day, Math.ceil(toLimit));
    return { day, count: props.limit.value, full: true };
  }
  return {
    day: props.start,
    count: Math.round(last.value.count + perDay * toStart),
    full: false,
  };
});
const trendLabel = computed(() => {
  if (!trend.value) return null;
  if (!trend.value.full) return `≈ ${trend.value.count} am Wettkampftag`;
  return `ausgebucht ≈ ${roughDay(trend.value.day)}`;
});

const hovered = ref(null);
const move = (event) => {
  const box = event.currentTarget.getBoundingClientRect();
  const px = event.clientX - box.left;
  let best = null;
  for (const point of props.history) {
    const distance = Math.abs(x(point.day) - px);
    if (!best || distance < best.distance) best = { ...point, distance };
  }
  hovered.value = best;
};
const tooltipLeft = computed(() =>
  Math.min(Math.max(x(hovered.value.day) - 80, 0), width.value - 170),
);

const formatDay = (day) =>
  new Date(time(day)).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    timeZone: "UTC",
  });
</script>

<style scoped>
.registration-chart {
  position: relative;
  width: 100%;
}
.placeholder {
  height: 210px;
}
svg {
  display: block;
  overflow: visible;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.axis text {
  fill: #666;
}
.grid {
  stroke: #ededed;
}
.baseline {
  stroke: #c8c8c8;
}
.mark line {
  stroke: #9a9a9a;
  stroke-dasharray: 3 3;
}
.mark text {
  fill: #4a4a4a;
  font-weight: 600;
}
.limit line {
  stroke: #e0403a;
  stroke-width: 1.5;
  stroke-dasharray: 6 4;
}
.limit text {
  fill: #c0302a;
  font-weight: 600;
}
.trend line {
  stroke: #257de0;
  stroke-width: 2;
  stroke-dasharray: 2 4;
  stroke-linecap: round;
}
.trend circle {
  fill: #fff;
  stroke: #257de0;
  stroke-width: 2;
}
.trend text {
  fill: #1b62bb;
  font-weight: 600;
}
.area {
  fill: #257de0;
  fill-opacity: 0.12;
}
.line {
  fill: none;
  stroke: #257de0;
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.last {
  fill: #257de0;
  stroke: #fff;
  stroke-width: 2;
}
.last-label {
  fill: #191919;
  font-weight: 700;
  font-size: 12px;
}
.crosshair {
  stroke: #191919;
  stroke-width: 1;
  stroke-opacity: 0.4;
}
.chart-tooltip {
  position: absolute;
  top: 0;
  width: 170px;
  font-size: 0.8rem;
  pointer-events: none;
}
</style>
