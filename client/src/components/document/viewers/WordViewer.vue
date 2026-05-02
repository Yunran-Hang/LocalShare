<template>
  <div class="word-viewer w-full h-full flex flex-col bg-white">
    <!-- 工具栏 -->
    <div class="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
      <span class="text-sm text-gray-600">Word 文档预览</span>
      <button
        @click="downloadAsHtml"
        class="text-xs text-primary-600 hover:text-primary-700 font-medium cursor-pointer"
      >
        导出 HTML
      </button>
    </div>

    <!-- 内容渲染区域 -->
    <div ref="contentContainer" class="flex-1 overflow-auto p-4 md:p-8">
      <!-- 加载中 -->
      <div v-if="isLoading" class="flex items-center justify-center h-full">
        <LoadingSpinner text="正在解析 Word 文档..." size="medium" />
      </div>

      <!-- 渲染内容 -->
      <div
        v-else-if="htmlContent"
        v-html="htmlContent"
        class="word-content prose max-w-none"
      ></div>

      <!-- 错误状态 -->
      <div v-else-if="error" class="flex items-center justify-center h-full">
        <div class="text-center">
          <AlertCircle :size="48" class="text-red-400 mx-auto mb-3" />
          <p class="text-red-600">{{ errorMessage }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted,computed } from 'vue'
import { AlertCircle } from 'lucide-vue-next'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

const props = defineProps({
  url: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['loaded', 'error', 'progress'])

const contentContainer = ref(null)
const htmlContent = ref('')
const isLoading = ref(true)
const error = ref(null)
let mammothLib = null

// 加载 Mammoth.js（懒加载）
const loadMammothLibrary = async () => {
  if (mammothLib) return mammothLib

  try {
    emit('progress', 10)
    
    // 动态导入 mammoth（使用正确的路径）
    const mammoth = await import('mammoth/mammoth.browser.js')
    mammothLib = mammoth.default || mammoth
    
    emit('progress', 20)
    return mammothLib
  } catch (err) {
    console.error('[WordViewer] Failed to load mammoth:', err)
    throw new Error('Word 预览库加载失败')
  }
}

// 转换 Word 文档为 HTML
const convertToHtml = async () => {
  try {
    isLoading.value = true
    
    // 1. 加载库
    const mammoth = await loadMammothLibrary()
    
    emit('progress', 30)
    
    // 2. 下载文件
    console.log('[WordViewer] Fetching file from:', props.url)
    const response = await fetch(props.url)
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    
    const contentType = response.headers.get('content-type')
    console.log('[WordViewer] Response content-type:', contentType)
    
    const arrayBuffer = await response.arrayBuffer()
    console.log('[WordViewer] File size:', arrayBuffer.byteLength, 'bytes')
    
    // 3. 验证文件格式（DOCX 文件应该是 ZIP 格式）
    if (arrayBuffer.byteLength < 4) {
      throw new Error('文件太小，可能是空文件或损坏的文件')
    }
    
    // 检查 ZIP 文件头 (PK\x03\x04)
    const header = new Uint8Array(arrayBuffer, 0, 4)
    const isZipFile = header[0] === 0x50 && header[1] === 0x4B && header[2] === 0x03 && header[3] === 0x04
    
    if (!isZipFile) {
      console.error('[WordViewer] Invalid file format: not a valid DOCX/ZIP file')
      throw new Error('文件格式不正确。请确保上传的是有效的 Word 文档 (.docx 格式)。如果使用的是旧版 .doc 格式，请先转换为 .docx 格式。')
    }
    
    emit('progress', 60)
    
    // 4. 转换为 HTML
    console.log('[WordViewer] Converting to HTML...')
    const result = await mammoth.convertToHtml({ arrayBuffer })
    
    emit('progress', 90)
    
    // 5. 处理转换结果
    if (result.messages && result.messages.length > 0) {
      console.warn('[WordViewer] Conversion warnings:', result.messages)
    }
    
    // 6. 包装 HTML（添加样式）
    htmlContent.value = wrapWithStyles(result.value)
    
    emit('progress', 100)
    emit('loaded')
    isLoading.value = false
    
  } catch (err) {
    console.error('[WordViewer] Convert error:', err)
    
    // 提供更友好的错误信息
    let userMessage = err.message
    if (err.message.includes('end of central directory') || err.message.includes('zip')) {
      userMessage = '文件格式错误。该文件可能不是有效的 Word 文档 (.docx)，或者文件已损坏。请尝试重新上传。'
    } else if (err.message.includes('Failed to fetch') || err.message.includes('HTTP')) {
      userMessage = '文件下载失败。请检查网络连接或刷新页面重试。'
    }
    
    error.value = new Error(userMessage)
    emit('error', error.value)
    isLoading.value = false
  }
}

// 为生成的 HTML 添加样式
const wrapWithStyles = (rawHtml) => {
  return `
    <style>
      .word-content {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        line-height: 1.6;
        color: #1f2937;
      }
      
      /* 标题样式 */
      .word-content h1 { font-size: 2em; font-weight: 700; margin: 0.67em 0; color: #111827; }
      .word-content h2 { font-size: 1.5em; font-weight: 600; margin: 0.83em 0; color: #1f2937; }
      .word-content h3 { font-size: 1.17em; font-weight: 600; margin: 1em 0; color: #374151; }
      
      /* 段落 */
      .word-content p { margin: 1em 0; text-align: justify; }
      
      /* 列表 */
      .word-content ul, .word-content ol { margin: 1em 0; padding-left: 2em; }
      .word-content li { margin: 0.5em 0; }
      
      /* 表格 */
      .word-content table {
        width: 100%;
        border-collapse: collapse;
        margin: 1em 0;
        font-size: 0.9em;
      }
      .word-content th, .word-content td {
        border: 1px solid #d1d5db;
        padding: 0.75rem;
        text-align: left;
      }
      .word-content th {
        background-color: #f9fafb;
        font-weight: 600;
      }
      
      /* 图片 */
      .word-content img {
        max-width: 100%;
        height: auto;
        display: block;
        margin: 1em auto;
        border-radius: 4px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      }
      
      /* 移动端优化 */
      @media (max-width: 640px) {
        .word-content { font-size: 14px; padding: 0.5rem; }
        .word-content table { font-size: 12px; overflow-x: auto; display: block; }
        .word-content th, .word-content td { padding: 0.5rem; min-width: 100px; }
      }
    </style>
    ${rawHtml}
  `
}

// 错误信息格式化
const errorMessage = computed(() => {
  if (!error.value) return ''
  return typeof error.value === 'string' ? error.value : error.value.message || '文档解析失败'
})

// 导出为 HTML 文件下载
const downloadAsHtml = () => {
  if (!htmlContent.value) return
  
  const blob = new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${props.fileName || 'document'}</title></head><body>${htmlContent.value}</body></html>`], 
    { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  
  const a = document.createElement('a')
  a.href = url
  a.download = `${props.fileName || 'document'}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// 取消加载
const cancelLoad = () => {
  isLoading.value = false
}

// 重新加载
const reload = () => {
  error.value = null
  htmlContent.value = ''
  convertToHtml()
}

onMounted(() => {
  convertToHtml()
})
</script>

<style scoped>
.word-viewer {
  min-height: 400px;
}
</style>
