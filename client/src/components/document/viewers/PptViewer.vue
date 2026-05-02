<template>
  <div class="ppt-viewer w-full h-full flex flex-col bg-white">
    <!-- 工具栏 -->
    <div class="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
      <span class="text-sm text-gray-600">PPT 演示文稿预览</span>
      <a
        :href="downloadUrl"
        :download="fileName"
        class="text-xs text-primary-600 hover:text-primary-700 font-medium cursor-pointer"
      >
        下载文件
      </a>
    </div>

    <!-- iframe 容器 -->
    <div class="flex-1 relative">
      <!-- 加载中 -->
      <div v-if="isLoading" class="absolute inset-0 flex items-center justify-center bg-white z-10">
        <LoadingSpinner text="正在加载演示文稿..." size="medium" />
      </div>

      <!-- Office Online Viewer iframe -->
      <iframe
        ref="viewerIframe"
        :src="officeViewerUrl"
        class="w-full h-full border-0"
        frameborder="0"
        @load="onIframeLoad"
        @error="onIframeError"
      ></iframe>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

const props = defineProps({
  url: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    default: 'presentation.pptx'
  },
  downloadUrl: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['loaded', 'error'])

const viewerIframe = ref(null)
const isLoading = ref(true)
const error = ref(null)

// 使用 Microsoft Office Online Viewer
// 文档：https://docs.microsoft.com/en-us/microsoft-365/viewer-office-docs
const officeViewerUrl = computed(() => {
  // URL 编码文件地址
  const encodedUrl = encodeURIComponent(props.url)
  
  // Office Online Viewer 地址 + 参数
  return `https://view.officeapps.op.com/op/embed.aspx?src=${encodedUrl}&wdStart=1&wdEmbedEIT=1`
})

// iframe 加载完成
const onIframeLoad = () => {
  console.log('[PptViewer] Iframe loaded')
  isLoading.value = false
  emit('loaded')
}

// iframe 加载错误
const onIframeError = () => {
  console.error('[PptViewer] Iframe error')
  error.value = new Error('演示文稿加载失败，可能是网络问题或文件格式不支持')
  emit('error', error.value)
}

// 取消加载
const cancelLoad = () => {
  isLoading.value = false
}

// 重新加载
const reload = () => {
  if (viewerIframe.value) {
    viewerIframe.value.src = officeViewerUrl.value
  }
}

onMounted(() => {
  // 设置超时检测（Office Online Viewer 可能加载很慢）
  setTimeout(() => {
    if (isLoading.value) {
      console.warn('[PptViewer] Loading timeout (15s)')
      // 不强制报错，可能只是网络慢
      isLoading.value = false
    }
  }, 15000)
})
</script>

<style scoped>
.ppt-viewer {
  min-height: 500px;
}

/* 确保填满容器 */
.ppt-viewer iframe {
  min-height: inherit;
}
</style>
