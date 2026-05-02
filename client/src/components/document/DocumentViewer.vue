<template>
  <div class="document-viewer w-full flex flex-col bg-white rounded-3xl overflow-hidden shadow-2xl" style="min-height: 500px; height: calc(100vh - 200px);">
    <!-- 工具栏 -->
    <div class="flex items-center justify-between px-4 md:px-6 py-3 bg-gray-50 border-b border-gray-200">
      <!-- 左侧：文件信息 -->
      <div class="flex items-center gap-3 min-w-0">
        <FileIcon :file-type="fileType" :size="24" class="flex-shrink-0" />
        <div class="min-w-0">
          <h3 class="text-sm md:text-base font-semibold text-gray-900 truncate">{{ fileName }}</h3>
          <p class="text-xs text-gray-500">{{ fileTypeLabel }} · {{ formatFileSize(fileSize) }}</p>
        </div>
      </div>

      <!-- 右侧：操作按钮 -->
      <div class="flex items-center gap-2 flex-shrink-0">
        <!-- 下载按钮（始终显示） -->
        <a
          :href="downloadUrl"
          :download="fileName"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 md:px-4 md:py-2 text-xs md:text-sm font-medium text-primary-600 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors cursor-pointer"
        >
          <Download :size="14" class="md:hidden" />
          <Download :size="16" class="hidden md:block" />
          <span class="hidden sm:inline">下载</span>
        </a>

        <!-- 全屏按钮（仅PC端） -->
        <button
          v-if="!isMobile"
          @click="toggleFullscreen"
          class="p-2 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
          title="全屏查看"
        >
          <Maximize2 :size="18" class="text-gray-600" />
        </button>
      </div>
    </div>

    <!-- 预览区域 -->
    <div ref="viewerContainer" class="relative flex-1 overflow-auto bg-gray-100" :class="{ 'fullscreen': isFullscreen }">
      <!-- 加载状态 -->
      <div v-if="isLoading" class="absolute inset-0 flex flex-col items-center justify-center bg-white z-10">
        <LoadingSpinner :text="loadingMessage" size="large" />
        <p v-if="loadProgress > 0 && loadProgress < 100" class="mt-4 text-sm text-gray-600">
          加载中... {{ loadProgress }}%
        </p>
        <button
          @click="cancelLoad"
          class="mt-4 px-4 py-2 text-sm text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
        >
          取消加载
        </button>
      </div>

      <!-- 错误状态 -->
      <div v-if="error && !isLoading" class="absolute inset-0 flex flex-col items-center justify-center bg-white z-10 p-6">
        <AlertCircle :size="48" class="text-red-400 mb-4" />
        <h3 class="text-lg font-semibold text-gray-900 mb-2">预览失败</h3>
        <p class="text-sm text-gray-600 mb-6 text-center max-w-md">{{ errorMessage }}</p>
        <div class="flex gap-3">
          <button
            @click="retryLoad"
            class="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors cursor-pointer"
          >
            重试
          </button>
          <a
            :href="downloadUrl"
            :download="fileName"
            class="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            下载文件
          </a>
        </div>
      </div>

      <!-- PDF 预览器 -->
      <PdfViewer
        v-if="fileType?.includes('pdf') && !error"
        ref="pdfViewer"
        :url="fileUrl"
        @loaded="onPreviewLoaded"
        @error="onPreviewError"
        @progress="onLoadProgress"
      />

      <!-- Word 文档预览器 -->
      <WordViewer
        v-else-if="isWordDocument && !error"
        ref="wordViewer"
        :url="fileUrl"
        @loaded="onPreviewLoaded"
        @error="onPreviewError"
        @progress="onLoadProgress"
      />

      <!-- Excel 表格预览器 -->
      <ExcelViewer
        v-else-if="isExcelDocument && !error"
        ref="excelViewer"
        :url="fileUrl"
        @loaded="onPreviewLoaded"
        @error="onPreviewError"
        @progress="onLoadProgress"
      />

      <!-- PPT 演示文稿预览器（仅PC端） -->
      <PptViewer
        v-else-if="isPptDocument && !isMobile && !error"
        ref="pptViewer"
        :url="fileUrl"
        :file-name="fileName"
        @loaded="onPreviewLoaded"
        @error="onPreviewError"
      />

      <!-- 移动端 PPT / 不支持的格式：提示下载 -->
      <div v-else-if="(isPptDocument && isMobile) || (!isSupportedFormat && !error)" class="absolute inset-0 flex flex-col items-center justify-center bg-white p-8">
        <FileIcon :file-type="fileType" :size="80" class="mb-6 opacity-30" />
        <h3 class="text-xl font-semibold text-gray-900 mb-2">无法在线预览</h3>
        <p class="text-sm text-gray-600 mb-6 text-center max-w-md">
          该文件类型暂不支持在线预览。请下载后使用对应的应用程序打开。
        </p>
        <a
          :href="downloadUrl"
          :download="fileName"
          class="inline-flex items-center gap-2 px-6 py-3 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors font-medium"
        >
          <Download :size="20" />
          下载文件
        </a>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { Download, Maximize2, AlertCircle } from 'lucide-vue-next'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import FileIcon from '@/components/file/FileIcon.vue'
import PdfViewer from './viewers/PdfViewer.vue'
import WordViewer from './viewers/WordViewer.vue'
import ExcelViewer from './viewers/ExcelViewer.vue'
import PptViewer from './viewers/PptViewer.vue'

const props = defineProps({
  fileUrl: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    default: 0
  },
  fileType: {
    type: String,
    required: true
  },
  downloadUrl: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['loaded', 'error'])

// 状态管理
const isLoading = ref(true)
const error = ref(null)
const loadProgress = ref(0)
const loadingMessage = ref('正在准备文档...')
const isFullscreen = ref(false)
const viewerContainer = ref(null)

// 子组件引用
const pdfViewer = ref(null)
const wordViewer = ref(null)
const excelViewer = ref(null)
const pptViewer = ref(null)

// 设备检测
const isMobile = computed(() => {
  if (typeof window === 'undefined') return false
  const userAgent = navigator.userAgent || ''
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)
})

// 文件类型判断
const isWordDocument = computed(() => {
  const result = ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(props.fileType)
  console.log('[DocumentViewer] isWordDocument:', result, 'fileType:', props.fileType)
  return result
})

const isExcelDocument = computed(() => {
  const result = ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'].includes(props.fileType)
  console.log('[DocumentViewer] isExcelDocument:', result)
  return result
})

const isPptDocument = computed(() => {
  const result = ['application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'].includes(props.fileType)
  console.log('[DocumentViewer] isPptDocument:', result)
  return result
})

// ✅ 修复：使用 includes 而不是严格等于
const isPdfDocument = computed(() => {
  const result = props.fileType?.includes('pdf')
  console.log('[DocumentViewer] isPdfDocument:', result, 'checking:', props.fileType)
  return result
})

const isSupportedFormat = computed(() => {
  const result = isPdfDocument.value || isWordDocument.value || isExcelDocument.value || isPptDocument.value
  console.log('[DocumentViewer] isSupportedFormat:', result, 'final fileType:', props.fileType)
  return result
})

const fileTypeLabel = computed(() => {
  const labels = {
    'application/pdf': 'PDF 文档',
    'application/msword': 'Word 文档',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word 文档',
    'application/vnd.ms-excel': 'Excel 表格',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel 表格',
    'application/vnd.ms-powerpoint': 'PPT 演示文稿',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPT 演示文稿'
  }
  return labels[props.fileType] || '未知格式'
})

const errorMessage = computed(() => {
  if (!error.value) return ''
  if (typeof error.value === 'string') return error.value
  return error.value.message || '预览过程中发生错误'
})

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 事件处理
const onPreviewLoaded = () => {
  isLoading.value = false
  emit('loaded')
}

const onPreviewError = (err) => {
  error.value = err
  isLoading.value = false
  emit('error', err)
}

const onLoadProgress = (progress) => {
  loadProgress.value = progress

  // 更新加载消息
  if (progress < 20) {
    loadingMessage.value = '正在下载文件...'
  } else if (progress < 60) {
    loadingMessage.value = '正在解析文档...'
  } else if (progress < 90) {
    loadingMessage.value = '正在渲染内容...'
  } else {
    loadingMessage.value = '即将完成...'
  }
}

const cancelLoad = () => {
  // 取消所有子组件的加载
  if (pdfViewer.value?.cancelLoad) pdfViewer.value.cancelLoad()
  if (wordViewer.value?.cancelLoad) wordViewer.value.cancelLoad()
  if (excelViewer.value?.cancelLoad) excelViewer.value.cancelLoad()

  isLoading.value = false
  error.value = new Error('用户取消了加载')
}

const retryLoad = () => {
  error.value = null
  isLoading.value = true
  loadProgress.value = 0

  // 重新触发子组件加载
  nextTick(() => {
    if (pdfViewer.value?.reload) pdfViewer.value.reload()
    if (wordViewer.value?.reload) wordViewer.value.reload()
    if (excelViewer.value?.reload) excelViewer.value.reload()
    if (pptViewer.value?.reload) pptViewer.value.reload()
  })
}

const toggleFullscreen = () => {
  if (!viewerContainer.value) return

  if (!document.fullscreenElement) {
    viewerContainer.value.requestFullscreen().then(() => {
      isFullscreen.value = true
    }).catch(err => {
      console.warn('Fullscreen not supported:', err)
    })
  } else {
    document.exitFullscreen().then(() => {
      isFullscreen.value = false
    })
  }
}

// 监听全屏变化
const handleFullscreenChange = () => {
  isFullscreen.value = !!document.fullscreenElement
}

onMounted(() => {
  document.addEventListener('fullscreenchange', handleFullscreenChange)
})

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
})
</script>

<style scoped>
.document-viewer {
  max-height: calc(100vh - 120px);
}

.document-viewer .fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
  max-height: none;
}

/* 自定义滚动条 */
.document-viewer ::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.document-viewer ::-webkit-scrollbar-track {
  background: #f1f5f9;
  border-radius: 4px;
}

.document-viewer ::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

.document-viewer ::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}
</style>
