// pages/category/category.js
const { categoryApi } = require('../../utils/cloud')
const { showConfirm, showSuccess } = require('../../utils/util')

Page({
  data: {
    categories: [],
    showDialog: false,
    dialogTitle: '',
    editType: 'parent', // parent | sub
    editParentId: '',
    editId: '',
    editName: '',
    editIcon: '📦',
    icons: ['🧴', '🫧', '🧹', '🧽', '🧊', '🍱', '🥫', '🍚', '🧂', '🫘', '🥛', '🧃', '🧻', '💊', '🩹', '🧤', '👜', '🔋', '💡', '🧶', '📦', '🎁', '🏷️']
  },

  onLoad() {
    this.loadCategories()
  },

  onShow() {
    this.loadCategories()
  },

  async loadCategories() {
    try {
      const categories = await categoryApi.list()
      // 分离大类和小类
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

  // 添加大类
  onAddParent() {
    this.setData({
      showDialog: true,
      dialogTitle: '添加大类',
      editType: 'parent',
      editParentId: '',
      editId: '',
      editName: '',
      editIcon: '📦'
    })
  },

  // 添加小类
  onAddSub(e) {
    const { id, name } = e.currentTarget.dataset
    this.setData({
      showDialog: true,
      dialogTitle: `添加「${name}」小类`,
      editType: 'sub',
      editParentId: id,
      editId: '',
      editName: '',
      editIcon: ''
    })
  },

  // 编辑分类
  onEdit(e) {
    const { id, name, icon, parentid } = e.currentTarget.dataset
    this.setData({
      showDialog: true,
      dialogTitle: '编辑分类',
      editType: parentid ? 'sub' : 'parent',
      editParentId: parentid || '',
      editId: id,
      editName: name,
      editIcon: icon || '📦'
    })
  },

  // 输入名称
  onNameInput(e) {
    this.setData({ editName: e.detail.value })
  },

  // 选择图标
  onSelectIcon(e) {
    const icon = e.currentTarget.dataset.icon
    this.setData({ editIcon: icon })
  },

  // 关闭弹窗
  onCloseDialog() {
    this.setData({ showDialog: false })
  },

  // 保存分类
  async onSaveCategory() {
    const { editType, editParentId, editId, editName, editIcon } = this.data
    
    if (!editName.trim()) {
      wx.showToast({ title: '请输入分类名称', icon: 'none' })
      return
    }

    try {
      const data = {
        name: editName.trim(),
        sort: Date.now()
      }

      if (editType === 'parent') {
        data.icon = editIcon
        data.parentId = null
      } else {
        data.parentId = editParentId
      }

      if (editId) {
        // 更新
        await categoryApi.update(editId, data)
        showSuccess('更新成功')
      } else {
        // 添加
        await categoryApi.add(data)
        showSuccess('添加成功')
      }

      this.setData({ showDialog: false })
      this.loadCategories()
    } catch (err) {
      console.error('保存分类失败', err)
      wx.showToast({ title: err.message || '保存失败', icon: 'none' })
    }
  },

  // 删除分类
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