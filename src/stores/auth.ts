import { defineStore } from 'pinia';
import { ref } from 'vue';
import * as authApi from '../api/auth';
import type {
  LoginPayload,
  RegisterPayload,
  RegisterCompanyPayload,
  UpdateProfilePayload,
  User,
} from '../api/auth';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const ready = ref(false);

  async function fetchMe() {
    try {
      user.value = await authApi.me();
    } catch {
      user.value = null;
    } finally {
      ready.value = true;
    }
  }

  async function login(payload: LoginPayload) {
    user.value = await authApi.login(payload);
  }

  async function register(payload: RegisterPayload) {
    return authApi.register(payload);
  }

  async function registerCompany(payload: RegisterCompanyPayload) {
    user.value = await authApi.registerCompany(payload);
  }

  async function logout() {
    await authApi.logout();
    user.value = null;
  }

  async function updateProfile(payload: UpdateProfilePayload) {
    user.value = await authApi.updateProfile(payload);
  }

  return {
    user,
    ready,
    fetchMe,
    login,
    register,
    registerCompany,
    logout,
    updateProfile,
  };
});
