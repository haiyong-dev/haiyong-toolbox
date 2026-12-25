const toolShare = require('../../utils/tool-share')

const PRESETS = [
  { name: '活力橙', hex: '#FF6B2C' },
  { name: '香芋紫', hex: '#A992FA' },
  { name: '酸橙绿', hex: '#C4F320' },
  { name: '深炭黑', hex: '#161622' },
  { name: '天空蓝', hex: '#38B6FF' },
  { name: '珊瑚粉', hex: '#FF5E7E' },
  { name: '薄荷青', hex: '#00C9A7' },
  { name: '暖奶白', hex: '#F7F5F0' }
]

function hexToRgb(hex) {
  const clean = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  }
}

function rgbToAll(r, g, b) {
  const hex = `#${[r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min

  let h = 0
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h = Math.round(h * 60)
    if (h < 0) h += 360
  }
  const sHsv = max === 0 ? 0 : Math.round((d / max) * 100)
  const vHsv = Math.round(max * 100)

  const l = (max + min) / 2
  const sHsl = d === 0 ? 0 : Math.round((d / (1 - Math.abs(2 * l - 1))) * 100)
  const lHsl = Math.round(l * 100)

  const k = 1 - max
  const c = k === 1 ? 0 : Math.round(((1 - rn - k) / (1 - k)) * 100)
  const m = k === 1 ? 0 : Math.round(((1 - gn - k) / (1 - k)) * 100)
  const y = k === 1 ? 0 : Math.round(((1 - bn - k) / (1 - k)) * 100)
  const kPct = Math.round(k * 100)

  return {
    hex,
    rgbStr: `rgb(${r}, ${g}, ${b})`,
    hslStr: `hsl(${h}, ${sHsl}%, ${lHsl}%)`,
    hsvStr: `hsv(${h}, ${sHsv}%, ${vHsv}%)`,
    cmykStr: `cmyk(${c}%, ${m}%, ${y}%, ${kPct}%)`
  }
}

Page(Object.assign({
  data: {
    r: 255,
    g: 107,
    b: 44,
    hexInput: '#FF6B2C',
    previewHex: '#FF6B2C',
    rgbStr: '',
    hslStr: '',
    hsvStr: '',
    cmykStr: '',
    presets: PRESETS
  },

  onLoad() {
    this.syncFromRgb(255, 107, 44)
  },

  syncFromRgb(r, g, b) {
    const info = rgbToAll(r, g, b)
    this.setData({
      r, g, b,
      hexInput: info.hex,
      previewHex: info.hex,
      rgbStr: info.rgbStr,
      hslStr: info.hslStr,
      hsvStr: info.hsvStr,
      cmykStr: info.cmykStr
    })
  },

  onSlider(e) {
    const ch = e.currentTarget.dataset.ch
    const val = Number(e.detail.value)
    const next = { r: this.data.r, g: this.data.g, b: this.data.b, [ch]: val }
    this.syncFromRgb(next.r, next.g, next.b)
  },

  onHexInput(e) {
    const val = e.detail.value
    this.setData({ hexInput: val })
    const rgb = hexToRgb(val)
    if (rgb) this.syncFromRgb(rgb.r, rgb.g, rgb.b)
  },

  pickPreset(e) {
    const hex = e.currentTarget.dataset.hex
    const rgb = hexToRgb(hex)
    if (rgb) this.syncFromRgb(rgb.r, rgb.g, rgb.b)
  },

  copy(e) {
    wx.setClipboardData({ data: e.currentTarget.dataset.val })
  }
}, toolShare('颜色转换板', '/pkg-dev/color-convert/color-convert')))
