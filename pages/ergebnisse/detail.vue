<template>
  <div class="container is-max-desktop px-4 pb-6">
    <nav class="navbar mb-2" role="navigation" aria-label="main navigation">
      <div class="navbar-brand">
        <a class="navbar-item px-0" href="/"> 👨‍🚒 </a>
        <NuxtLink class="navbar-item" :to="calendarLink"
          >← Zum Kalender</NuxtLink
        >
      </div>
    </nav>

    <header class="mb-4">
      <div class="tags mb-1">
        <span
          :class="['tag', kinds[competition.kind].type]"
          :title="kinds[competition.kind].title"
          >{{ kinds[competition.kind].label }}</span
        >
        <span v-if="competition.date.is_canceled" class="tag is-danger is-light"
          >Abgesagt</span
        >
        <span v-else-if="competition.date.is_draft" class="tag is-light"
          >Termin vorläufig</span
        >
      </div>
      <h1 class="title is-3 is-spaced mb-2">{{ competition.name }}</h1>
      <p class="subtitle is-6 has-text-grey-dark">
        📅 <CompetitionDate :competition="competition" /> &nbsp;
        {{ flag(competition.location.country_code) }}
        {{ competition.location.city }}
      </p>
    </header>

    <div class="columns">
      <div class="column">
        <table class="table is-fullwidth info-table">
          <tbody>
            <tr v-if="competition.url">
              <th>Webseite</th>
              <td>
                <a :href="competition.url" rel="noopener">{{
                  hostOf(competition.url)
                }}</a>
              </td>
            </tr>
            <tr v-if="!isPast">
              <th>Anmeldung</th>
              <td>
                <span v-if="registration.open" class="tag is-success is-light"
                  >Anmeldung offen</span
                >
                <span
                  v-else-if="registration.opens"
                  class="tag is-warning is-light"
                  >Anmeldung ab&nbsp;<FormattedDate :date="registration.opens"
                /></span>
                <span v-else class="has-text-grey">Keine Angaben</span>
              </td>
            </tr>
            <tr v-if="count">
              <th>Teilnehmende</th>
              <td>👨‍🚒 {{ count }} {{ isPast ? "" : "angemeldet" }}</td>
            </tr>
            <tr v-if="results.length">
              <th>Ergebnisse</th>
              <td>{{ results.length }} Zeiten</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="competition.location.coordinates" class="column is-5">
        <ClientOnly>
          <EventMap
            :coordinates="competition.location.coordinates"
            :color="competition.kind == 'FCC' ? '#ffb70f' : '#3e8ed0'"
          />
          <template #fallback><div class="map-placeholder" /></template>
        </ClientOnly>
      </div>
    </div>

    <!-- upcoming: details only -->
    <article v-if="!isPast" class="message is-info is-light">
      <div class="message-body">
        Dieser Wettkampf steht noch bevor. Die Ergebnisse erscheinen hier,
        sobald sie veröffentlicht sind.
      </div>
    </article>

    <!-- past, but nothing in the database (yet) -->
    <article v-else-if="!results.length" class="message">
      <div class="message-body">
        Für diesen Wettkampf liegen (noch) keine Ergebnisse vor.
      </div>
    </article>

    <section v-else>
      <h2 class="title is-4 mb-3">Ergebnisse</h2>

      <!-- the highlighted result(s), from ?highlight= or a click -->
      <div
        v-if="highlight && highlighted.length"
        class="notification is-light highlight-box py-3 px-4"
      >
        <button
          class="delete"
          aria-label="Hervorhebung aufheben"
          @click="select(null)"
        />
        <p v-for="result in highlighted" :key="result.key" class="mb-1">
          <span class="swatch" :style="{ background: colorOf(result) }" />
          <strong>{{ result.names.join(" & ") }}</strong>
          · {{ formatSeconds(result.seconds) }}
          <span class="has-text-grey-dark">
            <template v-if="result.rank.total">
              · {{ result.rank.total }}. gesamt</template
            >
            <template v-if="result.rank.category">
              · {{ result.rank.category }}.
              {{ categoryLabel(result.categoryKey) }}</template
            >
            <template v-if="result.age_group && result.rank.age_group">
              · {{ result.rank.age_group }}. AK {{ result.age_group }}</template
            >
            <template v-if="types.length > 1"
              >· {{ typeLabel(result.type) }}</template
            >
          </span>
          <a :href="'#result-' + result.key" class="ml-2 is-size-7"
            >in der Tabelle</a
          >
        </p>
      </div>
      <div
        v-else-if="highlight"
        class="notification is-warning is-light py-3 px-4"
      >
        <button
          class="delete"
          aria-label="Hinweis schließen"
          @click="select(null)"
        />
        Kein Ergebnis für „{{ highlight }}“ gefunden.
      </div>

      <!-- legend, one row per category: the category name hides / shows it,
           the age groups (when the results have them) carry the colours -->
      <div class="legend mb-3">
        <div
          v-for="category in categories"
          :key="category.key"
          class="legend-row"
          :class="{ 'is-off': hiddenCategories.includes(category.key) }"
        >
          <button
            class="legend-item legend-category"
            :aria-pressed="!hiddenCategories.includes(category.key)"
            :title="
              hiddenCategories.includes(category.key)
                ? 'Einblenden'
                : 'Ausblenden'
            "
            @click="toggleCategory(category.key)"
          >
            <span
              v-if="!legendGroups(category.key).length"
              class="swatch"
              :style="{ background: categoryColor(category.key) }"
            />
            {{ category.label }}
          </button>
          <template v-if="hasAgeGroups">
            <button
              v-for="group in legendGroups(category.key)"
              :key="group.label"
              class="legend-item"
              :class="{ 'is-focused': isFocused(category.key, group) }"
              :aria-pressed="isFocused(category.key, group)"
              title="Nur diese Altersklasse betonen"
              @click="toggleFocus(category.key, group)"
            >
              <span class="swatch" :style="{ background: group.color }" />
              {{ group.label }}
            </button>
          </template>
        </div>
      </div>

      <div v-for="type in types" :key="type" class="mb-5">
        <h3 v-if="types.length > 1" class="title is-5 mb-2">
          {{ typeLabel(type) }}
        </h3>
        <ClientOnly>
          <EventResultsChart
            :results="
              byType[type].filter(
                (r) => !hiddenCategories.includes(r.categoryKey),
              )
            "
            :categories="categoriesOf(type)"
            :color-of="colorOf"
            :aria-label="'Zeiten ' + typeLabel(type)"
            @select="select"
          />
          <template #fallback><div class="chart-placeholder" /></template>
        </ClientOnly>
        <p class="is-size-7 has-text-grey mt-1">
          Ein Punkt pro Ergebnis, links die schnellsten Zeiten. Tippe auf einen
          Punkt, um ihn hervorzuheben.
        </p>
      </div>

      <h2 class="title is-4 mt-6 mb-3">Rangliste</h2>
      <div v-for="type in types" :key="'table-' + type" class="mb-5">
        <h3 v-if="types.length > 1" class="title is-5 mb-2">
          {{ typeLabel(type) }}
        </h3>
        <div class="table-container">
          <table
            class="table is-fullwidth is-hoverable is-narrow results-table"
          >
            <thead>
              <tr>
                <th class="has-text-right">Pl.</th>
                <th>Name</th>
                <th>Kat.</th>
                <th v-if="hasAgeGroups">AK</th>
                <th class="has-text-right">Zeit</th>
                <th class="has-text-right is-hidden-mobile">Rückstand</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(result, index) in byType[type].filter(
                  (r) => !hiddenCategories.includes(r.categoryKey),
                )"
                :id="'result-' + result.key"
                :key="result.key"
                :class="{ 'is-selected': result.highlighted }"
                @click="select(result)"
              >
                <td class="has-text-right">
                  {{ result.rank.total ?? index + 1 }}.
                </td>
                <td>
                  <template v-for="(name, i) in result.names" :key="name">
                    <template v-if="i"> & </template>
                    <NuxtLink
                      :to="{ name: 'personal-results', params: { name, year } }"
                      @click.stop
                      >{{ name }}</NuxtLink
                    >
                  </template>
                </td>
                <td class="nowrap">
                  <span
                    class="swatch"
                    :style="{ background: colorOf(result) }"
                  />
                  {{ result.category ?? "–" }}
                  <span v-if="result.rank.category" class="has-text-grey"
                    >({{ result.rank.category }}.)</span
                  >
                </td>
                <td v-if="hasAgeGroups" class="nowrap">
                  {{ result.age_group ?? "–" }}
                  <span v-if="result.rank.age_group" class="has-text-grey"
                    >({{ result.rank.age_group }}.)</span
                  >
                </td>
                <td class="has-text-right nowrap">
                  {{ formatSeconds(result.seconds) }}
                </td>
                <td
                  class="has-text-right has-text-grey is-hidden-mobile nowrap"
                >
                  <template v-if="result.seconds > fastest[type]"
                    >+{{
                      formatSeconds(result.seconds - fastest[type])
                    }}</template
                  >
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { formatSeconds, parseDuration, slugify } from "../../util";

definePageMeta({
  path: "/ergebnisse/:date(\\d{6})-:location-:competition_id(rec\\w+)",
  validate: async ({ params: { competition_id } }) => {
    const competitions = await $fetch("/api/competitions").catch(() => []);
    return competitions.some(({ id }) => competition_id == id);
  },
});

const route = useRoute();
const router = useRouter();
const competition_id = route.params.competition_id;

const { data: competitions } = await useFetch("/api/competitions");
const competition = computed(() =>
  competitions.value.find(({ id }) => competition_id == id),
);

const today = new Date().toISOString().substring(0, 10);
const isPast = computed(
  () => competition.value.date.end.substring(0, 10) < today,
);
const year = computed(() => competition.value.date.start.substring(0, 4));
const count = computed(() => competition.value.participants?.count);

const registration = computed(() => {
  const opens = competition.value.date.registration_opens;
  if (!opens || competition.value.date.is_canceled) return {};
  return opens.substring(0, 10) <= today ? { open: true } : { opens };
});

// upcoming competitions are listed on the homepage, each row has the id as anchor
const calendarLink = computed(() =>
  isPast.value ? "/" : { path: "/", hash: "#" + competition_id },
);

const { data: rawResults } = await useFetch(
  "/api/competition-results/" + competition_id,
  { default: () => [], immediate: isPast.value },
);

// -- highlight ---------------------------------------------------------------

// ?highlight=<name slug>, every result with that person is highlighted
const highlight = computed(() => route.query.highlight || null);

const select = (result) => {
  const slug = result ? slugify(result.names[0]) : null;
  router.replace({
    query: {
      ...route.query,
      highlight: slug && slug != highlight.value ? slug : undefined,
    },
    hash: undefined,
  });
};

// -- results -------------------------------------------------------------------

const categoryOrder = ["M", "W", "X"];
const categoryLabels = { M: "Männer", W: "Frauen", X: "Mixed" };
const categoryLabel = (key) => categoryLabels[key] ?? key ?? "Ohne Kategorie";
const typeLabels = {
  MPA: "Mit Atemschutz (MPA)",
  OPA: "Ohne Atemschutz (OPA)",
};
const typeLabel = (type) => typeLabels[type] ?? type;

// { category, label, keys } of the age group picked in the legend
const focus = ref(null);

const results = computed(() =>
  (rawResults.value || [])
    .map((result, index) => ({
      ...result,
      key: index,
      seconds: parseDuration(result.duration),
      categoryKey: result.category ?? "–",
      highlighted:
        !!highlight.value &&
        result.names.some((name) => slugify(name) == highlight.value),
      faded:
        !!focus.value &&
        !(
          (result.category ?? "–") == focus.value.category &&
          focus.value.keys.includes(result.age_group ?? null)
        ),
    }))
    .filter(({ seconds }) => seconds)
    .sort((a, b) => a.seconds - b.seconds),
);

const highlighted = computed(() => results.value.filter((r) => r.highlighted));

const types = computed(() =>
  [...new Set(results.value.map((r) => r.type))].sort(),
);
const byType = computed(() =>
  Object.fromEntries(
    types.value.map((type) => [
      type,
      results.value.filter((r) => r.type == type),
    ]),
  ),
);
const fastest = computed(() =>
  Object.fromEntries(
    types.value.map((type) => [type, byType.value[type][0]?.seconds]),
  ),
);

const sortCategories = (keys) =>
  keys.sort(
    (a, b) =>
      (categoryOrder.indexOf(a) + 1 || 99) -
        (categoryOrder.indexOf(b) + 1 || 99) || a.localeCompare(b),
  );

const categories = computed(() =>
  sortCategories([...new Set(results.value.map((r) => r.categoryKey))]).map(
    (key) => ({ key, label: categoryLabel(key == "–" ? null : key) }),
  ),
);
const hiddenCategories = ref([]);
const toggleCategory = (key) => {
  hiddenCategories.value = hiddenCategories.value.includes(key)
    ? hiddenCategories.value.filter((k) => k != key)
    : [...hiddenCategories.value, key];
};
const visibleCategories = computed(() =>
  categories.value.filter(({ key }) => !hiddenCategories.value.includes(key)),
);
const categoriesOf = (type) =>
  visibleCategories.value
    .map((category) => ({
      ...category,
      count: byType.value[type].filter((r) => r.categoryKey == category.key)
        .length,
    }))
    .filter(({ count }) => count);

// age groups are ordinal: "M 30" < "M 40" < "M 100", "M50" < "M50+"
const ageGroups = computed(() =>
  Object.fromEntries(
    categories.value.map(({ key }) => [
      key,
      [
        ...new Set(
          results.value
            .filter((r) => r.categoryKey == key && r.age_group)
            .map((r) => r.age_group),
        ),
      ].sort((a, b) => a.localeCompare(b, "de", { numeric: true })),
    ]),
  ),
);
// as soon as any result has an age group, colours show age groups
const hasAgeGroups = computed(() =>
  Object.values(ageGroups.value).some((groups) => groups.length),
);

// -- colour --------------------------------------------------------------------

// one hue per category (the first three categorical slots, they stay apart
// for colour-blind readers too). within a category the age groups are steps
// of that hue, from light (youngest) to dark (oldest), spread over the whole
// ramp so that neighbouring groups stay clearly apart. a category without
// age groups keeps its plain colour; a result without one in a category that
// has them is grey
const categoryColors = { M: "#257de0", W: "#f47230", X: "#00b894" };
const categoryColor = (key) => categoryColors[key] ?? "#8a8a8a";
const categoryRamps = {
  M: ["#a9cff8", "#5ea3ef", "#257de0", "#1b62bb", "#124a8f", "#0b2c58"],
  W: ["#fcc9a3", "#f89a62", "#f47230", "#d0541a", "#9e3b0e", "#622306"],
  X: ["#9be6d4", "#45cfac", "#00b894", "#009378", "#006b58", "#004035"],
};
const rampColor = (ramp, t) => {
  const position = t * (ramp.length - 1);
  const index = Math.min(Math.floor(position), ramp.length - 2);
  const fraction = Math.round((position - index) * 100);
  if (fraction == 0) return ramp[index];
  if (fraction == 100) return ramp[index + 1];
  return `color-mix(in oklab, ${ramp[index]}, ${ramp[index + 1]} ${fraction}%)`;
};
const withoutAgeGroup = "#9a9a9a";
const ageGroupColor = (categoryKey, ageGroup) => {
  const groups = ageGroups.value[categoryKey] || [];
  if (!groups.length) return categoryColor(categoryKey);
  const index = groups.indexOf(ageGroup);
  if (index < 0) return withoutAgeGroup;
  const ramp = categoryRamps[categoryKey];
  if (!ramp) return categoryColor(categoryKey);
  return groups.length == 1
    ? categoryColor(categoryKey)
    : rampColor(ramp, index / (groups.length - 1));
};
const colorOf = (result) => ageGroupColor(result.categoryKey, result.age_group);

// a click on an age group in the legend fades all other results
const isFocused = (category, group) =>
  focus.value?.category == category && focus.value?.label == group.label;
const toggleFocus = (category, group) => {
  focus.value = isFocused(category, group)
    ? null
    : { category, label: group.label, keys: group.keys };
};

const legendGroups = (categoryKey) => {
  const groups = ageGroups.value[categoryKey] || [];
  const items = groups.map((label) => ({
    label,
    keys: [label],
    color: ageGroupColor(categoryKey, label),
  }));
  const unknown = results.value.some(
    (r) => r.categoryKey == categoryKey && !r.age_group,
  );
  if (groups.length && unknown) {
    items.push({ label: "ohne AK", keys: [null], color: withoutAgeGroup });
  }
  return items;
};

// -- misc ------------------------------------------------------------------------

const kinds = {
  FCC: {
    label: "Combat Challenge",
    title: "Firefighter Combat Challenge",
    type: "is-warning",
  },
  FSR: {
    label: "Treppenlauf",
    title: "Firefighter Stair Run",
    type: "is-info",
  },
};

const flag = (countryCode) =>
  (countryCode || "")
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt()));

const hostOf = (url) => {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
};

useSeoMeta({
  title: () =>
    competition.value.name +
    " " +
    year.value +
    (isPast.value ? ": Ergebnisse" : "") +
    " · Feuerwehr-Wettkämpfe",
});
</script>

<style scoped>
.info-table th {
  width: 9rem;
  font-weight: 600;
  color: #666;
}
.info-table :deep(.tags) {
  margin: 0;
}
.map-placeholder {
  height: 220px;
  background: #f5f5f5;
  border-radius: 6px;
}
.chart-placeholder {
  height: 240px;
}
.highlight-box {
  background: #f5f5f5;
}
.swatch {
  display: inline-block;
  width: 0.7em;
  height: 0.7em;
  border-radius: 50%;
  margin-right: 0.3em;
  vertical-align: baseline;
}
.legend {
  font-size: 0.85rem;
}
.legend-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.1rem 0.75rem;
}
.legend-category {
  font-weight: 600;
  min-width: 4.5rem;
  text-align: left;
}
.legend-item.is-focused {
  font-weight: 700;
  text-decoration: underline;
}
.legend-row.is-off .legend-item {
  color: #999;
}
.legend-row.is-off .legend-category {
  text-decoration: line-through;
}
.legend-row.is-off .swatch {
  opacity: 0.3;
}
.legend-item {
  background: none;
  border: 0;
  padding: 0.15rem 0;
  cursor: pointer;
  color: #191919;
  font: inherit;
}
.legend-item.is-static {
  cursor: default;
}
.results-table tbody tr {
  cursor: pointer;
  scroll-margin-top: 4rem;
}
.results-table td {
  font-variant-numeric: tabular-nums;
}
.nowrap {
  white-space: nowrap;
}
.results-table tr.is-selected .has-text-grey {
  color: inherit !important;
}
.results-table tr.is-selected a {
  color: inherit;
  text-decoration: underline;
}
</style>
