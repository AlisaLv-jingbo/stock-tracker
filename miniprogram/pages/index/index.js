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
    expireSummary: { expired: 0, warning: 0 }
  },

  onLoad() {
    this.loadCategories()
    this.loadItems()
  },

  onShow() {
    // 检查是否有来自统计页的分类筛选
    const filterCategory = wx.getStorageSync('filterCategory')
    if (filterCategory && filterCategory.id) {
      this.setData({ 
        filterCategoryId: filterCategory.id,
        page: 1, 
        items: [] 
      })
      wx.removeStorageSync('filterCategory')
      this.loadItems()
      return
    }

    // 每次页面显示重新加载数据（添加/编辑后刷新）
    if (this._needRefresh) {
      this.setData({ page: 1, items: [] })
      this.loadItems()
      this._needRefresh = false
    }
  },

  // 加载分类
  async loadCategories() {
    try {
      const { categoryApi } = require('../../utils/cloud')
      const categories = await categoryApi.list()
      
      // 分离大类和小类
      const parents = categories.filter(c => !c.parentId)
      const subs = categories.filter(c => c.parentId)
      
      // 为每个大类添加小类列表
      const parentCategoryList = parents.map(p => ({
        ...p,
        children: subs.filter(s => s.parentId === p._id)
      }))

      this.setData({
        categories,
        parentCategories: parentCategoryList
      })
    } catch (err) {
      console.error('加载分类失败', err)
    }
  },

  // 加载物品列表
  async loadItems(isLoadMore = false) {
    if (this.data.loading || (!isLoadMore && !this.data.hasMore)) return
    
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
      
      // 为每个物品添加过期状态文本
      const itemsWithStatus = list.map(item => {
        const { status } = getExpiryStatus(item.expiryDate)
        return {
          ...item,
          expiryText: getExpiryText(item.expiryDate),
          expiryStatus: status
        }
      })

      // 计算过期摘要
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

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({ page: 1, items: [], hasMore: true })
    this.loadItems().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.hasMore) {
      this.loadItems(true)
    }
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  // 搜索
  onSearch() {
    this.setData({ page: 1, items: [] })
    this.loadItems()
  },

  // 清除搜索
  onClearSearch() {
    this.setData({ keyword: '', page: 1, items: [] })
    this.loadItems()
  },

  // 选择筛选状态
  onFilterStatus(e) {
    const status = e.currentTarget.dataset.status
    this.setData({ 
      filterStatus: this.data.filterStatus === status ? '' : status,
      page: 1,
      items: []
    })
    this.loadItems()
  },

  // 选择分类筛选
  onFilterCategory(e) {
    const categoryId = e.currentTarget.dataset.id
    this.setData({ 
      filterCategoryId: this.data.filterCategoryId === categoryId ? '' : categoryId,
      page: 1,
      items: []
    })
    this.loadItems()
  },

  // 切换筛选面板
  toggleFilter() {
    this.setData({ showFilter: !this.data.showFilter })
  },

  // 添加物品
  onAddItem() {
    wx.navigateTo({
      url: '/pages/addItem/addItem'
    })
  },

  // 查看物品详情
  onItemTap(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/detail/detail?id=${id}`
    })
  }
})