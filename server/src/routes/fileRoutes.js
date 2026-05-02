import express from 'express'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

import {
  getFileList,
  getMyFiles,
  getFileDetail,
  initUpload,
  uploadChunk,
  completeUpload,
  cancelShare,
  deleteFile,
  downloadFile,
  streamVideo
} from '../controllers/fileController.js'

const router = express.Router()

// 配置 Multer 用于分片上传
const storage = multer.memoryStorage()
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 单个分片最大 10MB
})

// 文件列表（公开） - GET /api/files
router.get('/', getFileList)

// 我的文件列表 - GET /api/files/my
router.get('/my', getMyFiles)

// 文件详情 - GET /api/files/:id
router.get('/:id', getFileDetail)

// 初始化上传 - POST /api/files/upload/init
router.post('/upload/init', initUpload)

// 上传分片 - POST /api/files/upload/chunk
router.post('/upload/chunk', upload.single('chunk'), uploadChunk)

// 完成上传 - POST /api/files/upload/complete
router.post('/upload/complete', completeUpload)

// 取消分享 - DELETE /api/files/:id/share
router.delete('/:id/share', cancelShare)

// 删除文件 - DELETE /api/files/:id
router.delete('/:id', deleteFile)

// 下载文件 - GET /api/files/:id/download
router.get('/:id/download', downloadFile)

// 文件流播放 - GET /api/files/:id/stream
router.get('/:id/stream', streamVideo)

export default router
