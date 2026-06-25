<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getTrips, type Trip } from '../api/trips';
import { getOffices, type Office } from '../api/offices';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const canDrive = computed(
  () => auth.user?.role === 'ADMIN' || auth.user?.kind === 'DRIVER',
);
const officeId = Number(route.params.id);

const trips = ref<Trip[]>([]);
const office = ref<Office | null>(null);
const loading = ref(true);

function fmt(dt: string) {
  return new Date(dt).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

onMounted(async () => {
  try {
    const [t, offs] = await Promise.all([getTrips(officeId), getOffices()]);
    trips.value = t;
    office.value = offs.find((o) => o.id === officeId) || null;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <main class="page page-list">
    <section class="panel page-card list-card">
      <div class="label">Поездки в офис</div>
      <h2>{{ office?.name || 'Офис' }}</h2>
      <p v-if="loading" class="muted-text">Загрузка…</p>
      <p v-else-if="!trips.length" class="muted-text">
        Пока нет запланированных поездок в этот офис.
      </p>
      <div v-else class="trip-list">
        <div
          v-for="t in trips"
          :key="t.id"
          class="trip-row"
          @click="router.push(`/trips/${t.id}`)"
        >
          <div class="info">
            <b>{{ t.driver?.fullName }}</b>
            <span>{{ fmt(t.departureTime) }} · {{ t.originAddress }}</span>
          </div>
          <span class="seats">{{ t.freeSeats }}/{{ t.totalSeats }} мест</span>
        </div>
      </div>
      <button
        v-if="canDrive"
        class="cta"
        @click="router.push(`/trips/new?office=${officeId}`)"
      >
        + Создать поездку
      </button>
    </section>
  </main>
</template>
