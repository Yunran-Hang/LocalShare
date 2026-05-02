/**
 * 生成设备唯一指纹
 * 基于 UserAgent、硬件信息、WebGL 等稳定特征生成哈希
 * 注意：使用纯JS实现，避免依赖 Web Crypto API（HTTP环境下不可用）
 */

export async function generateFingerprint() {
  const components = []

  // 1. User Agent（浏览器核心标识）
  components.push(`UA:${navigator.userAgent}`)

  // 2. 平台信息（操作系统）
  components.push(`PL:${navigator.platform}`)

  // 3. 语言设置
  components.push(`LANG:${navigator.language}`)

  // 4. 硬件并发数（CPU 核心数，非常稳定）
  if (navigator.hardwareConcurrency) {
    components.push(`HC:${navigator.hardwareConcurrency}`)
  }

  // 5. 设备内存（如果可用）
  if (navigator.deviceMemory) {
    components.push(`DM:${navigator.deviceMemory}`)
  }

  // 6. 触摸支持
  components.push(`T:${'ontouchstart' in window ? '1' : '0'}`)

  // 7. WebGL 渲染器信息（GPU 信息，高度唯一且稳定）
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    if (gl) {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
      if (debugInfo) {
        const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
        components.push(`GL:${renderer}`)
      }
    }
  } catch (e) {
    console.warn('WebGL 指纹采集失败:', e)
  }

  // 8. Canvas 指纹（渲染引擎特征）
  try {
    components.push(`CV:${getCanvasFingerprint()}`)
  } catch (e) {
    console.warn('Canvas 指纹采集失败:', e)
  }

  // 9. 音频上下文特征（AudioContext 指纹）
  try {
    components.push(`AUDIO:${getAudioFingerprint()}`)
  } catch (e) {
    console.warn('音频指纹采集失败:', e)
  }

  // 拼接所有组件
  const fingerprintString = components.join('|')

  // 统一使用纯 JavaScript 实现的 SHA-256（不依赖 Web Crypto API）
  const hashHex = sha256(fingerprintString)

  // 返回完整的哈希值（后端会截取前16位生成设备ID）
  return hashHex
}

/**
 * 纯 JavaScript 实现 SHA-256 哈希算法
 * 不依赖 Web Crypto API，可在任何环境下工作（包括 HTTP）
 *
 * @param {string} message - 要哈希的字符串
 * @returns {string} 64位十六进制字符串
 */
function sha256(message) {
  // 将字符串转换为字节数组
  const msgBuffer = new TextEncoder().encode(message)

  // 初始化哈希值（SHA-256 初始常量）
  let H0 = 0x6a09e667
  let H1 = 0xbb67ae85
  let H2 = 0x3c6ef372
  let H3 = 0xa54ff53a
  let H4 = 0x510e527f
  let H5 = 0x9b05688c
  let H6 = 0x1f83d9ab
  let H7 = 0x5be0cd19

  // 预处理：填充消息
  const bitLength = msgBuffer.length * 8

  // 添加填充位
  const buffer = new Uint8Array(msgBuffer.length + 1 + (64 - ((msgBuffer.length + 9) % 64)) % 64 + 8)
  buffer.set(msgBuffer)
  buffer[msgBuffer.length] = 0x80

  // 将消息长度（bits）添加到末尾（大端序）
  const view = new DataView(buffer.buffer, buffer.byteLength - 8)
  view.setUint32(0, Math.floor(bitLength / 0x100000000), false)
  view.setUint32(4, bitLength & 0xffffffff, false)

  // 处理每个 512-bit (64字节) 的块
  for (let offset = 0; offset < buffer.length; offset += 64) {
    const M = new Array(64)

    // 将块分解为16个32位字（大端序）
    for (let i = 0; i < 16; i++) {
      M[i] = (
        (buffer[offset + i * 4] << 24) |
        (buffer[offset + i * 4 + 1] << 16) |
        (buffer[offset + i * 4 + 2] << 8) |
        buffer[offset + i * 4 + 3]
      ) >>> 0
    }

    // 扩展为64个32位字
    for (let i = 16; i < 64; i++) {
      const s0 = rightRotate(M[i - 15], 7) ^ rightRotate(M[i - 15], 18) ^ (M[i - 15] >>> 3)
      const s1 = rightRotate(M[i - 2], 17) ^ rightRotate(M[i - 2], 19) ^ (M[i - 2] >>> 10)
      M[i] = (M[i - 16] + s0 + M[i - 7] + s1) >>> 0
    }

    // 初始化工作变量
    let a = H0, b = H1, c = H2, d = H3
    let e = H4, f = H5, g = H6, h = H7

    // 主循环（64轮）
    for (let i = 0; i < 64; i++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + K[i] + M[i]) >>> 0
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0

      h = g
      g = f
      f = e
      e = (d + temp1) >>> 0
      d = c
      c = b
      b = a
      a = (temp1 + temp2) >>> 0
    }

    // 更新哈希值
    H0 = (H0 + a) >>> 0
    H1 = (H1 + b) >>> 0
    H2 = (H2 + c) >>> 0
    H3 = (H3 + d) >>> 0
    H4 = (H4 + e) >>> 0
    H5 = (H5 + f) >>> 0
    H6 = (H6 + g) >>> 0
    H7 = (H7 + h) >>> 0
  }

  // 组合最终的哈希值（大端序）
  return [
    ('00000000' + H0.toString(16)).slice(-8),
    ('00000000' + H1.toString(16)).slice(-8),
    ('00000000' + H2.toString(16)).slice(-8),
    ('00000000' + H3.toString(16)).slice(-8),
    ('00000000' + H4.toString(16)).slice(-8),
    ('00000000' + H5.toString(16)).slice(-8),
    ('00000000' + H6.toString(16)).slice(-8),
    ('00000000' + H7.toString(16)).slice(-8)
  ].join('')
}

// 右旋转操作（用于 SHA-256）
function rightRotate(value, amount) {
  return (value >>> amount) | (value << (32 - amount))
}

// SHA-256 轮常量（前64个素数的立方根小数部分的前32位）
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
  0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
  0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
  0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
  0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]

function getCanvasFingerprint() {
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    canvas.width = 200
    canvas.height = 50

    ctx.textBaseline = 'top'
    ctx.font = '14px Arial'
    ctx.fillStyle = '#f60'
    ctx.fillRect(125, 1, 62, 20)
    ctx.fillStyle = '#069'
    ctx.fillText('LocalShare 📁', 2, 15)
    ctx.fillStyle = 'rgba(102, 204, 0, 0.7)'
    ctx.fillText('Device Fingerprint', 4, 35)

    return canvas.toDataURL()
  } catch (e) {
    return 'canvas-error'
  }
}

// 音频上下文指纹（基于音频处理器的特征）
function getAudioFingerprint() {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const analyser = audioContext.createAnalyser()
    const gain = audioContext.createGain()
    const processor = audioContext.createScriptProcessor(2048, 1, 1)

    gain.gain.value = 0
    oscillator.type = 'triangle'
    oscillator.frequency.value = 10000

    oscillator.connect(analyser)
    analyser.connect(processor)
    processor.connect(gain)
    gain.connect(audioContext.destination)

    oscillator.start(0)

    const fingerprint = [
      audioContext.sampleRate,
      analyser.fftSize,
      analyser.frequencyBinCount,
      maxFrequencyBinCount(analyser)
    ].join('-')

    oscillator.stop()
    audioContext.close()

    return fingerprint
  } catch (e) {
    return 'audio-error'
  }
}

// 获取最大频率 bin 数（音频处理器特征）
function maxFrequencyBinCount(analyser) {
  try {
    return Math.max(analyser.frequencyBinCount, 0)
  } catch (e) {
    return 0
  }
}

export default generateFingerprint
