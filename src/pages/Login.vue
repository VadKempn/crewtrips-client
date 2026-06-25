<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const router = useRouter();

const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    await auth.login({ email: email.value, password: password.value });
    router.push('/');
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Не удалось войти';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="page">
    <section class="panel page-card auth-card">
      <div class="label">Вход</div>
      <h2>С возвращением</h2>
      <form class="form" @submit.prevent="submit">
        <div class="field">
          <label>Email</label>
          <input
            v-model="email"
            type="email"
            placeholder="you@company.ru"
            required
          />
        </div>
        <div class="field">
          <label>Пароль</label>
          <input
            v-model="password"
            type="password"
            placeholder="••••••••"
            required
          />
        </div>
        <p v-if="error" class="form-error">{{ error }}</p>
        <button class="btn-primary" type="submit" :disabled="loading">
          {{ loading ? 'Входим…' : 'Войти' }}
        </button>
      </form>
      <p class="switch-link">
        Нет аккаунта?
        <RouterLink to="/register">Присоединиться к компании</RouterLink>
        ·
        <RouterLink to="/register-company">Зарегистрировать компанию</RouterLink>
      </p>
    </section>
  </main>
</template>
