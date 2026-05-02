import fs from 'fs-extra'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import { v4 as uuidv4 } from 'uuid'
import config from '../config/index.js'
import storageService from './storageService.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const DATA_DIR = path.join(__dirname, '..', 'data')
const FILES_FILE = path.join(DATA_DIR, 'files.json')

// 确保数据目录存在
fs.ensureDirSync(DATA_DIR)

// ============================================
// 内存缓存系统 - 解决 EMFILE 问题
// ============================================

/**
 * 文件元数据缓存管理器
 * 减少对 files.json 的频繁读写操作
 */
class FileCacheManager {
  constructor() {
    this.cache = null           // 内存中的文件列表
    this.lastLoadTime = 0      // 最后一次从磁盘加载的时间
    this.isDirty = false       // 标记是否有未保存的修改
    this.saveTimeout = null    // 防抖定时器
    this.isSaving = false      // 是否正在保存中
    this.CACHE_TTL = 30000     // 缓存有效期：30秒（从5秒增加到30秒）
    this.SAVE_DEBOUNCE = 1000  // 保存防抖时间（1秒）
    this.cacheHits = 0         // 缓存命中次数统计
    this.cacheMisses = 0       // 缓存未命中次数统计
  }

  /**
   * 获取文件列表（优先从缓存读取）
   */
  async getFiles() {
    const now = Date.now()

    // 如果缓存存在且未过期，直接返回
    if (this.cache && (now - this.lastLoadTime) < this.CACHE_TTL) {
      this.cacheHits++
      if (this.cacheHits % 100 === 0) {  // 每100次命中输出一次日志
        console.log(`[FileCache] Cache hit #${this.cacheHits} (hit rate: ${this.getHitRate()}%)`)
      }
      return [...this.cache]  // 返回副本，防止外部修改影响缓存
    }

    // 缓存过期或不存在，从磁盘加载
    this.cacheMisses++
    console.log(`[FileCache] Cache miss #${this.cacheMisses}, loading from disk... (TTL: ${this.CACHE_TTL/1000}s, Age: ${((now - this.lastLoadTime)/1000).toFixed(1)}s)`)
    await this.loadFromDisk()
    return [...this.cache]
  }

  /**
   * 从磁盘加载文件元数据
   */
  async loadFromDisk() {
    try {
      if (await fs.pathExists(FILES_FILE)) {
        // 使用原生 fs 模块确保文件句柄正确关闭
        const data = await fs.readJson(FILES_FILE)
        this.cache = Array.isArray(data) ? data : []
      } else {
        this.cache = []
      }
      this.lastLoadTime = Date.now()
      return this.cache
    } catch (error) {
      console.error('[FileCache] Load from disk failed:', error)
      // 加载失败时返回空数组或使用旧缓存
      if (!this.cache) {
        this.cache = []
      }
      return this.cache
    }
  }

  /**
   * 更新文件列表（标记为脏数据，延迟保存）
   * @param {Array} newFiles - 新的文件列表
   * @param {boolean} immediate - 是否立即保存（默认 false）
   */
  async updateFiles(newFiles, immediate = false) {
    this.cache = newFiles
    this.isDirty = true

    if (immediate) {
      // 立即保存
      await this.saveToDisk()
    } else {
      // 延迟保存（防抖）
      this.scheduleSave()
    }
  }

  /**
   * 调度保存操作（防抖）
   */
  scheduleSave() {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout)
    }

    this.saveTimeout = setTimeout(async () => {
      await this.saveToDisk()
    }, this.SAVE_DEBOUNCE)
  }

  /**
   * 保存到磁盘
   */
  async saveToDisk() {
    if (!this.isDirty || this.isSaving || !this.cache) {
      return
    }

    this.isSaving = true
    try {
      console.log(`[FileCache] Saving ${this.cache.length} files to disk...`)
      await fs.writeJson(FILES_FILE, this.cache, { spaces: 2 })
      this.isDirty = false
      console.log(`[FileCache] Save completed ✓`)
    } catch (error) {
      console.error('[FileCache] Save to disk failed:', error)
      // 保存失败时不标记为已保存，下次会重试
    } finally {
      this.isSaving = false
    }
  }

  /**
   * 强制刷新（重新从磁盘加载）
   */
  async forceRefresh() {
    this.cache = null
    this.lastLoadTime = 0
    return this.getFiles()
  }

  /**
   * 立即保存所有脏数据（用于进程退出前）
   */
  async flush() {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout)
      this.saveTimeout = null
    }
    await this.saveToDisk()
  }

  /**
   * 获取缓存统计信息
   */
  getStats() {
    return {
      cacheSize: this.cache?.length || 0,
      isDirty: this.isDirty,
      isSaving: this.isSaving,
      lastLoadTime: this.lastLoadTime,
      age: Date.now() - this.lastLoadTime,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      hitRate: this.getHitRate(),
      CACHE_TTL: this.CACHE_TTL / 1000
    }
  }

  /**
   * 计算缓存命中率（百分比）
   */
  getHitRate() {
    const total = this.cacheHits + this.cacheMisses
    if (total === 0) return 0
    return ((this.cacheHits / total) * 100).toFixed(2)
  }
}

// 全局单例实例
const fileCache = new FileCacheManager()

// 进程退出时自动保存
process.on('SIGINT', async () => {
  console.log('\n[FileCache] Process exiting, flushing cache...')
  await fileCache.flush()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  console.log('\n[FileCache] Process terminating, flushing cache...')
  await fileCache.flush()
  process.exit(0)
})

// 兼容旧的 API（内部使用）
const readFilesMeta = () => fileCache.getFiles()
const writeFilesMeta = (files) => fileCache.updateFiles(files)

class FileService {
  // 获取文件列表（分页）
  async getFileList({ page = 1, limit = 12, type }) {
    let files = await fileCache.getFiles()

    // 过滤：只显示未过期且正在分享的文件
    const now = new Date()
    files = files.filter(file =>
      file.isShared &&
      new Date(file.expiresAt) > now &&
      fs.existsSync(file.path)
    )

    // 按类型过滤
    if (type && type !== 'all') {
      files = files.filter(file => file.type?.startsWith(type))
    }

    // 按上传时间倒序排列
    files.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))

    // 分页
    const total = files.length
    const totalPages = Math.ceil(total / limit)
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedFiles = files.slice(startIndex, endIndex)

    return {
      success: true,
      files: paginatedFiles,
      total,
      page,
      totalPages
    }
  }

  // 获取我的文件列表
  async getMyFiles(deviceId) {
    const files = await fileCache.getFiles()

    // 使用 uploaderId 字段匹配（因为 uploader 现在存储的是昵称）
    const myFiles = files.filter(file => file.uploaderId === deviceId)

    // 按上传时间倒序排列
    myFiles.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))

    return {
      success: true,
      files: myFiles
    }
  }

  // 获取单个文件详情
  async getFileDetail(fileId) {
    const files = await fileCache.getFiles()
    const file = files.find(f => f.fileId === fileId)

    if (!file) {
      return null
    }

    // 添加下载/流媒体 URL
    file.downloadUrl = `/api/file/${fileId}/download`
    file.streamUrl = `/api/file/${fileId}/stream`

    return file
  }

  // 初始化上传
  async initUpload({ deviceId, fileName, fileSize, fileType, fileHash, uploaderName }) {
    // 验证文件类型
    if (!config.upload.allowedTypes.includes(fileType)) {
      throw new Error(`不支持的文件类型: ${fileType}`)
    }

    // 验证文件大小
    if (fileSize > config.upload.maxFileSize) {
      throw new Error(`文件大小超过限制 (${config.upload.maxFileSize / 1024 / 1024 / 1024}GB)`)
    }

    // 检查存储空间
    const availableSpace = await storageService.getAvailableSpace()
    if (availableSpace < fileSize) {
      throw new Error('服务器存储空间不足')
    }

    // 检查是否已存在相同文件（秒传机制）
    const existingFile = await this.findExistingFile(fileHash)
    if (existingFile) {
      // 刷新过期时间
      await this.refreshExpiry(existingFile.fileId)

      return {
        uploadId: null,
        existingFile: {
          fileId: existingFile.fileId,
          originalName: existingFile.originalName,
          message: '文件已存在，无需重复上传'
        }
      }
    }

    // 生成上传会话 ID
    const uploadId = `upload-${Date.now()}-${uuidv4()}`

    // 创建临时上传目录
    const tempDir = path.join(config.upload.directory, 'temp', uploadId)
    await fs.ensureDir(tempDir)

    // 记录上传会话信息（包含上传者昵称）
    const uploadSession = {
      uploadId,
      deviceId,
      uploaderName,
      fileName,
      fileSize,
      fileType,
      fileHash,
      tempDir,
      chunksReceived: [],
      startTime: new Date().toISOString()
    }

    // 保存到临时文件
    const sessionFile = path.join(tempDir, 'session.json')
    await fs.writeJson(sessionFile, uploadSession, { spaces: 2 })

    return {
      uploadId,
      chunkSize: config.upload.chunkSize,
      message: '初始化成功，请开始上传分片'
    }
  }

  // 上传分片
  async uploadChunk(uploadId, chunkIndex, chunkBuffer) {
    const tempDir = path.join(config.upload.directory, 'temp', uploadId)
    const sessionFile = path.join(tempDir, 'session.json')

    // 检查上传会话是否存在
    if (!await fs.pathExists(sessionFile)) {
      throw new Error('上传会话不存在或已过期')
    }

    // 读取会话信息
    const session = await fs.readJson(sessionFile)

    // 检查是否已经接收过该分片
    if (session.chunksReceived.includes(chunkIndex)) {
      return {
        success: true,
        message: '分片已接收',
        duplicate: true
      }
    }

    // 保存分片数据
    const chunkFile = path.join(tempDir, `chunk-${chunkIndex}`)
    await fs.writeFile(chunkFile, chunkBuffer)

    // 更新会话信息
    session.chunksReceived.push(chunkIndex)
    await fs.writeJson(sessionFile, session, { spaces: 2 })

    return {
      success: true,
      message: `分片 ${chunkIndex} 接收成功`,
      receivedChunks: session.chunksReceived.length,
      totalChunks: Math.ceil(session.fileSize / config.upload.chunkSize)
    }
  }

  // 完成上传
  async completeUpload(uploadId, totalChunks) {
    const tempDir = path.join(config.upload.directory, 'temp', uploadId)
    const sessionFile = path.join(tempDir, 'session.json')

    // 检查会话是否存在
    if (!await fs.pathExists(sessionFile)) {
      throw new Error('上传会话不存在或已过期')
    }

    // 读取会话信息
    const session = await fs.readJson(sessionFile)

    // 验证所有分片都已接收
    const missingChunks = []
    for (let i = 0; i < totalChunks; i++) {
      if (!session.chunksReceived.includes(i)) {
        missingChunks.push(i)
      }
    }

    if (missingChunks.length > 0) {
      throw new Error(`缺少以下分片: ${missingChunks.join(', ')}`)
    }

    // 生成唯一文件ID
    const fileId = uuidv4()

    // 创建日期文件夹（按月组织）
    const dateFolder = new Date().toISOString().slice(0, 7)  // YYYY-MM
    const finalFilePath = path.join(config.upload.directory, dateFolder, `${fileId}-${session.fileName}`)

    // 确保目标目录存在
    await fs.ensureDir(path.dirname(finalFilePath))

    // 合并所有分片
    const writeStream = fs.createWriteStream(finalFilePath)

    for (let i = 0; i < totalChunks; i++) {
      const chunkFile = path.join(tempDir, `chunk-${i}`)
      const chunkData = await fs.readFile(chunkFile)
      writeStream.write(chunkData)
    }

    writeStream.end()

    // 等待写入完成
    await new Promise((resolve, reject) => {
      writeStream.on('finish', resolve)
      writeStream.on('error', reject)
    })

    // 创建文件元数据记录（使用昵称作为上传者显示名）
    const now = new Date()
    const expiresAt = new Date(now.getTime() + config.storage.defaultTTL)

    const fileMeta = {
      fileId,
      originalName: session.fileName,
      size: session.fileSize,
      type: session.fileType,
      hash: session.fileHash,
      uploader: session.uploaderName || '匿名用户',
      uploaderId: session.deviceId,
      uploadedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      isShared: true,
      shareCount: 0,
      path: finalFilePath
    }

    // 更新缓存（立即保存以确保数据持久化）
    const allFiles = await fileCache.getFiles()
    allFiles.push(fileMeta)
    await fileCache.updateFiles(allFiles, true)  // 立即保存

    // 清理临时文件
    await fs.remove(tempDir)

    console.log(`✅ File uploaded: ${session.fileName} (${this.formatSize(session.fileSize)})`)

    return {
      success: true,
      fileId,
      originalName: session.fileName,
      size: session.fileSize,
      downloadUrl: `/api/file/${fileId}/download`,
      streamUrl: `/api/file/${fileId}/stream`,
      message: '文件上传成功'
    }
  }

  // 取消分享
  async cancelShare(fileId, deviceId) {
    const files = await fileCache.getFiles()
    const fileIndex = files.findIndex(f => f.fileId === fileId)

    if (fileIndex === -1) {
      throw new Error('文件不存在')
    }

    const file = files[fileIndex]

    // 权限检查（使用 uploaderId 验证）
    if (file.uploaderId !== deviceId) {
      throw new Error('无权操作此文件')
    }

    // 标记为不可分享
    file.isShared = false
    file.cancelledAt = new Date().toISOString()

    await fileCache.updateFiles(files)
  }

  // 删除文件
  async deleteFile(fileId, deviceId) {
    const files = await fileCache.getFiles()
    const fileIndex = files.findIndex(f => f.fileId === fileId)

    if (fileIndex === -1) {
      throw new Error('文件不存在')
    }

    const file = files[fileIndex]

    // 权限检查（使用 uploaderId 验证）
    if (file.uploaderId !== deviceId) {
      throw new Error('无权删除此文件')
    }

    // 删除物理文件
    if (await fs.pathExists(file.path)) {
      await fs.remove(file.path)
    }

    // 从列表中移除
    files.splice(fileIndex, 1)

    await fileCache.updateFiles(files, true)  // 立即保存
  }

  // 查找已存在的文件（用于秒传）
  async findExistingFile(fileHash) {
    const files = await fileCache.getFiles()
    return files.find(f => f.hash === fileHash && f.isShared && new Date(f.expiresAt) > new Date())
  }

  // 刷新文件过期时间
  async refreshExpiry(fileId) {
    const files = await fileCache.getFiles()
    const file = files.find(f => f.fileId === fileId)

    if (file) {
      const newExpiresAt = new Date(Date.now() + config.storage.defaultTTL)
      file.expiresAt = newExpiresAt.toISOString()
      file.isShared = true
      file.cancelledAt = null

      await fileCache.updateFiles(files)
    }
  }

  // 增加下载次数
  async incrementDownloadCount(fileId) {
    const files = await fileCache.getFiles()
    const file = files.find(f => f.fileId === fileId)

    if (file) {
      file.shareCount = (file.shareCount || 0) + 1
      await fileCache.updateFiles(files)
    }
  }

  // 格式化文件大小
  formatSize(bytes) {
    if (!bytes || bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // 获取缓存统计（调试用）
  getCacheStats() {
    return fileCache.getStats()
  }

  // 强制刷新缓存（调试用）
  async refreshCache() {
    return fileCache.forceRefresh()
  }
}

export default new FileService()
