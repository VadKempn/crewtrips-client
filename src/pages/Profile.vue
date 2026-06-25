<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import MapView from '../components/MapView.vue';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();

const city = ref('');
const homeAddress = ref('');
const home = ref<{ lat: number; lng: number } | null>(null);
const saving = ref(false);
const error = ref('');
const saved = ref(false);

const user = computed(() => auth.user);

const homeMarker = computed(() =>
  home.value
    ? [{ id: 0, name: 'Дом', lat: home.value.lat, lng: home.value.lng }]
    : [],
);

onMounted(() => {
  if (!auth.user) return;
  city.value = auth.user.city || '';
  homeAddress.value = auth.user.homeAddress || '';
  if (auth.user.homeLat != null && auth.user.homeLng != null) {
    home.value = { lat: auth.user.homeLat, lng: auth.user.homeLng };
  }
});

function onPick(p: { lat: number; lng: number; address: string; city: string }) {
  home.value = { lat: p.lat, lng: p.lng };
  homeAddress.value = p.address;
  if (!city.value) city.value = p.city;
}

async function save() {
  error.value = '';
  saved.value = false;
  saving.value = true;
  try {
    await auth.updateProfile({
      city: city.value,
      homeAddress: homeAddress.value,
      homeLat: home.value?.lat,
      homeLng: home.value?.lng,
    });
    saved.value = true;
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Не удалось сохранить профиль';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <MapView :offices="homeMarker" :picking="true" @pick="onPick" />

  <aside class="sidebar panel">
    <div class="label">Профиль</div>
    <h2>{{ user?.fullName }}</h2>
    <div class="profile-meta">
      <div>{{ user?.email }}</div>
      <div>
        {{ user?.company?.name }} ·
        {{ user?.role === 'ADMIN' ? 'администратор' : 'сотрудник' }}
      </div>
    </div>

    <form class="form" @submit.prevent="save">
      <div class="field">
        <label>Город</label>
        <input v-model="city" type="text" placeholder="Санкт-Петербург" />
      </div>
      <div class="field">
        <label>Домашний адрес</label>
        <input v-model="homeAddress" type="text" placeholder="Кликните по карте" />
      </div>
      <p class="muted-text">
        Город нужен, чтобы присоединяться к поездкам в офисы вашего города.
      </p>
      <p v-if="error" class="form-error">{{ error }}</p>
      <p v-if="saved" class="form-ok">Сохранено</p>
      <button class="btn-primary" type="submit" :disabled="saving">
        {{ saving ? 'Сохраняем…' : 'Сохранить' }}
      </button>
    </form>
  </aside>
</template>
