import { createApp, h, reactive } from 'vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

/**
 * 显示确认对话框
 *
 * 使用方式1：Promise 模式（推荐）
 * ```javascript
 * const result = await Modal.confirm({ title: '确认', content: '确定吗？' })
 * if (result) {
 *   // 用户点击了确定
 * }
 * ```
 *
 * 使用方式2：回调模式（向后兼容）
 * ```javascript
 * Modal.confirm({
 *   title: '确认',
 *   onConfirm: () => { ... },
 *   onCancel: () => { ... }
 * })
 * ```
 *
 * @param {Object} options - 配置选项
 * @param {string} options.title - 对话框标题
 * @param {string} options.content - 对话框内容
 * @param {string} options.type - 类型：info | warning | danger | success
 * @param {string} options.confirmText - 确认按钮文字
 * @param {string} options.cancelText - 取消按钮文字
 * @param {Function} [options.onConfirm] - 确定回调（可选，用于回调模式）
 * @param {Function} [options.onCancel] - 取消回调（可选，用于回调模式）
 * @returns {Promise<boolean>|undefined} - 返回 Promise（Promise模式）或 undefined（回调模式）
 */
function confirm(options = {}) {
  const {
    title = '确认操作',
    content = '确定要执行此操作吗？',
    type = 'info',
    confirmText = '确定',
    cancelText = '取消',
    onConfirm: externalOnConfirm,
    onCancel: externalOnCancel
  } = options

  // 判断使用哪种模式
  const useCallbackMode = typeof externalOnConfirm === 'function'

  return new Promise((resolve) => {
    // 创建容器元素
    const container = document.createElement('div')
    container.className = 'confirm-modal-wrapper'
    document.body.appendChild(container)

    // 状态管理
    let app = null

    // 清理函数
    const cleanup = () => {
      setTimeout(() => {
        if (app) {
          app.unmount()
          app = null
        }
        if (document.body.contains(container)) {
          document.body.removeChild(container)
        }
      }, 300)
    }

    // 统一处理关闭逻辑
    const handleClose = (isConfirmed) => {
      if (useCallbackMode) {
        // 回调模式：调用外部提供的回调函数
        if (isConfirmed && externalOnConfirm) {
          try {
            externalOnConfirm()
          } catch (error) {
            console.error('onConfirm 回调执行失败:', error)
          }
        } else if (!isConfirmed && externalOnCancel) {
          try {
            externalOnCancel()
          } catch (error) {
            console.error('onCancel 回调执行失败:', error)
          }
        }
        resolve(isConfirmed)
      } else {
        // Promise 模式：直接 resolve 结果
        resolve(isConfirmed)
      }

      cleanup()
    }

    // 创建 Vue 应用实例
    app = createApp({
      setup() {
        // 内部事件处理器
        const handleConfirm = () => {
          handleClose(true)
        }

        const handleCancel = () => {
          handleClose(false)
        }

        const handleCloseEvent = () => {
          handleClose(false)
        }

        // 渲染函数
        return () => h(ConfirmDialog, {
          title,
          content,
          type,
          confirmText,
          cancelText,
          onConfirm: handleConfirm,
          onCancel: handleCancel,
          onClose: handleCloseEvent
        })
      }
    })

    // 挂载应用
    try {
      app.mount(container)
    } catch (error) {
      console.error('确认对话框挂载失败:', error)
      resolve(false)
      cleanup()
    }
  })
}

// 导出对象（保持与原代码兼容）
const Modal = {
  confirm
}

export default Modal
export { confirm }
