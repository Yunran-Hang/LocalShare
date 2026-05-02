import deviceService from '../services/deviceService.js'

// 注册设备
export const registerDevice = async (req, res) => {
  try {
    const { fingerprint, nickname, userAgent, screenInfo } = req.body
    
    // 获取客户端 IP
    const ip = req.ip || req.connection.remoteAddress || 'unknown'
    
    const result = await deviceService.register({
      fingerprint,
      nickname: nickname || '',
      userAgent: userAgent || req.headers['user-agent'] || '',
      screenInfo: screenInfo || '',
      ip
    })
    
    res.json({
      success: true,
      ...result
    })
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || '设备注册失败'
    })
  }
}

// 更新昵称
export const updateNickname = async (req, res) => {
  try {
    const { id } = req.params
    const { nickname } = req.body
    
    if (!nickname) {
      return res.status(400).json({
        success: false,
        message: '昵称不能为空'
      })
    }
    
    const result = await deviceService.updateNickname(id, nickname)
    
    res.json({
      success: true,
      ...result
    })
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || '更新昵称失败'
    })
  }
}

// 获取设备信息
export const getDeviceInfo = async (req, res) => {
  try {
    const { id } = req.params
    
    const deviceInfo = await deviceService.getDeviceInfo(id)
    
    if (!deviceInfo) {
      return res.status(404).json({
        success: false,
        message: '设备不存在'
      })
    }
    
    res.json({
      success: true,
      ...deviceInfo
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '获取设备信息失败'
    })
  }
}
