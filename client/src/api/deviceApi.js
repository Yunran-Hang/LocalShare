import axios from 'axios'

const apiClient = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器：添加设备ID
apiClient.interceptors.request.use(
  (config) => {
    const deviceId = localStorage.getItem('deviceId')
    if (deviceId) {
      config.headers['X-Device-ID'] = deviceId
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器：统一错误处理
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.message || error.message || '网络错误'
    console.error('API Error:', message)
    return Promise.reject(new Error(message))
  }
)

// 设备相关 API
const deviceApi = {
  register: (data) => apiClient.post('/device/register', data),
  
  updateNickname: (deviceId, nickname) => 
    apiClient.put(`/device/${deviceId}/nickname`, { nickname }),
  
  getDeviceInfo: (deviceId) => apiClient.get(`/device/${deviceId}`)
}

export default deviceApi
