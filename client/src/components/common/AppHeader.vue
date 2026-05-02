<template>
  <header class="fixed top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-b border-primary-100 shadow-sm safe-area-top">
    <div class="container mx-auto px-3 md:px-4">
      <div class="flex items-center justify-between h-14 md:h-20">
        <!-- Logo 和标题 -->
        <router-link to="/" class="flex items-center gap-2 md:gap-3 group cursor-pointer shrink-0">
          <div class="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow duration-300">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="transform group-hover:scale-110 transition-transform duration-300">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
          </div>
          <div class="hidden sm:block">
            <h1 class="text-lg md:text-xl font-heading font-bold text-primary-900">LocalShare</h1>
            <p class="text-[10px] md:text-xs text-primary-500 -mt-0.5 leading-none">局域网文件共享</p>
          </div>
        </router-link>

        <!-- 桌面端导航 -->
        <nav class="hidden md:flex items-center gap-1">
          <router-link 
            v-for="item in navItems" 
            :key="item.path"
            :to="item.path"
            class="px-4 md:px-5 py-2 rounded-xl font-medium transition-all duration-200 cursor-pointer"
            :class="$route.path === item.path ? 'bg-primary-100 text-primary-700 shadow-sm' : 'text-primary-600 hover:bg-primary-50'"
          >
            {{ item.label }}
          </router-link>
        </nav>

        <!-- 设备信息（桌面端） -->
        <div class="hidden lg:flex items-center gap-3">
          <DeviceInfoCard :compact="true" />
        </div>

        <!-- 移动端菜单按钮 -->
        <button 
          @click="showMobileMenu = true"
          class="md:hidden p-2 rounded-lg hover:bg-primary-100 transition-colors cursor-pointer touch-target"
          aria-label="打开菜单"
        >
          <Menu :size="22" class="text-primary-600" />
        </button>
      </div>
    </div>

    <!-- 移动端侧边菜单 -->
    <Teleport to="body">
      <Transition name="slide-right">
        <div 
          v-if="showMobileMenu"
          class="fixed inset-0 z-50 md:hidden"
          @click.self="showMobileMenu = false"
        >
          <!-- 遮罩层 -->
          <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="showMobileMenu = false"></div>
          
          <!-- 菜单面板 -->
          <div class="absolute right-0 top-0 bottom-0 w-72 max-w-[85vw] bg-white shadow-2xl overflow-y-auto animate-slide-in-from-right">
            <!-- 头部 -->
            <div class="flex items-center justify-between p-4 border-b border-primary-100 bg-gradient-to-r from-primary-50 to-white">
              <h2 class="text-lg font-heading font-bold text-primary-900">菜单</h2>
              <button 
                @click="showMobileMenu = false"
                class="p-2 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer touch-target"
              >
                <X :size="20" class="text-gray-600" />
              </button>
            </div>
            
            <!-- 设备信息（移动端） -->
            <div class="p-4 border-b border-primary-100">
              <DeviceInfoCard />
            </div>
            
            <!-- 导航链接 -->
            <nav class="p-2">
              <router-link
                v-for="item in navItems"
                :key="item.path"
                :to="item.path"
                @click="showMobileMenu = false"
                class="flex items-center gap-3 px-4 py-3.5 rounded-xl font-medium transition-all duration-200 cursor-pointer touch-target mb-1"
                :class="$route.path === item.path ? 'bg-primary-100 text-primary-700' : 'text-primary-700 hover:bg-primary-50 active:bg-primary-100'"
              >
                <component :is="item.icon" :size="20" />
                {{ item.label }}
              </router-link>
            </nav>
            
            <!-- 底部操作 -->
            <div class="p-4 border-t border-primary-100 mt-auto">
              <button
                @click="handleUploadFromMenu"
                class="w-full btn btn-accent touch-target"
              >
                <Upload :size="18" />
                上传文件
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </header>
</template>

<script setup>
import { ref } from 'vue'
import { Menu, X, Upload, Home, FolderOpen } from 'lucide-vue-next'
import DeviceInfoCard from '@/components/device/DeviceInfoCard.vue'

const emit = defineEmits(['upload'])

const showMobileMenu = ref(false)

const navItems = [
  { path: '/', label: '首页', icon: Home },
  { path: '/share', label: '我的分享', icon: FolderOpen }
]

const handleUploadFromMenu = () => {
  showMobileMenu.value = false
  emit('upload')
}
</script>

<style scoped>
.slide-right-enter-active,
.slide-right-leave-active {
  transition: all 0.3s ease;
}

.slide-right-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.slide-right-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
</style>
