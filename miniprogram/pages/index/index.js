// pages/index/index.js
const { itemApi } = require('../../utils/cloud')
const { getExpiryText, getExpiryStatus } = require('../../utils/util')
const app = getApp()

Page({
  data: {
    items: [],
    total: 0,
    pageSize: 999,
    hasMore: true,
    lastTime: null,
    loading: false,
    keyword: '',
    filterCategoryId: '',
    filterParentId: '',
    filterStatus: '',
    categories: [],
    parentCategories: [],
    showFilter: false,
    expandedParentId: '',
    expireSummary: { expired: 0, warning: 0 },
    _dataVersion: -1
  },

  onLoad() {
    this.loadCategories()
    this.loadItems()
    this._dataVersion = app.globalData.dataVersion
  },

  onShow() {
    if (app.globalData.dataVersion !== this._dataVersion) {
      this._dataVersion = app.globalData.dataVersion
      this.doLoad()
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

  // 完全重置并重新加载第一页
  doLoad() {
    this.setData({ page: 1, items: [], hasMore: true, lastTime: null })
    this.loadItems()
  },

  async loadItems(isLoadMore = false) {
    if (this.data.loading || (!isLoadMore && !this.data.hasMore)) return
    this.setData({ loading: true })

    try {
      const { pageSize, keyword, filterCategoryId, filterStatus, lastTime } = this.data
      const params = { pageSize }
      if (keyword) params.keyword = keyword
      if (filterCategoryId) params.categoryId = filterCategoryId
      if (filterStatus) params.status = filterStatus
      if (isLoadMore && lastTime) params.lastTime = lastTime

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

      // 取最后一条的 createTime 作为下次分页起点
      const newLastTime = list.length > 0 ? list[list.length - 1].createTime : null
      const hasMore = list.length >= pageSize

      const expired = itemsWithStatus.filter(i => i.expiryStatus === 'expired').length
      const warning = itemsWithStatus.filter(i => i.expiryStatus === 'warning').length

      this.setData({
        items: isLoadMore ? [...this.data.items, ...itemsWithStatus] : itemsWithStatus,
        total: res.total || 0,
        lastTime: newLastTime,
        hasMore,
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
    this.doLoad()
    setTimeout(() => wx.stopPullDownRefresh(), 300)
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadItems(true)
    }
  },

  onSearchInput(e) { this.setData({ keyword: e.detail.value }) },

  onSearch() {
    this._dataVersion = app.globalData.dataVersion
    this.doLoad()
  },

  onClearSearch() {
    this.setData({ keyword: '' })
    this._dataVersion = app.globalData.dataVersion
    this.doLoad()
  },

  onFilterStatus(e) {
    const status = e.currentTarget.dataset.status
    this.setData({ filterStatus: this.data.filterStatus === status ? '' : status })
    this._dataVersion = app.globalData.dataVersion
    this.doLoad()
  },

  onFilterParent(e) {
    const id = e.currentTarget.dataset.id
    if (this.data.expandedParentId === id) {
      this.setData({ expandedParentId: '', filterCategoryId: '', filterParentId: '' })
      this._dataVersion = app.globalData.dataVersion
      this.doLoad()
      return
    }
    this.setData({ expandedParentId: id, filterParentId: id, filterCategoryId: '' })
    this._dataVersion = app.globalData.dataVersion
    this.doLoad()
  },

  onFilterSubCategory(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ filterCategoryId: this.data.filterCategoryId === id ? '' : id })
    this._dataVersion = app.globalData.dataVersion
    this.doLoad()
  },

  toggleFilter() { this.setData({ showFilter: !this.data.showFilter }) },
  onAddItem() { wx.navigateTo({ url: '/pages/addItem/addItem' }) },
  onItemTap(e) { wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` }) }
})