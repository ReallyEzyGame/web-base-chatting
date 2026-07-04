<script setup lang="ts">
import { ref, nextTick, onMounted } from 'vue';
import { Square, Sparkles, Trash2, ArrowUp, MessageSquare, Terminal, Shield, Cpu } from '@lucide/vue';
import MessageItem from './MessageItem.vue';
import { streamChatMessage } from '../services/api';
import type { Message, User } from '../types/chat';

const props = defineProps<{
  user: User;
  selectedModel: string;
}>();

const messages = ref<Message[]>([]);
const inputPrompt = ref('');
const isGenerating = ref(false);
const includeThinking = ref(true);
const cancelStream = ref<(() => void) | null>(null);
const chatContainerRef = ref<HTMLElement | null>(null);

const suggestedPrompts = [
  { icon: Cpu, text: "Explain gRPC vs REST performance trade-offs" },
  { icon: Terminal, text: "Write a Go HTTP middleware for JWT validation" },
  { icon: Sparkles, text: "Refactor a Vue 3 reactive composable in TypeScript" },
  { icon: Shield, text: "How does Python Store service handle token streams?" },
];

function scrollToBottom(smooth = true) {
  nextTick(() => {
    if (chatContainerRef.value) {
      chatContainerRef.value.scrollTo({
        top: chatContainerRef.value.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto'
      });
    }
  });
}

function selectSuggestion(text: string) {
  inputPrompt.value = text;
  handleSend();
}

async function handleSend() {
  const text = inputPrompt.value.trim();
  if (!text || isGenerating.value) return;

  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const userMsgId = 'user-' + Date.now();
  
  // Add User Message
  messages.value.push({
    id: userMsgId,
    role: 'user',
    content: text,
    timestamp: now
  });

  inputPrompt.value = '';
  isGenerating.value = true;
  scrollToBottom();

  const assistantMsgId = 'assistant-' + Date.now();
  const assistantMessage: Message = {
    id: assistantMsgId,
    role: 'assistant',
    content: '',
    timestamp: now,
    modelType: props.selectedModel,
    thinking: includeThinking.value ? `Analyzing request for "${text.slice(0, 30)}..." using ${props.selectedModel} engine.` : undefined,
    isStreaming: true
  };

  messages.value.push(assistantMessage);
  scrollToBottom(false);

  // Payload matching Go Gateway UserRequest struct
  const payload = {
    message: text,
    role: 'user',
    timestamp: new Date().toISOString(),
    model_type: props.selectedModel,
    thinking: includeThinking.value ? 'true' : 'false'
  };

  // Call API
  cancelStream.value = await streamChatMessage(
    payload,
    (chunk) => {
      // Find the message in reactive array and append
      const target = messages.value.find(m => m.id === assistantMsgId);
      if (target) {
        target.content += chunk;
        scrollToBottom(false);
      }
    },
    () => {
      // Finish
      isGenerating.value = false;
      const target = messages.value.find(m => m.id === assistantMsgId);
      if (target) {
        target.isStreaming = false;
        if (!target.content.trim()) {
          target.content = "No response generated. Please check if backend services are active.";
        }
      }
      cancelStream.value = null;
      scrollToBottom();
    },
    (err) => {
      isGenerating.value = false;
      const target = messages.value.find(m => m.id === assistantMsgId);
      if (target) {
        target.isStreaming = false;
        target.isError = true;
        target.content = `Error: ${err}`;
      }
      cancelStream.value = null;
      scrollToBottom();
    }
  );
}

function handleStop() {
  if (cancelStream.value) {
    cancelStream.value();
    cancelStream.value = null;
  }
  isGenerating.value = false;
  const lastMsg = messages.value[messages.value.length - 1];
  if (lastMsg && lastMsg.isStreaming) {
    lastMsg.isStreaming = false;
    lastMsg.content += '\n\n[Generation stopped by user]';
  }
}

function clearHistory() {
  if (confirm("Clear current chat history?")) {
    messages.value = [];
  }
}

// Auto scroll on mount
onMounted(() => {
  scrollToBottom(false);
});
</script>

<template>
  <div class="relative flex flex-col h-[calc(100vh-65px)] max-w-5xl mx-auto w-full">
    
    <!-- Top Minimalist Bar inside Chat -->
    <div v-if="messages.length > 0" class="flex items-center justify-between px-4 sm:px-6 py-2 border-b border-white/5 text-xs text-neutral-400 bg-black/20 backdrop-blur-sm">
      <div class="flex items-center gap-2">
        <MessageSquare class="w-3.5 h-3.5 text-violet-400" />
        <span>Chat Session / {{ messages.length }} message(s)</span>
      </div>
      <button 
        @click="clearHistory"
        class="hover:text-red-400 transition-colors flex items-center gap-1 py-1 px-2 rounded hover:bg-white/5"
        title="Clear messages"
      >
        <Trash2 class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">Clear Chat</span>
      </button>
    </div>

    <!-- Messages Scroll Area -->
    <div 
      ref="chatContainerRef"
      class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scroll-smooth"
    >
      <!-- Empty Minimalist State -->
      <div v-if="messages.length === 0" class="h-full flex flex-col items-center justify-center text-center px-4 max-w-2xl mx-auto py-12 animate-fade-in">
        <div class="w-16 h-16 rounded-3xl bg-gradient-to-tr from-violet-600/20 to-cyan-500/20 border border-white/10 flex items-center justify-center mb-6 shadow-xl shadow-violet-500/5">
          <Sparkles class="w-8 h-8 text-cyan-400 animate-pulse" />
        </div>
        
        <h2 class="text-xl sm:text-2xl font-bold text-white tracking-tight mb-2">
          Minimalist Obsidian Space
        </h2>
        <p class="text-sm text-neutral-400 max-w-md mb-8 leading-relaxed">
          Welcome, <span class="text-white font-medium">{{ user.username }}</span>. Your frontend is wired directly to the Go API Gateway and gRPC microservices. Select a prompt below or type your own.
        </p>

        <!-- Suggested Prompt Pills -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          <button
            v-for="(sug, idx) in suggestedPrompts"
            :key="idx"
            @click="selectSuggestion(sug.text)"
            class="p-3.5 rounded-2xl glass-panel hover:bg-white/10 border border-white/10 hover:border-violet-500/40 text-left transition-all duration-200 group flex items-start gap-3 shadow-sm hover:shadow-md hover:shadow-violet-500/10 active:scale-[0.99]"
          >
            <component :is="sug.icon" class="w-5 h-5 text-violet-400 group-hover:text-cyan-400 shrink-0 mt-0.5 transition-colors" />
            <span class="text-xs text-neutral-300 group-hover:text-white leading-relaxed font-medium">
              {{ sug.text }}
            </span>
          </button>
        </div>
      </div>

      <!-- Message List -->
      <MessageItem
        v-for="msg in messages"
        :key="msg.id"
        :message="msg"
      />
    </div>

    <!-- Minimalist Bottom Input Area -->
    <div class="p-4 sm:p-6 pt-2 bg-gradient-to-t from-[#08080d] via-[#08080d]/90 to-transparent">
      <div class="max-w-3xl mx-auto">
        <!-- Input Glass Box -->
        <div class="glass-card rounded-2xl sm:rounded-3xl p-2 sm:p-2.5 border border-white/15 shadow-2xl transition-all duration-200 focus-within:border-violet-500/60 focus-within:shadow-[0_0_25px_rgba(168,85,247,0.15)]">
          <div class="flex items-end gap-2 pl-2">
            
            <textarea
              v-model="inputPrompt"
              @keydown.enter.exact.prevent="handleSend"
              rows="1"
              placeholder="Message AI Gateway... (Press Enter to send, Shift+Enter for newline)"
              class="w-full bg-transparent text-sm text-white placeholder-neutral-500 py-2.5 max-h-36 resize-none focus:outline-none leading-relaxed overflow-y-auto"
            />

            <!-- Actions Bar inside box -->
            <div class="flex items-center gap-1.5 pb-1 pr-1">
              <!-- Stop Button during generation -->
              <button
                v-if="isGenerating"
                @click="handleStop"
                type="button"
                title="Stop generation"
                class="h-10 px-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 flex items-center gap-1.5 text-xs font-medium transition-all animate-pulse"
              >
                <Square class="w-3.5 h-3.5 fill-current" />
                <span class="hidden sm:inline">Stop</span>
              </button>

              <!-- Send Button -->
              <button
                v-else
                @click="handleSend"
                :disabled="!inputPrompt.trim()"
                type="button"
                title="Send message"
                class="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 via-purple-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-violet-500/30 hover:brightness-110 active:scale-95 transition-all duration-200 disabled:opacity-30 disabled:pointer-events-none disabled:shadow-none shrink-0"
              >
                <ArrowUp class="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>
          </div>

          <!-- Bottom micro toggle bar inside card -->
          <div class="flex items-center justify-between px-3 pt-2 pb-1 border-t border-white/5 text-[11px] text-neutral-500 font-mono">
            <div class="flex items-center gap-3">
              <label class="flex items-center gap-1.5 cursor-pointer hover:text-neutral-300 transition-colors">
                <input 
                  type="checkbox" 
                  v-model="includeThinking" 
                  class="rounded bg-black/40 border-white/20 text-violet-500 focus:ring-0 focus:ring-offset-0 w-3 h-3 accent-violet-500 cursor-pointer"
                />
                <span>Include AI Thinking</span>
              </label>
            </div>
            <div class="hidden sm:block">
              <span>Model: <strong class="text-neutral-300 font-normal">{{ selectedModel }}</strong></span>
            </div>
          </div>

        </div>
        
        <div class="text-center mt-2.5">
          <p class="text-[11px] text-neutral-500 font-mono tracking-tight">
            Minimalist Obsidian Interface matching Go Gateway (`:8080`) & gRPC Microservices (`:5286`, `:5002`).
          </p>
        </div>
      </div>
    </div>

  </div>
</template>
