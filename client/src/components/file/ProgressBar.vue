<template>
  <div class="space-y-2">
    <!-- 进度条容器 -->
    <div class="relative h-2 bg-gray-200 rounded-full overflow-hidden">
      <!-- 进度条 -->
      <div 
        class="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full transition-all duration-300 ease-out relative"
        :style="{ width: `${Math.min(progress, 100)}%` }"
      >
        <!-- 动画效果 -->
        <div v-if="progress < 100 && progress > 0" class="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
      </div>
    </div>

    <!-- 详细信息 -->
    <div class="flex items-center justify-between text-xs text-primary-500">
      <span>{{ progress }}%</span>
      <div v-if="speed > 0" class="flex items-center gap-3">
        <span>{{ formatSpeed(speed) }}/s</span>
        <span>剩余 {{ remaining }}</span>
      </div>
      <span v-else-if="progress === 100">完成 ✓</span>
      <span v-else>准备中...</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  progress: {
    type: Number,
    default: 0
  },
  speed: {
    type: Number,
    default: 0
  },
  remaining: {
    type: String,
    default: ''
  }
})

// 格式化速度（bytes/s -> KB/s 或 MB/s）
const formatSpeed = (bytesPerSecond) => {
  if (!bytesPerSecond || bytesPerSecond === 0) return '0 B'
  
  if (bytesPerSecond < 1024) {
    return `${bytesPerSecond.toFixed(0)} B`
  } else if (bytesPerSecond < 1024 * 1024) {
    return `${(bytesPerSecond / 1024).toFixed(1)} KB`
  } else {
    return `${(bytesPerSecond / (1024 * 1024)).toFixed(2)} MB`
  }
}
</script>
