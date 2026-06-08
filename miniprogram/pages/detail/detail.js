// pages/detail/detail.js
const { itemApi } = require('../../utils/cloud')
const { getExpiryText, getExpiryStatus, showConfirm, showSuccess } = require('../../utils/util')
const app = getApp()

Page({
  data: {
    item: null,
    expiryStatus: 'normal',
    expiryText: '',
    loading: true,
    _dataVersion: -1
  },

  onLoad(options) {
    this.itemId = options.id
    this._dataVersion = app.globalData.dataVersion
    if (options.id) this.loadItem(options.id)
  },

  onShow() {
    if (app.globalData.dataVersion !== this._dataVersion && this.itemId) {
      this._dataVersion = app.globalData.dataVersion
      this.loadItem(this.itemId)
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
      const remindDays = item.remindDays !== undefined ? item.remindDays : 30
      const { status } = getExpiryStatus(item.expiryDate, remindDays)
      this.setData({
        item,
        expiryStatus: status,
        expiryText: getExpiryText(item.expiryDate, remindDays),
        loading: false
      })
    } catch (err) {
      console.error('加载物品失败', err)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  onEdit() {
    const { item } = this.data
    wx.navigateTo({ url: `/pages/addItem/addItem?id=${item._id}` })
  },

  async onDelete() {
    const { item } = this.data
    const confirmed = await showConfirm('确认删除', `确定要删除「${item.name}」吗？`)
    if (!confirmed) return
    try {
      await itemApi.remove(item._id)
      showSuccess('删除成功')
      app.notifyDataChanged()
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (err) {
      console.error('删除失败', err)
      wx.showToast({ title: '删除失败', icon: 'none' })
    }
  }
})