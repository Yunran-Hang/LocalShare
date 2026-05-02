<template>
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
    <div 
      class="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-lg shadow-2xl animate-slide-up overflow-hidden"
      :class="{ 'max-h-[85vh]': scrollable }"
    >
      <!-- 头部 -->
      <div class="flex items-center justify-between p-6 border-b border-gray-100">
        <h3 class="text-xl font-heading font-bold text-primary-900">{{ title }}</h3>
        <button 
          @click="close"
          class="p-2 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <X :size="20" class="text-gray-500" />
        </button>
      </div>

      <!-- 内容区域 -->
      <div 
        class="p-6 overflow-y-auto"
        :class="{ 'max-h-[60vh]': scrollable }"
      >
        <slot></slot>
      </div>

      <!-- 底部操作区 -->
      <div v-if="$slots.footer" class="p-6 border-t border-gray-100 bg-gray-50">
        <slot name="footer"></slot>
      </div>
    </div>
  </div>
</template>

<script setup>
import { X } from 'lucide-vue-next'

defineProps({
  title: {
    type: String,
    required: true
  },
  scrollable: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const close = () => {
  emit('close')
}
</script>
