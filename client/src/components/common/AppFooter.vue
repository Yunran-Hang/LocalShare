<template>
  <footer class="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-primary-100 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] safe-area-bottom">
    <nav class="flex items-center justify-around py-1.5">
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl transition-all duration-200 min-w-[72px] touch-target"
        :class="$route.path === item.path ? 'text-accent-600' : 'text-primary-400 hover:text-primary-600 active:scale-95'"
      >
        <component 
          :is="item.icon" 
          :size="$route.path === item.path ? 24 : 22" 
          :stroke-width="$route.path === item.path ? 2.5 : 2" 
          class="transition-all duration-200"
        />
        <span class="text-[11px] font-medium leading-none">{{ item.label }}</span>
        
        <!-- 当前选中指示器 -->
        <div 
          v-if="$route.path === item.path"
          class="w-6 h-1 rounded-full bg-accent-500 mt-0.5 transition-all duration-300"
        ></div>
      </router-link>
      
      <!-- 上传按钮 -->
      <button 
        @click="handleUpload"
        class="flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl text-accent-500 hover:text-accent-600 transition-all duration-200 min-w-[72px] touch-target active:scale-95"
      >
        <Upload :size="22" :stroke-width="2" />
        <span class="text-[11px] font-medium leading-none">上传</span>
      </button>
    </nav>
  </footer>
</template>

<script setup>
import { Home, FolderOpen, Upload } from 'lucide-vue-next'

const emit = defineEmits(['upload'])

const navItems = [
  { path: '/', label: '首页', icon: Home },
  { path: '/share', label: '分享', icon: FolderOpen }
]

const handleUpload = () => {
  emit('upload')
}
</script>

<style scoped>
/* 移动端底部安全区域 */
@media (max-width: 767px) {
  footer {
    padding-bottom: max(8px, env(safe-area-inset-bottom));
  }
}
</style>
