<template>
  <div
    class="card group cursor-pointer hover:shadow-card-hover transition-all duration-300 active:scale-[0.98]"
    @click="$emit('click')"
    @contextmenu.prevent="$emit('contextmenu', $event)"
    role="button"
    tabindex="0"
  >
    <!-- 缩略图区域 -->
    <div class="relative aspect-video bg-gray-100 rounded-xl overflow-hidden mb-3 md:mb-4">
      <!-- 视频封面（已加载） -->
      <img
        v-if="isVideo && thumbnailUrl && !thumbLoading"
        :src="thumbnailUrl"
        :alt="file.originalName"
        class="w-full h-full object-cover"
        loading="lazy"
      />

      <!-- 视频封面加载中 -->
      <div
        v-else-if="isVideo && thumbLoading"
        class="absolute inset-0 bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center"
      >
        <div class="flex flex-col items-center gap-2">
          <div class="w-10 h-10 rounded-full border-3 border-white/30 border-t-white animate-spin"></div>
          <span class="text-xs text-white/80">加载封面...</span>
        </div>
      </div>

      <!-- 视频默认图标（加载失败或未开始加载） -->
      <div v-else-if="isVideo" class="absolute inset-0 bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
        <PlayCircle :size="36" class="md:hidden text-white opacity-80 group-hover:opacity-100 transition-opacity" />
        <PlayCircle :size="44" class="hidden md:block text-white opacity-80 group-hover:opacity-100 transition-opacity" />
      </div>

      <!-- 文件图标（非视频文件） -->
      <div v-else class="absolute inset-0 bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center">
        <component :is="fileIconComponent" :size="36" class="md:hidden text-white opacity-80" />
        <component :is="fileIconComponent" :size="44" class="hidden md:block text-white opacity-80" />
      </div>

      <!-- 时长标签（仅视频） -->
      <div v-if="isVideo" class="absolute bottom-1.5 right-1.5 md:bottom-2 md:right-2 px-1.5 py-0.5 md:px-2 md:py-1 rounded-md bg-black/70 text-white text-[10px] md:text-xs font-medium">
        {{ formatDuration(file.duration) }}
      </div>

      <!-- 类型标签 -->
      <div class="absolute top-1.5 left-1.5 md:top-2 md:left-2">
        <span class="badge badge-primary text-[9px] md:text-[10px] px-1.5 py-0.5">
          {{ isVideo ? '视频' : getFileTypeLabel(file.type) }}
        </span>
      </div>

      <!-- 视频播放按钮覆盖层（悬停/触摸时显示） -->
      <div
        v-if="isVideo && thumbnailUrl && !thumbLoading"
        class="absolute inset-0 bg-black/0 group-active:bg-black/40 md:group-hover:bg-black/40 transition-all duration-300 flex items-center justify-center"
      >
        <div class="w-12 h-12 md:w-14 md:h-14 rounded-full bg-white/90 shadow-lg flex items-center justify-center transform scale-0 group-active:scale-100 md:group-hover:scale-100 transition-transform duration-300">
          <Play :size="24" class="md:hidden text-primary-600 ml-0.5" />
          <Play :size="28" class="hidden md:block text-primary-600 ml-1" />
        </div>
      </div>
    </div>

    <!-- 文件信息 -->
    <div class="space-y-1.5 md:space-y-2">
      <!-- 文件名（移动端截断，桌面端显示两行） -->
      <h3 class="font-semibold text-primary-900 leading-snug line-clamp-2 md:line-clamp-2 group-hover:text-primary-700 transition-colors text-sm md:text-base word-break">
        {{ file.originalName }}
      </h3>

      <!-- 元数据 -->
      <div class="flex items-center gap-2 md:gap-3 text-[11px] md:text-xs text-primary-500">
        <span class="shrink-0">{{ formatFileSize(file.size) }}</span>
        <span class="shrink-0">•</span>
        <span class="truncate min-w-0" :title="file.uploader || '匿名'">{{ file.uploader || '匿名' }}</span>
      </div>

      <!-- 时间和状态 -->
      <div class="flex items-center justify-between pt-1.5 md:pt-2 border-t border-primary-50">
        <span class="text-[11px] md:text-xs text-primary-400">{{ timeAgo(file.uploadedAt) }}</span>
        <div class="flex items-center gap-1 text-[11px] md:text-xs text-primary-400 shrink-0">
          <Download :size="11" class="md:hidden" />
          <Download :size="12" class="hidden md:block" />
          <span>{{ file.shareCount || 0 }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { PlayCircle, Download, Play, FileText, Image, Archive, FileSpreadsheet } from 'lucide-vue-next'
import { useVideoThumbnail } from '@/composables/useVideoThumbnail.js'
import fileApi from '@/api/fileApi'

const props = defineProps({
  file: {
    type: Object,
    required: true
  }
})

defineEmits(['click', 'contextmenu'])

// 是否为视频文件
const isVideo = computed(() => props.file.type?.startsWith('video/'))

// 获取视频流 URL（用于截取封面）
const videoStreamUrl = computed(() => {
  if (!isVideo.value || !props.file.fileId) return null
  return fileApi.getStreamUrl(props.file.fileId)
})

// 使用 composable 获取视频封面（直接解构返回值）
const { thumbnailUrl, isLoading: thumbLoading, error: thumbError } = useVideoThumbnail(
  videoStreamUrl.value,
  {
    time: 1,
    width: 640,
    height: 360,
    fallbackColor: '#0891B2'
  }
)

// 根据文件类型返回对应的图标组件
const fileIconComponent = computed(() => {
  const mimeType = props.file.type?.toLowerCase() || ''

  if (mimeType.startsWith('video/')) return PlayCircle
  if (mimeType.startsWith('audio/')) return FileText
  if (mimeType.startsWith('image/')) return Image
  if (mimeType.includes('pdf')) return FileText
  if (mimeType.includes('word') || mimeType.includes('document')) return FileText
  if (mimeType.includes('sheet') || mimeType.includes('excel') || mimeType.includes('spreadsheet')) return FileSpreadsheet
  if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return FileText
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('archive') || mimeType.includes('compressed')) return Archive
  if (mimeType.includes('text')) return FileText

  return FileText
})

// 获取文件类型标签
const getFileTypeLabel = (mimeType) => {
  if (!mimeType) return '文件'

  if (mimeType.startsWith('image/')) return '图片'
  if (mimeType.includes('pdf')) return 'PDF'
  if (mimeType.includes('document') || mimeType.includes('word')) return '文档'
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return '表格'
  if (mimeType.includes('zip') || mimeType.includes('rar')) return '压缩包'

  return '文件'
}

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 格式化时长（秒 -> MM:SS）
const formatDuration = (seconds) => {
  if (!seconds) return '--:--'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

// 相对时间
const timeAgo = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 2592000000) return `${Math.floor(diff / 86400000)} 天前`

  return date.toLocaleDateString('zh-CN')
}
</script>
