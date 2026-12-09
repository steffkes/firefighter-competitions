<template>
  <details class="registration-details">
    <summary>
      <span class="title is-5">Anmeldeverlauf</span>
      <span class="has-text-grey ml-2"
        >{{ history.at(-1).count }} angemeldet am Wettkampftag</span
      >
    </summary>
    <div class="pt-4">
      <ClientOnly>
        <RegistrationChart
          :history="history"
          :start="competition.date.start.substring(0, 10)"
          :opens="competition.date.registration_opens?.substring(0, 10)"
        />
        <template #fallback><div class="chart-placeholder" /></template>
      </ClientOnly>
    </div>
  </details>
</template>

<script setup>
// how registrations of a past event went, collapsed until someone is curious
defineProps({
  history: { type: Array, required: true },
  competition: { type: Object, required: true },
});
</script>

<style scoped>
summary {
  cursor: pointer;
  padding: 0.75rem 0;
  border-top: 1px solid #ededed;
  border-bottom: 1px solid #ededed;
}
summary .title {
  display: inline;
}
.chart-placeholder {
  height: 210px;
}
</style>
