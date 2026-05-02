<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" @click.self="handleClose">
      <div class="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden animate-scale-in">
        <!-- 头部 -->
        <div class="flex items-center justify-between p-6 border-b border-primary-100 bg-gradient-to-r from-primary-50 to-accent-50">
          <div>
            <h2 class="text-2xl font-heading font-bold text-primary-900">上传文件</h2>
            <p class="text-sm text-primary-500 mt-1">支持视频、文档、图片及压缩包，单个文件最大 2GB</p>
          </div>
          <button
            @click="handleClose"
            class="p-2 rounded-xl hover:bg-white/80 transition-colors cursor-pointer"
          >
            <X :size="20" class="text-primary-600" />
          </button>
        </div>

        <!-- 内容区域 -->
        <div class="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          <!-- 上传区域 -->
          <div 
            v-if="!isUploading"
            @drop.prevent="handleDrop"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @click="triggerFileInput"
            class="relative border-3 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer"
            :class="isDragging ? 'border-accent-500 bg-accent-50 scale-[1.02]' : 'border-primary-300 hover:border-primary-400 hover:bg-primary-50'"
          >
            <input
              ref="fileInput"
              type="file"
              multiple
              :accept="acceptedTypes"
              @change="handleFileSelect"
              class="hidden"
            />
            
            <div class="space-y-4">
              <!-- 图标 -->
              <div class="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-primary-100 to-accent-100 flex items-center justify-center">
                <Upload
                  :size="32"
                  class="text-primary-600 transition-transform duration-300"
                  :class="{ 'scale-110 -translate-y-1': isDragging }"
                />
              </div>

              <!-- 文字提示 -->
              <div>
                <p class="text-lg font-semibold text-primary-900">
                  {{ isDragging ? '松开以上传文件' : '拖拽文件到此处' }}
                </p>
                <p class="text-sm text-primary-500 mt-2">
                  或 <span class="font-medium text-accent-600 underline">点击选择文件</span>
                </p>
              </div>

              <!-- 支持格式 -->
              <div class="flex flex-wrap justify-center gap-2 text-xs text-primary-400">
                <span class="px-2 py-1 rounded-md bg-primary-100">视频 (MP4, WebM, AVI)</span>
                <span class="px-2 py-1 rounded-md bg-primary-100">文档 (PDF, DOC, XLS)</span>
                <span class="px-2 py-1 rounded-md bg-primary-100">图片 (JPG, PNG)</span>
                <span class="px-2 py-1 rounded-md bg-primary-100">最大 2GB</span>
              </div>
            </div>
          </div>

          <!-- 文件队列 -->
          <div v-if="files.length > 0 || uploadQueue.length > 0" class="space-y-4">
            <h3 class="text-lg font-heading font-semibold text-primary-800">待上传文件 ({{ files.length + uploadQueue.length }})</h3>
            
            <!-- 待上传文件列表 -->
            <div v-for="(file, index) in files" :key="'pending-' + index" class="card bg-gradient-to-r from-gray-50 to-white">
              <div class="flex items-center gap-4">
                <div class="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <FileIcon :type="file.type" :size="20" />
                </div>
                <div class="flex-1 min-w-0">
                  <p class="font-medium text-primary-900 truncate">{{ file.name }}</p>
                  <p class="text-sm text-primary-500">{{ formatFileSize(file.size) }}</p>
                </div>
                <button
                  @click="removeFile(index)"
                  class="p-1.5 rounded-lg hover:bg-red-100 text-red-500 transition-colors cursor-pointer"
                  title="移除文件"
                >
                  <X :size="14" />
                </button>
              </div>
            </div>

            <!-- 正在上传的文件 -->
            <div v-for="(upload, index) in uploadQueue" :key="'upload-' + upload.uploadId" class="card space-y-3">
              <div class="flex items-center gap-4">
                <div class="w-10 h-10 rounded-xl bg-accent-100 flex items-center justify-center flex-shrink-0 relative">
                  <FileIcon :type="upload.file.type" :size="20" />
                  <!-- 旋转动画 -->
                  <div v-if="upload.status === 'uploading'" class="absolute inset-0 rounded-xl border-2 border-transparent border-t-accent-500 animate-spin"></div>
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between mb-1">
                    <p class="font-medium text-primary-900 truncate">{{ upload.file.name }}</p>
                    <span class="text-xs font-medium px-2 py-1 rounded-full" :class="getStatusClass(upload.status)">
                      {{ getStatusText(upload.status) }}
                    </span>
                  </div>
                  
                  <!-- 进度条 -->
                  <ProgressBar 
                    :progress="upload.progress" 
                    :speed="upload.speed"
                    :remaining="upload.remaining"
                  />
                </div>
                
                <button
                  v-if="upload.status === 'uploading'"
                  @click="pauseUpload(index)"
                  class="p-1.5 rounded-lg hover:bg-yellow-100 text-yellow-600 transition-colors cursor-pointer"
                  title="暂停"
                >
                  <Pause :size="14" />
                </button>

                <button
                  v-if="upload.status === 'paused'"
                  @click="resumeUpload(index)"
                  class="p-1.5 rounded-lg hover:bg-accent-100 text-accent-600 transition-colors cursor-pointer"
                  title="继续"
                >
                  <Play :size="14" />
                </button>

                <button
                  v-if="upload.status !== 'completed'"
                  @click="cancelUpload(index)"
                  class="p-1.5 rounded-lg hover:bg-red-100 text-red-500 transition-colors cursor-pointer"
                  title="取消上传"
                >
                  <X :size="14" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="p-6 border-t border-primary-100 bg-gray-50 flex items-center justify-between">
          <div class="text-sm text-primary-500">
            已选 <span class="font-semibold text-primary-700">{{ files.length }}</span> 个文件，
            共 <span class="font-semibold text-primary-700">{{ formatFileSize(totalSize) }}</span>
          </div>
          
          <div class="flex gap-3">
            <button 
              @click="handleClose"
              class="btn btn-outline"
              :disabled="isUploading"
            >
              取消
            </button>
            <button
              @click="startUpload"
              class="btn btn-primary"
              :disabled="files.length === 0 || isUploading"
            >
              <Upload :size="18" />
              开始上传
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed } from 'vue'
import { X, Upload, Play, Pause } from 'lucide-vue-next'
import ProgressBar from './ProgressBar.vue'
import FileIcon from './FileIcon.vue'
import fileApi from '@/api/fileApi.js'
import { useDeviceStore } from '@/stores/deviceStore'

const emit = defineEmits(['close', 'success'])
const deviceStore = useDeviceStore()

const fileInput = ref(null)
const files = ref([])
const uploadQueue = ref([])
const isUploading = ref(false)
const isDragging = ref(false)

// 允许的文件类型
const acceptedTypes = '.mp4,.webm,.ogg,.mkv,.avi,.mov,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif,.webp,.zip,.rar,.7z'

// 总大小
const totalSize = computed(() => {
  return files.value.reduce((sum, file) => sum + file.size, 0)
})

// 触发文件选择
const triggerFileInput = () => {
  fileInput.value?.click()
}

// 处理拖拽
const handleDrop = (e) => {
  isDragging.value = false
  const droppedFiles = Array.from(e.dataTransfer.files)
  addFiles(droppedFiles)
}

// 处理文件选择
const handleFileSelect = (e) => {
  const selectedFiles = Array.from(e.target.files)
  addFiles(selectedFiles)
  // 重置 input 以便再次选择同一文件
  e.target.value = ''
}

// 添加文件到列表
const addFiles = (newFiles) => {
  const validFiles = newFiles.filter(file => validateFile(file))
  files.value.push(...validFiles)
}

// 验证文件
const validateFile = (file) => {
  const maxSize = 2 * 1024 * 1024 * 1024 // 2GB
  
  if (file.size > maxSize) {
    alert(`文件 "${file.name}" 超过 2GB 限制`)
    return false
  }

  return true
}

// 移除文件
const removeFile = (index) => {
  files.value.splice(index, 1)
}

// 开始上传
const startUpload = async () => {
  if (files.value.length === 0) return

  isUploading.value = true
  let successCount = 0
  let failCount = 0

  for (const file of files.value) {
    try {
      await uploadSingleFile(file)
      successCount++
    } catch (error) {
      console.error(`上传 ${file.name} 失败:`, error)
      failCount++
    }
  }

  isUploading.value = false

  // 只有至少有一个文件成功才触发 success
  if (successCount > 0) {
    emit('success')
  }

  // 如果全部失败，显示错误提示
  if (failCount > 0 && successCount === 0) {
    alert(`上传失败：${failCount} 个文件未能成功上传，请检查网络连接后重试`)
  } else if (failCount > 0) {
    alert(`部分完成：${successCount} 个文件上传成功，${failCount} 个失败`)
  }
}

// 上传单个文件（分片上传）
const uploadSingleFile = async (file) => {
  const CHUNK_SIZE = 5 * 1024 * 1024 // 5MB
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE)
  
  const uploadItem = {
    uploadId: `upload-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    file: file,
    progress: 0,
    speed: 0,
    remaining: '',
    status: 'uploading',
    startTime: Date.now()
  }
  
  uploadQueue.value.push(uploadItem)

  try {
    // 1. 初始化上传（传递设备昵称作为上传者名称）
    const initResponse = await fileApi.initUpload({
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      fileHash: await calculateFileHash(file),
      uploaderName: deviceStore.displayName  // 使用设备昵称
    })

    // 如果已存在相同文件（秒传）
    if (initResponse.existingFile) {
      uploadItem.progress = 100
      uploadItem.status = 'completed'
      return initResponse.existingFile
    }

    // 2. 分片上传
    for (let i = 0; i < totalChunks; i++) {
      if (uploadItem.status === 'cancelled') break
      
      const start = i * CHUNK_SIZE
      const end = Math.min(start + CHUNK_SIZE, file.size)
      const chunk = file.slice(start, end)

      await fileApi.uploadChunk(initResponse.uploadId, i, chunk)
      
      // 更新进度
      const elapsed = (Date.now() - uploadItem.startTime) / 1000
      const loaded = (i + 1) * CHUNK_SIZE
      uploadItem.progress = Math.min(Math.round((loaded / file.size) * 100), 100)
      
      if (elapsed > 0) {
        uploadItem.speed = loaded / elapsed // bytes/s
        const remainingBytes = file.size - loaded
        const remainingSeconds = remainingBytes / uploadItem.speed
        uploadItem.remaining = formatTime(remainingSeconds)
      }
    }

    if (uploadItem.status !== 'cancelled') {
      // 3. 完成上传
      await fileApi.completeUpload(initResponse.uploadId, totalChunks)
      uploadItem.status = 'completed'
    }
  } catch (error) {
    uploadItem.status = 'error'
    throw error
  }
}

// 计算文件哈希（简化版，实际应使用 Web Worker）
const calculateFileHash = async (file) => {
  // 简化实现：使用文件名+大小作为临时标识
  // 生产环境应该使用 SparkMD5 或类似库计算完整的 MD5/SHA256
  return `${file.name}-${file.size}-${file.lastModified}`
}

// 暂停上传
const pauseUpload = (index) => {
  uploadQueue.value[index].status = 'paused'
}

// 恢复上传
const resumeUpload = (index) => {
  uploadQueue.value[index].status = 'uploading'
}

// 取消上传
const cancelUpload = (index) => {
  uploadQueue.value[index].status = 'cancelled'
  uploadQueue.value.splice(index, 1)
}

// 获取状态样式类
const getStatusClass = (status) => {
  const classes = {
    uploading: 'bg-blue-100 text-blue-700',
    paused: 'bg-yellow-100 text-yellow-700',
    completed: 'bg-green-100 text-green-700',
    error: 'bg-red-100 text-red-700',
    cancelled: 'bg-gray-100 text-gray-700'
  }
  return classes[status] || classes.uploading
}

// 获取状态文本
const getStatusText = (status) => {
  const texts = {
    uploading: '上传中',
    paused: '已暂停',
    completed: '已完成',
    error: '失败',
    cancelled: '已取消'
  }
  return texts[status] || '未知'
}

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 格式化时间（秒 -> MM:SS）
const formatTime = (seconds) => {
  if (!seconds || !isFinite(seconds)) return '--:--'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

// 关闭弹窗
const handleClose = () => {
  if (isUploading.value) {
    if (!confirm('正在上传中，确定要关闭吗？')) {
      return
    }
  }
  files.value = []
  uploadQueue.value = []
  emit('close')
}
</script>
