// pages/category/category.js - 我的（用户信息 + 分类管理）
const { categoryApi, itemApi, uploadImage } = require('../../utils/cloud')
const { showConfirm, showSuccess } = require('../../utils/util')
const app = getApp()

Page({
  data: {
    userInfo: null,
    openid: '',
    isLoggedIn: false,

    pageState: 'profile',

    categories: [],
    showDialog: false,
    dialogTitle: '',
    editType: 'parent',
    editParentId: '',
    editId: '',
    editName: '',
    editIcon: '📦',
    editDefaultRemindDays: 30,
    editDefaultRemindDaysIndex: 3,
    remindDaysOptions: ['不提醒', '7天前提醒', '15天前提醒', '30天前提醒', '60天前提醒'],
    remindDaysValues: [-1, 7, 15, 30, 60],
    icons: ['🧴', '🫧', '🧹', '🧽', '🧊', '🍱', '🥫', '🍚', '🧂', '🫘', '🥛', '🧃', '🧻', '💊', '🩹', '🧤', '👜', '🔋', '💡', '🧶', '📦', '🎁', '🏷️'],

    totalCount: 0
  },

  onLoad() {
    this.loadUserInfo()
    this.loadCategories()
    this.loadStatistics()
  },

  onShow() {
    this.loadCategories()
    this.loadStatistics()
  },

  loadUserInfo() {
    const openid = app.globalData.openid
    const userInfo = wx.getStorageSync('userInfo')
    this.setData({ openid: openid || '', userInfo: userInfo || null, isLoggedIn: !!userInfo })
  },

  onLogin() {
    wx.getUserProfile({
      desc: '用于展示用户头像和昵称',
      success: (res) => {
        const userInfo = res.userInfo
        wx.setStorageSync('userInfo', userInfo)
        this.setData({ userInfo, isLoggedIn: true })
        showSuccess('登录成功')
      },
      fail: (err) => {
        console.error('获取用户信息失败', err)
        wx.showToast({ title: '登录失败', icon: 'none' })
      }
    })
  },

  onLogout() {
    showConfirm('退出登录', '确定要退出当前账号吗？').then(confirmed => {
      if (confirmed) {
        wx.removeStorageSync('userInfo')
        this.setData({ userInfo: null, isLoggedIn: false })
        showSuccess('已退出')
      }
    })
  },

  navigateTo(e) {
    const page = e.currentTarget.dataset.page
    this.setData({ pageState: page })
    if (page === 'category') this.loadCategories()
  },

  goBack() { this.setData({ pageState: 'profile' }) },

  async loadStatistics() {
    try {
      const data = await itemApi.statistics()
      this.setData({ totalCount: data.totalCount || 0 })
    } catch (err) {
      console.error('加载统计失败', err)
    }
  },

  async loadCategories() {
    try {
      const categories = await categoryApi.list()
      const parents = categories.filter(c => !c.parentId)
      const subs = categories.filter(c => c.parentId)
      const categoryList = parents.map(p => ({
        ...p,
        children: subs.filter(s => s.parentId === p._id)
      }))
      this.setData({ categories: categoryList })
    } catch (err) {
      console.error('加载分类失败', err)
    }
  },

  onAddParent() {
    this.setData({
      showDialog: true,
      dialogTitle: '添加大类',
      editType: 'parent',
      editParentId: '',
      editId: '',
      editName: '',
      editIcon: '📦',
      editDefaultRemindDays: 30,
      editDefaultRemindDaysIndex: 3
    })
  },

  onAddSub(e) {
    const { id, name } = e.currentTarget.dataset
    this.setData({
      showDialog: true,
      dialogTitle: `添加「${name}」小类`,
      editType: 'sub',
      editParentId: id,
      editId: '',
      editName: '',
      editIcon: '',
      editDefaultRemindDays: 30,
      editDefaultRemindDaysIndex: 3
    })
  },

  onEdit(e) {
    const { id, name, icon, parentid, defaultreminddays } = e.currentTarget.dataset
    const isSub = !!parentid
    const remindDays = defaultreminddays !== undefined ? Number(defaultreminddays) : 30
    const remindDaysIndex = this.data.remindDaysValues.indexOf(remindDays)

    this.setData({
      showDialog: true,
      dialogTitle: isSub ? '编辑小类' : '编辑大类',
      editType: isSub ? 'sub' : 'parent',
      editParentId: parentid || '',
      editId: id,
      editName: name,
      editIcon: icon || '📦',
      editDefaultRemindDays: remindDays,
      editDefaultRemindDaysIndex: remindDaysIndex >= 0 ? remindDaysIndex : 3
    })
  },

  onNameInput(e) { this.setData({ editName: e.detail.value }) },
  onSelectIcon(e) { this.setData({ editIcon: e.currentTarget.dataset.icon }) },
  onUploadIcon() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const filePath = res.tempFilePaths[0]
        wx.showLoading({ title: '上传中...' })
        try {
          const fileId = await uploadImage(filePath)
          this.setData({ editIcon: fileId })
          wx.hideLoading()
        } catch (err) {
          wx.hideLoading()
          wx.showToast({ title: '上传失败', icon: 'none' })
        }
      }
    })
  },
  onCloseDialog() { this.setData({ showDialog: false }) },

  onRemindDaysChange(e) {
    const index = e.detail.value
    this.setData({
      editDefaultRemindDaysIndex: index,
      editDefaultRemindDays: this.data.remindDaysValues[index]
    })
  },

  async onSaveCategory() {
    const { editType, editParentId, editId, editName, editIcon, editDefaultRemindDays } = this.data
    if (!editName.trim()) { wx.showToast({ title: '请输入分类名称', icon: 'none' }); return }
    try {
      const data = { name: editName.trim(), sort: Date.now() }
      if (editType === 'parent') {
        data.icon = editIcon
        data.parentId = null
      } else {
        data.parentId = editParentId
        data.defaultRemindDays = editDefaultRemindDays
      }
      if (editId) {
        await categoryApi.update(editId, data)
        showSuccess('更新成功')
      } else {
        await categoryApi.add(data)
        showSuccess('添加成功')
      }
      this.setData({ showDialog: false })
      this.loadCategories()
    } catch (err) {
      wx.showToast({ title: err.message || '保存失败', icon: 'none' })
    }
  },

  async onDelete(e) {
    const { id, name } = e.currentTarget.dataset
    const confirmed = await showConfirm('确认删除', `确定要删除「${name}」吗？`)
    if (!confirmed) return
    try {
      await categoryApi.remove(id)
      showSuccess('删除成功')
      this.loadCategories()
    } catch (err) {
      wx.showToast({ title: err.message || '删除失败', icon: 'none' })
    }
  }
})