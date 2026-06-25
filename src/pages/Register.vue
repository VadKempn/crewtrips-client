<script setup lang="ts">
import { ref, computed } from 'vue';
import { useAuthStore } from '../stores/auth';
import type { MemberKind } from '../api/auth';

const auth = useAuthStore();

const fullName = ref('');
const email = ref('');
const password = ref('');
const kind = ref<MemberKind>('EMPLOYEE');
const error = ref('');
const loading = ref(false);
const submitted = ref(false);

const domain = computed(() => {
  const parts = email.value.split('@');
  return parts.length === 2 ? parts[1].trim().toLowerCase() : '';
});

const companyLink = computed(() => {
  const q = new URLSearchParams();
  if (domain.value) q.set('domain', domain.value);
  if (email.value.trim()) q.set('email', email.value.trim());
  const s = q.toString();
  return s ? `/register-company?${s}` : '/register-company';
});

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    await auth.register({
      fullName: fullName.value,
      email: email.value,
      password: password.value,
      kind: kind.value,
    });
    submitted.value = true;
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Не удалось зарегистрироваться';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="page">
    <section v-if="submitted" class="panel page-card auth-card">
      <div class="label">Заявка отправлена</div>
      <h2>Ожидайте подтверждения</h2>
      <p class="muted-text">
        Ваша заявка отправлена администратору компании. После одобрения вы
        сможете войти в аккаунт.
      </p>
      <RouterLink class="btn-primary" to="/login" style="text-align: center">
        На страницу входа
      </RouterLink>
    </section>

    <section v-else class="panel page-card auth-card">
      <div class="label">Регистрация сотрудника</div>
      <h2>Присоединиться к компании</h2>
      <p class="muted-text">
        Укажите корпоративный email — заявку подтвердит администратор компании,
        после чего вы сможете войти.
      </p>
      <form class="form" @submit.prevent="submit">
        <div class="field">
          <label>Имя и фамилия</label>
          <input v-model="fullName" type="text" placeholder="Мишуто Вадим" required />
        </div>
        <div class="field">
          <label>Корпоративный email</label>
          <input
            v-model="email"
            type="email"
            placeholder="ivan@company.ru"
            required
          />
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
        <div class="field">
          <label>Присоединиться как</label>
          <div class="kind-switch">
            <button
              type="button"
              class="kind-option"
              :class="{ active: kind === 'EMPLOYEE' }"
              @click="kind = 'EMPLOYEE'"
            >
              Сотрудник
            </button>
            <button
              type="button"
              class="kind-option"
              :class="{ active: kind === 'DRIVER' }"
              @click="kind = 'DRIVER'"
            >
              Водитель
            </button>
          </div>
        </div>
        <p v-if="error" class="form-error">{{ error }}</p>
        <button class="btn-primary" type="submit" :disabled="loading">
          {{ loading ? 'Отправляем…' : 'Отправить заявку' }}
        </button>
      </form>
      <p class="switch-link">
        Вашей компании ещё нет?
        <RouterLink :to="companyLink">Зарегистрировать компанию</RouterLink>
        · <RouterLink to="/login">Войти</RouterLink>
      </p>
    </section>
  </main>
</template>
