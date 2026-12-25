const life = require('../life-tool')
const share = require('../../utils/tool-share')
const id = 'timeOffset'

function nowTime() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

Page(Object.assign({
  data: {
    baseTime: nowTime(),
    direction: 1,
    hours: '',
    minutes: '',
    result: '请选择开始时间并输入加减时长'
  },

  onLoad() {
    const d = life.load(id)
    if (d) {
      this.setData(Object.assign({ direction: 1 }, d))
    }
  },

  setBaseTime(e) {
    this.setData({ baseTime: e.detail.value })
  },

  setDirection(e) {
    this.setData({ direction: Number(e.currentTarget.dataset.dir) || 1 })
  },

  setHours(e) {
    this.setData({ hours: e.detail.value })
  },

  setMinutes(e) {
    this.setData({ minutes: e.detail.value })
  },

  calc() {
    const [h, m] = this.data.baseTime.split(':').map(Number)
    const dh = life.num(this.data.hours || 0)
    const dm = life.num(this.data.minutes || 0)
    if (!Number.isFinite(dh) || !Number.isFinite(dm)) {
      life.showInvalid()
      return
    }
    const sign = this.data.direction === -1 ? -1 : 1
    const rawOffset = sign * (dh * 60 + dm)
    const totalRaw = h * 60 + m + rawOffset
    const dayShift = Math.floor(totalRaw / 1440)
    const total = ((totalRaw % 1440) + 1440) % 1440
    const timeText = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
    const dayHint = dayShift === 0 ? '当天' : (dayShift > 0 ? `次日 (+${dayShift}天)` : `前日 (${dayShift}天)`)
    const result = `目标时间：${timeText}（${dayHint}）`
    this.setData({ result })
    life.save(id, {
      baseTime: this.data.baseTime,
      direction: this.data.direction,
      hours: this.data.hours,
      minutes: this.data.minutes,
      result
    })
  },

  clearRecent() {
    life.clear(id)
    this.setData({
      baseTime: nowTime(),
      direction: 1,
      hours: '',
      minutes: '',
      result: '请选择开始时间并输入加减时长'
    })
  }
}, share('时间加减', '/pkg-calc/time-offset/time-offset')))
