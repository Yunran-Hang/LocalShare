import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { createRequire } from 'module'

// Windows 系统优化（自动检测并调整参数）
import './src/utils/windowsOptimizer.js'

const require = createRequire(import.meta.url)
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// 导入路由
import deviceRoutes from './src/routes/deviceRoutes.js'
import fileRoutes from './src/routes/fileRoutes.js'

// 导入服务
import cleanupScheduler from './src/utils/cleanupScheduler.js'

// 配置
const PORT = process.env.PORT || 3000
const UPLOADS_DIR = join(__dirname, 'uploads')

// 创建 Express 应用
const app = express()

// 中间件
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}))
app.use(morgan('dev'))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// 静态文件服务（上传的文件）
app.use('/uploads', express.static(UPLOADS_DIR))

// 健康检查接口
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
    }
  })
})

// API 路由
app.use('/api/device', deviceRoutes)
app.use('/api/files', fileRoutes)

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('Server Error:', err.stack)
  
  if (err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: `文件上传错误: ${err.message}`
    })
  }
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err : undefined
  })
})

// 404 处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在',
    path: req.originalUrl
  })
})

// 启动服务器
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║                                          ║
║   📁 LocalShare - 文件共享服务已启动     ║
║                                          ║
║   📍 本地访问: http://localhost:${PORT}     ║
║   📁 上传目录: ${UPLOADS_DIR.padEnd(25)}║
║                                          ║
║   按 Ctrl+C 停止服务                     ║
║                                          ║
╚══════════════════════════════════════════╝
  `)

  // 启动定时清理任务
  cleanupScheduler.start()
})

export default app

