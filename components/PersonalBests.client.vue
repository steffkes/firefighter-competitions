<template>
  <PersonalResultsNavigation :name="name" :years="years" />

  <table v-if="bests.length" class="table is-striped is-fullwidth">
    <tbody>
      <tr v-for="entry in bests">
        <td class="py-4">
          <div class="columns">
            <div class="column">
              {{ entry.competition.name }}
              <span class="has-text-grey is-size-7">
                {{ entry.type
                }}<template v-if="entry.team_size > 1"
                  >, {{ teamLabel(entry.team_size) }}</template
                ></span
              >
              <CompetitionTags :competition="entry.competition" />
            </div>
            <div class="column">
              <p>
                <NuxtLink
                  :to="{
                    name: 'personal-results',
                    params: { name, year: entry.best.year },
                  }"
                >
                  <time :datetime="isoDuration(entry.best.duration)">{{
                    formatDuration(entry.best.duration)
                  }}</time></NuxtLink
                >
                <span class="tag is-success is-light ml-2"
                  >Bestzeit {{ entry.best.year }}</span
                >
              </p>
              <p v-if="entry.years.length > 1" class="is-size-7 has-text-grey">
                <template v-for="(item, index) in entry.years">
                  <template v-if="index"> · </template>
                  {{ item.year }}
                  {{ formatDuration(item.duration) }}
                </template>
              </p>
            </div>
          </div>
        </td>
      </tr>
    </tbody>
  </table>
  <article v-else class="message">
    <div class="message-body">
      Für {{ name }} gibt es noch keine Ergebnisse.
    </div>
  </article>
</template>

<script setup>
import { formatDuration, isoDuration } from "../util";

const { name } = defineProps(["name"]);

const bests = await $fetch(
  "/api/personal-bests/" + encodeURIComponent(name.trim()),
);

const years = [
  ...new Set(bests.flatMap((entry) => entry.years.map(({ year }) => year))),
].sort();

const teamLabel = (size) => size + "er-Team";
</script>
