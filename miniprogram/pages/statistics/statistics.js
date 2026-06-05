// pages/statistics/statistics.js
const { itemApi } = require('../../utils/cloud')

Page({
  data: {
    loading: true,
    totalCount: 0,
    expiredCount: 0,
    warningCount: 0,
    normalCount: 0,
    categoryStats: []
  },

  onLoad() {
    this.loadStatistics()
  },

  onShow() {
    this.loadStatistics()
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

  // 点击分类查看该分类物品
  onCategoryTap(e) {
    const { id, name } = e.currentTarget.dataset
    wx.switchTab({
      url: `/pages/index/index`
    })
    // 通知首页筛选该分类
    // 通过全局变量或storage传递
    wx.setStorageSync('filterCategory', { id, name })
  }
})