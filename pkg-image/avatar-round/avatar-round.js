const imgTool = require('../../utils/image-tool')
const toolShare = require('../../utils/tool-share')

Page(Object.assign({
  data: {
    imagePath: '',
    imageInfo: null,
    types: ['圆形（透明底 PNG）', '圆角矩形（透明底 PNG）'],
    typeIndex: 0,
    resultPath: '',
    hasResult: false
  },

  choose() {
    imgTool.chooseImage(file => {
      this.setData({ imagePath: file.path, imageInfo: file.info, hasResult: false })
    })
  },

  setType(e) {
    this.setData({ typeIndex: Number(e.detail.value) })
  },

  generate() {
    const info = this.data.imageInfo
    if (!info) {
      wx.showToast({ title: '请先选择图片', icon: 'none' })
      return
    }
    const side = Math.min(info.width, info.height)
    const sx = (info.width - side) / 2
    const sy = (info.height - side) / 2
    const ctx = wx.createCanvasContext('imgCanvas', this)
    ctx.clearRect(0, 0, 300, 300)
    ctx.save()
    ctx.beginPath()
    if (this.data.typeIndex === 0) {
      ctx.arc(150, 150, 150, 0, Math.PI * 2)
    } else {
      const r = 48
      ctx.moveTo(r, 0)
      ctx.lineTo(300 - r, 0)
      ctx.arc(300 - r, r, r, -Math.PI / 2, 0)
      ctx.lineTo(300, 300 - r)
      ctx.arc(300 - r, 300 - r, r, 0, Math.PI / 2)
      ctx.lineTo(r, 300)
      ctx.arc(r, 300 - r, r, Math.PI / 2, Math.PI)
      ctx.lineTo(0, r)
      ctx.arc(r, r, r, Math.PI, Math.PI * 1.5)
    }
    ctx.closePath()
    ctx.clip()
    ctx.drawImage(this.data.imagePath, sx, sy, side, side, 0, 0, 300, 300)
    ctx.restore()
    ctx.draw(false, () => {
      imgTool.exportCanvas(this, 'imgCanvas', 300, 300, 1, null, {
        fileType: 'png',
        destWidth: 600,
        destHeight: 600
      })
    })
  },

  save() {
    imgTool.saveImage(this.data.resultPath)
  }
}, toolShare('圆角头像', '/pkg-image/avatar-round/avatar-round')))
