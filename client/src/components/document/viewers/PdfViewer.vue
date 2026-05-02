<template>
  <div class="pdf-viewer w-full h-full">
    <iframe
      ref="pdfFrame"
      :src="url"
      class="w-full h-full border-0"
      frameborder="0"
      allowfullscreen
      @load="onFrameLoad"
      @error="onFrameError"
    ></iframe>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const props = defineProps({
  url: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['loaded', 'error', 'progress'])

const pdfFrame = ref(null)

const onFrameLoad = () => {
  emit('progress', 100)
  emit('loaded')
}

const onFrameError = () => {
  emit('error', new Error('PDF 文件加载失败，请检查文件是否有效'))
}

onMounted(() => {
  emit('progress', 5)
})
</script>

<style scoped>
.pdf-viewer {
  min-height: 400px;
  height: 100%;
}
</style>
