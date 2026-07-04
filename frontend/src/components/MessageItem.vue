<script setup lang="ts">
import { ref } from 'vue';
import { Bot, User as UserIcon, Copy, Check, Brain, ChevronDown, ChevronRight, AlertTriangle } from '@lucide/vue';
import type { Message } from '../types/chat';

const props = defineProps<{
  message: Message;
}>();

const copied = ref(false);
const showThinking = ref(false);

function copyText() {
  navigator.clipboard.writeText(props.message.content);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}
</script>

<template>
  <div 
    class="flex gap-3.5 sm:gap-4 group transition-all duration-300 animate-fade-in"
    :class="message.role === 'user' ? 'flex-row-reverse' : 'flex-row'"
  >
    <!-- Avatar -->
    <div class="shrink-0 mt-0.5">
      <div 
        v-if="message.role === 'user'"
        class="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-purple-500 flex items-center justify-center text-white shadow-md shadow-violet-500/20"
      >
        <UserIcon class="w-4 h-4" />
      </div>
      <div 
        v-else-if="message.role === 'assistant'"
        class="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 via-violet-600 to-purple-600 p-[1px] shadow-md shadow-cyan-500/20"
      >
        <div class="w-full h-full bg-[#0d0d14] rounded-[11px] flex items-center justify-center text-cyan-400">
          <Bot class="w-4 h-4" />
        </div>
      </div>
      <div 
        v-else
        class="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center"
      >
        <AlertTriangle class="w-4 h-4" />
      </div>
    </div>

    <!-- Message Body -->
    <div 
      class="max-w-[85%] sm:max-w-[75%] flex flex-col gap-1.5"
      :class="message.role === 'user' ? 'items-end' : 'items-start'"
    >
      <!-- Sender & Model info -->
      <div class="flex items-center gap-2 px-1">
        <span class="text-xs font-semibold text-neutral-300">
          {{ message.role === 'user' ? 'You' : 'Assistant' }}
        </span>
        <span v-if="message.modelType && message.role === 'assistant'" class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/5 text-cyan-300 border border-white/10">
          {{ message.modelType }}
        </span>
        <span class="text-[10px] text-neutral-500 font-mono">{{ message.timestamp }}</span>
      </div>

      <!-- Thinking Collapsible Drawer -->
      <div v-if="message.thinking" class="w-full mb-1">
        <button 
          @click="showThinking = !showThinking"
          class="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-violet-300 transition-colors py-1 px-2.5 rounded-lg bg-black/30 border border-white/5 w-full text-left font-mono"
        >
          <Brain class="w-3.5 h-3.5 text-violet-400" />
          <span>{{ showThinking ? 'Hide AI Thinking Process' : 'Show AI Thinking Process' }}</span>
          <ChevronDown v-if="showThinking" class="w-3.5 h-3.5 ml-auto text-neutral-500" />
          <ChevronRight v-else class="w-3.5 h-3.5 ml-auto text-neutral-500" />
        </button>
        <div v-if="showThinking" class="mt-1.5 p-3 rounded-xl bg-black/40 border border-violet-500/20 text-xs text-neutral-300 font-mono leading-relaxed whitespace-pre-wrap">
          {{ message.thinking }}
        </div>
      </div>

      <!-- Bubble -->
      <div 
        class="relative px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl text-sm leading-relaxed tracking-normal transition-all"
        :class="[
          message.role === 'user' 
            ? 'bg-gradient-to-br from-violet-600/90 to-purple-700/90 text-white rounded-tr-sm shadow-lg shadow-violet-950/40 border border-violet-400/20' 
            : message.isError
            ? 'bg-red-500/10 text-red-200 border border-red-500/30 rounded-tl-sm'
            : 'glass-panel bg-[#12121a]/90 text-neutral-100 rounded-tl-sm border-white/10 shadow-md'
        ]"
      >
        <!-- Content -->
        <div class="whitespace-pre-wrap break-words" :class="{ 'typing-cursor': message.isStreaming }">
          {{ message.content }}
        </div>

        <!-- Copy Action (visible on hover) -->
        <button 
          v-if="!message.isStreaming && message.content.trim()"
          @click="copyText"
          title="Copy response"
          class="absolute -top-3 sm:-top-3 sm:-right-3 p-1.5 rounded-lg bg-[#1a1a26] border border-white/15 text-neutral-400 hover:text-white shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          :class="message.role === 'user' ? '-left-3 right-auto' : '-right-3 left-auto'"
        >
          <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-400" />
          <Copy v-else class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  </div>
</template>
