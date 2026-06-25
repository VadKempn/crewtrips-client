<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getMyTrips, type Trip } from '../api/trips';

const router = useRouter();
const asDriver = ref<Trip[]>([]);
const asPassenger = ref<Trip[]>([]);
const loading = ref(true);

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

onMounted(async () => {
  try {
    const mine = await getMyTrips();
    asDriver.value = mine.asDriver;
    asPassenger.value = mine.asPassenger;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <main class="page page-list">
    <section class="panel page-card list-card">
      <div class="label">Мои поездки</div>
      <h2>Как водитель</h2>
      <p v-if="loading" class="muted-text">Загрузка…</p>
      <p v-else-if="!asDriver.length" class="muted-text">
        Вы пока не создавали поездок.
      </p>
      <div v-else class="trip-list">
        <div
          v-for="t in asDriver"
          :key="t.id"
          class="trip-row"
          @click="router.push(`/trips/${t.id}`)"
        >
          <div class="info">
            <b>В «{{ t.office?.name }}»</b>
            <span>{{ fmt(t.departureTime) }} · {{ t.freeSeats }}/{{ t.totalSeats }} мест</span>
          </div>
          <span class="seats">{{ statusLabel[t.status] }}</span>
        </div>
      </div>

      <h2 class="section-gap">Как пассажир</h2>
      <p v-if="!loading && !asPassenger.length" class="muted-text">
        Вы пока не присоединялись к поездкам.
      </p>
      <div v-else class="trip-list">
        <div
          v-for="t in asPassenger"
          :key="t.id"
          class="trip-row"
          @click="router.push(`/trips/${t.id}`)"
        >
          <div class="info">
            <b>В «{{ t.office?.name }}»</b>
            <span>{{ fmt(t.departureTime) }} · {{ t.driver?.fullName }}</span>
          </div>
          <span class="seats">{{ statusLabel[t.status] }}</span>
        </div>
      </div>
    </section>
  </main>
</template>
