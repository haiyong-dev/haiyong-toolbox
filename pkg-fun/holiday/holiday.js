const secCheck = require('../../utils/sec-check')

const LUNAR_HOLIDAY_CALENDAR = {
  2025: { spring: '2025-01-29', qingming: '2025-04-04', dragonBoat: '2025-05-31', midAutumn: '2025-10-06' },
  2026: { spring: '2026-02-17', qingming: '2026-04-05', dragonBoat: '2026-06-19', midAutumn: '2026-09-25' },
  2027: { spring: '2027-02-06', qingming: '2027-04-05', dragonBoat: '2027-06-09', midAutumn: '2027-09-15' },
  2028: { spring: '2028-01-26', qingming: '2028-04-04', dragonBoat: '2028-05-28', midAutumn: '2028-10-03' },
  2029: { spring: '2029-02-13', qingming: '2029-04-04', dragonBoat: '2029-06-16', midAutumn: '2029-09-22' },
  2030: { spring: '2030-02-03', qingming: '2030-04-05', dragonBoat: '2030-06-05', midAutumn: '2030-09-12' },
  2031: { spring: '2031-01-23', qingming: '2031-04-05', dragonBoat: '2031-06-24', midAutumn: '2031-10-01' }
}

function parseLocalDate(str) {
  if (!str || typeof str !== 'string') return null
  const match = str.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (!match) return null
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0, 0)
}

Page({
  data: {
    todayDate: '',
    nextHoliday: { name: '加载中...', days: 0 },
    showAddModal: false,
    newHolidayName: '',
    newHolidayDate: '',
    customHolidays: [],
    deletedHolidays: [],
    upcomingHolidays: [],
    holidays: []
  },

  onLoad() {
    this.setData({ todayDate: this.getTodayStr() })
    this.loadAllData()
    this.generateHolidays()
    this.updateHolidays()
  },

  onShow() {
    this.setData({ todayDate: this.getTodayStr() })
    this.updateHolidays()
  },

  onShareAppMessage() {
    return {
      title: '假期倒计时｜海拥工具箱',
      path: '/pkg-fun/holiday/holiday'
    }
  },

  onShareTimeline() {
    return {
      title: '假期倒计时｜海拥工具箱',
      query: 'from=timeline'
    }
  },

  loadAllData() {
    const custom = wx.getStorageSync('custom_holidays') || []
    const deleted = wx.getStorageSync('deleted_holidays') || []
    this.setData({ customHolidays: custom, deletedHolidays: deleted })
  },

  saveCustomHolidays(custom) {
    wx.setStorageSync('custom_holidays', custom)
    this.setData({ customHolidays: custom })
  },

  saveDeletedHolidays(deleted) {
    wx.setStorageSync('deleted_holidays', deleted)
    this.setData({ deletedHolidays: deleted })
  },

  resetAllHolidays() {
    wx.showModal({
      title: '重置确认',
      content: '确定要恢复所有已删除的法定假期吗？',
      success: (res) => {
        if (res.confirm) {
          this.saveDeletedHolidays([])
          this.updateHolidays()
          wx.showToast({ title: '已恢复', icon: 'success' })
        }
      }
    })
  },

  generateHolidays() {
    const currentYear = new Date().getFullYear()
    const holidays = []

    for (let year = currentYear; year <= currentYear + 4; year++) {
      const cal = LUNAR_HOLIDAY_CALENDAR[year] || {}
      holidays.push({ id: `${year}-newyear`, name: '元旦', date: `${year}-01-01`, isCustom: false })
      holidays.push({ id: `${year}-spring`, name: '春节', date: cal.spring || `${year}-02-01`, isCustom: false })
      holidays.push({ id: `${year}-qingming`, name: '清明节', date: cal.qingming || `${year}-04-04`, isCustom: false })
      holidays.push({ id: `${year}-mayday`, name: '劳动节', date: `${year}-05-01`, isCustom: false })
      holidays.push({ id: `${year}-dragonboat`, name: '端午节', date: cal.dragonBoat || `${year}-06-10`, isCustom: false })
      holidays.push({ id: `${year}-midautumn`, name: '中秋节', date: cal.midAutumn || `${year}-09-20`, isCustom: false })
      holidays.push({ id: `${year}-national`, name: '国庆节', date: `${year}-10-01`, isCustom: false })
    }

    this.setData({ holidays })
  },

  getTodayStr() {
    const today = new Date()
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  },

  deleteHoliday(e) {
    const { id, isCustom } = e.currentTarget.dataset
    const holiday = this.data.upcomingHolidays.find(h => h.id === id)
    const holidayName = holiday ? holiday.name : '这个假期'

    wx.showModal({
      title: '删除确认',
      content: `确定要删除「${holidayName}」吗？`,
      success: (res) => {
        if (res.confirm) {
          if (isCustom) {
            const newCustomList = this.data.customHolidays.filter(item => item.id !== id)
            this.saveCustomHolidays(newCustomList)
          } else {
            const newDeletedList = [...this.data.deletedHolidays, id]
            this.saveDeletedHolidays(newDeletedList)
          }
          this.updateHolidays()
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      }
    })
  },

  updateHolidays() {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
    const oneYearLater = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate(), 0, 0, 0, 0)

    const availableHolidays = this.data.holidays.filter(h => !this.data.deletedHolidays.includes(h.id))
    const allHolidays = [
      ...availableHolidays.map(h => ({ ...h, isCustom: false })),
      ...this.data.customHolidays.map(c => ({ ...c, isCustom: true }))
    ]

    const holidaysWithDays = allHolidays
      .map(holiday => {
        const targetDate = parseLocalDate(holiday.date)
        if (!targetDate) return null
        const diffDays = Math.round((targetDate.getTime() - today.getTime()) / 86400000)
        const status = diffDays < 0 ? 'passed' : (diffDays <= 3 ? 'soon' : 'active')
        return {
          ...holiday,
          days: diffDays,
          status,
          targetTime: targetDate.getTime()
        }
      })
      .filter(item => item && item.days >= 0 && item.targetTime <= oneYearLater.getTime())
      .sort((a, b) => a.days - b.days)

    const next = holidaysWithDays.length > 0 ? holidaysWithDays[0] : null
    this.setData({
      upcomingHolidays: holidaysWithDays,
      nextHoliday: next ? { name: next.name, days: next.days } : { name: '暂无假期', days: 0 }
    })
  },

  refreshCountdown() {
    this.updateHolidays()
    wx.showToast({ title: '已刷新', icon: 'success' })
    wx.vibrateShort({ type: 'light' })
  },

  showAddModal() {
    this.setData({
      showAddModal: true,
      newHolidayName: '',
      newHolidayDate: ''
    })
  },

  hideAddModal() {
    this.setData({ showAddModal: false })
  },

  onNameInput(e) {
    this.setData({ newHolidayName: e.detail.value })
  },

  onDateChange(e) {
    this.setData({ newHolidayDate: e.detail.value })
  },

  async addCustomHoliday() {
    const { newHolidayName, newHolidayDate, customHolidays } = this.data
    if (!newHolidayName.trim()) {
      wx.showToast({ title: '请输入假期名称', icon: 'none' })
      return
    }
    const pass = await secCheck.checkText(newHolidayName.trim())
    if (!pass) return
    if (!newHolidayDate) {
      wx.showToast({ title: '请选择假期日期', icon: 'none' })
      return
    }

    const allExisting = [...this.data.holidays, ...customHolidays]
    const isDuplicate = allExisting.some(item => item.name === newHolidayName.trim() && item.date === newHolidayDate)
    if (isDuplicate) {
      wx.showToast({ title: '该假期已存在', icon: 'none' })
      return
    }

    const newHoliday = {
      id: Date.now(),
      name: newHolidayName.trim(),
      date: newHolidayDate
    }

    this.saveCustomHolidays([...customHolidays, newHoliday])
    this.updateHolidays()
    this.setData({ showAddModal: false })
    wx.showToast({ title: '添加成功', icon: 'success' })
  },

  preventClose() {}
})
