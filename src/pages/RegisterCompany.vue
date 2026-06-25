<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const companyName = ref('');
const emailDomain = ref('');
const fullName = ref('');
const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

onMounted(() => {
  if (route.query.domain) emailDomain.value = String(route.query.domain);
  if (route.query.email) email.value = String(route.query.email);
});

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    await auth.registerCompany({
      companyName: companyName.value,
      emailDomain: emailDomain.value,
      fullName: fullName.value,
      email: email.value,
      password: password.value,
    });
    router.push('/');
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Не удалось зарегистрировать компанию';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="page">
    <section class="panel page-card auth-card">
      <div class="label">Регистрация компании</div>
      <h2>Создать компанию</h2>
      <form class="form" @submit.prevent="submit">
        <div class="field">
          <label>Название компании</label>
          <input v-model="companyName" type="text" placeholder="ООО «ITMOFAMILYDAY»" required />
        </div>
        <div class="field">
          <label>Домен почты</label>
          <input v-model="emailDomain" type="text" placeholder="company.ru" required />
        </div>
        <div class="field">
          <label>Имя и фамилия</label>
          <input v-model="fullName" type="text" placeholder="Мишуто Вадим" required />
        </div>
        <div class="field">
          <label>Ваш email на этом домене</label>
          <input v-model="email" type="email" placeholder="admin@company.ru" required />
        </div>
        <div class="field">
          <label>Пароль</label>
          <input
            v-model="password"
            type="password"
            placeholder="минимум 8 символов"
            required
          />
        </div>
        <p v-if="error" class="form-error">{{ error }}</p>
        <button class="btn-primary" type="submit" :disabled="loading">
          {{ loading ? 'Создаём…' : 'Создать компанию' }}
        </button>
      </form>
      <p class="switch-link">
        Уже есть аккаунт? <RouterLink to="/login">Войти</RouterLink>
      </p>
    </section>
  </main>
</template>
