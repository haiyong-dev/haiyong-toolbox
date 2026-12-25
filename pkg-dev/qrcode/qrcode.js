const qrcode = require('./qrcode-generator')
const imgTool = require('../../utils/image-tool')
const secCheck = require('../../utils/sec-check')
const toolShare = require('../../utils/tool-share')

qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']

const TEMPLATES = [
  {
    id: 'classic', name: '经典极简',
    fgColor: '#161622', fgColor2: '#161622', useGradient: false,
    bgColor: '#FFFFFF', eyeColor: '#161622',
    dotStyle: 'square', eyeStyle: 'square', showFrame: false, frameText: '微信扫一扫'
  },
  {
    id: 'dopamine', name: '多巴胺橙',
    fgColor: '#FF6B2C', fgColor2: '#FF3D68', useGradient: true,
    bgColor: '#FFFDF9', eyeColor: '#161622',
    dotStyle: 'dot', eyeStyle: 'rounded', showFrame: true, frameText: '长按或微信扫一扫'
  },
  {
    id: 'cyber', name: '科技渐变',
    fgColor: '#2563EB', fgColor2: '#7C3AED', useGradient: true,
    bgColor: '#FFFFFF', eyeColor: '#4F46E5',
    dotStyle: 'rounded', eyeStyle: 'rounded', showFrame: true, frameText: '扫码直达精彩内容'
  },
  {
    id: 'wechat', name: '清新翠绿',
    fgColor: '#07C160', fgColor2: '#00A86B', useGradient: true,
    bgColor: '#FFFFFF', eyeColor: '#067A3E',
    dotStyle: 'dot', eyeStyle: 'circle', showFrame: true, frameText: '微信扫一扫'
  },
  {
    id: 'darklime', name: '暗夜酸橙',
    fgColor: '#C4F320', fgColor2: '#7CF320', useGradient: true,
    bgColor: '#161622', eyeColor: '#C4F320',
    dotStyle: 'rounded', eyeStyle: 'rounded', showFrame: true, frameText: 'SCAN ME · 扫码打开'
  }
]

const FG_SWATCHES = ['#161622', '#FF6B2C', '#2563EB', '#7C3AED', '#07C160', '#E11D48', '#0891B2', '#C4F320']
const BG_SWATCHES = [
  { name: '纯白', color: '#FFFFFF' },
  { name: '暖米', color: '#FFF8F1' },
  { name: '冰蓝', color: '#F0F7FF' },
  { name: '暗夜', color: '#161622' }
]
const DOT_STYLES = [
  { id: 'square', name: '经典方块' },
  { id: 'rounded', name: '圆润方格' },
  { id: 'dot', name: '灵动圆点' },
  { id: 'diamond', name: '水晶菱形' }
]
const EYE_STYLES = [
  { id: 'square', name: '标准方眼' },
  { id: 'rounded', name: '圆角柔眼' },
  { id: 'circle', name: '圆形萌眼' }
]

function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.arc(x + w - rad, y + rad, rad, -Math.PI / 2, 0)
  ctx.lineTo(x + w, y + h - rad)
  ctx.arc(x + w - rad, y + h - rad, rad, 0, Math.PI / 2)
  ctx.lineTo(x + rad, y + h)
  ctx.arc(x + rad, y + h - rad, rad, Math.PI / 2, Math.PI)
  ctx.lineTo(x, y + rad)
  ctx.arc(x + rad, y + rad, rad, Math.PI, Math.PI * 1.5)
  ctx.closePath()
}

function escapeWifi(s) {
  return String(s || '').replace(/([\\;,:"])/g, '\\$1')
}

Page(Object.assign({
  data: {
    // 内容模式
    mode: 'text', // text | wifi | vcard
    text: 'https://tools.haiyong.site/',
    wifiSsid: '',
    wifiSecurityOptions: ['WPA / WPA2', 'WEP', '无密码'],
    wifiSecurityValues: ['WPA', 'WEP', 'nopass'],
    wifiSecurityIndex: 0,
    wifiPassword: '',
    cardName: '',
    cardPhone: '',
    cardOrg: '',
    cardEmail: '',

    // 美化配置
    templates: TEMPLATES,
    activeTemplate: 'dopamine',
    fgSwatches: FG_SWATCHES,
    bgSwatches: BG_SWATCHES,
    dotStyles: DOT_STYLES,
    eyeStyles: EYE_STYLES,

    fgColor: '#FF6B2C',
    fgColor2: '#FF3D68',
    useGradient: true,
    bgColor: '#FFFDF9',
    eyeColor: '#161622',
    dotStyle: 'dot',
    eyeStyle: 'rounded',

    // Logo / 居中徽章
    logoMode: 'none', // none | image | text
    logoPath: '',
    logoText: '海拥',

    // 草料风卡片相框
    showFrame: true,
    frameText: '长按或微信扫一扫',

    // 专业导出参数
    levels: ['L (7%)', 'M (15%)', 'Q (25%)', 'H (30%)'],
    levelCodes: ['L', 'M', 'Q', 'H'],
    levelIndex: 1,
    exportSizes: ['512 px', '1024 px', '2048 px'],
    exportSizeValues: [512, 1024, 2048],
    exportSizeIndex: 1,

    canvasWidth: 280,
    canvasHeight: 336,
    resultPath: '',
    hasResult: false,
    hint: '本地离线生成，内容不上传服务器'
  },

  renderTimer: null,

  onReady() {
    this.scheduleRender()
  },

  onUnload() {
    if (this.renderTimer) clearTimeout(this.renderTimer)
  },

  setMode(e) {
    const mode = e.currentTarget.dataset.mode
    let frameText = this.data.frameText
    if (mode === 'wifi' && frameText === '长按或微信扫一扫') frameText = '扫码一键连接 Wi-Fi'
    else if (mode === 'vcard' && frameText === '长按或微信扫一扫') frameText = '扫码存入通讯录'
    this.setData({ mode, frameText }, () => this.scheduleRender())
  },

  onFieldInput(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ [key]: e.detail.value }, () => this.scheduleRender())
  },

  clearText() {
    this.setData({ text: '' }, () => this.scheduleRender())
  },

  onWifiSecurity(e) {
    this.setData({ wifiSecurityIndex: Number(e.detail.value) }, () => this.scheduleRender())
  },

  applyTemplate(e) {
    const id = e.currentTarget.dataset.id
    const tpl = TEMPLATES.find(t => t.id === id)
    if (!tpl) return
    this.setData({
      activeTemplate: tpl.id,
      fgColor: tpl.fgColor,
      fgColor2: tpl.fgColor2,
      useGradient: tpl.useGradient,
      bgColor: tpl.bgColor,
      eyeColor: tpl.eyeColor,
      dotStyle: tpl.dotStyle,
      eyeStyle: tpl.eyeStyle,
      showFrame: tpl.showFrame,
      frameText: tpl.frameText,
      canvasHeight: tpl.showFrame ? 336 : 280
    }, () => this.scheduleRender())
  },

  setFgColor(e) {
    this.setData({ fgColor: e.currentTarget.dataset.color, activeTemplate: '' }, () => this.scheduleRender())
  },

  setEyeColor(e) {
    this.setData({ eyeColor: e.currentTarget.dataset.color, activeTemplate: '' }, () => this.scheduleRender())
  },

  setBgColor(e) {
    this.setData({ bgColor: e.currentTarget.dataset.color, activeTemplate: '' }, () => this.scheduleRender())
  },

  toggleGradient(e) {
    this.setData({ useGradient: e.detail.value, activeTemplate: '' }, () => this.scheduleRender())
  },

  setDotStyle(e) {
    this.setData({ dotStyle: e.currentTarget.dataset.style, activeTemplate: '' }, () => this.scheduleRender())
  },

  setEyeStyle(e) {
    this.setData({ eyeStyle: e.currentTarget.dataset.style, activeTemplate: '' }, () => this.scheduleRender())
  },

  toggleFrame(e) {
    const showFrame = e.detail.value
    this.setData({ showFrame, canvasHeight: showFrame ? 336 : 280 }, () => this.scheduleRender())
  },

  setLogoMode(e) {
    const logoMode = e.currentTarget.dataset.mode
    if (logoMode === 'image' && !this.data.logoPath) {
      this.chooseLogo()
      return
    }
    this.setData({ logoMode }, () => this.scheduleRender())
  },

  chooseLogo() {
    imgTool.chooseImage(file => {
      this.setData({ logoMode: 'image', logoPath: file.path }, () => this.scheduleRender())
    })
  },

  onLevelChange(e) {
    this.setData({ levelIndex: Number(e.detail.value) }, () => this.scheduleRender())
  },

  onSizeChange(e) {
    this.setData({ exportSizeIndex: Number(e.detail.value) }, () => this.scheduleRender())
  },

  buildPayload() {
    const { mode, text, wifiSsid, wifiSecurityValues, wifiSecurityIndex, wifiPassword, cardName, cardPhone, cardOrg, cardEmail } = this.data
    if (mode === 'wifi') {
      const ssid = wifiSsid.trim()
      if (!ssid) return ''
      const sec = wifiSecurityValues[wifiSecurityIndex]
      const pwd = sec === 'nopass' ? '' : escapeWifi(wifiPassword)
      return `WIFI:T:${sec};S:${escapeWifi(ssid)};P:${pwd};;`
    }
    if (mode === 'vcard') {
      const name = cardName.trim()
      if (!name && !cardPhone.trim()) return ''
      const lines = ['BEGIN:VCARD', 'VERSION:3.0']
      if (name) lines.push(`FN:${name}`, `N:${name};;;;`)
      if (cardOrg.trim()) lines.push(`ORG:${cardOrg.trim()}`)
      if (cardPhone.trim()) lines.push(`TEL;TYPE=CELL:${cardPhone.trim()}`)
      if (cardEmail.trim()) lines.push(`EMAIL:${cardEmail.trim()}`)
      lines.push('END:VCARD')
      return lines.join('\n')
    }
    return text.trim()
  },

  scheduleRender() {
    if (this.renderTimer) clearTimeout(this.renderTimer)
    this.renderTimer = setTimeout(() => this.generate(), 120)
  },

  generate() {
    const payload = this.buildPayload()
    if (!payload) {
      this.setData({ hasResult: false, hint: '请输入内容后自动实时预览二维码' })
      return
    }

    try {
      // 若嵌入中心 Logo/文字，自动强制容错级别 H (30%) 保障识别率
      const hasCenterLogo = (this.data.logoMode === 'image' && this.data.logoPath) ||
        (this.data.logoMode === 'text' && this.data.logoText.trim())
      const ecLevel = hasCenterLogo ? 'H' : this.data.levelCodes[this.data.levelIndex]

      const qr = qrcode(0, ecLevel)
      qr.addData(payload)
      qr.make()

      const count = qr.getModuleCount()
      const cw = this.data.canvasWidth
      const ch = this.data.showFrame ? 336 : 280
      const qrBoxSize = 280
      const quiet = 3
      const cell = qrBoxSize / (count + quiet * 2)
      const offset = quiet * cell

      const ctx = wx.createCanvasContext('qrCanvas', this)
      ctx.clearRect(0, 0, cw, ch)

      // 1. 背景填充（含相框圆角）
      ctx.setFillStyle(this.data.bgColor)
      drawRoundRect(ctx, 0, 0, cw, ch, this.data.showFrame ? 22 : 12)
      ctx.fill()

      // 2. 数据区码点前景色（纯色或对角渐变）
      if (this.data.useGradient) {
        const grad = ctx.createLinearGradient(offset, offset, qrBoxSize - offset, qrBoxSize - offset)
        grad.addColorStop(0, this.data.fgColor)
        grad.addColorStop(1, this.data.fgColor2)
        ctx.setFillStyle(grad)
      } else {
        ctx.setFillStyle(this.data.fgColor)
      }

      const isFinder = (r, c) => (
        (r < 7 && c < 7) ||
        (r < 7 && c >= count - 7) ||
        (r >= count - 7 && c < 7)
      )

      const dotStyle = this.data.dotStyle
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (isFinder(r, c) || !qr.isDark(r, c)) continue
          const x = offset + c * cell
          const y = offset + r * cell

          if (dotStyle === 'dot') {
            ctx.beginPath()
            ctx.arc(x + cell / 2, y + cell / 2, cell * 0.44, 0, Math.PI * 2)
            ctx.fill()
          } else if (dotStyle === 'rounded') {
            const pad = cell * 0.06
            drawRoundRect(ctx, x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * 0.32)
            ctx.fill()
          } else if (dotStyle === 'diamond') {
            const cx = x + cell / 2
            const cy = y + cell / 2
            const hr = cell * 0.48
            ctx.beginPath()
            ctx.moveTo(cx, cy - hr)
            ctx.lineTo(cx + hr, cy)
            ctx.lineTo(cx, cy + hr)
            ctx.lineTo(cx - hr, cy)
            ctx.closePath()
            ctx.fill()
          } else {
            ctx.fillRect(x, y, cell + 0.35, cell + 0.35)
          }
        }
      }

      // 3. 单独精绘三大定位码眼
      const eyePositions = [
        [0, 0],
        [0, count - 7],
        [count - 7, 0]
      ]
      const eyeColor = this.data.eyeColor || this.data.fgColor
      const eyeStyle = this.data.eyeStyle

      eyePositions.forEach(([er, ec]) => {
        const ex = offset + ec * cell
        const ey = offset + er * cell
        const outerSize = 7 * cell
        const midSize = 5 * cell
        const innerSize = 3 * cell

        if (eyeStyle === 'circle') {
          const cx = ex + outerSize / 2
          const cy = ey + outerSize / 2
          ctx.setFillStyle(eyeColor)
          ctx.beginPath(); ctx.arc(cx, cy, outerSize / 2, 0, Math.PI * 2); ctx.fill()
          ctx.setFillStyle(this.data.bgColor)
          ctx.beginPath(); ctx.arc(cx, cy, midSize / 2, 0, Math.PI * 2); ctx.fill()
          ctx.setFillStyle(eyeColor)
          ctx.beginPath(); ctx.arc(cx, cy, innerSize / 2, 0, Math.PI * 2); ctx.fill()
        } else {
          const rOuter = eyeStyle === 'rounded' ? cell * 1.5 : 0
          const rMid = eyeStyle === 'rounded' ? cell * 1.0 : 0
          const rInner = eyeStyle === 'rounded' ? cell * 0.75 : 0

          ctx.setFillStyle(eyeColor)
          drawRoundRect(ctx, ex, ey, outerSize, outerSize, rOuter); ctx.fill()
          ctx.setFillStyle(this.data.bgColor)
          drawRoundRect(ctx, ex + cell, ey + cell, midSize, midSize, rMid); ctx.fill()
          ctx.setFillStyle(eyeColor)
          drawRoundRect(ctx, ex + 2 * cell, ey + 2 * cell, innerSize, innerSize, rInner); ctx.fill()
        }
      })

      // 4. 中心 Logo 或徽章文字
      if (hasCenterLogo) {
        const boxSize = 54
        const bx = (qrBoxSize - boxSize) / 2
        const by = (qrBoxSize - boxSize) / 2
        ctx.setFillStyle(this.data.bgColor)
        drawRoundRect(ctx, bx - 4, by - 4, boxSize + 8, boxSize + 8, 14)
        ctx.fill()

        if (this.data.logoMode === 'image' && this.data.logoPath) {
          ctx.save()
          drawRoundRect(ctx, bx, by, boxSize, boxSize, 10)
          ctx.clip()
          ctx.drawImage(this.data.logoPath, bx, by, boxSize, boxSize)
          ctx.restore()
        } else if (this.data.logoMode === 'text' && this.data.logoText.trim()) {
          ctx.setFillStyle(eyeColor)
          drawRoundRect(ctx, bx, by, boxSize, boxSize, 12)
          ctx.fill()
          ctx.setFillStyle(this.data.bgColor === '#161622' ? '#161622' : '#FFFFFF')
          ctx.setFontSize(16)
          ctx.setTextAlign('center')
          ctx.setTextBaseline('middle')
          ctx.fillText(this.data.logoText.trim().slice(0, 2), qrBoxSize / 2, qrBoxSize / 2)
        }
      }

      // 5. 草料风底部引导相框
      if (this.data.showFrame) {
        const pillY = 282
        const pillH = 38
        const isDarkBg = this.data.bgColor === '#161622'
        ctx.setFillStyle(isDarkBg ? '#C4F320' : '#161622')
        drawRoundRect(ctx, 26, pillY, cw - 52, pillH, 19)
        ctx.fill()

        ctx.setFillStyle(isDarkBg ? '#161622' : '#FFFFFF')
        ctx.setFontSize(14)
        ctx.setTextAlign('center')
        ctx.setTextBaseline('middle')
        ctx.fillText((this.data.frameText || '微信扫一扫').slice(0, 16), cw / 2, pillY + pillH / 2)
      }

      const exportPx = this.data.exportSizeValues[this.data.exportSizeIndex] || 1024
      const destW = exportPx
      const destH = Math.round(exportPx * (ch / cw))

      ctx.draw(false, () => {
        imgTool.exportCanvas(this, 'qrCanvas', cw, ch, 1, () => {
          this.setData({
            hint: `已生成 ${destW}×${destH} 高清 PNG（容错 ${ecLevel}）`
          })
        }, {
          fileType: 'png',
          destWidth: destW,
          destHeight: destH
        })
      })
    } catch (err) {
      this.setData({ hasResult: false, hint: `内容过长或格式异常：${err.message}` })
    }
  },

  previewImage() {
    if (!this.data.resultPath) return
    wx.previewImage({ urls: [this.data.resultPath] })
  },

  async save() {
    const checkContent = [this.buildPayload(), this.data.frameText, this.data.logoMode === 'text' ? this.data.logoText : ''].filter(Boolean).join(' ')
    const pass = await secCheck.checkText(checkContent)
    if (!pass) return
    imgTool.saveImage(this.data.resultPath)
  }
}, toolShare('二维码美化生成', '/pkg-dev/qrcode/qrcode')))
