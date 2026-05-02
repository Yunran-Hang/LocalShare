<template>
  <div class="space-y-4 md:space-y-6 animate-fade-in pb-20 md:pb-8" @contextmenu.prevent="handleBlankContextMenu">
    <!-- 设备信息卡片 -->
    <DeviceInfoCard />

    <!-- 操作栏 -->
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div class="flex items-center gap-3 flex-1 min-w-0">
        <div class="flex-1 min-w-0">
          <h2 class="text-xl md:text-2xl font-heading font-bold text-primary-900">共享文件</h2>
          <p class="text-xs md:text-sm text-primary-500 mt-1">浏览局域网内所有共享的文件和资源</p>
        </div>

        <!-- 手动刷新按钮 -->
        <button
          @click="handleManualRefresh"
          :disabled="isRefreshing || fileStore.isLoading"
          class="flex-shrink-0 w-10 h-10 md:w-11 md:h-11 rounded-xl bg-white border-2 border-primary-200 hover:border-primary-400 hover:bg-primary-50 flex items-center justify-center transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 touch-target"
          title="刷新文件列表"
        >
          <RefreshCw
            :size="18"
            class="text-primary-600"
            :class="{ 'animate-spin': isRefreshing,'md:hidden': true, 'hidden': false }"
          />
          <RefreshCw
            :size="20"
            class="hidden md:block text-primary-600"
            :class="{ 'animate-spin': isRefreshing }"
          />
        </button>
      </div>

      <!-- 搜索框 -->
      <div class="relative w-full sm:w-auto">
        <Search :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-primary-400 pointer-events-none" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索文件..."
          class="input pl-9 w-full sm:w-56 h-10 md:h-10 text-sm"
        />
      </div>
    </div>

    <!-- 加载状态 -->
    <LoadingSpinner v-if="fileStore.isLoading" text="正在加载文件列表..." />

    <!-- 文件网格 -->
    <div v-else-if="fileStore.files.length > 0"
         class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
      <FileCard
        v-for="file in filteredFiles"
        :key="file.fileId"
        :file="file"
        @click="handleFileClick(file)"
        @contextmenu="handleFileContextMenu($event, file)"
      />
    </div>

    <!-- 空状态（无文件时） -->
    <div v-else-if="!searchQuery.trim()" class="text-center py-16 md:py-20">
      <div class="w-16 h-16 md:w-20 md:h-20 mx-auto mb-5 rounded-full bg-primary-100 flex items-center justify-center">
        <FolderOpen :size="28" :class="{ 'md:block': true, 'hidden': false }" class="md:hidden text-primary-400" />
        <FolderOpen :size="32" class="hidden md:block text-primary-400" />
      </div>
      <h3 class="text-lg md:text-xl font-heading font-semibold text-primary-700 mb-2">暂无共享文件</h3>
      <p class="text-sm md:text-base text-primary-500 mb-6 px-4">成为第一个分享内容的人吧！</p>
      <button @click="showUploader = true" class="btn btn-accent inline-flex items-center gap-2 touch-target mx-auto">
        <Upload :size="18" />
        上传文件
      </button>
    </div>

    <!-- 搜索无结果 -->
    <div v-else class="text-center py-16 md:py-20">
      <div class="w-16 h-16 md:w-20 md:h-20 mx-auto mb-5 rounded-full bg-gray-100 flex items-center justify-center">
        <Search :size="28" class="md:hidden text-gray-400" />
        <Search :size="32" class="hidden md:block text-gray-400" />
      </div>
      <h3 class="text-lg md:text-xl font-heading font-semibold text-gray-700 mb-2">未找到相关文件</h3>
      <p class="text-sm md:text-base text-gray-500 mb-6 px-4">尝试使用其他关键词搜索</p>
      <button @click="searchQuery = ''" class="btn btn-outline inline-flex items-center gap-2 touch-target mx-auto">
        清除搜索
      </button>
    </div>

    <!-- 分页 -->
    <div v-if="fileStore.pagination.totalPages > 1 && !searchQuery.trim()" class="flex justify-center items-center gap-2 pt-6">
      <button
        @click="prevPage"
        :disabled="fileStore.pagination.page === 1"
        class="btn btn-outline px-4 py-2 disabled:opacity-50 cursor-pointer touch-target"
      >
        <ChevronLeft :size="16" />
      </button>
      <span class="px-4 py-2 text-sm text-primary-600 font-medium">
        {{ fileStore.pagination.page }} / {{ fileStore.pagination.totalPages }}
      </span>
      <button
        @click="nextPage"
        :disabled="fileStore.pagination.page === fileStore.pagination.totalPages"
        class="btn btn-outline px-4 py-2 disabled:opacity-50 cursor-pointer touch-target"
      >
        <ChevronRight :size="16" />
      </button>
    </div>

    <!-- FAB 上传按钮（桌面端） -->
    <button
      v-if="!isMobile"
      @click="showUploader = true"
      class="fab hidden md:flex items-center justify-center cursor-pointer"
      title="上传文件"
    >
      <Plus :size="24" />
    </button>

    <!-- 上传组件 -->
    <FileUploader
      v-if="showUploader"
      @close="showUploader = false"
      @success="handleUploadSuccess"
    />

    <!-- 自定义右键菜单 -->
    <ContextMenu
      v-model:visible="contextMenuVisible"
      :items="contextMenuItems"
      :position="contextMenuPosition"
      @select="handleContextMenuSelect"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { Search, Upload, Plus, FolderOpen, ChevronLeft, ChevronRight, RefreshCw, Download, Eye } from 'lucide-vue-next'
import DeviceInfoCard from '@/components/device/DeviceInfoCard.vue'
import FileCard from '@/components/file/FileCard.vue'
import FileUploader from '@/components/file/FileUploader.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import ContextMenu from '@/components/common/ContextMenu.vue'
import { useFileStore } from '@/stores/fileStore'
import fileApi from '@/api/fileApi'
import { isSupportedDocumentType } from '@/composables/useDocumentPreview'

const router = useRouter()
const fileStore = useFileStore()

// 移动端检测
const isMobile = ref(window.innerWidth < 768)

// 监听窗口大小变化
const updateIsMobile = () => {
  isMobile.value = window.innerWidth < 768
}

onMounted(() => {
  window.addEventListener('resize', updateIsMobile)
  loadFiles()
})

onUnmounted(() => {
  window.removeEventListener('resize', updateIsMobile)
})

const searchQuery = ref('')
const showUploader = ref(false)
const isRefreshing = ref(false)  // 刷新按钮加载状态

// 右键菜单状态
const contextMenuVisible = ref(false)
const contextMenuPosition = ref({ x: 0, y: 0 })
const contextMenuItems = ref([])
const selectedFile = ref(null)  // 当前右键选中的文件

// 手动刷新处理
const handleManualRefresh = async () => {
  if (isRefreshing.value || fileStore.isLoading) {
    return  // 防止重复点击
  }

  console.log('[HomeView] Manual refresh triggered')
  isRefreshing.value = true

  try {
    // 强制重新获取文件列表（忽略缓存）
    await fileStore.fetchFiles({ forceRefresh: true })
    console.log('[HomeView] Manual refresh completed ✓')
  } catch (error) {
    console.error('[HomeView] Manual refresh failed:', error)
    // 可以在这里添加错误提示
  } finally {
    // 延迟重置状态，让用户看到完整的旋转动画
    setTimeout(() => {
      isRefreshing.value = false
    }, 500)
  }
}

// 过滤文件（本地实时过滤）
const filteredFiles = computed(() => {
  if (!searchQuery.value.trim()) {
    return fileStore.files
  }

  const query = searchQuery.value.toLowerCase().trim()
  return fileStore.files.filter(file => {
    const nameMatch = file.originalName?.toLowerCase().includes(query)
    const uploaderMatch = file.uploader?.toLowerCase().includes(query)
    const typeMatch = file.type?.toLowerCase().includes(query)
    return nameMatch || uploaderMatch || typeMatch
  })
})

// 加载文件列表
const loadFiles = () => {
  fileStore.fetchFiles()
}

// 分页控制
const prevPage = () => {
  if (fileStore.pagination.page > 1) {
    fileStore.pagination.page--
    loadFiles()
  }
}

const nextPage = () => {
  if (fileStore.pagination.page < fileStore.pagination.totalPages) {
    fileStore.pagination.page++
    loadFiles()
  }
}

// 处理文件点击
const handleFileClick = (file) => {
  if (canPreview(file.type)) {
    // 支持预览的文件：跳转到预览页面
    router.push({ name: 'player', params: { id: file.fileId } })
  } else {
    // 不支持预览的文件：直接下载
    handleDownload(file)
  }
}

// 判断是否可以在线预览
const canPreview = (mimeType) => {
  if (!mimeType) return false

  // 视频文件可以预览
  if (mimeType.startsWith('video/')) return true

  // 文档文件可以预览（PDF、Word、Excel、PPT）
  if (isSupportedDocumentType(mimeType)) return true

  return false
}

// 判断是否为视频文件
const isVideoFile = (mimeType) => {
  return mimeType?.startsWith('video/')
}

// 处理下载
const handleDownload = (file) => {
  window.open(fileApi.getDownloadUrl(file.fileId), '_blank')
}

// 处理文件右键菜单
const handleFileContextMenu = (event, file) => {
  event.preventDefault()
  event.stopPropagation()

  selectedFile.value = file
  contextMenuPosition.value = {
    x: event.clientX,
    y: event.clientY
  }

  // 根据文件类型生成菜单项
  const items = [
    {
      label: '下载',
      icon: Download,
      action: 'download',
      danger: false,
      disabled: false
    }
  ]

  // 如果支持预览，添加预览选项
  if (canPreview(file.type)) {
    items.unshift({
      label: '预览',
      icon: Eye,
      action: 'preview',
      danger: false,
      disabled: false
    })
  }

  contextMenuItems.value = items
  contextMenuVisible.value = true
}

// 处理空白区域右键菜单
const handleBlankContextMenu = (event) => {
  event.preventDefault()
  event.stopPropagation()

  selectedFile.value = null
  contextMenuPosition.value = {
    x: event.clientX,
    y: event.clientY
  }

  // 空白区域只显示刷新选项
  contextMenuItems.value = [
    {
      label: '刷新',
      icon: RefreshCw,
      action: 'refresh',
      danger: false,
      disabled: false
    }
  ]

  contextMenuVisible.value = true
}

// 处理右键菜单选择
const handleContextMenuSelect = (item) => {
  if (!item.action) return

  switch (item.action) {
    case 'preview':
      if (selectedFile.value) {
        router.push({ name: 'player', params: { id: selectedFile.value.fileId } })
      }
      break

    case 'download':
      if (selectedFile.value) {
        handleDownload(selectedFile.value)
      }
      break

    case 'refresh':
      handleManualRefresh()
      break

    default:
      console.warn('[HomeView] Unknown context menu action:', item.action)
  }
}

// 上传成功回调
const handleUploadSuccess = () => {
  showUploader.value = false
  loadFiles()
}
</script>
