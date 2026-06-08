// 分类管理云函数
const cloud = require('wx-server-sdk')

cloud.init()
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, data, id } = event

  try {
    switch (action) {
      // 获取所有分类
      case 'list': {
        const res = await db.collection('categories')
          .where({ openid })
          .orderBy('sort', 'asc')
          .get()
        return {
          code: 0,
          data: res.data
        }
      }

      // 添加分类
      case 'add': {
        const addData = {
          ...data,
          openid,
          createTime: db.serverDate()
        }
        if (data.parentId) {
          // 小类：设置默认提醒天数为30天
          if (addData.defaultRemindDays === undefined) {
            addData.defaultRemindDays = 30
          }
        }
        const res = await db.collection('categories').add({ data: addData })
        return {
          code: 0,
          data: res._id
        }
      }

      // 更新分类
      case 'update': {
        await db.collection('categories').doc(id).update({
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

      // 删除分类
      case 'remove': {
        const itemCount = await db.collection('items')
          .where({ categoryId: id, openid })
          .count()
        
        const subCategoryCount = await db.collection('categories')
          .where({ parentId: id, openid })
          .count()

        if (itemCount.total > 0) {
          return {
            code: -1,
            message: `该分类下有 ${itemCount.total} 个物品，请先删除或移动物品`
          }
        }
        if (subCategoryCount.total > 0) {
          return {
            code: -1,
            message: `该大类下有 ${subCategoryCount.total} 个小类，请先删除小类`
          }
        }

        await db.collection('categories').doc(id).remove()
        return {
          code: 0,
          data: 'ok'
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