<template>
  <Teleport to="body">
    <Transition name="context-menu">
      <div
        v-if="visible"
        ref="menuRef"
        class="context-menu fixed z-[9999] min-w-[160px] bg-white rounded-xl shadow-2xl border border-gray-200 py-1.5 overflow-hidden"
        :style="menuStyle"
        @click.stop
        @contextmenu.prevent
      >
        <!-- 菜单项 -->
        <button
          v-for="(item, index) in items"
          :key="index"
          :class="[
            'w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 transition-colors cursor-pointer',
            item.danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-100',
            item.disabled ? 'opacity-50 cursor-not-allowed hover:bg-transparent' : ''
          ]"
          :disabled="item.disabled"
          @click="handleItemClick(item)"
        >
          <component :is="item.icon" :size="16" class="flex-shrink-0" />
          <span>{{ item.label }}</span>
        </button>

        <!-- 分隔线 -->
        <div v-if="showDivider" class="my-1.5 border-t border-gray-100"></div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { Download, Eye, RefreshCw } from 'lucide-vue-next'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  items: {
    type: Array,
    default: () => []
  },
  position: {
    type: Object,
    default: () => ({ x: 0, y: 0 })
  },
  showDivider: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:visible', 'select', 'close'])

const menuRef = ref(null)

// 计算菜单位置（确保不超出视口）
const menuStyle = computed(() => {
  const x = props.position.x
  const y = props.position.y
  
  // 默认位置
  let finalX = x
  let finalY = y

  return {
    left: `${finalX}px`,
    top: `${finalY}px`
  }
})

// 调整菜单位置以适应视口
const adjustPosition = () => {
  if (!menuRef.value) return

  const menu = menuRef.value
  const rect = menu.getBoundingClientRect()
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight

  let x = props.position.x
  let y = props.position.y

  // 如果右侧超出视口，向左调整
  if (x + rect.width > viewportWidth - 10) {
    x = viewportWidth - rect.width - 10
  }

  // 如果底部超出视口，向上调整
  if (y + rect.height > viewportHeight - 10) {
    y = viewportHeight - rect.height - 10
  }

  // 确保不超出左边界和上边界
  x = Math.max(10, x)
  y = Math.max(10, y)

  menu.style.left = `${x}px`
  menu.style.top = `${y}px`
}

// 处理菜单项点击
const handleItemClick = (item) => {
  if (item.disabled) return
  
  emit('select', item)
  emit('update:visible', false)
}

// 关闭菜单
const closeMenu = () => {
  emit('update:visible', false)
  emit('close')
}

// 监听可见性变化，调整位置
watch(() => props.visible, async (newVal) => {
  if (newVal) {
    await nextTick()
    adjustPosition()
  }
})

// 点击外部关闭菜单
const handleClickOutside = (event) => {
  if (props.visible && menuRef.value && !menuRef.value.contains(event.target)) {
    closeMenu()
  }
}

// 按 ESC 关闭菜单
const handleEscapeKey = (event) => {
  if (event.key === 'Escape' && props.visible) {
    closeMenu()
  }
}

// 滚动时关闭菜单
const handleScroll = () => {
  if (props.visible) {
    closeMenu()
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleEscapeKey)
  window.addEventListener('scroll', handleScroll, true)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleEscapeKey)
  window.removeEventListener('scroll', handleScroll, true)
})
</script>

<style scoped>
.context-menu {
  animation: contextMenuAppear 0.15s ease-out;
  backdrop-filter: blur(8px);
  background-color: rgba(255, 255, 255, 0.98);
}

@keyframes contextMenuAppear {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.context-menu-enter-active,
.context-menu-leave-active {
  transition: all 0.15s ease;
}

.context-menu-enter-from,
.context-menu-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>
