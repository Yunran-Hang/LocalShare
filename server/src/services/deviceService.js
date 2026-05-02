import fs from 'fs-extra'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import { v4 as uuidv4 } from 'uuid'
import CryptoJS from 'crypto-js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const DATA_DIR = path.join(__dirname, '..', 'data')
const DEVICES_FILE = path.join(DATA_DIR, 'devices.json')

// 确保数据目录存在
fs.ensureDirSync(DATA_DIR)

// 读取设备数据
const readDevices = async () => {
  try {
    if (await fs.pathExists(DEVICES_FILE)) {
      return await fs.readJson(DEVICES_FILE)
    }
    return {}
  } catch (error) {
    console.error('读取设备数据失败:', error)
    return {}
  }
}

// 写入设备数据
const writeDevices = async (devices) => {
  await fs.writeJson(DEVICES_FILE, devices, { spaces: 2 })
}

class DeviceService {
  // 注册设备
  async register({ fingerprint, nickname, userAgent, screenInfo, ip }) {
    const devices = await readDevices()
    
    // 检查是否已存在相同指纹的设备（去重）
    let existingDeviceId = null
    
    for (const [deviceId, device] of Object.entries(devices)) {
      if (device.fingerprint === fingerprint) {
        existingDeviceId = deviceId
        break
      }
    }
    
    // 如果存在，返回已有设备ID
    if (existingDeviceId) {
      const existingDevice = devices[existingDeviceId]
      
      // 更新最后活跃时间
      existingDevice.lastActiveAt = new Date().toISOString()
      existingDevice.ip = ip
      
      // 如果提供了新昵称，则更新
      if (nickname && !existingDevice.nickname) {
        existingDevice.nickname = nickname
      }
      
      await writeDevices(devices)
      
      return {
        deviceId: existingDeviceId,
        nickname: existingDevice.nickname,
        createdAt: existingDevice.createdAt,
        isNew: false
      }
    }
    
    // 生成新的设备ID（基于指纹的稳定哈希）
    const deviceId = this.generateDeviceId(fingerprint)
    
    // 创建新设备记录
    devices[deviceId] = {
      deviceId,
      fingerprint,
      nickname: nickname || '',
      userAgent,
      screenInfo,
      ip,
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      fileCount: 0
    }
    
    await writeDevices(devices)
    
    return {
      deviceId,
      nickname: nickname || '',
      createdAt: devices[deviceId].createdAt,
      isNew: true
    }
  }

  // 更新昵称
  async updateNickname(deviceId, newNickname) {
    const devices = await readDevices()
    
    if (!devices[deviceId]) {
      throw new Error('设备不存在')
    }
    
    // 验证昵称长度
    if (newNickname.length < 2 || newNickname.length > 20) {
      throw new Error('昵称长度必须在 2-20 个字符之间')
    }
    
    // 简单的敏感词过滤
    const forbiddenWords = ['admin', '管理员', '系统', 'test']
    if (forbiddenWords.some(word => newNickname.toLowerCase().includes(word))) {
      throw new Error('昵称包含不允许的字符')
    }
    
    // XSS 过滤
    const sanitizedNickname = newNickname.replace(/[<>&"']/g, '')
    
    devices[deviceId].nickname = sanitizedNickname
    devices[deviceId].lastActiveAt = new Date().toISOString()
    
    await writeDevices(devices)
    
    return {
      nickname: sanitizedNickname,
      updatedAt: new Date().toISOString()
    }
  }

  // 获取设备信息
  async getDeviceInfo(deviceId) {
    const devices = await readDevices()
    const device = devices[deviceId]
    
    if (!device) {
      return null
    }
    
    // 获取该设备的文件数量（从文件服务获取）
    try {
      const fileService = (await import('./fileService.js')).default
      const files = await fileService.getMyFiles(deviceId)
      device.fileCount = files.files?.length || 0
    } catch (error) {
      console.error('获取文件数量失败:', error)
      device.fileCount = 0
    }
    
    return device
  }

  // 生成设备ID（基于指纹的稳定哈希，确保同一设备始终返回相同ID）
  generateDeviceId(fingerprint) {
    // 直接使用指纹的哈希作为设备ID，不加入时间戳或随机数
    const hash = CryptoJS.SHA256(fingerprint).toString()

    // 取前16位，格式化为 XXXX-XXXX-XXXX-XXXX
    const id = hash.substring(0, 16).toUpperCase()
    return `${id.slice(0, 4)}-${id.slice(4, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}`
  }
  
  // 获取所有设备（用于统计）
  async getAllDevices() {
    const devices = await readDevices()
    return Object.values(devices)
  }
}

export default new DeviceService()
