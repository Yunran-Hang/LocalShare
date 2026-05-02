// 服务配置
const config = {
  // 服务器端口
  port: process.env.PORT || 3000,
  
  // 上传配置
  upload: {
    // 分片大小 (字节)
    chunkSize: 5 * 1024 * 1024, // 5MB
    // 最大文件大小 (字节)
    maxFileSize: 2 * 1024 * 1024 * 1024, // 2GB
    // 允许的文件类型
    allowedTypes: [
      // 媒体文件（视频/音频）
      'video/mp4', 'video/webm', 'video/ogg', 'video/x-matroska',
      'video/x-msvideo', 'video/quicktime',
      'audio/mpeg', 'audio/wav', 'audio/ogg',
      // 文档
      'application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      // 图片
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      // 压缩包
      'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed'
    ],
    // 上传目录
    directory: './uploads'
  },
  
  // 存储配置
  storage: {
    // 默认过期时间 (毫秒) - 24小时
    defaultTTL: 24 * 60 * 60 * 1000,
    // 最大存储空间 (字节) - 10GB
    maxStorageSize: 10 * 1024 * 1024 * 1024,
    // 清理间隔 (毫秒) - 1小时
    cleanupInterval: 60 * 60 * 1000
  },
  
  // 设备配置
  device: {
    // 昵称长度限制
    nicknameMinLength: 2,
    nicknameMaxLength: 20
  }
}

export default config
