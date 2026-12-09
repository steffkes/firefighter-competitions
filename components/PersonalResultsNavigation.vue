<template>
  <nav
    v-if="years.length"
    class="pagination is-small is-centered"
    role="navigation"
  >
    <ul class="pagination-list">
      <li v-for="i in shownYears">
        <NuxtLink
          :to="{
            name: 'personal-results',
            params: { name, year: i },
          }"
          class="pagination-link"
          :class="{ 'is-current': i == year }"
          >{{ i }}</NuxtLink
        >
      </li>
      <li>
        <NuxtLink
          :to="{ name: 'personal-best', params: { name } }"
          class="pagination-link"
          :class="{ 'is-current': !year }"
          >Alle Jahre</NuxtLink
        >
      </li>
    </ul>
  </nav>
</template>

<script setup>
const props = defineProps(["name", "year", "years"]);

// the years with results, plus the one shown right now even if it is empty
const shownYears = computed(() =>
  [
    ...new Set([...props.years, ...(props.year ? [String(props.year)] : [])]),
  ].sort(),
);
</script>
