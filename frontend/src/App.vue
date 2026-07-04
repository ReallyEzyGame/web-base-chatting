<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import Navbar from './components/Navbar.vue';
import AuthView from './components/AuthView.vue';
import ChatView from './components/ChatView.vue';
import { checkHealth } from './services/api';
import type { User, HealthState, ModelOption } from './types/chat';

const user = ref<User | null>(null);
const healthState = ref<HealthState>('checking');
const selectedModel = ref('llama3');

const models: ModelOption[] = [
  { id: 'llama3', name: 'Llama 3 (gRPC 5002)', description: 'Local Python StoreService streaming via gRPC', badge: 'gRPC Native' },
  { id: 'gpt-4', name: 'GPT-4 Turbo', description: 'High reasoning capabilities', badge: 'Cloud API' },
  { id: 'gemini-3.1-pro', name: 'Gemini 3.1 Pro', description: 'Advanced agentic coding & reasoning', badge: 'High' },
  { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', description: 'Fast code generation and chat', badge: 'Fast' },
];

let healthTimer: any = null;

async function updateHealth() {
  healthState.value = await checkHealth();
}

function handleLoginSuccess(loggedInUser: User) {
  user.value = loggedInUser;
  try {
    localStorage.setItem('obsidian_grpc_user', JSON.stringify(loggedInUser));
  } catch (e) {
    console.error('Failed to save session:', e);
  }
}

function handleLogout() {
  user.value = null;
  try {
    localStorage.removeItem('obsidian_grpc_user');
  } catch (e) {
    console.error('Failed to clear session:', e);
  }
}

function handleModelChange(modelId: string) {
  selectedModel.value = modelId;
}

onMounted(() => {
  // Restore session
  try {
    const saved = localStorage.getItem('obsidian_grpc_user');
    if (saved) {
      user.value = JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to parse session:', e);
  }

  // Check backend health
  updateHealth();
  healthTimer = setInterval(updateHealth, 15000);
});

onUnmounted(() => {
  if (healthTimer) clearInterval(healthTimer);
});
</script>

<template>
  <div class="min-h-screen flex flex-col bg-[#08080d] text-neutral-100 font-sans selection:bg-violet-500/30 selection:text-white">
    <!-- Navbar -->
    <Navbar
      :user="user"
      :health-state="healthState"
      :selected-model="selectedModel"
      :models="models"
      @logout="handleLogout"
      @select-model="handleModelChange"
    />

    <!-- Main Content Area with Transitions -->
    <main class="flex-1 relative overflow-hidden flex flex-col">
      <Transition name="fade-slide" mode="out-in">
        <AuthView
          v-if="!user"
          key="auth"
          @success="handleLoginSuccess"
        />
        <ChatView
          v-else
          key="chat"
          :user="user"
          :selected-model="selectedModel"
        />
      </Transition>
    </main>
  </div>
</template>

<style scoped>
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(8px) scale(0.99);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.99);
}
</style>
