// pages/statistics/statistics.js
const { itemApi } = require('../../utils/cloud')
const app = getApp()

Page({
  data: {
    loading: true,
    totalCount: 0,
    expiredCount: 0,
    warningCount: 0,
    normalCount: 0,
    categoryStats: [],
    _dataVersion: -1
  },

  onLoad() {
    this._dataVersion = app.globalData.dataVersion
    this.loadStatistics()
  },

  onShow() {
    if (app.globalData.dataVersion !== this._dataVersion) {
      this._dataVersion = app.globalData.dataVersion
      this.loadStatistics()
    }
  },

  async loadStatistics() {
    this.setData({ loading: true })
    try {
      const data = await itemApi.statistics()
      this.setData({
        totalCount: data.totalCount || 0,
        expiredCount: data.expiredCount || 0,
        warningCount: data.warningCount || 0,
        normalCount: data.normalCount || 0,
        categoryStats: data.categoryStats || [],
        loading: false
      })
    } catch (err) {
      console.error('加载统计数据失败', err)
      this.setData({ loading: false })
    }
  },

  onStatusTap(e) {
    const { status } = e.currentTarget.dataset
    if (!status) return
    const statusMap = { expired: '已过期', warning: '即将过期', normal: '正常' }
    wx.navigateTo({
      url: `/pages/filterResult/filterResult?type=status&value=${status}&name=${statusMap[status]}`
    })
  },

  onCategoryTap(e) {
    const { id, name } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/filterResult/filterResult?type=category&value=${id}&name=${name}`
    })
  }
})