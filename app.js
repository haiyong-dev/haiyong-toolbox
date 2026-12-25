const userSync = require('./utils/user-sync')
const imageTool = require('./utils/image-tool')
const toolShare = require('./utils/tool-share')

App({
  imageTool,
  toolShare,

  globalData: {
    userInfo: null,
    apiUrl: userSync.API_URL,
    videoMiniProgramShortLink: '#小程序://海拥视频/eZE0LZFoXIOVJKp'
  },

  foregroundStartedAt: 0,
  onlineTimer: null,

  onLaunch() {
    userSync.resetTodayIfNeeded()
    // 预先触发一次快照读取，自动迁移旧版日期缓存
    userSync.getLocalSnapshot()
  },

  onShow() {
    userSync.resetTodayIfNeeded()
    // 若上一段前台计时未结算（如从选图/弹窗返回），先安全结算再重新计时
    if (this.foregroundStartedAt) {
      this.settleOnlineTime(false)
    }
    this.foregroundStartedAt = Date.now()
    this.flushOnlineQueue()

    if (this.onlineTimer) {
      clearInterval(this.onlineTimer)
    }
    this.onlineTimer = setInterval(() => this.settleOnlineTime(true), 30000)
  },

  onHide() {
    this.settleOnlineTime(true)
    if (this.onlineTimer) {
      clearInterval(this.onlineTimer)
      this.onlineTimer = null
    }
    this.foregroundStartedAt = 0
  },

  formatDate(date = new Date()) {
    return userSync.formatDate(date)
  },

  resetTodayIfNeeded() {
    return userSync.resetTodayIfNeeded()
  },

  settleOnlineTime(autoFlush = true) {
    if (!this.foregroundStartedAt) return
    const now = Date.now()
    const elapsedMs = now - this.foregroundStartedAt
    // 不足 1 秒时保留余量继续累积，避免频繁点击同步时丢失毫秒级进度
    if (elapsedMs < 1000) return

    let start = this.foregroundStartedAt
    let settledUntil = start
    while (start < now) {
      const date = new Date(start)
      const nextDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime()
      const end = Math.min(now, nextDay)
      const seconds = Math.floor((end - start) / 1000)
      if (seconds > 0) {
        this.addOnlineSeconds(seconds, this.formatDate(date), false)
        settledUntil = start + seconds * 1000
      } else {
        break
      }
      if (end === nextDay) {
        start = nextDay
        settledUntil = nextDay
      } else {
        break
      }
    }
    this.foregroundStartedAt = settledUntil
    if (autoFlush) {
      this.flushOnlineQueue()
    }
  },

  addOnlineSeconds(seconds, date, autoFlush = true) {
    userSync.resetTodayIfNeeded()
    const today = this.formatDate()
    const total = Number(wx.getStorageSync('total_seconds') || 0) + seconds
    wx.setStorageSync('total_seconds', total)

    if (date === today) {
      const todaySeconds = Number(wx.getStorageSync('today_seconds') || 0) + seconds
      wx.setStorageSync('today_seconds', todaySeconds)
    }

    userSync.enqueueOnlineIncrement(seconds, date)
    if (autoFlush) {
      this.flushOnlineQueue()
    }
  },

  flushOnlineQueue() {
    return userSync.flushOnlineQueue(this.globalData.apiUrl)
  },

  openVideoMiniProgram() {
    const shortLink = this.globalData.videoMiniProgramShortLink
    wx.navigateToMiniProgram({
      shortLink,
      envVersion: 'release',
      fail: (err) => {
        const errMsg = (err && err.errMsg) || ''
        if (errMsg.includes('cancel')) return
        wx.setClipboardData({
          data: shortLink,
          success: () => {
            wx.showModal({
              title: '打开海拥视频',
              content: '当前环境无法直接拉起小程序（如开发者工具模拟器），已为您复制小程序短链，可在微信聊天框发送后点击打开，或微信搜索「海拥视频」。',
              showCancel: false
            })
          }
        })
      }
    })
  }
})
