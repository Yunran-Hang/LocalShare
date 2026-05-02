import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import deviceApi from '@/api/deviceApi'
import { generateFingerprint } from '@/utils/deviceFingerprint'

export const useDeviceStore = defineStore('device', () => {
  // 状态
  const deviceId = ref(localStorage.getItem('deviceId') || '')
  const nickname = ref(localStorage.getItem('nickname') || '')
  const fingerprint = ref('')
  const isLoading = ref(false)
  const fileCount = ref(0)
  const createdAt = ref(null)

  // 计算属性
  const isRegistered = computed(() => !!deviceId.value)
  const displayName = computed(() => nickname.value || `设备-${deviceId.value?.slice(-4)}`)

  // 操作：初始化设备
  const initDevice = async () => {
    // 如果已有设备ID，直接返回
    if (isRegistered.value) {
      return deviceId.value
    }

    isLoading.value = true
    
    try {
      // 生成指纹
      fingerprint.value = await generateFingerprint()
      
      // 调用注册接口
      const response = await deviceApi.register({
        fingerprint: fingerprint.value,
        nickname: nickname.value,
        userAgent: navigator.userAgent,
        screenInfo: `${screen.width}x${screen.height}`
      })

      // 保存设备信息
      deviceId.value = response.deviceId
      nickname.value = response.nickname || nickname.value
      createdAt.value = response.createdAt

      // 持久化存储
      localStorage.setItem('deviceId', response.deviceId)
      if (response.nickname) {
        localStorage.setItem('nickname', response.nickname)
      }

      return response.deviceId
    } catch (error) {
      console.error('设备注册失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 操作：更新昵称
  const updateNickname = async (newName) => {
    if (!isRegistered.value) {
      throw new Error('设备未注册')
    }

    const response = await deviceApi.updateNickname(deviceId.value, newName)
    
    nickname.value = response.nickname
    localStorage.setItem('nickname', response.nickname)
    
    return response.nickname
  }

  // 操作：获取设备信息
  const fetchDeviceInfo = async () => {
    if (!isRegistered.value) return null

    try {
      const response = await deviceApi.getDeviceInfo(deviceId.value)
      fileCount.value = response.fileCount || 0
      return response
    } catch (error) {
      console.error('获取设备信息失败:', error)
      throw error
    }
  }

  // 初始化时自动注册（如果需要）
  if (!isRegistered.value) {
    initDevice().catch(console.error)
  }

  return {
    deviceId,
    nickname,
    fingerprint,
    isLoading,
    fileCount,
    createdAt,
    isRegistered,
    displayName,
    initDevice,
    updateNickname,
    fetchDeviceInfo
  }
})
