const secCheck = require('../../utils/sec-check')

Page({
  data: {
    imagePath: '',
    showImage: false,
    hexColor: '#667eea',
    rgbColor: 'rgb(102,126,234)',
    paletteColors: [],
    imageWidth: 0,
    imageHeight: 0
  },

  onReady() {
    this.initCanvas()
  },

  initCanvas() {
    const query = wx.createSelectorQuery()
    query.select('#hiddenCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (res && res[0] && res[0].node) {
          this.hiddenCanvas = res[0].node
          this.hiddenCtx = this.hiddenCanvas.getContext('2d')
        } else {
          setTimeout(() => this.initCanvas(), 100)
        }
      })
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        const pass = await secCheck.checkImage(tempFilePath)
        if (!pass) return
        this.setData({
          imagePath: tempFilePath,
          showImage: true
        }, () => {
          setTimeout(() => {
            this.getImageSizeAndExtract()
          }, 150)
        })
      },
      fail: (err) => {
        if (err && err.errMsg && err.errMsg.includes('cancel')) return
        wx.showToast({ title: '选择图片失败', icon: 'none' })
      }
    })
  },

  getImageSizeAndExtract() {
    const query = wx.createSelectorQuery()
    query.select('#displayImage').boundingClientRect()
    query.exec((res) => {
      if (res && res[0]) {
        this.setData({ imageWidth: res[0].width, imageHeight: res[0].height })
        this.extractPalette()
      }
    })
  },

  extractPalette() {
    if (!this.hiddenCtx || !this.hiddenCanvas) return

    const img = this.hiddenCanvas.createImage()
    img.onload = () => {
      // 限制采样画布最大边为 800px，避免手机高像素原图超出 2D Canvas 内存上限
      const maxDim = 800
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1))
      const cw = Math.max(1, Math.round(img.width * scale))
      const ch = Math.max(1, Math.round(img.height * scale))

      this.hiddenCanvas.width = cw
      this.hiddenCanvas.height = ch
      this.hiddenCtx.clearRect(0, 0, cw, ch)
      this.hiddenCtx.drawImage(img, 0, 0, cw, ch)

      const imageData = this.hiddenCtx.getImageData(0, 0, cw, ch)
      const colors = this.getDominantColors(imageData.data, cw, ch, 8)
      this.setData({ paletteColors: colors })

      this.sampledInfo = { width: cw, height: ch }
    }
    img.src = this.data.imagePath
  },

  getColorAtPosition(e) {
    if (!this.hiddenCtx || !this.sampledInfo) {
      wx.showToast({ title: '请先上传图片', icon: 'none' })
      return
    }

    const touch = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0])
    const query = wx.createSelectorQuery()
    query.select('#displayImage').boundingClientRect()
    query.selectViewport().scrollOffset()
    query.exec((res) => {
      const rect = res && res[0]
      const scroll = (res && res[1]) || { scrollLeft: 0, scrollTop: 0 }
      if (!rect || !rect.width || !rect.height) return

      // 正确转换为相对于图片左上角的坐标
      let offsetX
      let offsetY
      if (touch && typeof touch.clientX === 'number') {
        offsetX = touch.clientX - rect.left
        offsetY = touch.clientY - rect.top
      } else {
        offsetX = e.detail.x - scroll.scrollLeft - rect.left
        offsetY = e.detail.y - scroll.scrollTop - rect.top
      }

      const { width: cw, height: ch } = this.sampledInfo
      const realX = Math.floor(Math.min(Math.max(0, (offsetX / rect.width) * cw), cw - 1))
      const realY = Math.floor(Math.min(Math.max(0, (offsetY / rect.height) * ch), ch - 1))

      try {
        const pixelData = this.hiddenCtx.getImageData(realX, realY, 1, 1).data
        const r = pixelData[0]
        const g = pixelData[1]
        const b = pixelData[2]
        const hex = this.rgbToHex(r, g, b)
        const rgb = `rgb(${r},${g},${b})`
        this.setData({ hexColor: hex, rgbColor: rgb })
        wx.vibrateShort({ type: 'light' })
      } catch (err) {
        console.error('获取颜色失败:', err)
      }
    })
  },

  getDominantColors(pixels, width, height, colorCount = 8) {
    const colorMap = new Map()
    const step = Math.max(1, Math.floor((width * height) / 4000))

    for (let i = 0; i < pixels.length; i += step * 4) {
      const a = pixels[i + 3]
      if (a < 128) continue
      const r = Math.min(255, Math.round(pixels[i] / 24) * 24)
      const g = Math.min(255, Math.round(pixels[i + 1] / 24) * 24)
      const b = Math.min(255, Math.round(pixels[i + 2] / 24) * 24)
      const key = `${r},${g},${b}`
      colorMap.set(key, (colorMap.get(key) || 0) + 1)
    }

    return Array.from(colorMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, colorCount)
      .map(entry => {
        const [r, g, b] = entry[0].split(',').map(Number)
        return { r, g, b }
      })
  },

  onPaletteTap(e) {
    const { color } = e.currentTarget.dataset
    const hex = this.rgbToHex(color.r, color.g, color.b)
    const rgb = `rgb(${color.r},${color.g},${color.b})`
    this.setData({ hexColor: hex, rgbColor: rgb })
  },

  rgbToHex(r, g, b) {
    const toHex = (n) => n.toString(16).padStart(2, '0')
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`
  },

  copyHex() {
    wx.setClipboardData({
      data: this.data.hexColor,
      success: () => wx.showToast({ title: 'HEX已复制', icon: 'success' })
    })
  },

  copyRgb() {
    wx.setClipboardData({
      data: this.data.rgbColor,
      success: () => wx.showToast({ title: 'RGB已复制', icon: 'success' })
    })
  },

  onShareAppMessage() {
    return {
      title: '图片取色器｜点击图片获取颜色',
      path: '/pkg-image/color-picker/color-picker'
    }
  },

  onShareTimeline() {
    return {
      title: '图片取色器｜快速提取图片颜色',
      query: 'from=timeline'
    }
  }
})
