// pages/index/index.js
const { itemApi } = require('../../utils/cloud')
const { getExpiryText, getExpiryStatus } = require('../../utils/util')
const app = getApp()

Page({
  data: {
    items: [],
    total: 0,
    page: 1,
    pageSize: 20,
    hasMore: true,
    loading: false,
    keyword: '',
    filterCategoryId: '',
    filterStatus: '',
    categories: [],
    parentCategories: [],
    showFilter: false,
    expireSummary: { expired: 0, warning: 0 },
    _dataVersion: -1
  },

  onLoad() {
    this.loadCategories()
    this.loadItems()
    this._dataVersion = app.globalData.dataVersion
  },

  onShow() {
    // 检查数据版本变化，自动刷新
    if (app.globalData.dataVersion !== this._dataVersion) {
      this._dataVersion = app.globalData.dataVersion
      this.setData({ page: 1, items: [], total: 0, hasMore: true })
      this.loadItems()
      this.loadCategories()
    }
  },

  async loadCategories() {
    try {
      const { categoryApi } = require('../../utils/cloud')
      const categories = await categoryApi.list()
      const parents = categories.filter(c => !c.parentId)
      const subs = categories.filter(c => c.parentId)
      const parentCategoryList = parents.map(p => ({
        ...p,
        children: subs.filter(s => s.parentId === p._id)
      }))
      this.setData({ categories, parentCategories: parentCategoryList })
    } catch (err) {
      console.error('加载分类失败', err)
    }
  },

  async loadItems(isLoadMore = false) {
    if (this.data.loading) return
    this.setData({ loading: true })

    try {
      const { page, pageSize, keyword, filterCategoryId, filterStatus } = this.data
      const params = {
        page: isLoadMore ? page + 1 : 1,
        pageSize
      }
      if (keyword) params.keyword = keyword
      if (filterCategoryId) params.categoryId = filterCategoryId
      if (filterStatus) params.status = filterStatus

      const res = await itemApi.list(params)
      const list = res.list || []

      const itemsWithStatus = list.map(item => {
        const remindDays = item.remindDays !== undefined ? item.remindDays : 30
        const { status } = getExpiryStatus(item.expiryDate, remindDays)
        return {
          ...item,
          expiryText: getExpiryText(item.expiryDate, remindDays),
          expiryStatus: status
        }
      })

      const expired = itemsWithStatus.filter(i => i.expiryStatus === 'expired').length
      const warning = itemsWithStatus.filter(i => i.expiryStatus === 'warning').length

      this.setData({
        items: isLoadMore ? [...this.data.items, ...itemsWithStatus] : itemsWithStatus,
        total: res.total || 0,
        page: isLoadMore ? page + 1 : 1,
        hasMore: (res.page || 1) * pageSize < (res.total || 0),
        loading: false,
        expireSummary: { expired, warning }
      })
    } catch (err) {
      console.error('加载物品失败', err)
      this.setData({ loading: false })
    }
  },

  onPullDownRefresh() {
    this._dataVersion = app.globalData.dataVersion
    this.setData({ page: 1, items: [], hasMore: true })
    this.loadItems().then(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore) this.loadItems(true)
  },

  onSearchInput(e) { this.setData({ keyword: e.detail.value }) },

  onSearch() {
    this._dataVersion = app.globalData.dataVersion
    this.setData({ page: 1, items: [] })
    this.loadItems()
  },

  onClearSearch() {
    this.setData({ keyword: '', page: 1, items: [] })
    this._dataVersion = app.globalData.dataVersion
    this.loadItems()
  },

  onFilterStatus(e) {
    const status = e.currentTarget.dataset.status
    this.setData({ filterStatus: this.data.filterStatus === status ? '' : status, page: 1, items: [] })
    this._dataVersion = app.globalData.dataVersion
    this.loadItems()
  },

  onFilterCategory(e) {
    const categoryId = e.currentTarget.dataset.id
    this.setData({ filterCategoryId: this.data.filterCategoryId === categoryId ? '' : categoryId, page: 1, items: [] })
    this._dataVersion = app.globalData.dataVersion
    this.loadItems()
  },

  toggleFilter() { this.setData({ showFilter: !this.data.showFilter }) },

  onAddItem() { wx.navigateTo({ url: '/pages/addItem/addItem' }) },

  onItemTap(e) { wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` }) }
})