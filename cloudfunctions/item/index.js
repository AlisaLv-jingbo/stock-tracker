// 物品管理云函数
const cloud = require('wx-server-sdk')

cloud.init()
const db = cloud.database()
const _ = db.command

// 工具函数
function formatDate(date) {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function diffDays(dateStr) {
  if (!dateStr) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr)
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

function calcStatus(expiryDate, remindDays) {
  if (!expiryDate) return 'normal'
  if (remindDays === -1) return 'normal'
  const days = diffDays(expiryDate)
  if (days < 0) return 'expired'
  if (days <= remindDays) return 'warning'
  return 'normal'
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, data, id, params } = event

  try {
    switch (action) {
      // 获取物品列表（支持搜索、筛选、按 createTime 分页）
      case 'list': {
        const { keyword, categoryId, status, lastTime, pageSize = 999 } = event
        let query = { openid }

        if (keyword) {
          query.name = db.RegExp({
            regexp: keyword,
            options: 'i'
          })
        }

        if (categoryId) {
          query.categoryId = categoryId
        }

        if (status) {
          // 按状态筛选：一次拉取，前端过滤（兼容 remindDays）
          // 但先过滤其他条件
        }

        // 时间戳分页：拉取比 lastTime 更早的数据
        if (lastTime) {
          query.createTime = _.lt(lastTime)
        }

        let res = null
        let total = 0

        if (status) {
          // 有状态筛选：先拉取该用户所有符合其他条件的数据，再按 remindDays 过滤
          let allQuery = { openid }
          if (keyword) allQuery.name = query.name
          if (categoryId) allQuery.categoryId = categoryId

          const allRes = await db.collection('items')
            .where(allQuery)
            .orderBy('createTime', 'desc')
            .get()

          const statusMap = { expired: [], warning: [], normal: [] }
          allRes.data.forEach(item => {
            const remindDays = item.remindDays !== undefined ? item.remindDays : 30
            const s = calcStatus(item.expiryDate, remindDays)
            statusMap[s] && statusMap[s].push(item)
          })

          const filtered = statusMap[status] || []
          total = filtered.length

          // 按 lastTime 继续分页
          let paged = filtered
          if (lastTime) {
            paged = filtered.filter(item => item.createTime && item.createTime < lastTime)
          }
          res = paged.slice(0, pageSize)
        } else {
          const countResult = await db.collection('items').where(query).count()
          total = countResult.total

          res = (await db.collection('items')
            .where(query)
            .orderBy('createTime', 'desc')
            .limit(pageSize)
            .get()).data
        }

        return {
          code: 0,
          data: {
            list: res,
            total,
            pageSize
          }
        }
      }

      case 'get': {
        const res = await db.collection('items').doc(id).get()
        return {
          code: 0,
          data: res.data
        }
      }

      case 'add': {
        if (data.remindDays === undefined) data.remindDays = 30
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

      case 'remove': {
        await db.collection('items').doc(id).remove()
        return {
          code: 0,
          data: 'ok'
        }
      }

      case 'statistics': {
        const allItems = await db.collection('items')
          .where({ openid })
          .get()

        const categories = await db.collection('categories')
          .where({ openid })
          .get()

        const items = allItems.data
        const totalCount = items.length

        let expiredCount = 0
        let warningCount = 0
        let normalCount = 0

        items.forEach(item => {
          const remindDays = item.remindDays !== undefined ? item.remindDays : 30
          const status = calcStatus(item.expiryDate, remindDays)
          if (status === 'expired') expiredCount++
          else if (status === 'warning') warningCount++
          else normalCount++
        })

        const parentCategories = categories.data.filter(c => !c.parentId)
        const categoryStats = parentCategories.map(parent => {
          const subCategories = categories.data.filter(c => c.parentId === parent._id)
          const subIds = subCategories.map(s => s._id)
          
          const categoryItems = items.filter(item => subIds.includes(item.categoryId))
          const expiringItems = categoryItems.filter(item => {
            const remindDays = item.remindDays !== undefined ? item.remindDays : 30
            const s = calcStatus(item.expiryDate, remindDays)
            return s === 'expired' || s === 'warning'
          })

          return {
            _id: parent._id,
            name: parent.name,
            icon: parent.icon || '📦',
            total: categoryItems.length,
            warning: expiringItems.length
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