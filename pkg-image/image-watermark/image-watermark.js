const imgTool = require('../../utils/image-tool')
const secCheck = require('../../utils/sec-check')
const toolShare = require('../../utils/tool-share')

const COLOR_OPTIONS = [
  { name: '纯白', value: '#FFFFFF' },
  { name: '深黑', value: '#161622' },
  { name: '浅灰', value: '#9CA3AF' },
  { name: '警示红', value: '#EF4444' },
  { name: '活力橙', value: '#FF6B2C' },
  { name: '海蓝', value: '#2563EB' }
]

const QUICK_TEXTS = ['海拥工具箱', '仅供核验使用', '仅供办理业务使用', '原创作品 · 盗图必究']

Page(Object.assign({
  data: {
    imagePath: '',
    imageInfo: null,
    mode: 'tile', // tile (满屏平铺) | single (单点定位)
    text: '海拥工具箱',
    quickTexts: QUICK_TEXTS,
    colorOptions: COLOR_OPTIONS,
    color: '#FFFFFF',
    fontSize: 20,
    opacity: 35,
    angle: -30,
    gapX: 120,
    gapY: 90,
    stagger: true,
    shadow: true,
    positions: ['右下角', '居中', '左上角', '左下角', '右上角'],
    positionIndex: 0,
    canvasWidth: 320,
    canvasHeight: 320,
    resultPath: '',
    hasResult: false
  },

  choose() {
    imgTool.chooseImage(file => {
      this.setData({ imagePath: file.path, imageInfo: file.info, hasResult: false })
    })
  },

  setMode(e) {
    const mode = e.currentTarget.dataset.mode
    // 切换模式时自动给一组最顺手的默认参数
    if (mode === 'tile') {
      this.setData({ mode, opacity: this.data.opacity > 65 ? 35 : this.data.opacity })
    } else {
      this.setData({ mode, opacity: this.data.opacity < 45 ? 70 : this.data.opacity })
    }
  },

  useQuickText(e) {
    this.setData({ text: e.currentTarget.dataset.text })
  },

  setText(e) { this.setData({ text: e.detail.value }) },
  setColor(e) { this.setData({ color: e.currentTarget.dataset.color }) },
  setFontSize(e) { this.setData({ fontSize: Number(e.detail.value) }) },
  setOpacity(e) { this.setData({ opacity: Number(e.detail.value) }) },
  setAngle(e) { this.setData({ angle: Number(e.detail.value) }) },
  setGapX(e) { this.setData({ gapX: Number(e.detail.value) }) },
  setGapY(e) { this.setData({ gapY: Number(e.detail.value) }) },
  toggleStagger(e) { this.setData({ stagger: e.detail.value }) },
  toggleShadow(e) { this.setData({ shadow: e.detail.value }) },
  setPosition(e) { this.setData({ positionIndex: Number(e.detail.value) }) },

  async generate() {
    const info = this.data.imageInfo
    if (!info) {
      wx.showToast({ title: '请先选择图片', icon: 'none' })
      return
    }
    const text = (this.data.text || '海拥工具箱').trim()
    if (!text) {
      wx.showToast({ title: '请输入水印文字', icon: 'none' })
      return
    }

    const textPass = await secCheck.checkText(text)
    if (!textPass) return

    wx.showLoading({ title: '正在生成...' })
    const size = imgTool.fitSize(info.width, info.height, 360)
    const destWidth = Math.min(1440, Math.max(size.width * 2, info.width))
    const destHeight = Math.round(destWidth * (size.height / size.width))

    this.setData({ canvasWidth: size.width, canvasHeight: size.height }, () => {
      const ctx = wx.createCanvasContext('imgCanvas', this)
      ctx.clearRect(0, 0, size.width, size.height)
      ctx.drawImage(this.data.imagePath, 0, 0, size.width, size.height)

      ctx.save()
      ctx.setGlobalAlpha(this.data.opacity / 100)
      ctx.setFillStyle(this.data.color)
      const fs = Number(this.data.fontSize)
      ctx.setFontSize(fs)
      ctx.setTextAlign('center')
      ctx.setTextBaseline('middle')

      if (this.data.shadow) {
        const shadowColor = this.data.color === '#161622' ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
        ctx.setShadow(0, 1, 3, shadowColor)
      }

      if (this.data.mode === 'tile') {
        const diag = Math.ceil(Math.sqrt(size.width * size.width + size.height * size.height))
        const stepX = Math.max(40, Number(this.data.gapX))
        const stepY = Math.max(36, Number(this.data.gapY))

        ctx.translate(size.width / 2, size.height / 2)
        ctx.rotate((Number(this.data.angle) * Math.PI) / 180)

        let row = 0
        for (let y = -diag; y <= diag; y += stepY) {
          const offsetX = (this.data.stagger && row % 2 === 1) ? stepX / 2 : 0
          for (let x = -diag - stepX; x <= diag + stepX; x += stepX) {
            ctx.fillText(text, x + offsetX, y)
          }
          row++
        }
      } else {
        const pos = this.data.positionIndex
        const padX = Math.max(24, text.length * fs * 0.45 + 16)
        const padY = fs + 16
        let cx = size.width / 2
        let cy = size.height / 2

        if (pos === 0) { // 右下角
          cx = size.width - padX
          cy = size.height - padY
        } else if (pos === 1) { // 居中
          cx = size.width / 2
          cy = size.height / 2
        } else if (pos === 2) { // 左上角
          cx = padX
          cy = padY
        } else if (pos === 3) { // 左下角
          cx = padX
          cy = size.height - padY
        } else if (pos === 4) { // 右上角
          cx = size.width - padX
          cy = padY
        }

        ctx.translate(cx, cy)
        ctx.rotate((Number(this.data.angle) * Math.PI) / 180)
        ctx.fillText(text, 0, 0)
      }

      ctx.restore()
      ctx.draw(false, () => {
        imgTool.exportCanvas(this, 'imgCanvas', size.width, size.height, 0.94, () => {
          wx.hideLoading()
          wx.showToast({ title: '水印图已生成', icon: 'success', duration: 900 })
        }, {
          fileType: 'jpg',
          destWidth,
          destHeight
        })
      })
    })
  },

  previewResult() {
    if (!this.data.resultPath) return
    wx.previewImage({ urls: [this.data.resultPath] })
  },

  save() {
    imgTool.saveImage(this.data.resultPath)
  }
}, toolShare('图片加水印', '/pkg-image/image-watermark/image-watermark')))
