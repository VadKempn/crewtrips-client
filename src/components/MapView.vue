<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { loadYmaps } from '../composables/useYmaps';

interface OfficeMarker {
  id: number;
  name: string;
  address?: string;
  lat: number;
  lng: number;
}

interface RoutePoints {
  from: [number, number];
  to: [number, number];
}

const props = defineProps<{
  offices: OfficeMarker[];
  selectedId?: number | null;
  picking?: boolean;
  route?: RoutePoints | null;
  driver?: { lat: number; lng: number } | null;
  origin?: { lat: number; lng: number } | null;
}>();

const emit = defineEmits<{
  (e: 'select', id: number): void;
  (e: 'pick', point: { lat: number; lng: number; address: string; city: string }): void;
  (e: 'route', info: { distanceKm: number; etaMin: number }): void;
}>();

const el = ref<HTMLDivElement | null>(null);
const failed = ref(false);

const SPB: [number, number] = [59.9386, 30.3141];

let ymaps: any = null;
let map: any = null;
let pending: any = null;
let multiRoute: any = null;
let driverMarker: any = null;
let originMarker: any = null;

async function init() {
  try {
    ymaps = await loadYmaps();
    if (!el.value) return;
    map = new ymaps.Map(
      el.value,
      { center: SPB, zoom: 11, controls: ['zoomControl'] },
      { suppressMapOpenBlock: true },
    );
    const locateBtn = new ymaps.control.Button({
      data: { content: 'Моё местоположение' },
      options: { selectOnClick: false, maxWidth: 200 },
    });
    locateBtn.events.add('click', () => {
      if (!navigator.geolocation) {
        alert('Геолокация не поддерживается браузером');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          map.setCenter([pos.coords.latitude, pos.coords.longitude], 15, {
            duration: 400,
          });
        },
        (err) => {
          alert('Не удалось определить местоположение: ' + err.message);
        },
        { enableHighAccuracy: true, timeout: 10000 },
      );
    });
    map.controls.add(locateBtn, { float: 'right' });

    map.events.add('click', (e: any) => {
      if (!props.picking) return;
      placePending(e.get('coords'));
    });
    render();
    updateRoute();
    updateDriver();
  } catch {
    failed.value = true;
  }
}

function render() {
  if (!map || !ymaps) return;
  map.geoObjects.removeAll();
  pending = null;
  multiRoute = null;
  driverMarker = null;
  originMarker = null;

  for (const office of props.offices) {
    const placemark = new ymaps.Placemark(
      [office.lat, office.lng],
      { balloonContent: office.name, hintContent: `Офис: ${office.name}` },
      {
        iconLayout: 'default#image',
        iconImageHref: '/office-marker.png',
        iconImageSize: [34, 44],
        iconImageOffset: [-17, -44],
      },
    );
    placemark.events.add('click', () => emit('select', office.id));
    map.geoObjects.add(placemark);
  }

  updateOrigin();
  fitView();
  updateRoute();
}

function updateOrigin() {
  if (!map || !ymaps) return;
  if (originMarker) {
    map.geoObjects.remove(originMarker);
    originMarker = null;
  }
  if (!props.origin) return;
  originMarker = new ymaps.Placemark(
    [props.origin.lat, props.origin.lng],
    {
      balloonContent: 'Место отправления',
      hintContent: 'Место отправления',
    },
    { preset: 'islands#greenCircleDotIcon' },
  );
  map.geoObjects.add(originMarker);
}

function fitView() {
  if (!map || !ymaps) return;
  const points: [number, number][] = props.offices.map((o) => [o.lat, o.lng]);
  if (props.origin) points.push([props.origin.lat, props.origin.lng]);
  if (!points.length) return;
  if (points.length === 1) {
    map.setCenter(points[0], 13);
    return;
  }
  map.setBounds(ymaps.util.bounds.fromPoints(points), {
    checkZoomRange: true,
    zoomMargin: 90,
  });
}

function updateRoute() {
  if (!map || !ymaps) return;
  if (multiRoute) {
    map.geoObjects.remove(multiRoute);
    multiRoute = null;
  }
  if (!props.route) return;
  multiRoute = new ymaps.multiRouter.MultiRoute(
    {
      referencePoints: [props.route.from, props.route.to],
      params: { routingMode: 'auto' },
    },
    { boundsAutoApply: true, wayPointVisible: false },
  );
  multiRoute.model.events.add('requestsuccess', () => {
    const active = multiRoute.getActiveRoute();
    if (!active) return;
    const distance = active.properties.get('distance');
    const duration = active.properties.get('duration');
    emit('route', {
      distanceKm: Math.round((distance.value / 1000) * 10) / 10,
      etaMin: Math.round(duration.value / 60),
    });
  });
  map.geoObjects.add(multiRoute);
}

function updateDriver() {
  if (!map || !ymaps) return;
  if (!props.driver) {
    if (driverMarker) {
      map.geoObjects.remove(driverMarker);
      driverMarker = null;
    }
    return;
  }
  const coords: [number, number] = [props.driver.lat, props.driver.lng];
  if (driverMarker) {
    driverMarker.geometry.setCoordinates(coords);
  } else {
    driverMarker = new ymaps.Placemark(
      coords,
      { hintContent: 'Водитель' },
      { preset: 'islands#redCircleDotIcon' },
    );
    map.geoObjects.add(driverMarker);
  }
}

function placePending(coords: [number, number]) {
  if (pending) {
    pending.geometry.setCoordinates(coords);
  } else {
    pending = new ymaps.Placemark(
      coords,
      {},
      { preset: 'islands#greenDotIcon', draggable: true },
    );
    pending.events.add('dragend', () =>
      emitPick(pending.geometry.getCoordinates()),
    );
    map.geoObjects.add(pending);
  }
  emitPick(coords);
}

async function emitPick(coords: [number, number]) {
  let address = '';
  let city = 'Санкт-Петербург';
  try {
    const res = await ymaps.geocode(coords);
    const obj = res.geoObjects.get(0);
    if (obj) {
      address = obj.getAddressLine();
      const localities = obj.getLocalities ? obj.getLocalities() : [];
      if (localities && localities.length) city = localities[0];
    }
  } catch {}
  if (!address) {
    address = `${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}`;
  }
  emit('pick', { lat: coords[0], lng: coords[1], address, city });
}

watch(() => props.offices, render, { deep: true });
watch(() => props.route, updateRoute, { deep: true });
watch(() => props.driver, updateDriver, { deep: true });
watch(
  () => props.origin,
  () => {
    updateOrigin();
    fitView();
  },
  { deep: true },
);

watch(
  () => props.selectedId,
  (id) => {
    const office = props.offices.find((o) => o.id === id);
    if (office && map && !props.route) {
      map.panTo([office.lat, office.lng], { flying: true });
    }
  },
);

watch(
  () => props.picking,
  (value) => {
    if (!value && pending && map) {
      map.geoObjects.remove(pending);
      pending = null;
    }
  },
);

onMounted(init);
</script>

<template>
  <div class="mapview" :class="{ picking: props.picking }">
    <div ref="el" class="mapview-canvas"></div>
    <div v-if="failed" class="mapview-fallback">
      Карта недоступна. Проверьте ключ Яндекс.Карт в настройках.
    </div>
  </div>
</template>

<style scoped>
.mapview {
  position: fixed;
  inset: 0;
  z-index: 1;
  background: #1b2330;
}

.mapview.picking {
  cursor: crosshair;
}

.mapview-canvas {
  width: 100%;
  height: 100%;
}

.mapview-fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  text-align: center;
  color: var(--muted);
  font-size: 14px;
}
</style>
