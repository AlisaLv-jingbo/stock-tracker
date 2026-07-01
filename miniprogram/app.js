// app.js
App({
  globalData: {
    openid: null,
    dataVersion: 0
  },

  onLaunch() {
    wx.cloud.init({
      env: 'cloud1-d3g8y1j415aaa571d',
      traceUser: true
    })
    this.getOpenId()
  },

  getOpenId() {
    wx.cloud.callFunction({
      name: 'login'
    }).then(res => {
      this.globalData.openid = res.result.data.openid
    }).catch(err => {
      console.error('获取openid失败', err)
    })
  },

  notifyDataChanged() {
    this.globalData.dataVersion++
  }
})