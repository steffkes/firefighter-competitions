<template>
  <PersonalResultsNavigation :name="name" :year="year" :years="years" />

  <div v-if="summary" class="season-summary box">
    <p class="heading has-text-centered mb-3">Saison {{ year }}</p>
    <div class="tiles">
      <div v-for="tile in summary" class="tile-item has-text-centered">
        <p class="heading">{{ tile.label }}</p>
        <p class="title is-4" :title="tile.title">{{ tile.value }}</p>
      </div>
    </div>
  </div>

  <table
    v-if="Object.values(groupedResults).length"
    class="table is-striped is-fullwidth"
  >
    <tbody>
      <tr v-for="item in groupedResults">
        <td class="py-4">
          <div class="columns">
            <div class="column is-2 has-text-right-desktop">
              <CompetitionDate :competition="item.competition" />
            </div>
            <div class="column">
              <NuxtLink :to="competitionPath(item.competition, name)">{{
                item.competition.name
              }}</NuxtLink>
              <CompetitionTags :competition="item.competition" />
            </div>
            <div class="column">
              <div v-for="result in item.results" class="mb-2">
                <NuxtLink
                  :to="competitionPath(item.competition, name)"
                  title="Im Ergebnis-Diagramm des Wettkampfs zeigen"
                  ><time :datetime="isoDuration(result.duration)">{{
                    formatDuration(result.duration)
                  }}</time></NuxtLink
                >
                <span
                  v-if="result.progression?.is_personal_best"
                  class="tag is-success is-light ml-2"
                  :title="
                    'schneller als die bisherige Bestzeit von ' +
                    result.progression.best.year
                  "
                  >Bestzeit {{ diffTo(result, result.progression.best) }}</span
                >
                <template v-if="result.names.length">
                  (<template v-for="(name, index) in result.names">
                    <template v-if="index">, </template>
                    <NuxtLink
                      :to="{
                        name: 'personal-results',
                        params: { name, year },
                      }"
                      >{{ name }}</NuxtLink
                    ></template
                  >)
                </template>

                <p
                  v-if="result.progression?.previous"
                  class="is-size-7 has-text-grey"
                >
                  {{ result.progression.previous.year }}:
                  {{ formatDuration(result.progression.previous.duration) }}
                  <template
                    v-if="
                      !result.progression.is_personal_best ||
                      result.progression.best.year !=
                        result.progression.previous.year
                    "
                  >
                    ({{ diffTo(result, result.progression.previous) }})
                  </template>
                  <template
                    v-if="
                      result.progression.best.year !=
                      result.progression.previous.year
                    "
                  >
                    · Bestzeit {{ result.progression.best.year }}:
                    {{ formatDuration(result.progression.best.duration) }}
                  </template>
                </p>

                <div
                  v-if="result.ranks.length"
                  class="field is-grouped is-grouped-multiline"
                >
                  <div v-for="rank of result.ranks" class="control">
                    <div class="tags has-addons">
                      <span
                        class="tag is-dark"
                        :style="{ backgroundColor: rankColors[rank.rank] }"
                        >{{ rank.rank }}.</span
                      >
                      <span class="tag">{{ rank.label ?? "Gesamt" }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </td>
      </tr>
    </tbody>
  </table>
  <article v-else class="message">
    <div class="message-body">
      {{ name }} hat {{ year }} (noch) keine Wettkämpfe besucht.
      <template v-if="latestYear">
        Zuletzt dabei war {{ name }}
        <NuxtLink
          :to="{
            name: 'personal-results',
            params: { name, year: latestYear },
          }"
          >{{ latestYear }}</NuxtLink
        >.
      </template>
    </div>
  </article>

  <PersonalResultsNavigation
    v-if="Object.values(groupedResults).length"
    :name="name"
    :year="year"
    :years="years"
  />
</template>

<script setup>
import {
  competitionPath,
  durationSeconds,
  flag,
  formatDuration,
  formatSecondsDiff,
  isoDuration,
} from "../util";

const { name, year } = defineProps(["name", "year"]);

const competitions = Object.fromEntries(
  (await $fetch("/api/competitions")).map((competition) => [
    competition.id,
    competition,
  ]),
);

const { years, results } = await $fetch(
  "/api/personal-results/" + encodeURIComponent(name.trim()) + "/" + year,
);

const latestYear = years.at(-1);

const filteredNames = (names) => names.filter((item) => item != name.trim());

const groupedResults = computed(() =>
  results.reduce((state, result) => {
    const id = result.date + "_" + result.competition_id;
    if (!(id in state)) {
      state[id] = {
        competition: competitions[result.competition_id],
        results: [],
      };
    }
    result.names = filteredNames(result.names);
    state[id].results.push(result);
    return state;
  }, {}),
);

// "−26,3 s" from an earlier result to this one
const diffTo = (result, earlier) =>
  formatSecondsDiff(
    durationSeconds(result.duration) - durationSeconds(earlier.duration),
  );

// the tiles on top: a count of 0 is left out, except for the competitions
const summary = computed(() => {
  const items = Object.values(groupedResults.value).filter(
    (item) => item.competition,
  );
  if (!items.length) {
    return null;
  }

  // each competition counts once, at its best overall rank
  const bestTotalRanks = items
    .map((item) =>
      Math.min(
        ...item.results.flatMap(({ ranks }) =>
          ranks.filter(({ type }) => type == "total").map(({ rank }) => rank),
        ),
      ),
    )
    .filter(Number.isFinite);
  const countries = [
    ...new Set(
      items
        .map((item) => item.competition.location?.country_code)
        .filter(Boolean),
    ),
  ];
  const personalBests = results.filter(
    ({ progression }) => progression?.is_personal_best,
  ).length;

  return [
    { label: "Wettkämpfe", value: items.length },
    {
      label: "Siege",
      value: bestTotalRanks.filter((rank) => rank == 1).length,
    },
    {
      label: "Podestplätze",
      value: bestTotalRanks.filter((rank) => rank <= 3).length,
    },
    {
      label: countries.length == 1 ? "Land" : "Länder",
      value: countries.map(flag).join(" "),
      title: countries.join(", "),
    },
    { label: "Neue Bestzeiten", value: personalBests },
  ].filter(({ label, value }) => label == "Wettkämpfe" || value);
});

const rankColors = {
  1: "#C9B037", // 🥇
  2: "#B4B4B4", // 🥈
  3: "#AD8A56", // 🥉
};
</script>

<style scoped>
/* side by side on desktop, wrapping into rows of three on phones */
.season-summary .tiles {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-around;
  row-gap: 1rem;
}
.season-summary .tile-item {
  flex: 1 0 30%;
}
@media screen and (min-width: 769px) {
  .season-summary .tile-item {
    flex-basis: 0;
  }
}
.season-summary .title {
  white-space: nowrap;
}
</style>
