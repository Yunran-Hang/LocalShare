<template>
  <component :is="iconComponent" :size="size || 24" />
</template>

<script setup>
import { computed } from 'vue'
import { 
  Video, FileText, Image, Archive, FileSpreadsheet, Music, File
} from 'lucide-vue-next'

const props = defineProps({
  type: {
    type: String,
    default: ''
  },
  size: {
    type: Number,
    default: 24
  }
})

// 根据文件类型返回对应的图标组件
const iconComponent = computed(() => {
  const mimeType = props.type?.toLowerCase() || ''
  
  // 视频文件
  if (mimeType.startsWith('video/')) return Video
  
  // 音频文件
  if (mimeType.startsWith('audio/')) return Music
  
  // 图片文件
  if (mimeType.startsWith('image/')) return Image
  
  // PDF 文件
  if (mimeType.includes('pdf')) return FileText
  
  // Word 文档
  if (mimeType.includes('word') || mimeType.includes('document')) return FileText
  
  // Excel 表格
  if (mimeType.includes('sheet') || mimeType.includes('excel') || mimeType.includes('spreadsheet')) return FileSpreadsheet
  
  // PowerPoint
  if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return FileText
  
  // 压缩包
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('archive') || mimeType.includes('compressed')) return Archive
  
  // 纯文本
  if (mimeType.includes('text')) return FileText
  
  // 默认文件图标
  return File
})
</script>
