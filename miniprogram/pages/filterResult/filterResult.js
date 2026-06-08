// pages/filterResult/filterResult.js - 筛选结果列表
const { itemApi, categoryApi } = require('../../utils/cloud')
const { getExpiryText, getExpiryStatus } = require('../../utils/util')
const app = getApp()

Page({
  data: {
    items: [],
    loading: true,
    filterType: '',
    filterValue: '',
    filterValueSubIds: [], // 大类筛选时存储所有小类ID
    _dataVersion: -1
  },

  onLoad(options) {
    const { type, value, name } = options
    let title = '物品列表'
    
    this.setData({ filterType: type, filterValue: value })
    
    // 如果是分类筛选（大类ID），查找其下所有小类ID
    if (type === 'category') {
      title = name || '分类物品'
      this.loadSubCategoryIds(value).then(() => {
        this._dataVersion = app.globalData.dataVersion
        this.loadItems()
      })
    } else {
      if (type === 'status') {
        const statusMap = { expired: '已过期', warning: '即将过期', normal: '正常' }
        title = statusMap[value] || '物品列表'
      }
      this._dataVersion = app.globalData.dataVersion
      this.loadItems()
    }
    
    wx.setNavigationBarTitle({ title })
  },

  async loadSubCategoryIds(parentId) {
    try {
      const categories = await categoryApi.list()
      // 找到该大类下的所有小类
      const subIds = categories
        .filter(c => c.parentId === parentId)
        .map(c => c._id)
      this.setData({ filterValueSubIds: subIds })
    } catch (err) {
      console.error('获取小类ID失败', err)
    }
  },

  onShow() {
    if (app.globalData.dataVersion !== this._dataVersion) {
      this._dataVersion = app.globalData.dataVersion
      this.loadItems()
    }
  },

  async loadItems() {
    this.setData({ loading: true })
    try {
      const params = { page: 1, pageSize: 200 }
      
      // 按状态筛选：后端过滤
      if (this.data.filterType === 'status') {
        params.status = this.data.filterValue
      }
      
      const res = await itemApi.list(params)
      let list = res.list || []

      // 为每个物品计算过期状态
      list = list.map(item => {
        const remindDays = item.remindDays !== undefined ? item.remindDays : 30
        const { status } = getExpiryStatus(item.expiryDate, remindDays)
        return {
          ...item,
          expiryText: getExpiryText(item.expiryDate, remindDays),
          expiryStatus: status
        }
      })

      // 前端二次过滤
      if (this.data.filterType === 'status') {
        list = list.filter(item => item.expiryStatus === this.data.filterValue)
      } else if (this.data.filterType === 'category') {
        // 大类筛选：匹配该大类下的所有小类ID
        const subIds = this.data.filterValueSubIds
        if (subIds && subIds.length > 0) {
          list = list.filter(item => subIds.includes(item.categoryId))
        }
      }

      this.setData({ items: list, loading: false })
    } catch (err) {
      console.error('加载失败', err)
      this.setData({ loading: false })
    }
  },

  onPullDownRefresh() {
    this._dataVersion = app.globalData.dataVersion
    this.loadItems().then(() => wx.stopPullDownRefresh())
  },

  onItemTap(e) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` })
  }
})