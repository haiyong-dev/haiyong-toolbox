const toolShare = require('../../utils/tool-share')

function fmt(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function parseLocal(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const today = fmt(new Date())

Page(Object.assign({
  data: {
    start: today,
    end: today,
    base: today,
    direction: 1,
    daysInput: '',
    diff: 0,
    added: today
  },

  setStart(e) {
    this.setData({ start: e.detail.value }, () => this.calc())
  },

  setEnd(e) {
    this.setData({ end: e.detail.value }, () => this.calc())
  },

  setBase(e) {
    this.setData({ base: e.detail.value }, () => this.calc())
  },

  setDirection(e) {
    this.setData({ direction: Number(e.currentTarget.dataset.dir) || 1 }, () => this.calc())
  },

  setDays(e) {
    this.setData({ daysInput: e.detail.value }, () => this.calc())
  },

  calc() {
    const startD = parseLocal(this.data.start)
    const endD = parseLocal(this.data.end)
    const diff = Math.round(Math.abs((endD - startD) / 86400000))
    const d = parseLocal(this.data.base)
    const delta = (Number(this.data.daysInput) || 0) * (this.data.direction === -1 ? -1 : 1)
    d.setDate(d.getDate() + delta)
    this.setData({ diff, added: fmt(d) })
  }
}, toolShare('日期计算', '/pkg-calc/date-calc/date-calc')))
