const toolShare = require('../../utils/tool-share')

const CITIES = [
  { name: '北京 / 上海', region: '中国', offset: 8 },
  { name: '东京 / 首尔', region: '日本/韩国', offset: 9 },
  { name: '新加坡 / 台北', region: '东南亚', offset: 8 },
  { name: '悉尼', region: '澳大利亚', offset: 11 },
  { name: '迪拜', region: '阿联酋', offset: 4 },
  { name: '伦敦', region: '英国', offset: 0 },
  { name: '巴黎 / 柏林', region: '欧洲中部', offset: 1 },
  { name: '纽约 / 多伦多', region: '美东', offset: -5 },
  { name: '洛杉矶 / 旧金山', region: '美西', offset: -8 }
]

Page(Object.assign({
  data: {
    clocks: []
  },

  timer: null,

  onShow() {
    this.updateClocks()
    this.timer = setInterval(() => this.updateClocks(), 1000)
  },

  onHide() {
    if (this.timer) { clearInterval(this.timer); this.timer = null }
  },

  onUnload() {
    if (this.timer) { clearInterval(this.timer); this.timer = null }
  },

  updateClocks() {
    const nowUtcMs = Date.now()
    const p = n => String(n).padStart(2, '0')
    const clocks = CITIES.map(city => {
      const target = new Date(nowUtcMs + city.offset * 3600000)
      const h = target.getUTCHours()
      const m = target.getUTCMinutes()
      const s = target.getUTCSeconds()
      const isDay = h >= 6 && h < 19
      const diff = city.offset - 8
      const diffLabel = diff === 0 ? '北京时间' : (diff > 0 ? `快 ${diff} 小时` : `慢 ${Math.abs(diff)} 小时`)
      return {
        name: city.name,
        region: city.region,
        icon: isDay ? '☀️' : '🌙',
        time: `${p(h)}:${p(m)}:${p(s)}`,
        date: `${target.getUTCMonth() + 1}月${target.getUTCDate()}日`,
        diffLabel,
        isDay
      }
    })
    this.setData({ clocks })
  }
}, toolShare('世界时间', '/pkg-fun/world-clock/world-clock')))
