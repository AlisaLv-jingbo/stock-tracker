// app.js
App({
  globalData: {
    openid: null
  },

  onLaunch() {
    // 初始化云开发
    wx.cloud.init({
      env: 'cloud1-d3g8y1j415aaa571d', // 替换为你的云环境ID
      traceUser: true
    })

    // 获取用户openid
    this.getOpenId()
  },

  getOpenId() {
    wx.cloud.callFunction({
      name: 'login'
    }).then(res => {
      this.globalData.openid = res.result.openid
    }).catch(err => {
      console.error('获取openid失败', err)
      wx.showToast({
        title: '登录失败',
        icon: 'none'
      })
    })
  }
})