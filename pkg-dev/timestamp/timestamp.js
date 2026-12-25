const toolShare = require('../../utils/tool-share')

function fmt(date) {
  const p = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`
}

Page(Object.assign({
  data: {
    nowSec: 0,
    nowMs: 0,
    nowStr: '',
    tsInput: '',
    tsUnit: 's',
    tsResult: '',
    dateInput: fmt(new Date()),
    dateResult: ''
  },

  timer: null,

  onLoad() {
    this.tick()
    this.setData({ tsInput: String(Math.floor(Date.now() / 1000)) })
  },

  onShow() {
    this.tick()
    this.timer = setInterval(() => this.tick(), 1000)
  },

  onHide() {
    if (this.timer) { clearInterval(this.timer); this.timer = null }
  },

  onUnload() {
    if (this.timer) { clearInterval(this.timer); this.timer = null }
  },

  tick() {
    const now = new Date()
    this.setData({
      nowMs: now.getTime(),
      nowSec: Math.floor(now.getTime() / 1000),
      nowStr: fmt(now)
    })
  },

  copyNow(e) {
    const val = String(e.currentTarget.dataset.val)
    wx.setClipboardData({ data: val })
  },

  setTsInput(e) { this.setData({ tsInput: e.detail.value }) },
  setUnit(e) { this.setData({ tsUnit: e.currentTarget.dataset.unit }) },
  setDateInput(e) { this.setData({ dateInput: e.detail.value }) },

  tsToDate() {
    const raw = this.data.tsInput.trim()
    const num = Number(raw)
    if (!raw || !Number.isFinite(num)) {
      wx.showToast({ title: '请输入有效时间戳', icon: 'none' })
      return
    }
    const ms = this.data.tsUnit === 'ms' || raw.length >= 13 ? num : num * 1000
    const d = new Date(ms)
    if (Number.isNaN(d.getTime())) {
      wx.showToast({ title: '时间戳超出范围', icon: 'none' })
      return
    }
    this.setData({
      tsResult: `本地时间：${fmt(d)}\nISO 8601：${d.toISOString()}`
    })
  },

  dateToTs() {
    const raw = this.data.dateInput.trim()
    const m = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/)
    if (!m) {
      wx.showToast({ title: '格式如 2026-12-14 08:30:00', icon: 'none' })
      return
    }
    const d = new Date(
      Number(m[1]), Number(m[2]) - 1, Number(m[3]),
      Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)
    )
    this.setData({
      dateResult: `秒级 (10位)：${Math.floor(d.getTime() / 1000)}\n毫秒级 (13位)：${d.getTime()}`
    })
  }
}, toolShare('时间戳转换', '/pkg-dev/timestamp/timestamp')))
