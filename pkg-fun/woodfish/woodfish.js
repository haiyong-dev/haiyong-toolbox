const userSync = require('../../utils/user-sync')

Page({
  data: {
    merit: 0,
    todayCount: 0,
    totalMerit: 0,
    isAuto: false,
    vibrationEnabled: true,
    speedIndex: 6,
    speedText: '每秒4次',
    showAutoModal: false,
    showHitEffect: false,
    isAnimating: false,
    currentQuote: '',
    autoTimer: null
  },

  audioCtx: null,

  speedConfig: [
    { interval: 5000, text: '5秒1次', desc: '🐢 极慢' },
    { interval: 3000, text: '3秒1次', desc: '🐌 很慢' },
    { interval: 2000, text: '2秒1次', desc: '⏰ 慢速' },
    { interval: 1000, text: '1秒1次', desc: '⚡ 正常' },
    { interval: 500, text: '每秒2次', desc: '🔥 快速' },
    { interval: 333, text: '每秒3次', desc: '💨 很快' },
    { interval: 250, text: '每秒4次', desc: '🚀 超快' },
    { interval: 200, text: '每秒5次', desc: '⚡ 极快' },
    { interval: 142, text: '每秒7次', desc: '💥 疯狂' },
    { interval: 100, text: '每秒10次', desc: '🎯 极速' }
  ],

  quotes: [
    '放下屠刀，立地成佛',
    '一花一世界，一叶一菩提',
    '菩提本无树，明镜亦非台',
    '本来无一物，何处惹尘埃',
    '色即是空，空即是色',
    '阿弥陀佛，善哉善哉',
    '心静则佛土净',
    '一念放下，万般自在',
    '随缘不变，不变随缘',
    '万事随缘，心无增减',
    '烦恼即菩提，菩提即烦恼',
    '若人欲了知，三世一切佛',
    '应无所住而生其心',
    '凡所有相，皆是虚妄',
    '过去心不可得，现在心不可得，未来心不可得'
  ],

  onLoad() {
    this.loadData()
    this.initAudio()
    this.refreshQuote()
  },

  onHide() {
    if (this.data.isAuto) {
      this.stopAuto(true)
    }
  },

  onUnload() {
    this.stopAuto(true)
    if (this.audioCtx) {
      this.audioCtx.destroy()
      this.audioCtx = null
    }
  },

  onShareAppMessage() {
    return {
      title: '电子木鱼｜海拥工具箱',
      path: '/pkg-fun/woodfish/woodfish'
    }
  },

  onShareTimeline() {
    return {
      title: '电子木鱼｜海拥工具箱',
      query: 'from=timeline'
    }
  },

  loadData() {
    const merit = wx.getStorageSync('woodfish_merit') || 0
    const totalMerit = wx.getStorageSync('woodfish_total') || 0
    const vibrationEnabled = wx.getStorageSync('woodfish_vibration') !== false
    const speedIndex = Number(wx.getStorageSync('woodfish_speed'))

    const validIndex = (!Number.isNaN(speedIndex) && speedIndex >= 0 && speedIndex <= 9 && wx.getStorageSync('woodfish_speed') !== '')
      ? speedIndex
      : 6
    const speedText = (this.speedConfig[validIndex] && this.speedConfig[validIndex].text) || '每秒4次'

    const today = userSync.formatDate()
    const lastDate = userSync.normalizeDateStr(wx.getStorageSync('woodfish_last_date') || '')
    let todayCount = wx.getStorageSync('woodfish_today') || 0
    if (lastDate !== today) {
      todayCount = 0
      wx.setStorageSync('woodfish_today', 0)
      wx.setStorageSync('woodfish_last_date', today)
    }

    this.setData({
      merit,
      totalMerit,
      todayCount,
      vibrationEnabled,
      speedIndex: validIndex,
      speedText
    })
  },

  saveData() {
    wx.setStorageSync('woodfish_merit', this.data.merit)
    wx.setStorageSync('woodfish_total', this.data.totalMerit)
    wx.setStorageSync('woodfish_today', this.data.todayCount)
    wx.setStorageSync('woodfish_vibration', this.data.vibrationEnabled)
    wx.setStorageSync('woodfish_speed', this.data.speedIndex)
    wx.setStorageSync('woodfish_last_date', userSync.formatDate())
  },

  initAudio() {
    if (this.audioCtx) {
      this.audioCtx.destroy()
    }
    this.audioCtx = wx.createInnerAudioContext()
    this.audioCtx.src = '/images/sounds/muyu.mp3'
    this.audioCtx.volume = 1
  },

  playSound() {
    if (!this.audioCtx) {
      this.initAudio()
    }
    try {
      this.audioCtx.stop()
      this.audioCtx.play()
    } catch (e) {
      // ignore rapid tap audio state error
    }
  },

  hitMuyu() {
    if (this.data.vibrationEnabled) {
      wx.vibrateShort({ type: 'light' })
    }
    this.playSound()
    this.setData({
      isAnimating: true,
      showHitEffect: true,
      merit: this.data.merit + 1,
      totalMerit: this.data.totalMerit + 1,
      todayCount: this.data.todayCount + 1
    })
    setTimeout(() => this.setData({ isAnimating: false }), 100)
    setTimeout(() => this.setData({ showHitEffect: false }), 500)
    this.saveData()
  },

  toggleAuto() {
    if (this.data.isAuto) {
      this.stopAuto(false)
    } else {
      this.setData({ showAutoModal: true })
    }
  },

  startAuto() {
    this.stopAuto(true)
    const config = this.speedConfig[this.data.speedIndex] || { interval: 250, text: '每秒4次' }
    const timer = setInterval(() => {
      this.hitMuyu()
    }, config.interval)
    this.setData({ isAuto: true, showAutoModal: false, autoTimer: timer })
    wx.showToast({ title: `自动敲击中 (${config.text})`, icon: 'success' })
  },

  stopAuto(silent = false) {
    if (this.data.autoTimer) {
      clearInterval(this.data.autoTimer)
    }
    if (this.data.isAuto || this.data.autoTimer) {
      this.setData({ isAuto: false, autoTimer: null })
      if (!silent) {
        wx.showToast({ title: '已停止', icon: 'none' })
      }
    }
  },

  hideAutoModal() {
    this.setData({ showAutoModal: false })
  },

  toggleVibration(e) {
    const enabled = e.detail.value
    this.setData({ vibrationEnabled: enabled })
    this.saveData()
    wx.showToast({
      title: enabled ? '震动已开启' : '震动已关闭',
      icon: 'none',
      duration: 1000
    })
  },

  onSpeedChange(e) {
    const index = Number(e.detail.value)
    const config = this.speedConfig[index]
    if (!config) return

    this.setData({
      speedIndex: index,
      speedText: config.text
    })
    this.saveData()

    if (this.data.isAuto) {
      this.startAuto()
    } else {
      wx.showToast({ title: config.text, icon: 'none', duration: 1000 })
    }
  },

  resetMerit() {
    wx.showModal({
      title: '重置功德',
      content: '确定要重置当前功德吗？历史累计总数会被保留。',
      success: (res) => {
        if (res.confirm) {
          this.setData({ merit: 0 })
          this.saveData()
          wx.showToast({ title: '功德已重置', icon: 'none' })
        }
      }
    })
  },

  refreshQuote() {
    const randomIndex = Math.floor(Math.random() * this.quotes.length)
    this.setData({ currentQuote: this.quotes[randomIndex] })
  },

  preventClose() {}
})
