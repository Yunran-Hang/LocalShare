<template>
  <div class="animate-fade-in">
    <!-- 返回按钮 -->
    <button
      @click="$router.back()"
      class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-primary-600 hover:bg-primary-100 transition-colors mb-6 cursor-pointer"
    >
      <ArrowLeft :size="18" />
      返回列表
    </button>

    <!-- 加载状态 -->
    <LoadingSpinner v-if="fileStore.isLoading && !fileStore.currentFile" text="正在加载文件..." />

    <!-- 内容区域：根据文件类型显示不同的预览器 -->
    <div v-else-if="fileStore.currentFile" class="space-y-6">
      <!-- 📄 文档预览器（PDF/Word/Excel/PPT） -->
      <DocumentViewer
        v-if="isDocument"
        :file-url="streamUrl"
        :file-name="fileStore.currentFile.originalName"
        :file-size="fileStore.currentFile.size"
        :file-type="fileStore.currentFile.type"
        :download-url="downloadUrl"
        @loaded="onDocumentLoaded"
        @error="onDocumentError"
      />

      <!-- 🎬 视频播放器（仅媒体文件） -->
      <template v-else>
        <!-- 视频播放器容器 -->
      <div class="relative bg-black rounded-3xl overflow-hidden shadow-2xl aspect-video">
        <video
          ref="videoPlayer"
          class="w-full h-full object-contain"
          controls
          preload="auto"
          :muted="false"
          :playsinline="true"
          :webkit-playsinline="true"
          x5-video-player-type="h5"
          x5-video-player-fullscreen="true"
          @volumechange="handleVolumeChange"
          @loadedmetadata="handleVideoLoaded"
          @error="handleVideoError"
          @canplay="handleCanPlay"
          @loadeddata="handleVideoLoadedData"
        >
          <source :src="streamUrl" :type="getMimeType(fileStore.currentFile.type)" />
          您的浏览器不支持视频播放
        </video>

        <!-- 移动端点击播放提示（Android + iOS 需要） -->
        <div
          v-if="showMobilePlayOverlay && isMobileDevice"
          class="absolute inset-0 flex items-center justify-center bg-black/60 cursor-pointer z-10"
          @click="handleMobilePlayClick"
          @touchstart.prevent
        >
          <div class="w-20 h-20 md:w-24 md:h-24 rounded-full bg-white/90 shadow-xl flex items-center justify-center active:scale-95 transition-transform">
            <Play :size="40" class="md:hidden text-primary-600 ml-1" />
            <Play :size="48" class="hidden md:block text-primary-600 ml-1" />
          </div>
          <p class="absolute bottom-8 text-white text-sm md:text-base font-medium">点击播放</p>
        </div>

        <!-- Android 特殊提示：如果视频无法自动加载 -->
        <div
          v-if="showAndroidHelpOverlay"
          class="absolute inset-0 flex items-center justify-center bg-black/80 z-10 p-6"
        >
          <div class="text-center">
            <AlertCircle :size="48" class="text-yellow-400 mx-auto mb-4" />
            <p class="text-white text-base md:text-lg font-medium mb-2">文件加载遇到问题</p>
            <p class="text-gray-300 text-sm mb-4">请点击下方按钮重试播放</p>
            <button
              @click="retryAndroidPlayback"
              class="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-medium transition-colors cursor-pointer"
            >
              重新播放
            </button>
          </div>
        </div>
        
        <!-- 加载指示器 -->
        <div v-if="isBuffering" class="absolute inset-0 flex items-center justify-center bg-black/30">
          <LoadingSpinner text="" />
        </div>
      </div>
    </template>
      <!-- 视频信息卡片（仅媒体文件显示） -->
      <div class="card space-y-4">
        <!-- 标题和下载按钮 -->
        <div class="flex items-start justify-between gap-4">
          <div class="flex-1 min-w-0">
            <h1 class="text-2xl font-heading font-bold text-primary-900 truncate">
              {{ fileStore.currentFile.originalName }}
            </h1>
            <div class="flex items-center gap-4 mt-2 text-sm text-primary-500">
              <span>{{ formatFileSize(fileStore.currentFile.size) }}</span>
              <span>•</span>
              <span>上传于 {{ formatDate(fileStore.currentFile.uploadedAt) }}</span>
            </div>
          </div>

          <button
            @click="handleDownload"
            class="btn btn-accent flex-shrink-0 inline-flex items-center gap-2"
          >
            <Download :size="18" />
            下载文件
          </button>
        </div>

        <!-- 分隔线 -->
        <hr class="border-primary-100" />

        <!-- 详细信息 -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div class="flex items-center gap-3">
            <User :size="16" class="text-primary-400 flex-shrink-0" />
            <span class="text-primary-600">上传者：</span>
            <span class="font-medium text-primary-900">{{ fileStore.currentFile.uploader || '匿名用户' }}</span>
          </div>
          <div class="flex items-center gap-3">
            <Clock :size="16" class="text-primary-400 flex-shrink-0" />
            <span class="text-primary-600">过期时间：</span>
            <span class="font-medium text-primary-900">{{ formatDate(fileStore.currentFile.expiresAt) }}</span>
          </div>
          <div class="flex items-center gap-3">
            <Eye :size="16" class="text-primary-400 flex-shrink-0" />
            <span class="text-primary-600">下载次数：</span>
            <span class="font-medium text-primary-900">{{ fileStore.currentFile.shareCount || 0 }} 次</span>
          </div>
          <div class="flex items-center gap-3">
            <Hash :size="16" class="text-primary-400 flex-shrink-0" />
            <span class="text-primary-600">文件ID：</span>
            <span class="font-mono text-primary-700">{{ fileStore.currentFile.fileId?.slice(0, 8) }}...</span>
          </div>
        </div>
      </div>

      <!-- 操作按钮组（移动端） -->
      <div class="grid grid-cols-2 gap-4 md:hidden">
        <button @click="handleDownload" class="btn btn-outline inline-flex items-center gap-2">
          <Download :size="16" />
          下载
        </button>
        <button @click="handleShare" class="btn btn-primary inline-flex items-center gap-2">
          <Share2 :size="16" />
          分享
        </button>
      </div>
    </div>

    <!-- 错误状态 -->
    <div v-else class="text-center py-20">
      <div class="w-20 h-20 mx-auto mb-6 rounded-full bg-red-100 flex items-center justify-center">
        <AlertCircle :size="32" class="text-red-500" />
      </div>
      <h3 class="text-xl font-heading font-semibold text-red-700 mb-2">文件不存在或已过期</h3>
      <p class="text-red-500 mb-6">该文件可能已被删除或分享已取消</p>
      <button @click="$router.push('/')" class="btn btn-primary">
        返回首页
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Download, Share2, User, Clock, Eye, Hash, AlertCircle, Play } from 'lucide-vue-next'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import DocumentViewer from '@/components/document/DocumentViewer.vue'
import { useFileStore } from '@/stores/fileStore'
import fileApi from '@/api/fileApi'

const route = useRoute()
const fileStore = useFileStore()

const videoPlayer = ref(null)
const isBuffering = ref(false)
const showMobilePlayOverlay = ref(false)
const isMobileDevice = ref(false)
const showAndroidHelpOverlay = ref(false)
let androidRetryCount = 0
const MAX_ANDROID_RETRIES = 3

// 获取流媒体URL
const streamUrl = computed(() => {
  if (!fileStore.currentFile) return ''
  return fileApi.getStreamUrl(route.params.id)
})

// 获取下载URL
const downloadUrl = computed(() => {
  if (!fileStore.currentFile) return ''
  return fileApi.getDownloadUrl(fileStore.currentFile.fileId)
})

// 判断是否为文档类型（需要使用 DocumentViewer）
const isDocument = computed(() => {
  if (!fileStore.currentFile) return false
  const type = fileStore.currentFile.type

  // PDF 文档
  if (type === 'application/pdf') return true

  // Word 文档
  if (['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(type)) {
    return true
  }

  // Excel 表格
  if (['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'].includes(type)) {
    return true
  }

  // PPT 演示文稿
  if (['application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'].includes(type)) {
    return true
  }

  return false
})

// 文档预览加载完成
const onDocumentLoaded = () => {
  console.log('[PlayerView] Document preview loaded')
}

// 文档预览错误
const onDocumentError = (error) => {
  console.error('[PlayerView] Document preview error:', error)
}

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
  return new Date(dateString).toLocaleString('zh-CN')
}

// 处理下载
const handleDownload = () => {
  if (fileStore.currentFile) {
    window.open(fileApi.getDownloadUrl(fileStore.currentFile.fileId), '_blank')
  }
}

// 处理分享
const handleShare = async () => {
  if (fileStore.currentFile) {
    try {
      const link = window.location.href
      await navigator.clipboard.writeText(link)
      alert('链接已复制到剪贴板')
    } catch (error) {
      console.error('复制失败:', error)
    }
  }
}

// 监听视频缓冲事件
const handleWaiting = () => {
  isBuffering.value = true
}

const handlePlaying = () => {
  isBuffering.value = false
}

// 视频加载完成后确保音量正常
const handleVideoLoaded = () => {
  if (videoPlayer.value) {
    // 确保视频不是静音状态，并设置合理的默认音量
    videoPlayer.value.muted = false
    videoPlayer.value.volume = 1.0
  }
}

// 音量变化处理（调试用）
const handleVolumeChange = () => {
  if (videoPlayer.value) {
    console.log(`[PlayerView] Volume: ${videoPlayer.value.volume}, Muted: ${videoPlayer.value.muted}`)
  }
}

// 视频错误处理
const handleVideoError = (e) => {
  console.error('[PlayerView] Video error:', e)
  isBuffering.value = false

  // 检测是否为 Android 设备
  const userAgent = navigator.userAgent || ''
  const isAndroid = /Android/i.test(userAgent)

  if (isAndroid) {
    console.log('[PlayerView] Android video error - showing help overlay')
    showAndroidHelpOverlay.value = true
    showMobilePlayOverlay.value = false
  } else {
    // 其他移动设备：显示播放按钮让用户重试
    showMobilePlayOverlay.value = true
  }
}

// 视频可以播放
const handleCanPlay = () => {
  console.log('[PlayerView] Video can play')
  isBuffering.value = false

  // 移动端：隐藏播放覆盖层
  if (isMobileDevice.value) {
    showMobilePlayOverlay.value = false
  }
}

// 检测是否为移动设备
const checkMobileDevice = () => {
  const userAgent = navigator.userAgent || navigator.vendor || window.opera
  const mobileKeywords = [
    'Android', 'webOS', 'iPhone', 'iPad', 'iPod', 'BlackBerry',
    'IEMobile', 'Opera Mini', 'Mobile', 'mobile',
    'CriOS', 'FxiOS'
  ]
  isMobileDevice.value = mobileKeywords.some(keyword => userAgent.includes(keyword))

  console.log(`[PlayerView] Is mobile device: ${isMobileDevice.value}`)
  console.log(`[PlayerView] User Agent: ${userAgent}`)

  // 移动端默认显示播放按钮
  if (isMobileDevice.value) {
    showMobilePlayOverlay.value = true

    // Android 设备额外检查
    if (/Android/i.test(userAgent)) {
      console.log('[PlayerView] Android device detected - enabling special handling')
    }
  }
}

// 获取正确的 MIME 类型（Android 兼容性）
const getMimeType = (type) => {
  if (!type) return 'video/mp4'

  // 标准化 MIME 类型
  const mimeMap = {
    'video/mp4': 'video/mp4',
    'video/quicktime': 'video/mp4',  // .mov 文件
    'video/x-msvideo': 'video/mp4', // .avi 文件
    'video/webm': 'video/webm',
    'video/ogg': 'video/ogg',
    'video/mpeg': 'video/mpeg',
    'video/3gpp': 'video/3gpp',
  }

  return mimeMap[type.toLowerCase()] || type
}

// 视频数据加载完成（备用事件）
const handleVideoLoadedData = () => {
  console.log('[PlayerView] Video loadeddata event fired')
  isBuffering.value = false

  // 如果是移动端且视频已就绪，可以隐藏覆盖层
  if (isMobileDevice.value && videoPlayer.value?.readyState >= 3) {
    showMobilePlayOverlay.value = false
    showAndroidHelpOverlay.value = false
  }
}

// Android 重试播放逻辑
const retryAndroidPlayback = async () => {
  if (androidRetryCount >= MAX_ANDROID_RETRIES) {
    alert('视频播放失败，请尝试刷新页面或使用其他浏览器')
    return
  }

  androidRetryCount++
  showAndroidHelpOverlay.value = false
  showMobilePlayOverlay.value = true
  isBuffering.value = true

  console.log(`[PlayerView] Android retry attempt ${androidRetryCount}/${MAX_ANDROID_RETRIES}`)

  try {
    if (videoPlayer.value) {
      // 重新加载视频源
      videoPlayer.value.load()

      // 等待一小段时间后尝试播放
      await new Promise(resolve => setTimeout(resolve, 500))

      // 尝试播放
      const playPromise = videoPlayer.value.play()
      if (playPromise !== undefined) {
        await playPromise
        console.log('[PlayerView] Android retry playback succeeded ✓')
        showMobilePlayOverlay.value = false
        androidRetryCount = 0  // 重置计数器
      }
    }
  } catch (error) {
    console.error('[PlayerView] Android retry failed:', error)
    showAndroidHelpOverlay.value = true
  } finally {
    isBuffering.value = false
  }
}

// 移动端点击播放处理
const handleMobilePlayClick = () => {
  if (videoPlayer.value) {
    console.log('[PlayerView] Mobile play click')

    // 隐藏所有覆盖层
    showMobilePlayOverlay.value = false
    showAndroidHelpOverlay.value = false
    isBuffering.value = true

    // 尝试播放（兼容 Promise 和回调两种方式）
    const playPromise = videoPlayer.value.play()

    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          console.log('[PlayerView] Mobile playback started ✓')
          isBuffering.value = false
        })
        .catch((err) => {
          console.error('[PlayerView] Mobile play failed:', err)
          isBuffering.value = false

          // 检查是否为 Android 设备
          const userAgent = navigator.userAgent || ''
          if (/Android/i.test(userAgent)) {
            console.log('[PlayerView] Android play failed - showing retry option')
            showAndroidHelpOverlay.value = true
          } else {
            showMobilePlayOverlay.value = true  // 让用户再次尝试
            alert('视频播放失败，请再次点击播放按钮')
          }
        })
    } else {
      // 旧浏览器不支持 Promise，直接认为成功
      setTimeout(() => {
        isBuffering.value = false
      }, 500)
    }
  }
}

// 加载视频详情
const loadVideo = async () => {
  try {
    await fileStore.fetchFileDetail(route.params.id)
    
    // 添加视频事件监听
    await nextTick()
    if (videoPlayer.value) {
      videoPlayer.value.addEventListener('waiting', handleWaiting)
      videoPlayer.value.addEventListener('playing', handlePlaying)
    }
  } catch (error) {
    console.error('加载视频失败:', error)
  }
}

onMounted(() => {
  checkMobileDevice()
  loadVideo()
})

onUnmounted(() => {
  // 清理事件监听
  if (videoPlayer.value) {
    videoPlayer.value.removeEventListener('waiting', handleWaiting)
    videoPlayer.value.removeEventListener('playing', handlePlaying)
  }
})
</script>
