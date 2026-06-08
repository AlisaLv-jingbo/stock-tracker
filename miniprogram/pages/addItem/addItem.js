// pages/addItem/addItem.js
const { itemApi, categoryApi, uploadImage } = require('../../utils/cloud')
const { getToday, showSuccess } = require('../../utils/util')

Page({
  data: {
    isEdit: false,
    editId: null,
    parentCategories: [],
    subCategories: [],
    selectedParentId: '',
    selectedSubId: '',
    selectedParentName: '',
    selectedSubName: '',
    brand: '',
    name: '',
    capacity: '',
    purchaseDate: getToday(),
    expiryDate: '',
    quantity: 1,
    remark: '',
    imageUrl: '',
    imageFileId: '',
    saving: false,
    remindDaysOptions: ['不提醒', '7天前提醒', '15天前提醒', '30天前提醒', '60天前提醒'],
    remindDaysValues: [-1, 7, 15, 30, 60],
    remindDaysIndex: 3,
    remindDays: 30,
    showNameSuggest: false,
    nameSuggestions: [],
    showBrandSuggest: false,
    brandSuggestions: [],
    showCapacitySuggest: false,
    capacitySuggestions: [],
    showCategoryDialog: false,
    newCategoryName: '',
    newCategoryParentIndex: 0,
    parentCategoryNames: [],
    categoryPickerRange: ['大类']
  },

  onLoad(options) {
    this.loadCategories()
    if (options.id) {
      this.setData({ isEdit: true, editId: options.id })
      this.loadItem(options.id)
      wx.setNavigationBarTitle({ title: '编辑物品' })
    }
  },

  async loadCategories() {
    try {
      const categories = await categoryApi.list()
      const parents = categories.filter(c => !c.parentId)
      const subs = categories.filter(c => c.parentId)
      const parentList = parents.map(p => ({ ...p, children: subs.filter(s => s.parentId === p._id) }))
      const parentCategoryNames = parents.map(p => p.name)
      const categoryPickerRange = ['大类'].concat(parentCategoryNames)
      this.setData({ parentCategories: parentList, parentCategoryNames, categoryPickerRange })
    } catch (err) {
      console.error('加载分类失败', err)
    }
  },

  getSubCategoryDefaultRemindDays(subId) {
    const { parentCategories } = this.data
    for (const parent of parentCategories) {
      const found = parent.children.find(c => c._id === subId)
      if (found) return found.defaultRemindDays !== undefined ? found.defaultRemindDays : 30
    }
    return 30
  },

  async loadItem(id) {
    try {
      const item = await itemApi.get(id)
      if (!item) return
      const { parentCategories } = this.data
      let selectedParentId = ''
      let selectedSubId = item.categoryId
      for (const parent of parentCategories) {
        const found = parent.children.find(c => c._id === item.categoryId)
        if (found) { selectedParentId = parent._id; this.setData({ subCategories: parent.children, selectedParentName: parent.name }); break }
      }
      const remindDays = item.remindDays !== undefined ? item.remindDays : 30
      const remindDaysValues = this.data.remindDaysValues
      const remindDaysIndex = remindDaysValues.indexOf(remindDays)
      this.setData({
        selectedParentId, selectedSubId, selectedSubName: item.categoryName || '',
        brand: item.brand || '', name: item.name || '', capacity: item.capacity || '',
        purchaseDate: item.purchaseDate || '', expiryDate: item.expiryDate || '',
        quantity: item.quantity || 1, remindDays, remindDaysIndex: remindDaysIndex >= 0 ? remindDaysIndex : 3,
        remark: item.remark || '', imageFileId: item.imageUrl || '', imageUrl: item.imageUrl || ''
      })
    } catch (err) { console.error('加载物品失败', err); wx.showToast({ title: '加载失败', icon: 'none' }) }
  },

  onSelectParent(e) {
    const { id, name, children } = e.currentTarget.dataset
    this.setData({ selectedParentId: id, selectedParentName: name, selectedSubId: '', selectedSubName: '', subCategories: children || [] })
  },

  onSelectSub(e) {
    const { id, name } = e.currentTarget.dataset
    const defaultRemindDays = this.getSubCategoryDefaultRemindDays(id)
    const remindDaysValues = this.data.remindDaysValues
    const remindDaysIndex = remindDaysValues.indexOf(defaultRemindDays)
    this.setData({ selectedSubId: id, selectedSubName: name, remindDays: defaultRemindDays, remindDaysIndex: remindDaysIndex >= 0 ? remindDaysIndex : 3 })
  },

  // ========== 输入建议（按小类ID分组） ==========

  getHistory(key) {
    const subId = this.data.selectedSubId
    if (!subId) return []
    const history = wx.getStorageSync('inputHistory') || {}
    return (history[key] && history[key][subId]) || []
  },

  saveToHistory(key, value) {
    if (!value || !value.trim()) return
    const subId = this.data.selectedSubId
    if (!subId) return
    const history = wx.getStorageSync('inputHistory') || {}
    if (!history[key]) history[key] = {}
    if (!history[key][subId]) history[key][subId] = []
    const items = history[key][subId]
    const filtered = items.filter(item => item !== value.trim())
    filtered.unshift(value.trim())
    history[key][subId] = filtered.slice(0, 20)
    wx.setStorageSync('inputHistory', history)
  },

  filterSuggestions(history, input) {
    if (!input || !input.trim()) return history.slice(0, 10)
    return history.filter(item => item.indexOf(input.trim()) > -1).slice(0, 10)
  },

  hideAllSuggestions() {
    this.setData({ showNameSuggest: false, showBrandSuggest: false, showCapacitySuggest: false })
  },

  // === 品牌 ===
  onBrandInput(e) {
    const value = e.detail.value
    this.setData({ brand: value })
    if (!value || !value.trim()) { this.setData({ showBrandSuggest: false }); return }
    this.setData({ brandSuggestions: this.filterSuggestions(this.getHistory('brands'), value) })
  },
  onBrandFocus() {
    // 测试：强制显示一条建议，验证 UI 是否正常工作
    this.setData({ 
      showBrandSuggest: true, 
      brandSuggestions: ['测试品牌1', '测试品牌2', '测试品牌3']
    })
  },
  onBrandBlur() {
    this._suggestTimer = setTimeout(() => this.setData({ showBrandSuggest: false }), 200)
  },
  onSelectBrand(e) {
    clearTimeout(this._suggestTimer)
    this.setData({ brand: e.currentTarget.dataset.value, showBrandSuggest: false })
  },

  // === 物品名称 ===
  onNameInput(e) {
    const value = e.detail.value
    this.setData({ name: value })
    if (!value || !value.trim()) { this.setData({ showNameSuggest: false }); return }
    this.setData({ nameSuggestions: this.filterSuggestions(this.getHistory('names'), value) })
  },
  onNameFocus() {
    this.setData({ showNameSuggest: true, nameSuggestions: this.getHistory('names').slice(0, 10) })
  },
  onNameBlur() {
    this._suggestTimer = setTimeout(() => this.setData({ showNameSuggest: false }), 200)
  },
  onSelectName(e) {
    clearTimeout(this._suggestTimer)
    this.setData({ name: e.currentTarget.dataset.value, showNameSuggest: false })
  },

  // === 容量/规格 ===
  onCapacityInput(e) {
    const value = e.detail.value
    this.setData({ capacity: value })
    if (!value || !value.trim()) { this.setData({ showCapacitySuggest: false }); return }
    this.setData({ capacitySuggestions: this.filterSuggestions(this.getHistory('capacities'), value) })
  },
  onCapacityFocus() {
    this.setData({ showCapacitySuggest: true, capacitySuggestions: this.getHistory('capacities').slice(0, 10) })
  },
  onCapacityBlur() {
    this._suggestTimer = setTimeout(() => this.setData({ showCapacitySuggest: false }), 200)
  },
  onSelectCapacity(e) {
    clearTimeout(this._suggestTimer)
    this.setData({ capacity: e.currentTarget.dataset.value, showCapacitySuggest: false })
  },

  onPurchaseDateChange(e) { this.setData({ purchaseDate: e.detail.value }) },
  onExpiryDateChange(e) { this.setData({ expiryDate: e.detail.value }) },

  onRemindDaysChange(e) {
    const index = e.detail.value
    this.setData({ remindDaysIndex: index, remindDays: this.data.remindDaysValues[index] })
  },

  onQuantityChange(e) {
    const type = e.currentTarget.dataset.type
    let { quantity } = this.data
    if (type === 'minus' && quantity > 1) quantity--
    else if (type === 'plus') quantity++
    this.setData({ quantity })
  },

  onRemarkInput(e) { this.setData({ remark: e.detail.value }) },

  onChooseImage() {
    wx.chooseImage({ count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'], success: (res) => this.setData({ imageUrl: res.tempFilePaths[0] }) })
  },

  onDeleteImage() { this.setData({ imageUrl: '', imageFileId: '' }) },

  async onSave() {
    const { selectedSubId, brand, name, capacity, purchaseDate, expiryDate, quantity, remark, imageUrl, imageFileId, isEdit, editId } = this.data
    if (!selectedSubId) { wx.showToast({ title: '请选择分类', icon: 'none' }); return }
    if (!name.trim()) { wx.showToast({ title: '请输入物品名称', icon: 'none' }); return }
    this.setData({ saving: true })
    try {
      let fileId = imageFileId
      if (imageUrl && !imageUrl.startsWith('cloud://')) fileId = await uploadImage(imageUrl)
      const data = {
        categoryId: selectedSubId, categoryName: this.data.selectedSubName,
        brand: brand.trim(), name: name.trim(), capacity: capacity.trim(),
        purchaseDate, expiryDate, quantity, remindDays: this.data.remindDays,
        remark: remark.trim(), imageUrl: fileId || ''
      }
      if (isEdit && editId) { await itemApi.update(editId, data); showSuccess('更新成功') }
      else { await itemApi.add(data); showSuccess('添加成功') }
      this.saveToHistory('brands', this.data.brand)
      this.saveToHistory('names', this.data.name)
      this.saveToHistory('capacities', this.data.capacity)
      getApp().notifyDataChanged()
      setTimeout(() => wx.navigateBack(), 800)
    } catch (err) {
      console.error('保存失败', err)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally { this.setData({ saving: false }) }
  },

  onOpenCategoryManager() {
    this.setData({ showCategoryDialog: true, newCategoryName: '', newCategoryParentIndex: 0 })
    this.loadCategories()
  },

  onCloseCategoryDialog() { this.setData({ showCategoryDialog: false }) },

  onNewCategoryParentChange(e) { this.setData({ newCategoryParentIndex: e.detail.value }) },
  onNewCategoryNameInput(e) { this.setData({ newCategoryName: e.detail.value }) },

  async onAddCategory() {
    const { newCategoryName, newCategoryParentIndex, parentCategories } = this.data
    if (!newCategoryName.trim()) { wx.showToast({ title: '请输入分类名称', icon: 'none' }); return }
    try {
      const data = { name: newCategoryName.trim(), sort: Date.now() }
      if (newCategoryParentIndex === 0) { data.icon = '📦'; data.parentId = null }
      else {
        const parent = parentCategories[newCategoryParentIndex - 1]
        if (!parent) { wx.showToast({ title: '请选择所属大类', icon: 'none' }); return }
        data.parentId = parent._id
      }
      await categoryApi.add(data)
      showSuccess('添加成功')
      this.setData({ newCategoryName: '' })
      this.loadCategories()
    } catch (err) { wx.showToast({ title: err.message || '添加失败', icon: 'none' }) }
  },

  async onDeleteCategory(e) {
    const { id, name } = e.currentTarget.dataset
    const { showConfirm } = require('../../utils/util')
    const confirmed = await showConfirm('确认删除', `确定要删除「${name}」吗？`)
    if (!confirmed) return
    try {
      await categoryApi.remove(id)
      showSuccess('删除成功')
      this.loadCategories()
    } catch (err) { wx.showToast({ title: err.message || '删除失败', icon: 'none' }) }
  }
})