<template>
  <div ref="root" class="results-chart" :aria-label="ariaLabel">
    <template v-if="width">
      <!-- one strip per category, its legend right above it -->
      <div v-for="row in layout.rows" :key="row.category" class="chart-row">
        <div class="row-head">
          <button
            class="legend-item row-title"
            :class="{ 'is-focused': isFocused(row.category) }"
            :aria-pressed="isFocused(row.category)"
            title="Nur diese Kategorie betonen"
            @click="$emit('focus', row.category)"
          >
            <span
              v-if="!row.legend.length"
              class="swatch"
              :style="{ background: row.color }"
            />
            <strong>{{ row.label }}</strong>
            <span class="row-count">· {{ row.count }}</span>
          </button>
          <button
            v-for="group in row.legend"
            :key="group.label"
            class="legend-item"
            :class="{ 'is-focused': isFocused(row.category, group) }"
            :aria-pressed="isFocused(row.category, group)"
            title="Nur diese Altersklasse betonen"
            @click="$emit('focus', row.category, group)"
          >
            <span class="swatch" :style="{ background: group.color }" />
            {{ group.label }}
          </button>
        </div>

        <svg
          :width="width"
          :height="row.height"
          :viewBox="`0 0 ${width} ${row.height}`"
          role="img"
          :aria-label="ariaLabel + ', ' + row.label"
          @mouseleave="hovered = null"
        >
          <line
            v-for="tick in ticks"
            :key="tick"
            :x1="x(tick)"
            :x2="x(tick)"
            :y1="0"
            :y2="row.height"
            class="grid"
          />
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
            :class="{ 'is-dimmed': dot.result.faded }"
          />
          <!-- hit targets bigger than the dots -->
          <circle
            v-for="dot in row.dots"
            :key="'hit-' + dot.result.key"
            :cx="dot.x"
            :cy="row.center + dot.dy"
            :r="radius + 3"
            class="hit"
            @mouseenter="hover($event, dot, row)"
            @click="$emit('select', dot.result)"
          />

          <!-- highlighted results on top, labelled above the swarm -->
          <g v-for="mark in row.marks" :key="'hl-' + mark.dot.result.key">
            <line
              :x1="mark.dot.x"
              :x2="mark.dot.x"
              :y1="labelY + 4"
              :y2="mark.cy - radius * 1.7"
              class="leader"
            />
            <circle
              :cx="mark.dot.x"
              :cy="mark.cy"
              :r="radius * 1.7"
              :fill="colorOf(mark.dot.result)"
              class="dot is-highlighted"
              @click="$emit('select', mark.dot.result)"
            />
            <text
              :x="mark.labelX"
              :y="labelY"
              :text-anchor="mark.anchor"
              class="highlight-label"
            >
              {{ mark.dot.result.names.join(" & ") || "?" }} ·
              {{ formatSeconds(mark.dot.result.seconds) }}
            </text>
          </g>
        </svg>
      </div>

      <svg :width="width" height="20" class="axis" aria-hidden="true">
        <text
          v-for="tick in ticks"
          :key="tick"
          :x="x(tick)"
          y="14"
          text-anchor="middle"
        >
          {{ formatSeconds(tick, { fraction: 0 }) }}
        </text>
      </svg>
    </template>
    <div v-else class="results-chart-placeholder" />

    <div
      v-if="hovered"
      class="chart-tooltip box p-2"
      :style="hovered.style"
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
  // [{ key, label, count, color, legend: [{ label, keys, color }] }]
  categories: { type: Array, required: true },
  // [min, max] seconds, shared by all charts of the page
  domain: { type: Array, required: true },
  colorOf: { type: Function, required: true },
  isFocused: { type: Function, required: true },
  ariaLabel: { type: String, default: "Ergebnisse" },
});
defineEmits(["select", "focus"]);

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

const margin = { left: 4, right: 12 };
const radius = computed(() => (width.value < 600 ? 3.5 : 4.5));
const labelY = 13;

const x = (seconds) => {
  const [min, max] = props.domain;
  return (
    margin.left +
    ((seconds - min) / (max - min)) * (width.value - margin.left - margin.right)
  );
};

const niceSteps = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
const ticks = computed(() => {
  const [min, max] = props.domain;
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
  if (!width.value) return { rows: [] };
  const rows = props.categories.map((category) => {
    const dots = swarm(
      props.results.filter((r) => r.categoryKey == category.key),
    );
    const spread = Math.max(0, ...dots.map((d) => Math.abs(d.dy)));
    // a strip with only a few results still gets some height
    const half = Math.max(spread + radius.value + 3, 16);
    const hasMarks = dots.some((dot) => dot.result.highlighted);
    // room for a highlight label above the swarm
    const center = (hasMarks ? labelY + 10 : 0) + half;
    const marks = dots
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
          cy: center + dot.dy,
          anchor,
          labelX: dot.x + (anchor == "start" ? -6 : anchor == "end" ? 6 : 0),
        };
      });
    return {
      ...category,
      category: category.key,
      dots,
      marks,
      center,
      height: center + half,
    };
  });
  return { rows };
});

const hovered = ref(null);
const hover = (event, dot, row) => {
  const box = event.target.getBoundingClientRect();
  const base = root.value.getBoundingClientRect();
  const left = Math.min(
    Math.max(box.left - base.left - 90, 0),
    width.value - 190,
  );
  hovered.value = {
    dot,
    row,
    style: { left: left + "px", top: box.bottom - base.top + 6 + "px" },
  };
};
</script>

<style scoped>
.results-chart {
  position: relative;
  width: 100%;
}
.results-chart-placeholder {
  height: 240px;
}
.chart-row {
  margin-bottom: 1.25rem;
}
.row-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.75rem;
  font-size: 0.85rem;
}
.legend-item {
  background: none;
  border: 0;
  padding: 0.1rem 0;
  cursor: pointer;
  color: #191919;
  font: inherit;
}
.legend-item.is-focused {
  text-decoration: underline;
  font-weight: 700;
}
.row-count {
  margin-left: 0.3em;
  color: #666;
}
.swatch {
  display: inline-block;
  width: 0.7em;
  height: 0.7em;
  border-radius: 50%;
  margin-right: 0.3em;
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
.dot {
  stroke: #fff;
  stroke-width: 1;
  transition: opacity 0.15s;
}
.dot.is-dimmed {
  opacity: 0.15;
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
