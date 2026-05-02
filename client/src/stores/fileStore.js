import { defineStore } from 'pinia'
import { ref } from 'vue'
import fileApi from '@/api/fileApi'

export const useFileStore = defineStore('file', () => {
  // 状态
  const files = ref([])
  const myFiles = ref([])
  const currentFile = ref(null)
  const isLoading = ref(false)
  const uploadProgress = ref({})
  const pagination = ref({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0
  })

  // 操作：获取所有共享文件列表
  const fetchFiles = async (params = {}) => {
    isLoading.value = true
    try {
      const response = await fileApi.getFileList({
        page: pagination.value.page,
        limit: pagination.value.limit,
        ...params
      })
      
      files.value = response.files
      pagination.value = {
        ...pagination.value,
        total: response.total,
        totalPages: Math.ceil(response.total / pagination.value.limit)
      }
      
      return response
    } catch (error) {
      console.error('获取文件列表失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 操作：获取我的上传文件
  const fetchMyFiles = async () => {
    isLoading.value = true
    try {
      const response = await fileApi.getMyFiles()
      myFiles.value = response.files
      return response
    } catch (error) {
      console.error('获取我的文件失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 操作：获取单个文件详情
  const fetchFileDetail = async (fileId) => {
    isLoading.value = true
    try {
      const response = await fileApi.getFileDetail(fileId)
      currentFile.value = response
      return response
    } catch (error) {
      console.error('获取文件详情失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 操作：取消分享
  const cancelShare = async (fileId) => {
    try {
      await fileApi.cancelShare(fileId)
      
      // 从列表中移除或标记为不可用
      const index = files.value.findIndex(f => f.fileId === fileId)
      if (index > -1) {
        files.value[index].isShared = false
      }
      
      return true
    } catch (error) {
      console.error('取消分享失败:', error)
      throw error
    }
  }

  // 操作：删除文件
  const deleteFile = async (fileId) => {
    try {
      await fileApi.deleteFile(fileId)
      
      // 从列表中移除
      files.value = files.value.filter(f => f.fileId !== fileId)
      myFiles.value = myFiles.value.filter(f => f.fileId !== fileId)
      
      return true
    } catch (error) {
      console.error('删除文件失败:', error)
      throw error
    }
  }

  // 更新上传进度
  const updateUploadProgress = (uploadId, progress) => {
    uploadProgress.value[uploadId] = progress
  }

  // 清除上传进度
  const clearUploadProgress = (uploadId) => {
    delete uploadProgress.value[uploadId]
  }

  return {
    files,
    myFiles,
    currentFile,
    isLoading,
    uploadProgress,
    pagination,
    fetchFiles,
    fetchMyFiles,
    fetchFileDetail,
    cancelShare,
    deleteFile,
    updateUploadProgress,
    clearUploadProgress
  }
})
