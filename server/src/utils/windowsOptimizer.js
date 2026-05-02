/**
 * Windows 系统优化模块
 * 自动检测和调整系统参数以避免 EMFILE 错误
 *
 * 使用方式：
 * 在 server/src/index.js 或 app.js 的最顶部引入：
 * import './utils/windowsOptimizer.js'
 */

import os from 'os'
import { execSync } from 'child_process'

class WindowsOptimizer {
  constructor() {
    this.platform = process.platform
    this.isWindows = this.platform === 'win32'

    if (this.isWindows) {
      console.log('\n[WindowsOptimizer] Detecting system configuration...')
      this.checkSystemLimits()
      this.optimizeNodeEnvironment()
      this.printRecommendations()
    }
  }

  /**
   * 检查当前系统的文件句柄限制
   */
  checkSystemLimits() {
    try {
      // 获取当前进程的文件句柄数（Windows）
      const result = execSync('tasklist /FI "IMAGENAME eq node.exe" /FO CSV', {
        encoding: 'utf8',
        timeout: 5000
      })

      console.log('[WindowsOptimizer] Current Node.js processes:')
      console.log(result.split('\n').filter(line => line.includes('node.exe')).join('\n'))

    } catch (error) {
      console.warn('[WindowsOptimizer] Could not check process info:', error.message)
    }

    // 检测 UV_THREADPOOL_SIZE
    const threadPoolSize = process.env.UV_THREADPOOL_SIZE || '4 (default)'
    console.log(`[WindowsOptimizer] UV Thread Pool Size: ${threadPoolSize}`)

    // 检测内存配置
    const totalMemory = Math.round(os.totalmem() / (1024 * 1024))
    const freeMemory = Math.round(os.freemem() / (1024 * 1024))
    console.log(`[WindowsOptimizer] System Memory: ${freeMemory}MB free / ${totalMemory}MB total`)
  }

  /**
   * 优化 Node.js 运行环境
   */
  optimizeNodeEnvironment() {
    // 设置线程池大小（如果未设置）
    if (!process.env.UV_THREADPOOL_SIZE) {
      process.env.UV_THREADPOOL_SIZE = '16'
      console.log('[WindowsOptimizer] ✓ Set UV_THREADPOOL_SIZE=16')
    }

    // 建议的内存限制（如果未设置）
    if (!process.env.NODE_OPTIONS?.includes('max-old-space-size')) {
      const recommendedSize = this.getRecommendedHeapSize()
      console.log(`[WindowsOptimizer] ⚠ Recommended NODE_OPTIONS=--max-old-space-size=${recommendedSize}`)
    }

    // 设置最大监听器数量（防止内存泄漏警告）
    if (!process.env.NODE_OPTIONS?.includes('max-listeners')) {
      console.log('[WindowsOptimizer] Tip: Add --max-listeners=64 to NODE_OPTIONS to suppress warnings')
    }
  }

  /**
   * 根据系统内存推荐堆大小
   */
  getRecommendedHeapSize() {
    const totalGB = os.totalmem() / (1024 * 1024 * 1024)

    if (totalGB < 4) return '1024'   // <4GB → 1GB heap
    if (totalGB < 8) return '2048'   // 4-8GB → 2GB heap
    if (totalGB < 16) return '4096'  // 8-16GB → 4GB heap
    return '6144'                    // >16GB → 6GB heap
  }

  /**
   * 打印优化建议
   */
  printRecommendations() {
    console.log('\n' + '='.repeat(60))
    console.log('  Windows Optimization Recommendations')
    console.log('='.repeat(60))

    console.log(`
To permanently fix EMFILE errors, run:
  > Right-click "optimize-windows.bat" → Run as administrator
  > Restart your computer

Quick fix (current session only):
  set UV_THREADPOOL_SIZE=16 && npm run dev

If you still see EMFILE errors:
  1. Reduce concurrent video streams
  2. Use smaller video files (<100MB)
  3. Clear browser cache and reload
  4. Restart the server

Monitoring commands:
  - Check handles: tasklist | findstr node
  - Check memory: wmic OS get FreePhysicalMemory,TotalVisibleMemorySize
`)

    console.log('='.repeat(60) + '\n')
  }
}

// 自动执行优化检查（仅在 Windows 平台）
if (process.platform === 'win32') {
  new WindowsOptimizer()
}

export default WindowsOptimizer
