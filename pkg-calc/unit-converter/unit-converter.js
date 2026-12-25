const configs = {
  长度: { units: ['米 (m)', '千米 (km)', '厘米 (cm)', '毫米 (mm)', '英寸 (in)', '英尺 (ft)'], rates: [1, 1000, 0.01, 0.001, 0.0254, 0.3048] },
  重量: { units: ['千克 (kg)', '克 (g)', '吨 (t)', '斤', '磅 (lb)', '盎司 (oz)'], rates: [1, 0.001, 1000, 0.5, 0.45359237, 0.02834952] },
  面积: { units: ['平方米 (㎡)', '平方千米 (k㎡)', '亩', '公顷 (ha)', '平方厘米'], rates: [1, 1000000, 666.6667, 10000, 0.0001] },
  体积: { units: ['升 (L)', '毫升 (mL)', '立方米 (m³)', '立方厘米 (cm³)', '美制加仑 (gal)'], rates: [1, 0.001, 1000, 0.001, 3.78541178] },
  温度: { units: ['摄氏度 (°C)', '华氏度 (°F)', '开尔文 (K)'] },
  压力: { units: ['帕斯卡 (Pa)', '千帕 (kPa)', '兆帕 (MPa)', '巴 (bar)', '标准大气压 (atm)'], rates: [1, 1000, 1000000, 100000, 101325] },
  功率: { units: ['瓦特 (W)', '千瓦 (kW)', '兆瓦 (MW)', '公制马力 (PS)', '英制马力 (HP)'], rates: [1, 1000, 1000000, 735.49875, 745.69987] }
}
const toolShare = require('../../utils/tool-share')

Page(Object.assign({
  data: {
    types: Object.keys(configs),
    typeIndex: 0,
    units: configs.长度.units,
    fromIndex: 0,
    toIndex: 1,
    isNegative: false,
    value: '',
    result: '请输入数值'
  },

  onType(e) {
    const typeIndex = Number(e.detail.value)
    this.setData({
      typeIndex,
      units: configs[this.data.types[typeIndex]].units,
      fromIndex: 0,
      toIndex: 1,
      isNegative: false
    }, () => this.calc())
  },

  onFrom(e) {
    this.setData({ fromIndex: Number(e.detail.value) }, () => this.calc())
  },

  onTo(e) {
    this.setData({ toIndex: Number(e.detail.value) }, () => this.calc())
  },

  toggleSign() {
    this.setData({ isNegative: !this.data.isNegative }, () => this.calc())
  },

  onValue(e) {
    this.setData({ value: e.detail.value }, () => this.calc())
  },

  calc() {
    const raw = String(this.data.value || '').trim()
    if (!raw) {
      this.setData({ result: '请输入数值' })
      return
    }
    const baseNum = Number(raw)
    if (!Number.isFinite(baseNum)) {
      this.setData({ result: '请输入有效数值' })
      return
    }
    const type = this.data.types[this.data.typeIndex]
    const n = (type === '温度' && this.data.isNegative) ? -Math.abs(baseNum) : baseNum
    let out
    if (type === '温度') {
      const f = this.data.fromIndex
      const t = this.data.toIndex
      const c = f === 0 ? n : (f === 1 ? (n - 32) * 5 / 9 : n - 273.15)
      out = t === 0 ? c : (t === 1 ? c * 9 / 5 + 32 : c + 273.15)
    } else {
      const c = configs[type]
      out = n * c.rates[this.data.fromIndex] / c.rates[this.data.toIndex]
    }
    this.setData({ result: `结果：${Number(out.toFixed(6))} ${this.data.units[this.data.toIndex]}` })
  }
}, toolShare('单位换算', '/pkg-calc/unit-converter/unit-converter')))
