Page({
  data: {
    hours: '00',
    minutes: '00',
    seconds: '00',
    workProgress: 0,
    isWorkDay: true,
    isAfterWork: false,
    resultMessage: '',
    currentTime: '',
    workEndTime: '17:30',
    workDays: 'weekday',
    motivationText: '再坚持一下，马上就能下班了！',
    showPicker: false,
    pickerValue: [17, 30],
    hoursList: [],
    minutesList: []
  },

  timer: null,
  motivationTimer: null,

  onLoad() {
    this.initTimeLists()
    this.loadSettings()
  },

  onShow() {
    this.loadSettings()
    this.startTimers()
  },

  onHide() {
    this.stopTimers()
  },

  onUnload() {
    this.stopTimers()
  },

  onShareAppMessage() {
    return {
      title: '下班倒计时｜海拥工具箱',
      path: '/pkg-fun/offwork/offwork'
    }
  },

  onShareTimeline() {
    return {
      title: '下班倒计时｜海拥工具箱',
      query: 'from=timeline'
    }
  },

  initTimeLists() {
    const hoursList = []
    const minutesList = []
    for (let i = 0; i < 24; i++) {
      hoursList.push(String(i).padStart(2, '0'))
    }
    for (let i = 0; i < 60; i++) {
      minutesList.push(String(i).padStart(2, '0'))
    }
    this.setData({ hoursList, minutesList })
  },

  loadSettings() {
    const workEnd = wx.getStorageSync('work_end_time') || '17:30'
    const workDays = wx.getStorageSync('work_days') || 'weekday'
    this.setData({ workEndTime: workEnd, workDays })
  },

  saveSettings() {
    wx.setStorageSync('work_end_time', this.data.workEndTime)
    wx.setStorageSync('work_days', this.data.workDays)
  },

  startTimers() {
    this.stopTimers()
    this.updateTime()
    this.updateMotivation()
    this.timer = setInterval(() => this.updateTime(), 1000)
    this.motivationTimer = setInterval(() => this.updateMotivation(), 30000)
  },

  stopTimers() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    if (this.motivationTimer) {
      clearInterval(this.motivationTimer)
      this.motivationTimer = null
    }
  },

  updateTime() {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const hour = now.getHours()
    const minute = now.getMinutes()
    const second = now.getSeconds()

    this.setData({
      currentTime: `${year}.${month}.${day} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`
    })

    const dayOfWeek = now.getDay()
    const workDays = this.data.workDays

    let isWorkDay = true
    if (workDays === 'weekday') {
      isWorkDay = dayOfWeek >= 1 && dayOfWeek <= 5
    } else if (workDays === 'weekday_sat') {
      isWorkDay = dayOfWeek >= 1 && dayOfWeek <= 6
    }

    if (!isWorkDay) {
      this.setData({
        isWorkDay: false,
        isAfterWork: false,
        resultMessage: '休息日快乐！🎉',
        hours: '00',
        minutes: '00',
        seconds: '00',
        workProgress: 0
      })
      return
    }

    const [endHour, endMinute] = this.data.workEndTime.split(':').map(n => parseInt(n, 10) || 0)
    const currentSeconds = hour * 3600 + minute * 60 + second
    const endSeconds = endHour * 3600 + endMinute * 60
    const diffSeconds = endSeconds - currentSeconds

    if (diffSeconds <= 0) {
      this.setData({
        isWorkDay: true,
        isAfterWork: true,
        resultMessage: '下班快乐！🏃',
        hours: '00',
        minutes: '00',
        seconds: '00',
        workProgress: 100
      })
    } else {
      const workStartSeconds = 9 * 3600
      const totalWorkSeconds = endSeconds - workStartSeconds
      const workedSeconds = currentSeconds - workStartSeconds
      const progress = totalWorkSeconds > 0
        ? Math.min(100, Math.max(0, Math.floor((workedSeconds / totalWorkSeconds) * 100)))
        : 0

      const hoursLeft = Math.floor(diffSeconds / 3600)
      const minutesLeft = Math.floor((diffSeconds % 3600) / 60)
      const secondsLeft = diffSeconds % 60

      this.setData({
        isWorkDay: true,
        isAfterWork: false,
        hours: String(hoursLeft).padStart(2, '0'),
        minutes: String(minutesLeft).padStart(2, '0'),
        seconds: String(secondsLeft).padStart(2, '0'),
        workProgress: progress
      })
    }
  },

  updateMotivation() {
    const texts = [
      '💪 坚持住，马上就能下班了！',
      '🐟 摸鱼是一门艺术，你正在成为艺术家',
      '⏰ 时间在一分一秒地流逝，胜利就在前方',
      '☕ 喝杯咖啡，再坚持一下',
      '📱 偷偷看一眼，还有多久下班',
      '🎉 下班倒计时，激动的心颤抖的手',
      '💼 今天的工作快完成了，加油！',
      '🌟 你是最棒的打工人！'
    ]
    const randomIndex = Math.floor(Math.random() * texts.length)
    this.setData({ motivationText: texts[randomIndex] })
  },

  setWorkDays(e) {
    const type = e.currentTarget.dataset.type
    this.setData({ workDays: type })
    this.saveSettings()
    this.updateTime()
    wx.showToast({ title: '已保存', icon: 'success' })
  },

  resetWorkDays() {
    wx.showModal({
      title: '重置确认',
      content: '确定要恢复默认设置吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            workDays: 'weekday',
            workEndTime: '17:30'
          })
          this.saveSettings()
          this.updateTime()
          wx.showToast({ title: '已重置', icon: 'success' })
        }
      }
    })
  },

  selectWorkEnd() {
    this.showTimePicker()
  },

  showTimePicker() {
    const [hour, minute] = this.data.workEndTime.split(':')
    this.setData({
      showPicker: true,
      pickerValue: [parseInt(hour, 10) || 17, parseInt(minute, 10) || 30]
    })
  },

  onPickerChange(e) {
    this.setData({ pickerValue: e.detail.value })
  },

  confirmPicker() {
    const [hour, minute] = this.data.pickerValue
    const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
    this.setData({ workEndTime: timeStr, showPicker: false })
    this.saveSettings()
    this.updateTime()
    wx.showToast({ title: '已保存', icon: 'success' })
  },

  hidePicker() {
    this.setData({ showPicker: false })
  },

  resetTime() {
    wx.showModal({
      title: '重置确认',
      content: '确定要恢复默认下班时间（17:30）吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({ workEndTime: '17:30' })
          this.saveSettings()
          this.updateTime()
          wx.showToast({ title: '已重置', icon: 'success' })
        }
      }
    })
  },

  preventClose() {}
})
