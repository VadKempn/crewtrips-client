<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import MapView from '../components/MapView.vue';
import { getSocket } from '../composables/useSocket';
import {
  getTrip,
  joinTrip,
  leaveTrip,
  updateTripStatus,
  removeParticipant,
  type Trip,
  type TripStatus,
} from '../api/trips';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const auth = useAuthStore();
const id = Number(route.params.id);

const trip = ref<Trip | null>(null);
const error = ref('');
const busy = ref(false);
const driverPos = ref<{ lat: number; lng: number } | null>(null);
const liveEta = ref<{ etaMin: number; remainingKm: number } | null>(null);

const socket = getSocket();
let geoWatchId: number | null = null;

const me = computed(() => auth.user?.id);
const isDriver = computed(() => trip.value?.driverId === me.value);
const approved = computed(() =>
  (trip.value?.participants || []).filter((p) => p.status === 'APPROVED'),
);
const myParticipation = computed(() =>
  approved.value.find((p) => p.userId === me.value),
);
const routeProp = computed(() =>
  trip.value && trip.value.office
    ? {
        from: [trip.value.originLat, trip.value.originLng] as [number, number],
        to: [trip.value.office.lat, trip.value.office.lng] as [number, number],
      }
    : null,
);

const statusLabel: Record<string, string> = {
  PLANNED: 'Запланирована',
  ACTIVE: 'В пути',
  COMPLETED: 'Завершена',
  CANCELLED: 'Отменена',
};

function fmt(dt: string) {
  return new Date(dt).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function initial(name?: string) {
  return (name || '?').trim().slice(0, 1).toUpperCase();
}

async function load() {
  trip.value = await getTrip(id);
}

function onLocation(p: { lat: number; lng: number }) {
  driverPos.value = { lat: p.lat, lng: p.lng };
}

function onEta(p: { etaMin: number; remainingKm: number }) {
  liveEta.value = p;
}

function onStatus() {
  load();
}

function startBroadcast() {
  if (geoWatchId !== null || !navigator.geolocation) return;
  geoWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      socket.emit('location:update', {
        tripId: id,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        speed: pos.coords.speed,
        heading: pos.coords.heading,
        ts: Date.now(),
      });
    },
    undefined,
    { enableHighAccuracy: true },
  );
}

function stopBroadcast() {
  if (geoWatchId !== null) {
    navigator.geolocation.clearWatch(geoWatchId);
    geoWatchId = null;
  }
}

onMounted(async () => {
  await load();
  socket.emit('trip:subscribe', { tripId: id });
  socket.on('trip:location', onLocation);
  socket.on('trip:eta', onEta);
  socket.on('trip:status', onStatus);
});

watch(
  () => [isDriver.value, trip.value?.status] as const,
  ([driver, status]) => {
    if (driver && status === 'ACTIVE') startBroadcast();
    else stopBroadcast();
  },
);

onUnmounted(() => {
  socket.off('trip:location', onLocation);
  socket.off('trip:eta', onEta);
  socket.off('trip:status', onStatus);
  stopBroadcast();
});

async function act(fn: () => Promise<any>) {
  error.value = '';
  busy.value = true;
  try {
    await fn();
    await load();
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Не удалось выполнить действие';
  } finally {
    busy.value = false;
  }
}

const join = () => act(() => joinTrip(id));
const leave = () => act(() => leaveTrip(id));
const setStatus = (s: TripStatus) => act(() => updateTripStatus(id, s));
const kick = (userId: number) => act(() => removeParticipant(id, userId));
</script>

<template>
  <MapView
    v-if="trip"
    :offices="trip.office ? [trip.office] : []"
    :route="routeProp"
    :driver="driverPos"
    :origin="{ lat: trip.originLat, lng: trip.originLng }"
  />

  <aside v-if="trip" class="tripcard panel detail-card">
    <div class="head">
      <div class="label">Поездка #{{ trip.id }}</div>
      <span v-if="trip.status === 'ACTIVE'" class="live">
        <span class="blip"></span> в пути
      </span>
    </div>
    <h3>В офис «{{ trip.office?.name }}»</h3>
    <div class="addr">Откуда: {{ trip.originAddress }}</div>
    <div class="addr">Куда: {{ trip.office?.name }} · {{ trip.office?.address }}</div>
    <div class="addr">
      Водитель: {{ trip.driver?.fullName }} · {{ fmt(trip.departureTime) }}
    </div>

    <div v-if="liveEta || trip.etaMin" class="eta">
      <div class="big">{{ liveEta?.etaMin ?? trip.etaMin }}</div>
      <div class="sub">
        мин {{ liveEta ? 'до прибытия' : 'в пути' }}<br />
        ≈ {{ liveEta?.remainingKm ?? trip.distanceKm }} км
      </div>
    </div>

    <div class="stats">
      <div class="stat">
        <b>{{ trip.freeSeats }}/{{ trip.totalSeats }}</b><span>мест</span>
      </div>
      <div class="stat">
        <b>{{ statusLabel[trip.status] }}</b><span>статус</span>
      </div>
    </div>

    <div class="parts-title">
      <span>Участники</span><span>{{ approved.length + 1 }}</span>
    </div>
    <div class="part">
      <span class="ava d">{{ initial(trip.driver?.fullName) }}</span>
      <b>{{ trip.driver?.fullName }}</b><span>водитель</span>
    </div>
    <div v-for="p in approved" :key="p.id" class="part">
      <span class="ava p">{{ initial(p.user?.fullName) }}</span>
      <b>{{ p.user?.fullName }}</b>
      <button v-if="isDriver" class="del" @click="kick(p.userId)">✕</button>
      <span v-else>пассажир</span>
    </div>

    <p v-if="error" class="form-error">{{ error }}</p>

    <template v-if="isDriver">
      <button
        v-if="trip.status === 'PLANNED'"
        class="join"
        :disabled="busy"
        @click="setStatus('ACTIVE')"
      >
        Начать поездку
      </button>
      <button
        v-if="trip.status === 'ACTIVE'"
        class="join"
        :disabled="busy"
        @click="setStatus('COMPLETED')"
      >
        Завершить поездку
      </button>
      <button
        v-if="trip.status === 'PLANNED' || trip.status === 'ACTIVE'"
        class="cta cancel"
        :disabled="busy"
        @click="setStatus('CANCELLED')"
      >
        Отменить
      </button>
    </template>
    <template v-else>
      <button
        v-if="!myParticipation && trip.status === 'PLANNED' && trip.freeSeats > 0"
        class="join"
        :disabled="busy"
        @click="join"
      >
        Присоединиться
      </button>
      <button
        v-else-if="myParticipation && trip.status !== 'COMPLETED'"
        class="cta cancel"
        :disabled="busy"
        @click="leave"
      >
        Выйти из поездки
      </button>
      <p
        v-else-if="!myParticipation && trip.freeSeats === 0 && trip.status === 'PLANNED'"
        class="muted-text"
      >
        Свободных мест нет
      </p>
    </template>
  </aside>
</template>
