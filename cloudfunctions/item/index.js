// 物品管理云函数
const cloud = require('wx-server-sdk')

cloud.init()
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, data, id, params } = event

  try {
    switch (action) {
      // 获取物品列表（支持搜索和筛选）
      case 'list': {
        const { keyword, categoryId, status, page = 1, pageSize = 20 } = params || {}
        let query = { openid }

        // 关键字搜索
        if (keyword) {
          query.name = db.RegExp({
            regexp: keyword,
            options: 'i'
          })
        }

        // 按小类筛选
        if (categoryId) {
          query.categoryId = categoryId
        }

        // 按过期状态筛选
        if (status) {
          const today = new Date()
          today.setHours(0, 0, 0, 0)
          const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
          
          if (status === 'expired') {
            query.expiryDate = _.lt(formatDate(today))
          } else if (status === 'warning') {
            query.expiryDate = _.gte(formatDate(today)).and(_.lte(formatDate(thirtyDaysLater)))
          } else if (status === 'normal') {
            query.expiryDate = _.gt(formatDate(thirtyDaysLater))
          }
        }

        const countResult = await db.collection('items').where(query).count()
        const total = countResult.total

        const res = await db.collection('items')
          .where(query)
          .orderBy('createTime', 'desc')
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .get()

        return {
          code: 0,
          data: {
            list: res.data,
            total,
            page,
            pageSize
          }
        }
      }

      // 获取单个物品
      case 'get': {
        const res = await db.collection('items').doc(id).get()
        return {
          code: 0,
          data: res.data
        }
      }

      // 添加物品
      case 'add': {
        const res = await db.collection('items').add({
          data: {
            ...data,
            openid,
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        })
        return {
          code: 0,
          data: res._id
        }
      }

      // 更新物品
      case 'update': {
        await db.collection('items').doc(id).update({
          data: {
            ...data,
            updateTime: db.serverDate()
          }
        })
        return {
          code: 0,
          data: 'ok'
        }
      }

      // 删除物品
      case 'remove': {
        await db.collection('items').doc(id).remove()
        return {
          code: 0,
          data: 'ok'
        }
      }

      // 统计信息
      case 'statistics': {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
        const todayStr = formatDate(today)
        const thirtyDaysLaterStr = formatDate(thirtyDaysLater)

        // 获取所有物品
        const allItems = await db.collection('items')
          .where({ openid })
          .get()

        // 获取所有分类
        const categories = await db.collection('categories')
          .where({ openid })
          .get()

        const items = allItems.data
        const totalCount = items.length

        // 按过期状态统计
        const expiredCount = items.filter(item => 
          item.expiryDate && item.expiryDate < todayStr
        ).length

        const warningCount = items.filter(item => 
          item.expiryDate && item.expiryDate >= todayStr && item.expiryDate <= thirtyDaysLaterStr
        ).length

        const normalCount = items.filter(item => 
          !item.expiryDate || item.expiryDate > thirtyDaysLaterStr
        ).length

        // 按大类统计
        const parentCategories = categories.data.filter(c => !c.parentId)
        const categoryStats = parentCategories.map(parent => {
          // 找到该大类下的小类
          const subCategories = categories.data.filter(c => c.parentId === parent._id)
          const subIds = subCategories.map(s => s._id)
          
          // 统计这些小类下的物品
          const categoryItems = items.filter(item => subIds.includes(item.categoryId))
          const expiringItems = categoryItems.filter(item => 
            item.expiryDate && item.expiryDate >= todayStr && item.expiryDate <= thirtyDaysLaterStr
          )
          const expiredItems = categoryItems.filter(item => 
            item.expiryDate && item.expiryDate < todayStr
          )

          return {
            _id: parent._id,
            name: parent.name,
            icon: parent.icon || '📦',
            total: categoryItems.length,
            warning: expiringItems.length + expiredItems.length
          }
        })

        return {
          code: 0,
          data: {
            totalCount,
            expiredCount,
            warningCount,
            normalCount,
            categoryStats
          }
        }
      }

      default:
        return { code: -1, message: '未知操作' }
    }
  } catch (err) {
    console.error(err)
    return {
      code: -1,
      message: err.message || '操作失败'
    }
  }
}

// 工具函数
function formatDate(date) {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}