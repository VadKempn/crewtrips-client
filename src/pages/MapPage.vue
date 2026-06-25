<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import MapView from '../components/MapView.vue';
import {
  getOffices,
  createOffice,
  deleteOffice,
  type Office,
} from '../api/offices';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const router = useRouter();
const isAdmin = computed(() => auth.user?.role === 'ADMIN');
const canDrive = computed(
  () => auth.user?.role === 'ADMIN' || auth.user?.kind === 'DRIVER',
);

const offices = ref<Office[]>([]);
const selectedId = ref<number | null>(null);
const loading = ref(true);

const picking = ref(false);
const pending = ref<{ lat: number; lng: number } | null>(null);
const form = ref({ name: '', address: '', city: '' });
const saving = ref(false);
const error = ref('');

async function load() {
  offices.value = await getOffices();
  if (offices.value.length && selectedId.value === null) {
    selectedId.value = offices.value[0].id;
  }
}

onMounted(async () => {
  try {
    await load();
  } finally {
    loading.value = false;
  }
});

const selectedOffice = computed(
  () => offices.value.find((o) => o.id === selectedId.value) || null,
);

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function goCreate() {
  const q = selectedId.value ? `?office=${selectedId.value}` : '';
  router.push(`/trips/new${q}`);
}

function goTrips() {
  if (selectedId.value) {
    router.push(`/offices/${selectedId.value}/trips`);
  }
}

function startAdd() {
  picking.value = true;
  pending.value = null;
  error.value = '';
  form.value = { name: '', address: '', city: '' };
}

function cancelAdd() {
  picking.value = false;
  pending.value = null;
}

function onPick(point: {
  lat: number;
  lng: number;
  address: string;
  city: string;
}) {
  pending.value = { lat: point.lat, lng: point.lng };
  form.value.address = point.address;
  form.value.city = point.city || 'Санкт-Петербург';
}

async function save() {
  if (!pending.value) {
    error.value = 'Поставьте точку офиса на карте';
    return;
  }
  if (!form.value.name.trim()) {
    error.value = 'Введите название офиса';
    return;
  }
  error.value = '';
  saving.value = true;
  try {
    const office = await createOffice({
      name: form.value.name.trim(),
      address: form.value.address.trim(),
      city: form.value.city.trim() || 'Санкт-Петербург',
      lat: pending.value.lat,
      lng: pending.value.lng,
    });
    await load();
    selectedId.value = office.id;
    cancelAdd();
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Не удалось сохранить офис';
  } finally {
    saving.value = false;
  }
}

async function remove(id: number) {
  if (!confirm('Удалить офис? Связанные поездки тоже будут удалены.')) {
    return;
  }
  await deleteOffice(id);
  if (selectedId.value === id) {
    selectedId.value = null;
  }
  await load();
}
</script>

<template>
  <MapView
    :offices="offices"
    :selected-id="selectedId"
    :picking="picking"
    @select="selectedId = $event"
    @pick="onPick"
  />

  <aside class="sidebar panel">
    <div class="label">Санкт-Петербург</div>
    <h2>Офисы компании</h2>
    <div class="search">Поиск офиса…</div>
    <div class="office-list">
      <div v-if="loading" class="muted-text">Загрузка…</div>
      <div v-else-if="!offices.length" class="muted-text">
        Офисов пока нет.
        <template v-if="isAdmin">Добавьте первый офис на карте.</template>
        <template v-else>Их добавляет администратор компании.</template>
      </div>
      <div
        v-for="(office, i) in offices"
        :key="office.id"
        class="office"
        :class="{ sel: office.id === selectedId }"
        @click="selectedId = office.id"
      >
        <span class="num">{{ pad(i + 1) }}</span>
        <div class="info">
          <b>{{ office.name }}</b>
          <span>{{ office.address }}</span>
        </div>
        <button
          v-if="isAdmin"
          class="del"
          title="Удалить офис"
          @click.stop="remove(office.id)"
        >
          ✕
        </button>
      </div>
    </div>
    <button
      v-if="selectedOffice"
      class="cta secondary"
      @click="goTrips"
    >
      Поездки в «{{ selectedOffice.name }}»
    </button>
    <button v-if="canDrive" class="cta" @click="goCreate">
      + Создать поездку
    </button>
    <button v-if="isAdmin" class="cta ghost" @click="startAdd">
      + Добавить офис
    </button>
  </aside>

  <aside v-if="picking" class="office-form panel">
    <div class="head">
      <h3>Новый офис</h3>
      <a href="#" class="close" @click.prevent="cancelAdd">✕</a>
    </div>
    <p v-if="!pending" class="muted-text">
      Кликните по карте, чтобы поставить точку офиса. Метку можно перетащить.
    </p>
    <form v-else class="form" @submit.prevent="save">
      <div class="field">
        <label>Название</label>
        <input v-model="form.name" type="text" placeholder="Офис «Биржевая»" />
      </div>
      <div class="field">
        <label>Адрес</label>
        <input v-model="form.address" type="text" placeholder="улица, дом" />
      </div>
      <div class="field">
        <label>Город</label>
        <input v-model="form.city" type="text" />
      </div>
      <p v-if="error" class="form-error">{{ error }}</p>
      <button class="btn-primary" type="submit" :disabled="saving">
        {{ saving ? 'Сохраняем…' : 'Сохранить офис' }}
      </button>
    </form>
  </aside>

  <div class="bottom">
    <div class="lg">Санкт-Петербург</div>
    <div class="lg">
      <span class="sw" style="background: #2f7bff"></span>
      {{ offices.length }} офисов
    </div>
  </div>
</template>
