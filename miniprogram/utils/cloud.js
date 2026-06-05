/**
 * 云函数调用封装
 */
const callCloudFunction = (name, data = {}) => {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name,
      data
    }).then(res => {
      if (res.result && res.result.code === 0) {
        resolve(res.result.data)
      } else {
        reject(res.result || res)
      }
    }).catch(err => {
      reject(err)
    })
  })
}

/**
 * 物品相关操作
 */
const itemApi = {
  // 获取物品列表（支持筛选）
  list(params = {}) {
    return callCloudFunction('item', { action: 'list', ...params })
  },
  // 获取单个物品
  get(id) {
    return callCloudFunction('item', { action: 'get', id })
  },
  // 添加物品
  add(data) {
    return callCloudFunction('item', { action: 'add', data })
  },
  // 更新物品
  update(id, data) {
    return callCloudFunction('item', { action: 'update', id, data })
  },
  // 删除物品
  remove(id) {
    return callCloudFunction('item', { action: 'remove', id })
  },
  // 获取统计信息
  statistics() {
    return callCloudFunction('item', { action: 'statistics' })
  }
}

/**
 * 分类相关操作
 */
const categoryApi = {
  // 获取所有分类
  list() {
    return callCloudFunction('category', { action: 'list' })
  },
  // 添加分类
  add(data) {
    return callCloudFunction('category', { action: 'add', data })
  },
  // 更新分类
  update(id, data) {
    return callCloudFunction('category', { action: 'update', id, data })
  },
  // 删除分类
  remove(id) {
    return callCloudFunction('category', { action: 'remove', id })
  }
}

/**
 * 上传图片
 */
const uploadImage = (filePath) => {
  return new Promise((resolve, reject) => {
    const cloudPath = `items/${Date.now()}_${Math.random().toString(36).slice(-6)}.${filePath.match(/\.(\w+)$/)[1]}`
    wx.cloud.uploadFile({
      cloudPath,
      filePath
    }).then(res => {
      resolve(res.fileID)
    }).catch(err => {
      reject(err)
    })
  })
}

module.exports = {
  callCloudFunction,
  itemApi,
  categoryApi,
  uploadImage
}