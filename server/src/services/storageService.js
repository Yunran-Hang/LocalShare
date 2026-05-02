import fs from 'fs-extra'
import path from 'path'
import os from 'os'
import config from '../config/index.js'

class StorageService {
  constructor() {
    this.uploadDir = config.upload.directory
    this.maxStorageSize = config.storage.maxStorageSize
  }

  // 获取可用空间
  async getAvailableSpace() {
    try {
      // 统计当前 uploads 目录的大小
      const currentUsage = await this.getCurrentUsage()
      return this.maxStorageSize - currentUsage
    } catch (error) {
      console.error('获取可用空间失败:', error)
      return this.maxStorageSize
    }
  }

  // 获取当前使用量
  async getCurrentUsage() {
    if (!await fs.pathExists(this.uploadDir)) {
      return 0
    }

    let totalSize = 0
    
    const walkDir = async (dir) => {
      const entries = await fs.readdir(dir, { withFileTypes: true })
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name)
        
        if (entry.isDirectory()) {
          await walkDir(fullPath)
        } else if (entry.isFile()) {
          try {
            const stats = await fs.stat(fullPath)
            totalSize += stats.size
          } catch (error) {
            console.warn(`无法获取文件大小: ${fullPath}`, error.message)
          }
        }
      }
    }
    
    await walkDir(this.uploadDir)
    return totalSize
  }

  // 获取存储统计信息
  async getStorageStats() {
    const currentUsage = await this.getCurrentUsage()
    const availableSpace = this.maxStorageSize - currentUsage
    const usagePercent = ((currentUsage / this.maxStorageSize) * 100).toFixed(2)
    
    return {
      total: this.maxStorageSize,
      used: currentUsage,
      available: availableSpace,
      usagePercent: parseFloat(usagePercent),
      isWarning: usagePercent > 80,
      isCritical: usagePercent > 95
    }
  }

  // 清理指定文件
  async cleanupFile(filePath) {
    try {
      if (await fs.pathExists(filePath)) {
        await fs.remove(filePath)
        console.log(`🧹 已清理文件: ${path.basename(filePath)}`)
        return true
      }
      return false
    } catch (error) {
      console.error(`清理文件失败: ${filePath}`, error)
      return false
    }
  }

  // 清理空目录
  async cleanupEmptyDirectories(baseDir = this.uploadDir) {
    try {
      if (!await fs.pathExists(baseDir)) return
      
      const entries = await fs.readdir(baseDir, { withFileTypes: true })
      
      for (const entry of entries) {
        const fullPath = path.join(baseDir, entry.name)
        
        if (entry.isDirectory()) {
          // 先递归清理子目录
          await this.cleanupEmptyDirectories(fullPath)
          
          // 检查是否为空目录
          const subEntries = await fs.readdir(fullPath)
          if (subEntries.length === 0) {
            await fs.remove(fullPath)
            console.log(`🧹 已清理空目录: ${fullPath}`)
          }
        }
      }
    } catch (error) {
      console.error('清理空目录失败:', error)
    }
  }

  // 强制清理最旧的文件（当空间不足时）
  async forceCleanup(requiredBytes = 100 * 1024 * 1024) {
    // 默认释放 100MB 空间
    const availableSpace = await this.getAvailableSpace()
    
    if (availableSpace >= requiredBytes) {
      return { cleaned: 0, freed: 0 }
    }
    
    console.warn(`⚠️ 存储空间不足，开始强制清理...`)
    
    const fileService = (await import('./fileService.js')).default
    const files = await fileService.getAllFiles()
    
    // 按上传时间排序（最旧的在前）
    files.sort((a, b) => new Date(a.uploadedAt) - new Date(b.uploadedAt))
    
    let cleanedCount = 0
    let freedSpace = 0
    
    for (const file of files) {
      if (freedSpace >= requiredBytes - availableSpace) break
      
      try {
        // 删除物理文件
        await this.cleanupFile(file.path)
        
        // 更新元数据（标记为已删除）
        await fileService.updateFileMeta(file.fileId, {
          isShared: false,
          deletedAt: new Date().toISOString(),
          reason: 'auto-cleanup'
        })
        
        freedSpace += file.size || 0
        cleanedCount++
        
        console.log(`🗑️ 强制删除: ${file.originalName}`)
      } catch (error) {
        console.error(`强制清理文件失败: ${file.originalName}`, error)
      }
    }
    
    // 清理空目录
    await this.cleanupEmptyDirectories()
    
    return {
      cleaned: cleanedCount,
      freed: freedSpace
    }
  }
}

export default new StorageService()
