// pages/detail/detail.js
const { itemApi } = require('../../utils/cloud')
const { getExpiryText, getExpiryStatus, showConfirm, showSuccess } = require('../../utils/util')

Page({
  data: {
    item: null,
    expiryStatus: 'normal',
    expiryText: '',
    loading: true
  },

  onLoad(options) {
    if (options.id) {
      this.loadItem(options.id)
    }
  },

  async loadItem(id) {
    this.setData({ loading: true })
    try {
      const item = await itemApi.get(id)
      if (!item) {
        wx.showToast({ title: '物品不存在', icon: 'none' })
        wx.navigateBack()
        return
      }
      
      const { status } = getExpiryStatus(item.expiryDate)
      this.setData({
        item,
        expiryStatus: status,
        expiryText: getExpiryText(item.expiryDate),
        loading: false
      })
    } catch (err) {
      console.error('加载物品失败', err)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  // 编辑物品
  onEdit() {
    const { item } = this.data
    wx.navigateTo({
      url: `/pages/addItem/addItem?id=${item._id}`
    })
  },

  // 删除物品
  async onDelete() {
    const { item } = this.data
    const confirmed = await showConfirm('确认删除', `确定要删除「${item.name}」吗？`)
    if (!confirmed) return

    try {
      await itemApi.remove(item._id)
      showSuccess('删除成功')
      setTimeout(() => {
        const pages = getCurrentPages()
        const prevPage = pages[pages.length - 2]
        if (prevPage) {
          prevPage._needRefresh = true
        }
        wx.navigateBack()
      }, 1500)
    } catch (err) {
      console.error('删除失败', err)
      wx.showToast({ title: '删除失败', icon: 'none' })
    }
  }
})