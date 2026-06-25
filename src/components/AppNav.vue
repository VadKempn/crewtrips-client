<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const router = useRouter();

const initials = computed(() => {
  const name = auth.user?.fullName?.trim() || '';
  const parts = name.split(/\s+/).filter(Boolean);
  if (!parts.length) return '–';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
});

async function logout() {
  await auth.logout();
  router.push('/login');
}
</script>

<template>
  <header class="topbar">
    <div class="logo">
      <img class="logo-img" src="/logo.png" alt="CrewTrips" /> CrewTrips
    </div>
    <nav>
      <template v-if="auth.user">
        <RouterLink to="/">Карта офисов</RouterLink>
        <RouterLink to="/my-trips">Мои поездки</RouterLink>
        <RouterLink v-if="auth.user.role === 'ADMIN'" to="/members">
          Сотрудники
        </RouterLink>
        <RouterLink to="/profile">Профиль</RouterLink>
        <a href="#" @click.prevent="logout">Выйти</a>
        <span class="avatar">{{ initials }}</span>
      </template>
      <template v-else>
        <RouterLink to="/login">Войти</RouterLink>
        <RouterLink to="/register-company">Регистрация компании</RouterLink>
      </template>
    </nav>
  </header>
</template>
