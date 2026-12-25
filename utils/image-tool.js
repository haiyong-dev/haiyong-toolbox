const secCheck = require('./sec-check')

function chooseImage(done) {
  wx.chooseMedia({
    count: 1,
    mediaType: ['image'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const file = res.tempFiles[0]
      const pass = await secCheck.checkImage(file.tempFilePath)
      if (!pass) return
      wx.getImageInfo({
        src: file.tempFilePath,
        success: info => {
          wx.showToast({ title: '✓ 图片已选择', icon: 'none', duration: 1000 })
          done({ path: file.tempFilePath, size: file.size || 0, info })
        },
        fail: () => wx.showToast({ title: '读取图片失败', icon: 'none' })
      })
    },
    fail: () => {}
  })
}

function formatSize(size) {
  if (!size) return '未知'
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(2)} MB`
}

function saveImage(path) {
  if (!path) {
    wx.showToast({ title: '请先生成图片', icon: 'none' })
    return
  }
  wx.saveImageToPhotosAlbum({
    filePath: path,
    success: () => wx.showToast({ title: '✓ 已保存到相册', icon: 'none', duration: 1400 }),
    fail: (err) => {
      const msg = (err && err.errMsg) || ''
      if (msg.includes('cancel')) return
      if (msg.includes('auth') || msg.includes('deny')) {
        wx.showModal({
          title: '需要相册权限',
          content: '请在设置中开启保存到相册权限后重试',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) wx.openSetting()
          }
        })
        return
      }
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
    }
  })
}

function exportCanvas(page, canvasId, width, height, quality = 0.92, done, options = {}) {
  const fileType = options.fileType || 'jpg'
  const scale = options.scale || 2
  const destWidth = Math.round(options.destWidth || width * scale)
  const destHeight = Math.round(options.destHeight || height * scale)

  // 延迟 60ms 导出，避免部分安卓真机 draw 回调尚未完成光栅化导致空白图
  setTimeout(() => {
    wx.canvasToTempFilePath({
      canvasId,
      width,
      height,
      destWidth,
      destHeight,
      fileType,
      quality,
      success: res => {
        const path = res.tempFilePath
        page.setData({ resultPath: path, hasResult: true })
        if (done) done(path)
      },
      fail: () => wx.showToast({ title: '生成失败', icon: 'none' })
    }, page)
  }, 60)
}

function fitSize(width, height, maxWidth = 300) {
  const ratio = width ? height / width : 1
  return { width: maxWidth, height: Math.max(1, Math.round(maxWidth * ratio)) }
}

module.exports = { chooseImage, formatSize, saveImage, exportCanvas, fitSize }
