<script setup lang="ts">
import { computed } from 'vue';
import { Sparkles, LogOut, ChevronDown, Layers } from '@lucide/vue';
import type { User, HealthState, ModelOption } from '../types/chat';

const props = defineProps<{
  user: User | null;
  healthState: HealthState;
  selectedModel: string;
  models: ModelOption[];
}>();

const emit = defineEmits<{
  (e: 'logout'): void;
  (e: 'selectModel', modelId: string): void;
}>();

const healthText = computed(() => {
  if (props.healthState === 'online') return 'Gateway Online (8080)';
  if (props.healthState === 'checking') return 'Checking Gateway...';
  return 'Gateway Offline (Local Mode)';
});

const healthColorClass = computed(() => {
  if (props.healthState === 'online') return 'bg-emerald-500 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]';
  if (props.healthState === 'checking') return 'bg-cyan-500 text-cyan-400 animate-pulse';
  return 'bg-amber-500 text-amber-400';
});
</script>

<template>
  <header class="sticky top-0 z-50 glass-panel border-b border-white/10 px-4 py-3 sm:px-6 transition-all duration-300">
    <div class="max-w-6xl mx-auto flex items-center justify-between gap-4">
      <!-- Logo & Vibe Badge -->
      <div class="flex items-center gap-3">
        <div class="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-cyan-500 p-0.5 shadow-[0_0_20px_rgba(168,85,247,0.3)] group cursor-pointer">
          <div class="w-full h-full bg-[#0a0a0f] rounded-[10px] flex items-center justify-center transition-colors group-hover:bg-transparent">
            <Sparkles class="w-5 h-5 text-cyan-400 group-hover:text-white transition-colors" />
          </div>
        </div>
        <div>
          <div class="flex items-center gap-2">
            <span class="font-bold tracking-wider text-white text-base sm:text-lg bg-gradient-to-r from-white via-violet-200 to-cyan-300 bg-clip-text text-transparent">
              OBSIDIAN <span class="text-xs px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 font-mono ml-1">gRPC</span>
            </span>
          </div>
          <div class="flex items-center gap-1.5 mt-0.5">
            <span class="w-2 h-2 rounded-full" :class="healthColorClass.split(' ')[0]" />
            <span class="text-xs font-mono tracking-tight" :class="healthColorClass.split(' ')[1]">
              {{ healthText }}
            </span>
          </div>
        </div>
      </div>

      <!-- Center / Model Selector (only when logged in) -->
      <div v-if="user" class="hidden md:flex items-center gap-2 bg-black/40 border border-white/10 rounded-full px-3 py-1.5 shadow-inner">
        <Layers class="w-4 h-4 text-violet-400" />
        <span class="text-xs text-neutral-400">Model:</span>
        <div class="relative group">
          <select 
            :value="selectedModel" 
            @change="(e) => emit('selectModel', (e.target as HTMLSelectElement).value)"
            class="bg-transparent text-xs font-medium text-white appearance-none pr-6 pl-1 py-0.5 focus:outline-none cursor-pointer"
          >
            <option v-for="m in models" :key="m.id" :value="m.id" class="bg-[#12121a] text-white py-1">
              {{ m.name }} {{ m.badge ? `(${m.badge})` : '' }}
            </option>
          </select>
          <ChevronDown class="w-3.5 h-3.5 text-neutral-400 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-white transition-colors" />
        </div>
      </div>

      <!-- User Profile & Action -->
      <div class="flex items-center gap-3">
        <div v-if="user" class="flex items-center gap-3">
          <div class="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full py-1 px-3 transition-colors">
            <div class="w-6 h-6 rounded-full bg-gradient-to-tr from-violet-500 to-cyan-400 flex items-center justify-center text-[11px] font-bold text-white shadow-sm uppercase">
              {{ user.username.slice(0, 2) }}
            </div>
            <span class="text-xs font-medium text-neutral-200 hidden sm:inline truncate max-w-[100px]">
              {{ user.username }}
            </span>
            <span v-if="user.isDemo" class="text-[10px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.2 rounded font-mono uppercase">
              Demo
            </span>
          </div>

          <button 
            @click="emit('logout')" 
            title="Log out"
            class="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-neutral-400 hover:text-red-400 border border-white/5 hover:border-red-500/30 transition-all duration-200 flex items-center gap-1.5"
          >
            <LogOut class="w-4 h-4" />
            <span class="text-xs font-medium hidden sm:inline">Exit</span>
          </button>
        </div>
        
        <div v-else class="flex items-center gap-2">
          <span class="text-xs text-neutral-400 font-mono hidden sm:inline">Auth Required</span>
          <div class="w-2 h-2 rounded-full bg-violet-500 animate-ping" />
        </div>
      </div>
    </div>
  </header>
</template>
