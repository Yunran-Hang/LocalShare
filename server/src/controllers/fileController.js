import fileService from '../services/fileService.js'
import path from 'path'
import fs from 'fs-extra'

// 获取所有共享文件列表
export const getFileList = async (req, res) => {
  try {
    const { page = 1, limit = 12, type } = req.query
    
    const result = await fileService.getFileList({
      page: parseInt(page),
      limit: parseInt(limit),
      type
    })
    
    res.json(result)
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '获取文件列表失败'
    })
  }
}

// 获取我的文件列表
export const getMyFiles = async (req, res) => {
  try {
    const deviceId = req.headers['x-device-id']
    
    if (!deviceId) {
      return res.status(401).json({
        success: false,
        message: '未识别的设备'
      })
    }
    
    const result = await fileService.getMyFiles(deviceId)
    res.json(result)
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '获取我的文件失败'
    })
  }
}

// 获取文件详情
export const getFileDetail = async (req, res) => {
  try {
    const { id } = req.params
    
    const fileInfo = await fileService.getFileDetail(id)
    
    if (!fileInfo) {
      return res.status(404).json({
        success: false,
        message: '文件不存在或已过期'
      })
    }
    
    // 检查是否过期
    if (new Date(fileInfo.expiresAt) < new Date()) {
      return res.status(410).json({
        success: false,
        message: '文件已过期'
      })
    }
    
    res.json(fileInfo)
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '获取文件详情失败'
    })
  }
}

// 初始化上传
export const initUpload = async (req, res) => {
  try {
    const deviceId = req.headers['x-device-id']
    const { fileName, fileSize, fileType, fileHash, uploaderName } = req.body

    if (!deviceId) {
      return res.status(401).json({
        success: false,
        message: '未识别的设备'
      })
    }

    const result = await fileService.initUpload({
      deviceId,
      fileName,
      fileSize: parseInt(fileSize),
      fileType,
      fileHash,
      uploaderName: uploaderName || '匿名用户'
    })
    
    res.json(result)
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || '初始化上传失败'
    })
  }
}

// 上传分片
export const uploadChunk = async (req, res) => {
  try {
    const { uploadId, chunkIndex } = req.body
    const chunk = req.file
    
    if (!chunk) {
      return res.status(400).json({
        success: false,
        message: '未找到分片数据'
      })
    }
    
    const result = await fileService.uploadChunk(uploadId, parseInt(chunkIndex), chunk.buffer)
    
    res.json(result)
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || '分片上传失败'
    })
  }
}

// 完成上传
export const completeUpload = async (req, res) => {
  try {
    const { uploadId, totalChunks } = req.body
    
    const result = await fileService.completeUpload(uploadId, parseInt(totalChunks))
    
    res.json(result)
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || '完成上传失败'
    })
  }
}

// 取消分享
export const cancelShare = async (req, res) => {
  try {
    const { id } = req.params
    const deviceId = req.headers['x-device-id']
    
    if (!deviceId) {
      return res.status(401).json({
        success: false,
        message: '未识别的设备'
      })
    }
    
    await fileService.cancelShare(id, deviceId)
    
    res.json({
      success: true,
      message: '已取消分享'
    })
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || '取消分享失败'
    })
  }
}

// 删除文件
export const deleteFile = async (req, res) => {
  try {
    const { id } = req.params
    const deviceId = req.headers['x-device-id']
    
    if (!deviceId) {
      return res.status(401).json({
        success: false,
        message: '未识别的设备'
      })
    }
    
    await fileService.deleteFile(id, deviceId)
    
    res.json({
      success: true,
      message: '文件已删除'
    })
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || '删除文件失败'
    })
  }
}

// 下载文件
export const downloadFile = async (req, res) => {
  let fileStream = null  // 用于跟踪文件流以便清理

  try {
    const { id } = req.params

    const fileInfo = await fileService.getFileDetail(id)

    if (!fileInfo || !fs.existsSync(fileInfo.path)) {
      return res.status(404).json({
        success: false,
        message: '文件不存在或已删除'
      })
    }

    // 检查是否过期
    if (new Date(fileInfo.expiresAt) < new Date()) {
      return res.status(410).json({
        success: false,
        message: '文件已过期'
      })
    }

    // 更新下载次数
    await fileService.incrementDownloadCount(id)

    // 设置响应头，强制下载
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileInfo.originalName)}`)
    res.setHeader('Content-Type', fileInfo.type || 'application/octet-stream')
    res.setHeader('Content-Length', fileInfo.size)

    // 流式传输文件（带完整资源管理）
    fileStream = fs.createReadStream(fileInfo.path)

    // ✅ 关键修复1：监听响应完成事件，关闭文件流
    res.on('finish', () => {
      console.log('[Download] Response finished, closing stream')
      if (fileStream && !fileStream.destroyed) {
        fileStream.destroy()
      }
    })

    // ✅ 关键修复2：监听客户端断开连接
    req.on('close', () => {
      console.log('[Download] Client disconnected, cleaning up')
      if (fileStream && !fileStream.destroyed) {
        fileStream.destroy()
      }
    })

    // 管道传输
    fileStream.pipe(res)

    // 错误处理
    fileStream.on('error', (err) => {
      console.error('文件读取错误:', err)
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: '文件读取错误' })
      } else {
        res.end()
      }
    })

  } catch (error) {
    console.error('[Download] Error:', error)
    // 确保出错时也清理资源
    if (fileStream && !fileStream.destroyed) {
      fileStream.destroy()
    }
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: error.message || '下载失败'
      })
    }
  }
}

// 文件流播放（支持 Range 请求）
export const streamVideo = async (req, res) => {
  let fileStream = null  // 用于跟踪文件流以便清理

  try {
    const { id } = req.params

    const fileInfo = await fileService.getFileDetail(id)

    if (!fileInfo || !fs.existsSync(fileInfo.path)) {
      return res.status(404).json({
        success: false,
        message: '文件不存在或已删除'
      })
    }

    // 检查是否为支持流式传输的文件（视频/音频/文档）
    const supportedTypes = [
      'video/',       // 视频文件
      'audio/',       // 音频文件
      'application/pdf',  // PDF文档
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',  // Word
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',  // Excel
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'  // PPT
    ]

    const isSupported = supportedTypes.some(type => fileInfo.type?.startsWith(type) || fileInfo.type === type)

    if (!isSupported) {
      return res.status(400).json({
        success: false,
        message: '该文件不支持在线预览，请使用下载功能'
      })
    }

    // 检查是否过期
    if (new Date(fileInfo.expiresAt) < new Date()) {
      return res.status(410).json({
        success: false,
        message: '文件已过期'
      })
    }

    const fileSize = fileInfo.size
    const range = req.headers.range

    // ✅ 关键修复：统一资源管理逻辑
    const cleanupStream = () => {
      if (fileStream && !fileStream.destroyed) {
        console.log('[VideoStream] Destroying file stream')
        fileStream.destroy()
      }
    }

    // 监听响应完成（无论成功还是失败）
    res.on('finish', () => {
      console.log('[VideoStream] Response finished')
      cleanupStream()
    })

    // 监听客户端断开连接（用户切换页面等）
    req.on('close', () => {
      console.log('[VideoStream] Client disconnected, cleaning up')
      cleanupStream()
    })

    if (range) {
      // 处理 Range 请求（分段加载）
      const parts = range.replace(/bytes=/, '').split('-')
      const start = parseInt(parts[0], 10)
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1
      const chunksize = end - start + 1

      res.status(206) // Partial Content
      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`)
      res.setHeader('Accept-Ranges', 'bytes')
      res.setHeader('Content-Length', chunksize)
      res.setHeader('Content-Type', fileInfo.type)
      res.setHeader('Content-Disposition', 'inline')

      fileStream = fs.createReadStream(fileInfo.path, { start, end })
      fileStream.pipe(res)

      fileStream.on('error', (err) => {
        console.error('[FileStreamer] Read error:', err)
        cleanupStream()
        if (!res.headersSent) {
          res.status(500).json({ success: false, message: '文件读取错误' })
        } else {
          res.end()
        }
      })

    } else {
      // 完整文件流
      res.setHeader('Content-Length', fileSize)
      res.setHeader('Content-Type', fileInfo.type)
      res.setHeader('Accept-Ranges', 'bytes')
      res.setHeader('Content-Disposition', 'inline')

      fileStream = fs.createReadStream(fileInfo.path)
      fileStream.pipe(res)

      fileStream.on('error', (err) => {
        console.error('[FileStreamer] Read error:', err)
        cleanupStream()
        if (!res.headersSent) {
          res.status(500).json({ success: false, message: '文件读取错误' })
        } else {
          res.end()
        }
      })
    }

  } catch (error) {
    console.error('[FileStreamer] Error:', error)
    // 确保出错时也清理资源
    if (fileStream && !fileStream.destroyed) {
      fileStream.destroy()
    }
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: error.message || '文件预览失败'
      })
    }
  }
}
