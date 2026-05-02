import axios from 'axios'

const apiClient = axios.create({
  baseURL: '/api',
  timeout: 60000, // 文件操作可能需要更长时间
})

// 请求拦截器
apiClient.interceptors.request.use((config) => {
  const deviceId = localStorage.getItem('deviceId')
  if (deviceId) {
    config.headers['X-Device-ID'] = deviceId
  }
  return config
})

// 响应拦截器
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.message || error.message || '操作失败'
    return Promise.reject(new Error(message))
  }
)

const fileApi = {
  // 获取文件列表 - GET /api/files
  getFileList: (params) => apiClient.get('/files', { params }),

  // 获取我的文件 - GET /api/files/my
  getMyFiles: () => apiClient.get('/files/my'),

  // 获取文件详情 - GET /api/files/:id
  getFileDetail: (fileId) => apiClient.get(`/files/${fileId}`),

  // 初始化上传 - POST /api/files/upload/init
  initUpload: (data) => apiClient.post('/files/upload/init', data),

  // 上传分片 - POST /api/files/upload/chunk
  uploadChunk: (uploadId, chunkIndex, chunk) => {
    const formData = new FormData()
    formData.append('uploadId', uploadId)
    formData.append('chunkIndex', chunkIndex)
    formData.append('chunk', chunk)

    return apiClient.post('/files/upload/chunk', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => ({
        loaded: progressEvent.loaded,
        total: progressEvent.total
      })
    })
  },

  // 完成上传 - POST /api/files/upload/complete
  completeUpload: (uploadId, totalChunks) =>
    apiClient.post('/files/upload/complete', { uploadId, totalChunks }),

  // 取消分享 - DELETE /api/files/:id/share
  cancelShare: (fileId) => apiClient.delete(`/files/${fileId}/share`),

  // 删除文件 - DELETE /api/files/:id
  deleteFile: (fileId) => apiClient.delete(`/files/${fileId}`),

  // 获取下载链接 - /api/files/:id/download
  getDownloadUrl: (fileId) => `/api/files/${fileId}/download`,

  // 获取播放链接 - /api/files/:id/stream
  getStreamUrl: (fileId) => `/api/files/${fileId}/stream`
}

export default fileApi
