<template>
  <div ref="root" class="results-chart">
    <svg
      v-if="width"
      :width="width"
      :height="layout.height"
      :viewBox="`0 0 ${width} ${layout.height}`"
      role="img"
      :aria-label="ariaLabel"
      @mouseleave="hovered = null"
    >
      <!-- grid + axis -->
      <g class="axis">
        <g v-for="tick in layout.ticks" :key="tick">
          <line
            :x1="x(tick)"
            :x2="x(tick)"
            :y1="0"
            :y2="layout.axisY"
            class="grid"
          />
          <text :x="x(tick)" :y="layout.axisY + 14" text-anchor="middle">
            {{ formatSeconds(tick, { fraction: 0 }) }}
          </text>
        </g>
      </g>

      <!-- one strip per category -->
      <g
        v-for="row in layout.rows"
        :key="row.category"
        :transform="`translate(0, ${row.y})`"
      >
        <text class="row-label" :x="margin.left" y="11">
          {{ row.label }}
          <tspan class="row-count">· {{ row.count }}</tspan>
        </text>
        <line
          :x1="margin.left"
          :x2="width - margin.right"
          :y1="row.center"
          :y2="row.center"
          class="row-line"
        />
        <circle
          v-for="dot in row.dots"
          :key="dot.result.key"
          :cx="dot.x"
          :cy="row.center + dot.dy"
          :r="radius"
          :fill="colorOf(dot.result)"
          class="dot"
          :class="{ 'is-dimmed': hasHighlight && !dot.result.highlighted }"
        />
        <!-- hit targets bigger than the dots -->
        <circle
          v-for="dot in row.dots"
          :key="'hit-' + dot.result.key"
          :cx="dot.x"
          :cy="row.center + dot.dy"
          :r="radius + 3"
          class="hit"
          @mouseenter="hovered = { dot, row }"
          @click="$emit('select', dot.result)"
        />
      </g>

      <!-- highlighted results on top, with a label -->
      <g v-for="mark in highlightMarks" :key="'hl-' + mark.dot.result.key">
        <circle
          :cx="mark.dot.x"
          :cy="mark.cy"
          :r="radius * 1.7"
          :fill="colorOf(mark.dot.result)"
          class="dot is-highlighted"
          @click="$emit('select', mark.dot.result)"
        />
        <line
          :x1="mark.dot.x"
          :x2="mark.dot.x"
          :y1="mark.labelY + 4"
          :y2="mark.cy - radius * 1.7"
          class="leader"
        />
        <text
          :x="mark.labelX"
          :y="mark.labelY"
          :text-anchor="mark.anchor"
          class="highlight-label"
        >
          {{ mark.dot.result.names.join(" & ") || "?" }} ·
          {{ formatSeconds(mark.dot.result.seconds) }}
        </text>
      </g>
    </svg>
    <div v-else class="results-chart-placeholder" />

    <div
      v-if="hovered"
      class="chart-tooltip box p-2"
      :style="tooltipStyle"
      aria-hidden="true"
    >
      <p class="has-text-weight-semibold">
        {{ hovered.dot.result.names.join(" & ") || "Unbekannt" }}
      </p>
      <p>
        {{ formatSeconds(hovered.dot.result.seconds) }}
        <template v-if="hovered.dot.result.rank.total">
          · {{ hovered.dot.result.rank.total }}. gesamt</template
        >
      </p>
      <p class="has-text-grey">
        {{ hovered.row.label }}
        <template v-if="hovered.dot.result.rank.category">
          ({{ hovered.dot.result.rank.category }}.)</template
        >
        <template v-if="hovered.dot.result.age_group">
          · AK {{ hovered.dot.result.age_group }}
          <template v-if="hovered.dot.result.rank.age_group">
            ({{ hovered.dot.result.rank.age_group }}.)</template
          ></template
        >
      </p>
    </div>
  </div>
</template>

<script setup>
import { formatSeconds } from "../util";

const props = defineProps({
  // normalised results of one type (MPA or OPA), see pages/ergebnisse/detail.vue
  results: { type: Array, required: true },
  categories: { type: Array, required: true }, // [{ key, label, count }]
  colorOf: { type: Function, required: true },
  ariaLabel: { type: String, default: "Ergebnisse" },
});
defineEmits(["select"]);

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

const hovered = ref(null);
const margin = { left: 4, right: 12 };
const radius = computed(() => (width.value < 600 ? 3.5 : 4.5));
const hasHighlight = computed(() => props.results.some((r) => r.highlighted));

// the axis spans every result of this type, so hiding a category never rescales
const domain = computed(() => {
  const values = props.results.map((r) => r.seconds);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max((max - min) * 0.03, 1);
  return [Math.max(0, min - pad), max + pad];
});

const x = (seconds) => {
  const [min, max] = domain.value;
  return (
    margin.left +
    ((seconds - min) / (max - min)) * (width.value - margin.left - margin.right)
  );
};

const niceSteps = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
const ticks = computed(() => {
  const [min, max] = domain.value;
  const wanted = Math.max(3, Math.floor(width.value / 75));
  const step =
    niceSteps.find((s) => (max - min) / s <= wanted) || niceSteps.at(-1);
  const out = [];
  for (let t = Math.ceil(min / step) * step; t <= max; t += step) out.push(t);
  return out;
});

// beeswarm: each dot goes to the free offset closest to the strip's centre line
const swarm = (results) => {
  const r = radius.value;
  const gap = 2 * r + 1;
  const placed = [];
  const dots = results
    .map((result) => ({ result, x: x(result.seconds) }))
    .sort((a, b) => a.x - b.x);
  for (const dot of dots) {
    const near = placed.filter((p) => dot.x - p.x < gap);
    for (let k = 0; k < 200; k++) {
      const dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (r * 0.9);
      const free = near.every(
        (p) => (dot.x - p.x) ** 2 + (dy - p.dy) ** 2 >= gap * gap,
      );
      if (free) {
        dot.dy = dy;
        break;
      }
    }
    dot.dy ??= 0;
    placed.push(dot);
  }
  return dots;
};

const layout = computed(() => {
  if (!width.value) return { rows: [], ticks: [], height: 0, axisY: 0 };
  let y = 0;
  const rows = props.categories.map(({ key, label, count }) => {
    const dots = swarm(props.results.filter((r) => r.categoryKey == key));
    const spread = Math.max(0, ...dots.map((d) => Math.abs(d.dy)));
    const half = spread + radius.value + 4;
    // room for a highlight label above the strip
    const row = { category: key, label, count, dots, y, center: 36 + half };
    y += row.center + half + 6;
    return row;
  });
  return { rows, ticks: ticks.value, axisY: y, height: y + 20 };
});

const highlightMarks = computed(() =>
  layout.value.rows.flatMap((row) =>
    row.dots
      .filter((dot) => dot.result.highlighted)
      .map((dot) => {
        const anchor =
          dot.x > width.value * 0.65
            ? "end"
            : dot.x < width.value * 0.35
              ? "start"
              : "middle";
        return {
          dot,
          cy: row.y + row.center + dot.dy,
          // above the swarm, so the label never sits on other dots
          labelY: row.y + 30,
          anchor,
          labelX: dot.x + (anchor == "start" ? -6 : anchor == "end" ? 6 : 0),
        };
      }),
  ),
);

const tooltipStyle = computed(() => {
  const { dot, row } = hovered.value;
  const left = Math.min(Math.max(dot.x - 90, 0), width.value - 190);
  return {
    left: left + "px",
    top: row.y + row.center + dot.dy + 14 + "px",
  };
});
</script>

<style scoped>
.results-chart {
  position: relative;
  width: 100%;
}
.results-chart-placeholder {
  height: 240px;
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
.row-line {
  stroke: #e2e2e2;
}
.row-label {
  fill: #191919;
  font-weight: 600;
  font-size: 12px;
}
.row-count {
  fill: #666;
  font-weight: 400;
}
.dot {
  stroke: #fff;
  stroke-width: 1;
  transition: opacity 0.15s;
}
.dot.is-dimmed {
  opacity: 0.5;
}
.dot.is-highlighted {
  stroke: #191919;
  stroke-width: 2.5;
  cursor: pointer;
}
.leader {
  stroke: #191919;
  stroke-width: 1;
}
.highlight-label {
  fill: #191919;
  font-weight: 700;
  font-size: 12px;
  paint-order: stroke;
  stroke: #fff;
  stroke-width: 4px;
  stroke-linejoin: round;
}
.hit {
  fill: transparent;
  cursor: pointer;
}
.chart-tooltip {
  position: absolute;
  z-index: 3;
  width: 190px;
  font-size: 0.8rem;
  pointer-events: none;
  line-height: 1.35;
}
</style>
