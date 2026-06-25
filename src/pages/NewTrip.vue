<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MapView from '../components/MapView.vue';
import { getOffices, type Office } from '../api/offices';
import { createTrip } from '../api/trips';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const offices = ref<Office[]>([]);
const officeId = ref<number | null>(null);
const origin = ref<{ lat: number; lng: number; address: string } | null>(null);
const departureTime = ref('');
const totalSeats = ref(3);
const distanceKm = ref<number | null>(null);
const etaMin = ref<number | null>(null);
const error = ref('');
const saving = ref(false);

const selectedOffice = computed(
  () => offices.value.find((o) => o.id === officeId.value) || null,
);

const routeProp = computed(() => {
  if (origin.value && selectedOffice.value) {
    return {
      from: [origin.value.lat, origin.value.lng] as [number, number],
      to: [selectedOffice.value.lat, selectedOffice.value.lng] as [number, number],
    };
  }
  return null;
});

onMounted(async () => {
  if (auth.user && auth.user.role !== 'ADMIN' && auth.user.kind !== 'DRIVER') {
    router.replace('/');
    return;
  }
  offices.value = await getOffices();
  const q = Number(route.query.office);
  if (q) officeId.value = q;
  else if (offices.value.length) officeId.value = offices.value[0].id;
});

function onPick(p: { lat: number; lng: number; address: string; city: string }) {
  origin.value = { lat: p.lat, lng: p.lng, address: p.address };
}

function onRoute(info: { distanceKm: number; etaMin: number }) {
  distanceKm.value = info.distanceKm;
  etaMin.value = info.etaMin;
}

async function submit() {
  error.value = '';
  if (!officeId.value) {
    error.value = 'Выберите офис назначения';
    return;
  }
  if (!origin.value) {
    error.value = 'Поставьте точку отправления на карте';
    return;
  }
  if (!departureTime.value) {
    error.value = 'Укажите время отправления';
    return;
  }
  saving.value = true;
  try {
    const trip = await createTrip({
      officeId: officeId.value,
      originAddress: origin.value.address,
      originLat: origin.value.lat,
      originLng: origin.value.lng,
      departureTime: departureTime.value,
      totalSeats: totalSeats.value,
      distanceKm: distanceKm.value ?? undefined,
      etaMin: etaMin.value ?? undefined,
    });
    router.push(`/trips/${trip.id}`);
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Не удалось создать поездку';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <MapView
    :offices="offices"
    :selected-id="officeId"
    :picking="true"
    :route="routeProp"
    @pick="onPick"
    @route="onRoute"
  />

  <aside class="sidebar panel">
    <div class="label">Новая поездка</div>
    <h2>Создать поездку</h2>
    <form class="form" @submit.prevent="submit">
      <div class="field">
        <label>Офис назначения</label>
        <select v-model.number="officeId">
          <option v-for="o in offices" :key="o.id" :value="o.id">
            {{ o.name }}
          </option>
        </select>
      </div>
      <div class="field">
        <label>Точка отправления</label>
        <input :value="origin?.address || 'Кликните по карте'" readonly />
      </div>
      <div class="field">
        <label>Время отправления</label>
        <input v-model="departureTime" type="datetime-local" />
      </div>
      <div class="field">
        <label>Свободных мест</label>
        <input v-model.number="totalSeats" type="number" min="1" max="8" />
      </div>
      <div v-if="etaMin" class="route-info">
        ≈ {{ etaMin }} мин · {{ distanceKm }} км
      </div>
      <p v-if="error" class="form-error">{{ error }}</p>
      <button class="btn-primary" type="submit" :disabled="saving">
        {{ saving ? 'Создаём…' : 'Создать поездку' }}
      </button>
    </form>
  </aside>
</template>
