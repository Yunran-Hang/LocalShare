/**
 * 文档预览 Composable
 * 提供统一的文档预览功能，包含：
 * - 懒加载策略
 * - 缓存机制
 * - 错误处理和重试
 * - 三端兼容性优化
 */

import { ref, computed } from 'vue'

// 文档类型常量
export const DOCUMENT_TYPES = {
  PDF: 'application/pdf',
  WORD_DOC: 'application/msword',
  WORD_DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  EXCEL_XLS: 'application/vnd.ms-excel',
  EXCEL_XLSX: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  PPT_PPT: 'application/vnd.ms-powerpoint',
  PPT_PPTX: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
}

// 文档类型分类
export const DOCUMENT_CATEGORIES = {
  PDF: [DOCUMENT_TYPES.PDF],
  WORD: [DOCUMENT_TYPES.WORD_DOC, DOCUMENT_TYPES.WORD_DOCX],
  EXCEL: [DOCUMENT_TYPES.EXCEL_XLS, DOCUMENT_TYPES.EXCEL_XLSX],
  PPT: [DOCUMENT_TYPES.PPT_PPT, DOCUMENT_TYPES.PPT_PPTX]
}

// 所有支持的文档类型
const ALL_SUPPORTED_TYPES = [
  ...DOCUMENT_CATEGORIES.PDF,
  ...DOCUMENT_CATEGORIES.WORD,
  ...DOCUMENT_CATEGORIES.EXCEL,
  ...DOCUMENT_CATEGORIES.PPT
]

// 库加载状态缓存（避免重复加载）
const libraryCache = new Map()

// 预览结果缓存（LRU）
const previewCache = new Map()
const MAX_CACHE_SIZE = 10

/**
 * 检查文件是否为支持预览的文档类型
 */
export function isSupportedDocumentType(mimeType) {
  return ALL_SUPPORTED_TYPES.includes(mimeType)
}

/**
 * 获取文档类别
 */
export function getDocumentCategory(mimeType) {
  for (const [category, types] of Object.entries(DOCUMENT_CATEGORIES)) {
    if (types.includes(mimeType)) {
      return category.toLowerCase()
    }
  }
  return null
}

/**
 * 获取文档类型的显示名称
 */
export function getDocumentTypeName(mimeType) {
  const names = {
    [DOCUMENT_TYPES.PDF]: 'PDF 文档',
    [DOCUMENT_TYPES.WORD_DOC]: 'Word 文档 (97-2003)',
    [DOCUMENT_TYPES.WORD_DOCX]: 'Word 文档',
    [DOCUMENT_TYPES.EXCEL_XLS]: 'Excel 表格 (97-2003)',
    [DOCUMENT_TYPES.EXCEL_XLSX]: 'Excel 表格',
    [DOCUMENT_TYPES.PPT_PPT]: 'PPT 演示文稿 (97-2003)',
    [DOCUMENT_TYPES.PPT_PPTX]: 'PPT 演示文稿'
  }
  return names[mimeType] || '未知文档'
}

/**
 * 判断当前设备是否为移动端
 */
export function isMobileDevice() {
  if (typeof window === 'undefined') return false
  
  const userAgent = navigator.userAgent || ''
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)
}

/**
 * 判断当前设备是否为平板
 */
export function isTabletDevice() {
  if (typeof window === 'undefined') return false
  
  const userAgent = navigator.userAgent || ''
  const isAndroidTablet = /Android/i.test(userAgent) && !/Mobile/i.test(userAgent)
  const isIPad = /iPad/i.test(userAgent)
  
  return isAndroidTablet || isIPad
}

/**
 * 懒加载库（带缓存）
 */
async function loadLibrary(libraryName, importFn) {
  // 检查缓存
  if (libraryCache.has(libraryName)) {
    return libraryCache.get(libraryName)
  }

  try {
    console.log(`[useDocumentPreview] Loading library: ${libraryName}`)
    const lib = await importFn()
    
    // 存入缓存
    libraryCache.set(libraryName, lib)
    
    return lib
  } catch (error) {
    console.error(`[useDocumentPreview] Failed to load ${libraryName}:`, error)
    throw error
  }
}

/**
 * Mammoth.js (Word) 库加载器
 */
export async function loadMammoth() {
  return loadLibrary('mammoth', () => import('mammoth/mammoth.browser.js'))
}

/**
 * SheetJS (Excel) 库加载器
 */
export async function loadSheetJs() {
  return loadLibrary('xlsx', () => import('xlsx'))
}

/**
 * 清理最旧的缓存条目
 */
function evictOldestCache() {
  if (previewCache.size < MAX_CACHE_SIZE) return

  let oldestKey = null
  let oldestTime = Infinity

  previewCache.forEach((value, key) => {
    if (value.timestamp < oldestTime) {
      oldestTime = value.timestamp
      oldestKey = key
    }
  })

  if (oldestKey) {
    previewCache.delete(oldestKey)
    console.log(`[useDocumentPreview] Cache evicted: ${oldestKey}`)
  }
}

/**
 * 使用文档预览 Composable
 *
 * @param {Object} options - 配置选项
 * @param {string} options.fileUrl - 文件URL
 * @param {string} options.fileName - 文件名
 * @param {string} options.fileType - MIME类型
 * @param {number} options.maxRetries - 最大重试次数（默认2）
 * @param {number} options.retryDelay - 重试延迟ms（默认1000）
 */
export function useDocumentPreview(options = {}) {
  const {
    fileUrl,
    fileName,
    fileType,
    maxRetries = 2,
    retryDelay = 1000
  } = options

  // 状态
  const isLoading = ref(false)
  const isLoaded = ref(false)
  const error = ref(null)
  const progress = ref(0)
  const retryCount = ref(0)

  // 计算属性
  const category = computed(() => getDocumentCategory(fileType))
  const displayName = computed(() => getDocumentTypeName(fileType))
  const isSupported = computed(() => isSupportedDocumentType(fileType))
  const canPreviewOnline = computed(() => {
    // PPT 在移动端不支持在线预览
    if (category.value === 'ppt' && isMobileDevice()) {
      return false
    }
    return isSupported.value
  })

  /**
   * 开始预览
   */
  const startPreview = async () => {
    if (!fileUrl || !isSupported.value) {
      error.value = new Error('不支持的文件类型')
      return false
    }

    // 检查缓存
    const cacheKey = `${fileUrl}-${fileType}`
    if (previewCache.has(cacheKey)) {
      console.log('[useDocumentPreview] Using cached result')
      return true
    }

    isLoading.value = true
    error.value = null
    progress.value = 0
    retryCount.value = 0

    try {
      await attemptPreview()
      
      // 成功：存入缓存
      previewCache.set(cacheKey, {
        data: true,
        timestamp: Date.now()
      })
      evictOldestCache()

      isLoaded.value = true
      isLoading.value = false
      return true

    } catch (err) {
      handlePreviewError(err)
      return false
    }
  }

  /**
   * 尝试预览（带重试）
   */
  const attemptPreview = async () => {
    let lastError = null

    for (let i = 0; i <= maxRetries; i++) {
      try {
        if (i > 0) {
          console.log(`[useDocumentPreview] Retry ${i}/${maxRetries}`)
          await new Promise(resolve => setTimeout(resolve, retryDelay))
          retryCount.value = i
        }

        // 根据文档类型调用不同的预览方法
        switch (category.value) {
          case 'pdf':
            // PDF 使用浏览器原生 iframe 渲染，无需加载额外库
            break
          case 'word':
            await loadMammoth()
            break
          case 'excel':
            await loadSheetJs()
            break
          case 'ppt':
            // PPT 不需要额外库（使用 iframe）
            break
          default:
            throw new Error(`未实现的文档类型: ${category.value}`)
        }

        progress.value = 100
        return // 成功

      } catch (err) {
        lastError = err
        console.warn(`[useDocumentPreview] Attempt ${i + 1} failed:`, err.message)
        
        if (i === maxRetries) {
          throw lastError
        }
      }
    }
  }

  /**
   * 处理预览错误
   */
  const handlePreviewError = (err) => {
    console.error('[useDocumentPreview] Preview failed:', err)
    error.value = err
    isLoading.value = false
    
    // 提供用户友好的错误信息
    if (err.message.includes('Failed to fetch')) {
      error.value = new Error('网络连接失败，请检查网络后重试')
    } else if (err.message.includes('timeout')) {
      error.value = new Error('加载超时，文件可能过大或网络较慢')
    }
  }

  /**
   * 取消预览
   */
  const cancelPreview = () => {
    isLoading.value = false
    error.value = new Error('用户取消了预览')
  }

  /**
   * 重试预览
   */
  const retryPreview = () => {
    if (!isLoading.value) {
      startPreview()
    }
  }

  /**
   * 重置状态
   */
  const reset = () => {
    isLoading.value = false
    isLoaded.value = false
    error.value = null
    progress.value = 0
    retryCount.value = 0
  }

  return {
    // 状态
    isLoading,
    isLoaded,
    error,
    progress,
    retryCount,

    // 计算属性
    category,
    displayName,
    isSupported,
    canPreviewOnline,

    // 方法
    startPreview,
    cancelPreview,
    retryPreview,
    reset
  }
}

// 清除所有缓存（在应用卸载时调用）
export function clearAllCaches() {
  libraryCache.clear()
  previewCache.clear()
  console.log('[useDocumentPreview] All caches cleared')
}

export default useDocumentPreview
