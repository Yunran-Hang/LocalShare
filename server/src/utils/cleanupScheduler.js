import cron from 'node-cron'
import fs from 'fs-extra'
import config from '../config/index.js'
import fileService from '../services/fileService.js'
import storageService from '../services/storageService.js'

class CleanupScheduler {
  constructor() {
    this.isRunning = false
    this.task = null
  }

  // 启动定时清理任务
  start() {
    if (this.isRunning) {
      console.log('⏰ 清理任务已在运行中')
      return
    }

    console.log(`🕐 启动自动清理任务 (间隔: ${config.storage.cleanupInterval / 1000 / 60 / 60} 小时)`)

    // 每小时执行一次清理
    this.task = cron.schedule('0 * * * *', async () => {
      await this.runCleanup()
    }, {
      scheduled: true,
      timezone: 'Asia/Shanghai'
    })

    this.isRunning = true
    
    // 启动时立即执行一次（可选）
    // setTimeout(() => this.runCleanup(), 5000)
  }

  // 停止清理任务
  stop() {
    if (this.task) {
      this.task.stop()
      this.isRunning = false
      console.log('⏹️ 自动清理任务已停止')
    }
  }

  // 执行清理逻辑
  async runCleanup() {
    const startTime = Date.now()
    console.log('\n🧹 开始执行定期清理任务...')
    
    try {
      // 1. 获取所有文件元数据
      const allFiles = await fileService.getAllFiles()
      
      if (allFiles.length === 0) {
        console.log('✅ 无需清理，暂无文件')
        return
      }

      let cleanedCount = 0
      let freedSpace = 0
      const now = new Date()
      const expiredFiles = []

      // 2. 筛选过期文件
      for (const file of allFiles) {
        if (!file.isShared) continue // 跳过已取消分享的
        
        const expiresAt = new Date(file.expiresAt)
        
        if (expiresAt <= now) {
          expiredFiles.push(file)
        }
      }

      console.log(`📋 发现 ${expiredFiles.length} 个过期文件`)

      // 3. 删除过期文件
      for (const file of expiredFiles) {
        try {
          // 删除物理文件
          const deleted = await storageService.cleanupFile(file.path)
          
          if (deleted) {
            // 更新元数据：标记为已删除
            await fileService.updateFileMeta(file.fileId, {
              isShared: false,
              deletedAt: now.toISOString(),
              reason: 'expired',
              deletedBy: 'system'
            })
            
            cleanedCount++
            freedSpace += file.size || 0
            
            console.log(`  🗑️ 已删除: ${file.originalName} (${formatSize(file.size)})`)
          }
        } catch (error) {
          console.error(`  ❌ 删除失败: ${file.originalName}`, error.message)
        }
      }

      // 4. 清理空目录
      await storageService.cleanupEmptyDirectories()

      // 5. 检查存储空间使用情况
      const stats = await storageService.getStorageStats()
      
      // 如果存储空间超过 90%，触发强制清理
      if (stats.isWarning || stats.isCritical) {
        console.warn(`\n⚠️ 存储空间使用率: ${stats.usagePercent}%`)
        
        if (stats.isCritical) {
          console.error('❌ 存储空间严重不足！开始强制清理最旧文件...')
          const forceResult = await storageService.forceCleanup()
          cleanedCount += forceResult.cleaned
          freedSpace += forceResult.freed
        }
      }

      // 6. 输出清理报告
      const duration = ((Date.now() - startTime) / 1000).toFixed(2)
      
      console.log(`\n✅ 清理完成:`)
      console.log(`   ⏱️  耗时: ${duration}s`)
      console.log(`   🗑️  删除文件数: ${cleanedCount}`)
      console.log(`   💾  释放空间: ${formatSize(freedSpace)}`)
      console.log(`   📊 存储使用率: ${stats.usagePercent}% (${formatSize(stats.used)} / ${formatSize(stats.total)})`)

    } catch (error) {
      console.error('❌ 清理任务执行失败:', error)
    }
  }

  // 手动触发清理（用于测试或管理接口）
  async manualCleanup() {
    console.log('🔧 手动触发清理任务')
    await this.runCleanup()
  }
}

// 格式化文件大小辅助函数
function formatSize(bytes) {
  if (!bytes || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export default new CleanupScheduler()
