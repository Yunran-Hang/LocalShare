<template>
  <div 
    class="rounded-2xl transition-all duration-300"
    :class="compact ? 'bg-gradient-to-r from-primary-50 to-accent-50 px-4 py-2 shadow-sm' : 'card bg-gradient-to-br from-primary-50 via-white to-accent-50'"
  >
    <div class="flex items-center gap-3">
      <!-- 设备图标 -->
      <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-md flex-shrink-0">
        <Monitor :size="20" class="text-white" />
      </div>

      <!-- 设备信息 -->
      <div :class="{ 'flex-1': !compact }">
        <!-- 昵称（可编辑） -->
        <div v-if="!compact" class="flex items-center gap-2 mb-1">
          <h3 class="font-heading font-bold text-lg text-primary-900 truncate max-w-[200px]">
            {{ deviceStore.nickname || '未设置昵称' }}
          </h3>
          <button 
            @click="showNicknameEditor = true"
            class="p-1 rounded-lg hover:bg-primary-100 transition-colors cursor-pointer"
            title="修改昵称"
          >
            <Pencil :size="14" class="text-primary-500" />
          </button>
        </div>

        <!-- 设备ID -->
        <div class="flex items-center gap-2">
          <span :class="compact ? 'text-xs' : 'text-sm'" class="font-mono text-primary-600 select-all">
            {{ deviceStore.deviceId || '生成中...' }}
          </span>
          <button 
            @click="copyDeviceId"
            class="p-1 rounded hover:bg-primary-200/50 transition-colors cursor-pointer"
            title="复制设备ID"
          >
            <Copy :size="compact ? 12 : 14" class="text-primary-400 hover:text-primary-600" />
          </button>
        </div>

        <!-- 统计信息（非紧凑模式） -->
        <div v-if="!compact && deviceStore.fileCount !== undefined" class="mt-2 flex gap-3 text-xs text-primary-500">
          <span>已上传 {{ deviceStore.fileCount }} 个文件</span>
        </div>
      </div>
    </div>

    <!-- 昵称编辑弹窗 -->
    <Modal 
      v-if="showNicknameEditor" 
      title="修改昵称"
      @close="showNicknameEditor = false"
    >
      <form @submit.prevent="updateNickname" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-primary-700 mb-2">新昵称</label>
          <input
            v-model="newNickname"
            type="text"
            class="input"
            placeholder="请输入 2-20 个字符的昵称"
            maxlength="20"
            autofocus
            ref="nicknameInput"
          />
          <p class="text-xs text-primary-400 mt-2">{{ newNickname.length }}/20</p>
        </div>
        
        <div class="flex gap-3 pt-4">
          <button type="button" @click="showNicknameEditor = false" class="btn btn-outline flex-1">
            取消
          </button>
          <button type="submit" class="btn btn-primary flex-1" :disabled="!isValidNickname">
            确认修改
          </button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { Monitor, Pencil, Copy } from 'lucide-vue-next'
import { useDeviceStore } from '@/stores/deviceStore'
import Modal from '@/components/common/Modal.vue'

const props = defineProps({
  compact: {
    type: Boolean,
    default: false
  }
})

const deviceStore = useDeviceStore()
const showNicknameEditor = ref(false)
const newNickname = ref('')
const nicknameInput = ref(null)

const isValidNickname = computed(() => {
  const name = newNickname.value.trim()
  return name.length >= 2 && name.length <= 20
})

const copyDeviceId = async () => {
  if (deviceStore.deviceId) {
    try {
      await navigator.clipboard.writeText(deviceStore.deviceId)
      showToast('success', '复制成功', '设备ID已复制到剪贴板')
    } catch (err) {
      console.error('复制失败:', err)
    }
  }
}

const updateNickname = async () => {
  if (!isValidNickname.value) return
  
  try {
    await deviceStore.updateNickname(newNickname.value.trim())
    showNicknameEditor.value = false
    showToast('success', '修改成功', '昵称已更新')
  } catch (error) {
    showToast('error', '修改失败', error.message)
  }
}

// 简单的 toast 提示函数（后续会集成全局 Toast 组件）
const showToast = (type, title, message) => {
  console.log(`[${type}] ${title}: ${message}`)
}

// 打开编辑器时自动聚焦输入框
const openEditor = async () => {
  showNicknameEditor.value = true
  newNickname.value = deviceStore.nickname || ''
  await nextTick()
  nicknameInput.value?.focus()
}
</script>
