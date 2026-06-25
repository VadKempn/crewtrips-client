<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import {
  getMembers,
  approveMember,
  rejectMember,
  type Member,
} from '../api/auth';

const members = ref<Member[]>([]);
const loading = ref(true);
const busyId = ref<number | null>(null);

const pending = computed(() =>
  members.value.filter((m) => m.status === 'PENDING'),
);
const others = computed(() =>
  members.value.filter((m) => m.status !== 'PENDING'),
);

function kindLabel(k: string) {
  return k === 'DRIVER' ? 'водитель' : 'сотрудник';
}

const statusLabel: Record<string, string> = {
  PENDING: 'ожидает',
  APPROVED: 'одобрен',
  REJECTED: 'отклонён',
};

async function load() {
  members.value = await getMembers();
}

onMounted(async () => {
  try {
    await load();
  } finally {
    loading.value = false;
  }
});

async function act(id: number, fn: () => Promise<any>) {
  busyId.value = id;
  try {
    await fn();
    await load();
  } finally {
    busyId.value = null;
  }
}

const approve = (id: number) => act(id, () => approveMember(id));
const reject = (id: number) => act(id, () => rejectMember(id));
</script>

<template>
  <main class="page page-list">
    <section class="panel page-card list-card">
      <div class="label">Сотрудники компании</div>
      <h2>Заявки на вступление</h2>
      <p v-if="loading" class="muted-text">Загрузка…</p>
      <p v-else-if="!pending.length" class="muted-text">Новых заявок нет.</p>
      <div v-else class="trip-list">
        <div v-for="m in pending" :key="m.id" class="trip-row">
          <div class="info">
            <b>{{ m.fullName }}</b>
            <span>{{ m.email }} · {{ kindLabel(m.kind) }}</span>
          </div>
          <div class="row-actions">
            <button
              class="mini ok"
              :disabled="busyId === m.id"
              @click="approve(m.id)"
            >
              Одобрить
            </button>
            <button
              class="mini no"
              :disabled="busyId === m.id"
              @click="reject(m.id)"
            >
              Отклонить
            </button>
          </div>
        </div>
      </div>

      <h2 class="section-gap">Все участники</h2>
      <div class="trip-list">
        <div v-for="m in others" :key="m.id" class="trip-row">
          <div class="info">
            <b>{{ m.fullName }}</b>
            <span>
              {{ m.email }} · {{ kindLabel(m.kind)
              }}{{ m.role === 'ADMIN' ? ' · владелец' : '' }}
            </span>
          </div>
          <span class="seats">{{ statusLabel[m.status] }}</span>
        </div>
      </div>
    </section>
  </main>
</template>
