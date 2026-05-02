<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="visible"
        class="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm"
        @click.self="handleCancel"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="'dialog-title-' + dialogId"
      >
        <div
          class="bg-white rounded-2xl sm:rounded-3xl w-full max-w-md shadow-2xl overflow-hidden transform transition-all duration-300 ease-out"
          :class="[dialogClass, visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95']"
          @keydown.esc="handleCancel"
        >
          <!-- 头部区域：图标 + 标题 + 内容 -->
          <div class="p-6 pb-4 sm:pb-6">
            <div class="flex items-start gap-4">
              <!-- 图标容器 -->
              <div
                class="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm transition-colors duration-200"
                :class="iconBgClass"
              >
                <!-- 使用固定尺寸的图标，避免 SVG 属性警告 -->
                <svg
                  v-if="type === 'info'"
                  class="w-6 h-6 sm:w-7 sm:h-7"
                  :class="iconColorClass"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 16v-4" />
                  <path d="M12 8h.01" />
                </svg>

                <svg
                  v-else-if="type === 'warning'"
                  class="w-6 h-6 sm:w-7 sm:h-7"
                  :class="iconColorClass"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                  aria-hidden="true"
                >
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>

                <svg
                  v-else-if="type === 'danger'"
                  class="w-6 h-6 sm:w-7 sm:h-7"
                  :class="iconColorClass"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>

                <svg
                  v-else-if="type === 'success'"
                  class="w-6 h-6 sm:w-7 sm:h-7"
                  :class="iconColorClass"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                  aria-hidden="true"
                >
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <polyline points="22,4 12,14.01 9,11.01" />
                </svg>

                <svg
                  v-else
                  class="w-6 h-6 sm:w-7 sm:h-7"
                  :class="iconColorClass"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>

              <!-- 文字内容 -->
              <div class="flex-1 min-w-0 pt-1 sm:pt-2">
                <h3
                  :id="'dialog-title-' + dialogId"
                  class="text-lg sm:text-xl font-heading font-bold text-gray-900 leading-tight"
                >
                  {{ title }}
                </h3>
                <p class="text-sm sm:text-base text-gray-600 mt-2 leading-relaxed">
                  {{ content }}
                </p>
              </div>
            </div>
          </div>

          <!-- 操作按钮区 -->
          <div class="px-6 py-4 sm:px-8 sm:py-5 bg-gray-50/80 border-t border-gray-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4">
            <!-- 取消按钮 -->
            <button
              @click="handleCancel"
              class="order-last sm:order-first w-full sm:w-auto px-5 py-2.5 sm:py-3 rounded-xl text-sm sm:text-base font-medium text-gray-700 bg-white border-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 active:bg-gray-100 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              :disabled="loading"
            >
              {{ cancelText }}
            </button>

            <!-- 确认按钮 -->
            <button
              @click="handleConfirm"
              class="w-full sm:w-auto px-5 py-2.5 sm:py-3 rounded-xl text-sm sm:text-base font-semibold text-white shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-[0.98] transition-all duration-200 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center justify-center gap-2 min-h-[44px]"
              :class="confirmButtonClass"
              :disabled="loading"
            >
              <!-- 加载动画 -->
              <svg
                v-if="loading"
                class="w-4 h-4 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="4"
                />
                <path
                  class="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.924 3 8.098l4-2.291z"
                />
              </svg>

              {{ confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  title: {
    type: String,
    default: '确认操作'
  },
  content: {
    type: String,
    default: ''
  },
  type: {
    type: String,
    default: 'info',
    validator: (value) => ['info', 'warning', 'danger', 'success'].includes(value)
  },
  confirmText: {
    type: String,
    default: '确定'
  },
  cancelText: {
    type: String,
    default: '取消'
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['confirm', 'cancel', 'close'])

const visible = ref(true)
const dialogId = `dialog-${Date.now()}-${Math.random().toString(36).slice(2)}`

// 对话框样式类（根据类型）
const dialogClass = computed(() => {
  const baseClasses = ''
  return baseClasses
})

// 图标背景色（根据类型）
const iconBgClass = computed(() => {
  const classes = {
    info: 'bg-blue-50',
    warning: 'bg-orange-50',
    danger: 'bg-red-50',
    success: 'bg-green-50'
  }
  return classes[props.type] || 'bg-gray-50'
})

// 图标颜色（根据类型）
const iconColorClass = computed(() => {
  const classes = {
    info: 'text-blue-600',
    warning: 'text-orange-600',
    danger: 'text-red-600',
    success: 'text-green-600'
  }
  return classes[props.type] || 'text-gray-600'
})

// 确认按钮样式（根据类型）
const confirmButtonClass = computed(() => {
  const classes = {
    info: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
    warning: 'bg-orange-500 hover:bg-orange-600 focus:ring-orange-400',
    danger: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
    success: 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
  }
  return classes[props.type] || 'bg-gray-800 hover:bg-gray-900 focus:ring-gray-600'
})

// 确认操作
const handleConfirm = () => {
  if (!props.loading) {
    emit('confirm')
  }
}

// 取消操作
const handleCancel = () => {
  if (!props.loading) {
    visible.value = false
    emit('cancel')
    emit('close')

    // 延迟销毁组件（等待动画完成）
    setTimeout(() => {
      cleanup()
    }, 300)
  }
}

// 清理 DOM 元素
const cleanup = () => {
  const wrapper = document.querySelector('.confirm-modal-wrapper')
  if (wrapper && document.body.contains(wrapper)) {
    document.body.removeChild(wrapper)
  }
}

// ESC 键关闭处理
const handleKeydown = (e) => {
  if (e.key === 'Escape' && !props.loading) {
    handleCancel()
  }
}

// 生命周期钩子
onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  // 自动聚焦到对话框
  const dialogEl = document.querySelector(`[aria-labelledby="${dialogId}"]`)
  if (dialogEl) {
    dialogEl.focus()
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
/* 过渡动画 */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active > div,
.modal-leave-active > div {
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.modal-enter-from > div {
  transform: scale(0.95) translateY(10px);
  opacity: 0;
}

.modal-leave-to > div {
  transform: scale(0.95) translateY(10px);
  opacity: 0;
}

/* 移动端优化：底部弹出效果 */
@media (max-width: 639px) {
  .modal-enter-from > div {
    transform: translateY(100%);
  }

  .modal-leave-to > div {
    transform: translateY(100%);
  }
}
</style>
