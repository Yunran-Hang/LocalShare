import express from 'express'
import { registerDevice, updateNickname, getDeviceInfo } from '../controllers/deviceController.js'

const router = express.Router()

// 注册设备
router.post('/register', registerDevice)

// 更新昵称
router.put('/:id/nickname', updateNickname)

// 获取设备信息
router.get('/:id', getDeviceInfo)

export default router
