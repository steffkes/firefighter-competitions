<template>
  <!-- isolate keeps leaflet's z-indexes below the rest of the page -->
  <div ref="container" class="event-map"></div>
</template>

<script setup>
import "leaflet/dist/leaflet.css";

const props = defineProps({
  coordinates: { type: Object, required: true },
  color: { type: String, default: "#3e8ed0" },
});

// plain leaflet: a single marker needs none of vue-leaflet's reactivity
const container = ref(null);
let map;
onMounted(async () => {
  const L = (await import("leaflet")).default;
  const center = [props.coordinates.lat, props.coordinates.lng];
  map = L.map(container.value, { scrollWheelZoom: false }).setView(center, 11);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap",
  }).addTo(map);
  L.circleMarker(center, {
    radius: 9,
    color: "#fff",
    weight: 2,
    fillColor: props.color,
    fillOpacity: 1,
  }).addTo(map);
});
onBeforeUnmount(() => map?.remove());
</script>

<style scoped>
.event-map {
  height: 220px;
  width: 100%;
  isolation: isolate;
  border-radius: 6px;
  overflow: hidden;
}
</style>
