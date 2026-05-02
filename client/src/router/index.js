import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import ShareView from '@/views/ShareView.vue'
import PlayerView from '@/views/PlayerView.vue'

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { title: '首页' }
  },
  {
    path: '/share',
    name: 'share',
    component: ShareView,
    meta: { title: '我的分享' }
  },
  {
    path: '/player/:id',
    name: 'player',
    component: PlayerView,
    meta: { title: '文件预览' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫：设置页面标题
router.beforeEach((to, from, next) => {
  document.title = `${to.meta.title || '局域网文件共享'} - LocalShare`
  next()
})

export default router
