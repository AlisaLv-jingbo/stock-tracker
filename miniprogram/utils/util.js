/**
 * 工具函数
 */

/**
 * 格式化日期为 YYYY-MM-DD
 */
const formatDate = (date) => {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * 获取当前日期 YYYY-MM-DD
 */
const getToday = () => {
  return formatDate(new Date())
}

/**
 * 获取日期差异（天数）
 */
const getDaysDiff = (date1, date2) => {
  const d1 = new Date(date1)
  const d2 = new Date(date2)
  return Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24))
}

/**
 * 判断物品过期状态
 * @param {string} expiryDate - 过期日期 YYYY-MM-DD
 * @param {number} remindDays - 提醒天数（30为默认，-1为不提醒）
 * @returns {object} { status: 'normal'|'warning'|'expired', days: number }
 */
const getExpiryStatus = (expiryDate, remindDays = 30) => {
  if (!expiryDate) return { status: 'normal', days: null }

  // -1 为不提醒，永远显示正常
  if (remindDays === -1) return { status: 'normal', days: null }
  
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const expiry = new Date(expiryDate)
  const diff = getDaysDiff(today, expiry)
  
  if (diff < 0) {
    return { status: 'expired', days: Math.abs(diff) }
  } else if (diff <= remindDays) {
    return { status: 'warning', days: diff }
  } else {
    return { status: 'normal', days: diff }
  }
}

/**
 * 获取过期状态显示文本
 */
const getExpiryText = (expiryDate, remindDays = 30) => {
  const { status, days } = getExpiryStatus(expiryDate, remindDays)
  if (status === 'expired') return `已过期 ${days} 天`
  if (status === 'warning') return `即将过期（剩余 ${days} 天）`
  if (days === null) return '未设置'
  return `剩余 ${days} 天`
}

/**
 * 显示确认弹窗
 */
const showConfirm = (title, content) => {
  return new Promise((resolve) => {
    wx.showModal({
      title,
      content,
      success(res) {
        resolve(res.confirm)
      }
    })
  })
}

/**
 * 显示成功提示
 */
const showSuccess = (title = '操作成功') => {
  wx.showToast({
    title,
    icon: 'success',
    duration: 1500
  })
}

/**
 * 生成唯一ID
 */
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}

module.exports = {
  formatDate,
  getToday,
  getDaysDiff,
  getExpiryStatus,
  getExpiryText,
  showConfirm,
  showSuccess,
  generateId
}