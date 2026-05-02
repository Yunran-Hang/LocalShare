<template>
  <Transition name="toast">
    <div
      v-if="visible"
      class="fixed top-20 left-1/2 -translate-x-1/2 z-[9999] max-w-md w-full mx-4 pointer-events-auto"
    >
      <div
        class="rounded-2xl shadow-2xl p-4 flex items-start gap-3 animate-slide-up"
        :class="typeClasses[type]"
      >
        <!-- 图标 -->
        <component :is="iconComponent" :size="22" :class="iconColorClass" class="flex-shrink-0 mt-0.5" />
        
        <!-- 内容 -->
        <div class="flex-1 min-w-0">
          <p class="font-semibold text-sm" :class="titleColorClass">{{ title }}</p>
          <p v-if="message" class="text-sm mt-1 opacity-90" :class="messageColorClass">{{ message }}</p>
        </div>

        <!-- 关闭按钮 -->
        <button 
          @click="close"
          class="flex-shrink-0 p-1 rounded-lg hover:bg-black/10 transition-colors cursor-pointer"
        >
          <X :size="16" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed } from 'vue'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-vue-next'

const props = defineProps({
  type: {
    type: String,
    default: 'info',
    validator: (value) => ['success', 'error', 'warning', 'info'].includes(value)
  },
  title: {
    type: String,
    default: ''
  },
  message: {
    type: String,
    default: ''
  },
  duration: {
    type: Number,
    default: 3000
  }
})

const visible = ref(false)
let timer = null

const iconMap = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info
}

const typeClasses = {
  success: 'bg-accent-50 border-2 border-accent-200',
  error: 'bg-red-50 border-2 border-red-200',
  warning: 'bg-yellow-50 border-2 border-yellow-200',
  info: 'bg-primary-50 border-2 border-primary-200'
}

const iconColorClass = computed(() => ({
  success: 'text-accent-600',
  error: 'text-red-600',
  warning: 'text-yellow-600',
  info: 'text-primary-600'
}[props.type]))

const titleColorClass = computed(() => ({
  success: 'text-accent-800',
  error: 'text-red-800',
  warning: 'text-yellow-800',
  info: 'text-primary-800'
}[props.type]))

const messageColorClass = computed(() => ({
  success: 'text-accent-700',
  error: 'text-red-700',
  warning: 'text-yellow-700',
  info: 'text-primary-700'
}[props.type]))

const iconComponent = computed(() => iconMap[props.type])

const show = () => {
  visible.value = true
  if (timer) clearTimeout(timer)
  if (props.duration > 0) {
    timer = setTimeout(close, props.duration)
  }
}

const close = () => {
  visible.value = false
  if (timer) clearTimeout(timer)
}

defineExpose({ show, close })
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -20px);
}
</style>
