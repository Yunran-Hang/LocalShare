<template>
  <div class="space-y-6 animate-fade-in">
    <!-- 页面标题 -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-heading font-bold text-primary-900">我的分享</h2>
        <p class="text-sm text-primary-500 mt-1">管理你上传的所有文件</p>
      </div>
      <button @click="showUploader = true" class="btn btn-primary inline-flex items-center gap-2">
        <Upload :size="18" />
        上传新文件
      </button>
    </div>

    <!-- 统计信息 -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="card bg-gradient-to-br from-primary-50 to-white border-l-4 border-primary-500">
        <p class="text-sm text-primary-600 font-medium">总文件数</p>
        <p class="text-3xl font-heading font-bold text-primary-900 mt-1">{{ fileStore.myFiles.length }}</p>
      </div>
      <div class="card bg-gradient-to-br from-accent-50 to-white border-l-4 border-accent-500">
        <p class="text-sm text-accent-600 font-medium">总大小</p>
        <p class="text-3xl font-heading font-bold text-primary-900 mt-1">{{ formatFileSize(totalSize) }}</p>
      </div>
      <div class="card bg-gradient-to-br from-blue-50 to-white border-l-4 border-blue-500">
        <p class="text-sm text-blue-600 font-medium">分享中</p>
        <p class="text-3xl font-heading font-bold text-primary-900 mt-1">{{ sharedCount }}</p>
      </div>
      <div class="card bg-gradient-to-br from-orange-50 to-white border-l-4 border-orange-500">
        <p class="text-sm text-orange-600 font-medium">总下载次数</p>
        <p class="text-3xl font-heading font-bold text-primary-900 mt-1">{{ totalDownloads }}</p>
      </div>
    </div>

    <!-- 加载状态 -->
    <LoadingSpinner v-if="fileStore.isLoading" text="正在加载..." />

    <!-- 文件列表 -->
    <div v-else-if="fileStore.myFiles.length > 0" class="space-y-4">
      <!-- 列表头（桌面端） -->
      <div class="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-primary-100 rounded-xl text-sm font-semibold text-primary-700">
        <div class="col-span-5">文件信息</div>
        <div class="col-span-2">大小</div>
        <div class="col-span-2">上传时间</div>
        <div class="col-span-1">状态</div>
        <div class="col-span-2 text-right">操作</div>
      </div>

      <!-- 文件项 -->
      <div 
        v-for="file in fileStore.myFiles" 
        :key="file.fileId"
        class="card hover:shadow-card transition-all duration-300"
      >
        <div class="md:grid md:grid-cols-12 md:gap-4 md:items-center space-y-3 md:space-y-0">
          <!-- 文件信息 -->
          <div class="col-span-5 flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
              <FileIcon :type="file.type" size={24} />
            </div>
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-primary-900 truncate">{{ file.originalName }}</p>
              <p class="text-xs text-primary-500 mt-0.5 md:hidden">{{ formatFileSize(file.size) }} · {{ formatDate(file.uploadedAt) }}</p>
            </div>
          </div>

          <!-- 大小 -->
          <div class="hidden md:block col-span-2 text-sm text-primary-600">
            {{ formatFileSize(file.size) }}
          </div>

          <!-- 上传时间 -->
          <div class="hidden md:block col-span-2 text-sm text-primary-500">
            {{ formatDate(file.uploadedAt) }}
          </div>

          <!-- 状态 -->
          <div class="col-span-1">
            <span 
              class="badge"
              :class="file.isShared ? 'badge-accent' : 'badge-primary'"
            >
              {{ file.isShared ? '分享中' : '已取消' }}
            </span>
          </div>

          <!-- 操作按钮 -->
          <div class="col-span-2 flex items-center justify-end gap-2">
            <button
              v-if="file.isShared"
              @click="handleCopyLink(file)"
              class="p-1.5 rounded-lg hover:bg-primary-100 transition-colors cursor-pointer"
              title="复制链接"
            >
              <Link2 :size="14" class="text-primary-500" />
            </button>

            <button
              v-if="file.isShared"
              @click="handleCancelShare(file)"
              class="px-3 py-1.5 rounded-lg text-xs font-medium bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-colors cursor-pointer"
            >
              取消分享
            </button>

            <button
              @click="handleDelete(file)"
              class="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 transition-colors cursor-pointer"
            >
              删除
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="text-center py-20">
      <div class="w-20 h-20 mx-auto mb-6 rounded-full bg-primary-100 flex items-center justify-center">
        <CloudOff :size="32" class="text-primary-400" />
      </div>
      <h3 class="text-xl font-heading font-semibold text-primary-700 mb-2">还没有上传文件</h3>
      <p class="text-primary-500 mb-6">开始分享你的第一个文件吧！</p>
      <button @click="showUploader = true" class="btn btn-accent inline-flex items-center gap-2">
        <Upload :size="18" />
        立即上传
      </button>
    </div>

    <!-- 上传组件 -->
    <FileUploader 
      v-if="showUploader" 
      @close="showUploader = false"
      @success="handleUploadSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Upload, CloudOff, Link2 } from 'lucide-vue-next'
import FileCard from '@/components/file/FileCard.vue'
import FileUploader from '@/components/file/FileUploader.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import FileIcon from '@/components/file/FileIcon.vue'
import Modal from '@/utils/modal.js'
import { useFileStore } from '@/stores/fileStore'

const fileStore = useFileStore()
const showUploader = ref(false)

// 计算属性：统计数据
const totalSize = computed(() => {
  return fileStore.myFiles.reduce((sum, file) => sum + (file.size || 0), 0)
})

const sharedCount = computed(() => {
  return fileStore.myFiles.filter(f => f.isShared).length
})

const totalDownloads = computed(() => {
  return fileStore.myFiles.reduce((sum, file) => sum + (file.shareCount || 0), 0)
})

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date
  
  // 小于1小时
  if (diff < 3600000) {
    return `${Math.floor(diff / 60000)} 分钟前`
  }
  // 小于24小时
  if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)} 小时前`
  }
  // 显示日期
  return date.toLocaleDateString('zh-CN')
}

// 复制链接
const handleCopyLink = async (file) => {
  try {
    const link = `${window.location.origin}/player/${file.fileId}`
    await navigator.clipboard.writeText(link)
    showToast('success', '复制成功', '分享链接已复制到剪贴板')
  } catch (error) {
    console.error('复制失败:', error)
  }
}

// 取消分享
const handleCancelShare = async (file) => {
  Modal.confirm({
    title: '确认取消分享',
    content: `确定要取消「${file.originalName}」的分享吗？其他用户将无法访问此文件。`,
    onConfirm: async () => {
      try {
        await fileStore.cancelShare(file.fileId)
        showToast('success', '操作成功', '已取消分享')
      } catch (error) {
        showToast('error', '操作失败', error.message)
      }
    }
  })
}

// 删除文件
const handleDelete = async (file) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除「${file.originalName}」吗？此操作不可恢复！`,
    type: 'danger',
    onConfirm: async () => {
      try {
        await fileStore.deleteFile(file.fileId)
        showToast('success', '删除成功', '文件已被删除')
      } catch (error) {
        showToast('error', '删除失败', error.message)
      }
    }
  })
}

// 上传成功回调
const handleUploadSuccess = () => {
  showUploader.value = false
  loadMyFiles()
}

// 加载我的文件
const loadMyFiles = () => {
  fileStore.fetchMyFiles()
}

// 简单提示函数
const showToast = (type, title, message) => {
  console.log(`[${type}] ${title}: ${message}`)
}

onMounted(() => {
  loadMyFiles()
})
</script>
