<script setup lang="ts">
import { ref } from 'vue';
import { Sparkles, KeyRound, User as UserIcon, Eye, EyeOff, ArrowRight, ShieldCheck, Zap, AlertCircle, Mail} from '@lucide/vue';
import { loginUser, signUpUser } from '../services/api';
import type { User } from '../types/chat';

const emit = defineEmits<{
  (e: 'success', user: User): void;
}>();

const mode = ref<'signin' | 'signup'>('signin');
const username = ref('');
const email = ref('');
const password = ref('');
const confirmPassword = ref('');
const showPassword = ref(false);
const isLoading = ref(false);
const errorMessage = ref('');


async function handleAuth() {
  if (!username.value.trim() || !password.value.trim()) {
    errorMessage.value = 'Please enter both username and password.';
    return;
  }

  isLoading.value = true;
  errorMessage.value = '';
  var result;
  // auth step
  let loginUsername = username.value.trim();
  if (mode.value === 'signup') {
    if (!email.value.trim()) {
      errorMessage.value = 'Please enter email for new user.';
      return;
    }

    result = await signUpUser(username.value, email.value, password.value);
  }
  else {
    result = await loginUser(loginUsername, password.value); 
  }

  isLoading.value = false;
  // 
  if (result.success && result.id && result.jwtToken) {
    emit('success', {
      id: result.id,
      username: username.value.trim(),
      jwtToken: result.jwtToken,
      isDemo: result.isDemo || mode.value === 'signup'
    });
  } else {
    errorMessage.value = result.error || 'Invalid credentials. Use Quick Demo buttons below if C# backend DB is empty!';
  }
}

function quickFill(userType: 'demo' | 'admin') {
  errorMessage.value = '';
  if (userType === 'demo') {
    username.value = 'demo_user';
    password.value = 'secret123';
  } else {
    username.value = 'admin';
    password.value = 'admin';
  }
  // Optional auto submit
  handleAuth();
}
</script>

<template>
  <div class="relative min-h-[calc(100vh-65px)] flex items-center justify-center px-4 py-12 overflow-hidden">
    <!-- Floating Background Orbs -->
    <div class="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl pointer-events-none animate-float" />
    <div class="absolute bottom-1/4 right-1/4 translate-x-1/3 translate-y-1/3 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none animate-pulse-glow" />

    <div class="relative w-full max-w-md">
      <!-- Glass Card -->
      <div class="glass-card rounded-3xl p-8 sm:p-10 border border-white/10 shadow-2xl backdrop-blur-2xl transition-all duration-300">
        
        <!-- Header & Logo -->
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-600 to-cyan-500 p-0.5 shadow-[0_0_25px_rgba(168,85,247,0.4)] mb-4">
            <div class="w-full h-full bg-[#0a0a0f] rounded-[14px] flex items-center justify-center">
              <Sparkles class="w-7 h-7 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2">
            {{ mode === 'signin' ? 'Welcome Back' : 'Create Identity' }}
          </h1>
          <p class="text-sm text-neutral-400">
            {{ mode === 'signin' ? 'Connect to the minimalist gRPC AI Gateway' : 'Set up your obsidian chat credentials' }}
          </p>
        </div>

        <!-- Tab Switcher -->
        <div class="grid grid-cols-2 p-1 bg-black/40 rounded-2xl border border-white/5 mb-6">
          <button 
            @click="mode = 'signin'; errorMessage = ''" 
            :class="[
              'py-2.5 text-xs font-medium rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5',
              mode === 'signin' 
                ? 'bg-gradient-to-r from-violet-600/80 to-purple-600/80 text-white shadow-lg shadow-violet-500/25 border border-white/10' 
                : 'text-neutral-400 hover:text-white'
            ]"
          >
            <KeyRound class="w-3.5 h-3.5" />
            Sign In
          </button>
          <button 
            @click="mode = 'signup'; errorMessage = ''" 
            :class="[
              'py-2.5 text-xs font-medium rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5',
              mode === 'signup' 
                ? 'bg-gradient-to-r from-violet-600/80 to-purple-600/80 text-white shadow-lg shadow-violet-500/25 border border-white/10' 
                : 'text-neutral-400 hover:text-white'
            ]"
          >
            <UserIcon class="w-3.5 h-3.5" />
            New Account
          </button>
        </div>

        <!-- Error Alert -->
        <div v-if="errorMessage" class="mb-6 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300 animate-fade-in">
          <AlertCircle class="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{{ errorMessage }}</span>
        </div>

        <!-- Form -->
        <form @submit.prevent="handleAuth" class="space-y-4">
          <div v-if="mode === 'signup'" class="animate-fade-in">
            <label class="block text-xs font-medium text-neutral-300 mb-1.5">Eamil</label>
            <div class="relative">
              <Mail class="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                v-model="email"
                type="text"
                required
                placeholder="example123@email.com"
                class="w-full glass-input rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-neutral-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-neutral-300 mb-1.5">Username</label>
            <div class="relative">
              <UserIcon class="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                v-model="username"
                type="text" 
                required
                placeholder="e.g. leezy or admin"
                class="w-full glass-input rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-neutral-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-neutral-300 mb-1.5">Password</label>
            <div class="relative">
              <KeyRound class="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                v-model="password"
                :type="showPassword ? 'text' : 'password'" 
                required
                placeholder="••••••••"
                class="w-full glass-input rounded-xl py-3 pl-10 pr-10 text-sm text-white placeholder-neutral-500 focus:outline-none"
              />
              <button 
                type="button"
                @click="showPassword = !showPassword"
                class="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white transition-colors"
              >
                <Eye v-if="!showPassword" class="w-4 h-4" />
                <EyeOff v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            :disabled="isLoading"
            class="w-full mt-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-cyan-500 text-white font-semibold text-sm shadow-[0_0_20px_rgba(168,85,247,0.4)] hover:shadow-[0_0_30px_rgba(168,85,247,0.6)] hover:brightness-110 active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
          >
            <span v-if="!isLoading">{{ mode === 'signin' ? 'Enter Chat Space' : 'Activate & Enter' }}</span>
            <span v-else class="flex items-center gap-2">
              <span class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Authenticating...
            </span>
            <ArrowRight v-if="!isLoading" class="w-4 h-4" />
          </button>
        </form>

        <!-- Quick Demo Access Divider -->
        <div class="mt-8 pt-6 border-t border-white/10 text-center">
          <span class="text-[11px] font-mono text-neutral-400 bg-[#0c0c14] px-3 py-1 rounded-full border border-white/5 uppercase tracking-wider">
            ⚡ Quick Test / Demo Access
          </span>
          
          <div class="grid grid-cols-2 gap-3 mt-4">
            <button 
              @click="quickFill('demo')"
              type="button"
              class="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-violet-500/20 border border-white/10 hover:border-violet-500/40 text-xs text-neutral-300 hover:text-white transition-all duration-200 flex items-center justify-center gap-1.5 group"
            >
              <Zap class="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
              Try Demo User
            </button>
            <button 
              @click="quickFill('admin')"
              type="button"
              class="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-500/40 text-xs text-neutral-300 hover:text-white transition-all duration-200 flex items-center justify-center gap-1.5 group"
            >
              <ShieldCheck class="w-3.5 h-3.5 text-violet-400 group-hover:scale-110 transition-transform" />
              Try Admin
            </button>
          </div>
          <p class="text-[11px] text-neutral-500 mt-3 leading-relaxed">
            Quick buttons instantly log in with simulated credentials if C# AuthWorker database is unseeded.
          </p>
        </div>

      </div>
    </div>
  </div>
</template>
