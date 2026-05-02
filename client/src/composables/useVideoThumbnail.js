import { ref, onUnmounted } from 'vue'

// 全局缓存：避免重复截取同一视频
// 格式: Map<url, { url: blobUrl, timestamp: number }>
const thumbnailCache = new Map()

// 缓存最大容量
const MAX_CACHE_SIZE = 50

// 正在进行的加载任务（用于去重）
const loadingPromises = new Map()

/**
 * 检测是否为移动设备
 * @returns {boolean}
 */
function isMobileDevice() {
  if (typeof navigator === 'undefined') return false

  const userAgent = navigator.userAgent || navigator.vendor || window.opera

  // 检测常见移动设备关键词
  const mobileKeywords = [
    'Android', 'webOS', 'iPhone', 'iPad', 'iPod', 'BlackBerry',
    'IEMobile', 'Opera Mini', 'Mobile', 'mobile',
    'CriOS', 'FxiOS'  // iOS 版 Chrome 和 Firefox
  ]

  return mobileKeywords.some(keyword => userAgent.includes(keyword))
}

/**
 * 淘汰最旧的缓存条目并释放其 Blob URL（当缓存满时自动调用）
 */
function evictOldestCache() {
  if (thumbnailCache.size < MAX_CACHE_SIZE) return

  let oldestKey = null
  let oldestTime = Infinity

  thumbnailCache.forEach((value, key) => {
    if (value.timestamp < oldestTime) {
      oldestTime = value.timestamp
      oldestKey = key
    }
  })

  if (oldestKey) {
    const entry = thumbnailCache.get(oldestKey)
    if (entry.url && entry.url.startsWith('blob:')) {
      URL.revokeObjectURL(entry.url)
    }
    thumbnailCache.delete(oldestKey)
    console.log(`[useVideoThumbnail] Evicted old cache: ${oldestKey.slice(0, 50)}...`)
  }
}

/**
 * 视频封面截取 Composable
 * 使用 HTML5 Video + Canvas 自动截取视频帧作为封面
 *
 * @param {string} videoUrl - 视频 URL 或流地址
 * @param {Object} options - 配置选项
 * @param {number} options.time - 截取时间点（秒），默认 1 秒
 * @param {number} options.width - 封面宽度，默认 320
 * @param {number} options.height - 封面高度，默认 180
 * @param {string} options.fallbackColor - 加载失败时的背景色
 */
export function useVideoThumbnail(videoUrl, options = {}) {
  const {
    time = 1,
    width = 640,
    height = 360,
    fallbackColor = '#0891B2'
  } = options

  const thumbnailUrl = ref(null)
  const isLoading = ref(false)
  const error = ref(null)

  let cleanupTimer = null

  const cleanup = () => {
    if (cleanupTimer) {
      clearTimeout(cleanupTimer)
      cleanupTimer = null
    }
  }

  /**
   * 移动端优化的封面截取逻辑
   * 针对移动设备的限制进行特殊处理
   */
  const captureFrameForMobile = async (video) => {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Mobile: Video load timeout'))
        cleanup()
      }, 8000)  // 移动端超时时间更长

      try {
        // 移动端策略：使用 canplaythrough 事件替代 loadeddata
        const onCanPlay = () => {
          clearTimeout(timeoutId)

          // 小延迟确保视频帧已渲染
          setTimeout(() => {
            try {
              seekAndCapture(video, timeoutId, resolve, reject)
            } catch (err) {
              reject(new Error(`Mobile seek failed: ${err.message}`))
            }
          }, 100)
        }

        video.addEventListener('canplaythrough', onCanPlay, { once: true })

        // 备用事件监听
        video.addEventListener('loadeddata', () => {
          console.log('[useVideoThumbnail] Mobile: loadeddata fired')
        }, { once: true })
      } catch (err) {
        clearTimeout(timeoutId)
        reject(new Error(`Mobile setup failed: ${err.message}`))
      }
    })
  }

  /**
   * PC端的封面截取逻辑
   */
  const captureFrameForDesktop = async (video) => {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Video load timeout'))
        cleanup()
      }, 5000)

      // 监听 loadeddata 事件（元数据加载完成）
      video.addEventListener('loadeddata', () => {
        clearTimeout(timeoutId)
        seekAndCapture(video, timeoutId, resolve, reject)
      }, { once: true })
    })
  }

  /**
   * 跳转到指定时间点并截图（通用逻辑）
   */
  const seekAndCapture = (video, timeoutId, resolve, reject) => {
    // 跳转到指定时间点
    const targetTime = Math.min(time, video.duration || 1)
    video.currentTime = targetTime

    // 监听 seeked 事件（跳转完成）
    const onSeeked = () => {
      clearTimeout(timeoutId)

      try {
        captureCanvas(video, resolve, reject)
      } catch (err) {
        reject(new Error(`Canvas capture failed: ${err.message}`))
      }
    }

    // 某些情况下 seeked 事件不触发，使用 timeupdate 作为备用
    const onTimeUpdate = () => {
      if (Math.abs(video.currentTime - targetTime) < 0.1) {
        clearTimeout(timeoutId)
        video.removeEventListener('timeupdate', onTimeUpdate)
        onSeeked()
      }
    }

    video.addEventListener('seeked', onSeeked, { once: true })

    // 500ms 后如果还没触发 seeked，尝试用 timeupdate
    setTimeout(() => {
      video.addEventListener('timeupdate', onTimeUpdate)
    }, 500)
  }

  /**
   * 使用 Canvas 截取当前帧
   */
  const captureCanvas = (video, resolve, reject) => {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height

      const ctx = canvas.getContext('2d')

      if (!ctx) {
        reject(new Error('Cannot get canvas context'))
        return
      }

      // 计算裁剪区域（保持宽高比）
      const videoRatio = video.videoWidth / video.videoHeight
      const canvasRatio = width / height

      let drawWidth, drawHeight, offsetX, offsetY

      if (videoRatio > canvasRatio) {
        drawHeight = height
        drawWidth = height * videoRatio
        offsetX = (width - drawWidth) / 2
        offsetY = 0
      } else {
        drawWidth = width
        drawHeight = width / videoRatio
        offsetX = 0
        offsetY = (height - drawHeight) / 2
      }

      // 填充背景色（防止透明区域）
      ctx.fillStyle = fallbackColor
      ctx.fillRect(0, 0, width, height)

      // 绘制视频帧
      ctx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight)

      // 转换为图片（优先使用 toDataURL 作为备选）
      try {
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob)
            saveToCache(url)
            resolve(url)
          } else {
            // toBlob 失败，尝试 toDataURL
            tryFallbackDataURL(canvas, resolve, reject)
          }
        }, 'image/jpeg', 0.8)
      } catch (err) {
        // toBlob 抛出异常，尝试 toDataURL
        console.warn('[useVideoThumbnail] toBlob failed, trying toDataURL:', err)
        tryFallbackDataURL(canvas, resolve, reject)
      }

      // 清理资源
      video.remove()
    } catch (err) {
      reject(new Error(`Draw failed: ${err.message}`))
      video.remove()
    }
  }

  /**
   * 备用方案：使用 toDataURL
   */
  const tryFallbackDataURL = (canvas, resolve, reject) => {
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8)

      // 将 base64 转换为 Blob URL
      fetch(dataUrl)
        .then(res => res.blob())
        .then(blob => {
          const url = URL.createObjectURL(blob)
          saveToCache(url)
          resolve(url)
        })
        .catch(() => {
          // 如果还是失败，直接使用 dataURL
          saveToCache(dataUrl)
          resolve(dataUrl)
        })
    } catch (err) {
      reject(new Error(`toDataURL also failed: ${err.message}`))
    }
  }

  /**
   * 保存到缓存
   */
  const saveToCache = (url) => {
    thumbnailUrl.value = url
    evictOldestCache()
    thumbnailCache.set(videoUrl, {
      url: url,
      timestamp: Date.now()
    })
  }

  /**
   * 截取视频帧的核心逻辑
   */
  const captureFrame = async () => {
    if (!videoUrl) {
      error.value = 'Video URL is empty'
      return null
    }

    // 检查缓存
    if (thumbnailCache.has(videoUrl)) {
      const cachedEntry = thumbnailCache.get(videoUrl)
      thumbnailUrl.value = cachedEntry.url
      return thumbnailUrl.value
    }

    // 检查是否已有加载任务在进行中
    if (loadingPromises.has(videoUrl)) {
      isLoading.value = true
      try {
        await loadingPromises.get(videoUrl)
        if (thumbnailCache.has(videoUrl)) {
          const cachedEntry = thumbnailCache.get(videoUrl)
          thumbnailUrl.value = cachedEntry.url
        }
        return thumbnailUrl.value
      } catch (err) {
        error.value = err.message
        return null
      } finally {
        isLoading.value = false
      }
    }

    // 开始新的加载任务
    isLoading.value = true
    error.value = null

    const isMobile = isMobileDevice()
    console.log(`[useVideoThumbnail] Device type: ${isMobile ? 'Mobile' : 'Desktop'}`)

    const loadPromise = new Promise(async (resolve, reject) => {
      // 创建隐藏的 video 元素
      const video = document.createElement('video')

      // 设置属性（移动端优化）
      video.preload = 'auto'
      video.muted = true  // 静音以允许自动播放
      video.crossOrigin = 'anonymous'

      // ===== 关键修改：Android 特殊处理 =====
      const userAgent = navigator.userAgent || navigator.vendor || window.opera
      const isAndroid = /Android/i.test(userAgent)
      const isIOS = /iPad|iPhone|iPod/i.test(userAgent)

      if (isAndroid) {
        console.log('[useVideoThumbnail] Detected Android device, applying special attributes')

        // Android Chrome / WebView 必需属性
        video.setAttribute('playsinline', 'true')
        video.setAttribute('webkit-playsinline', 'true')

        // Android WebView (微信、QQ等)
        video.setAttribute('x5-video-player-type', 'h5')
        video.setAttribute('x5-video-player-fullscreen', 'false')  // 不全屏
        video.setAttribute('x5-video-orientation', 'portrait')       // 竖屏

        // 通用移动端属性
        video.playsInline = true

        // Android 特殊：禁用硬件加速可能导致的问题
        video.style.webkitTransform = 'translateZ(0)'
        video.style.transform = 'translateZ(0)'
      }

      if (isIOS) {
        console.log('[useVideoThumbnail] Detected iOS device, applying special attributes')

        // iOS Safari 必需属性
        video.setAttribute('playsinline', '')
        video.setAttribute('webkit-playsinline', '')

        // iOS WebView (微信、Safari等)
        video.setAttribute('x5-video-player-type', 'h5')
        video.setAttribute('x5-video-player-fullscreen', 'true')
      }

      // 所有移动设备通用
      if (isAndroid || isIOS) {
        video.setAttribute('preload', 'metadata')
        video.setAttribute('crossorigin', 'anonymous')
      }

      // 监听错误事件
      video.addEventListener('error', (e) => {
        console.error('[useVideoThumbnail] Video error:', e)
        reject(new Error('Video load failed'))
        video.remove()
      }, { once: true })

      // 设置视频源并开始加载
      video.src = videoUrl

      try {
        // 根据设备类型选择不同的捕获策略
        if (isMobile) {
          await captureFrameForMobile(video).then(resolve).catch(reject)
        } else {
          await captureFrameForDesktop(video).then(resolve).catch(reject)
        }
      } catch (err) {
        reject(err)
      }
    })

    // 存储加载任务
    loadingPromises.set(videoUrl, loadPromise)

    try {
      await loadPromise
    } catch (err) {
      error.value = err.message
      console.warn(`[useVideoThumbnail] ${videoUrl}:`, err.message)
    } finally {
      isLoading.value = false
      loadingPromises.delete(videoUrl)
    }

    return thumbnailUrl.value
  }

  // 自动开始截取
  if (videoUrl) {
    captureFrame()
  }

  // 组件卸载时清理
  onUnmounted(() => {
    cleanup()
  })

  return {
    thumbnailUrl,
    isLoading,
    error,
    captureFrame,
    retry: captureFrame
  }
}

/**
 * 预生成多个视频的封面（批量处理）
 * @param {Array<{id: string, url: string}>} videos - 视频列表
 * @returns {Map<string, string>} 封面 URL 映射
 */
export async function preloadThumbnails(videos) {
  const results = new Map()

  const promises = videos.map(async ({ id, url }) => {
    try {
      const { thumbnailUrl } = useVideoThumbnail(url)
      await new Promise(resolve => {
        const check = setInterval(() => {
          if (thumbnailUrl.value || !isLoading?.value) {
            clearInterval(check)
            resolve()
          }
        }, 100)
      })
      results.set(id, thumbnailUrl.value)
    } catch (err) {
      console.warn(`Preload thumbnail failed [${id}]:`, err.message)
    }
  })

  await Promise.allSettled(promises)
  return results
}

/**
 * 清除所有缓存的封面
 */
export function clearThumbnailCache() {
  thumbnailCache.forEach((entry) => {
    if (entry.url && entry.url.startsWith('blob:')) {
      URL.revokeObjectURL(entry.url)
    }
  })

  thumbnailCache.clear()
  loadingPromises.clear()

  console.log(`[useVideoThumbnail] Cache cleared (freed ${thumbnailCache.size} blob URLs)`)
}

export default useVideoThumbnail
