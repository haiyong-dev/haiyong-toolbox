const imgTool = require('../../utils/image-tool')
const toolShare = require('../../utils/tool-share')

Page(Object.assign({
  data: {
    colors: ['#161622', '#FF6B2C', '#1F7AFF', '#E74C3C', '#00A86B'],
    color: '#161622',
    lineWidth: 5,
    hasDrawn: false
  },

  ctx: null,
  lastX: 0,
  lastY: 0,

  onReady() {
    this.ctx = wx.createCanvasContext('signCanvas', this)
    this.clearBoard()
  },

  setColor(e) {
    this.setData({ color: e.currentTarget.dataset.color })
  },

  setLineWidth(e) {
    this.setData({ lineWidth: Number(e.detail.value) })
  },

  onTouchStart(e) {
    const t = e.touches && e.touches[0]
    if (!t || !this.ctx) return
    this.lastX = t.x
    this.lastY = t.y
    this.ctx.setStrokeStyle(this.data.color)
    this.ctx.setLineWidth(this.data.lineWidth)
    this.ctx.setLineCap('round')
    this.ctx.setLineJoin('round')
    this.ctx.beginPath()
    this.ctx.moveTo(t.x, t.y)
  },

  onTouchMove(e) {
    const t = e.touches && e.touches[0]
    if (!t || !this.ctx) return
    this.ctx.moveTo(this.lastX, this.lastY)
    this.ctx.lineTo(t.x, t.y)
    this.ctx.stroke()
    this.ctx.draw(true)
    this.lastX = t.x
    this.lastY = t.y
    if (!this.data.hasDrawn) this.setData({ hasDrawn: true })
  },

  clearBoard() {
    if (!this.ctx) return
    this.ctx.setFillStyle('#FFFFFF')
    this.ctx.fillRect(0, 0, 600, 600)
    this.ctx.draw(false)
    this.setData({ hasDrawn: false })
  },

  saveBoard() {
    if (!this.data.hasDrawn) {
      wx.showToast({ title: '请先在画板上手写签名', icon: 'none' })
      return
    }
    wx.canvasToTempFilePath({
      canvasId: 'signCanvas',
      fileType: 'png',
      success: (res) => imgTool.saveImage(res.tempFilePath),
      fail: () => wx.showToast({ title: '导出失败', icon: 'none' })
    }, this)
  }
}, toolShare('手写签名板', '/pkg-image/doodle-sign/doodle-sign')))
