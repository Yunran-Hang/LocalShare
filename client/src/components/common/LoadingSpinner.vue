<template>
  <div class="flex items-center justify-center py-12">
    <div class="relative">
      <!-- 外圈旋转 -->
      <div class="w-16 h-16 rounded-full border-4 border-primary-100 animate-spin" style="border-top-color: #0891B2;"></div>
      
      <!-- 内圈脉冲 -->
      <div class="absolute inset-0 w-16 h-16 rounded-full border-4 border-primary-200 animate-ping opacity-75"></div>
    </div>
    
    <p v-if="text" class="ml-4 text-primary-600 font-medium animate-pulse">{{ text }}</p>
  </div>
</template>

<script setup>
defineProps({
  text: {
    type: String,
    default: ''
  }
})
</script>
