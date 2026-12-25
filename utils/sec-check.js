const API_URL = 'https://api.haiyong.site/moyu'

function getApiUrl() {
  try {
    const app = getApp()
    if (app && app.globalData && app.globalData.apiUrl) {
      return app.globalData.apiUrl
    }
  } catch (e) {
    // ignore
  }
  return API_URL
}

function showRiskModal(msg) {
  wx.showModal({
    title: '安全提示',
    content: msg || '内容含有违规信息，请修改或重新选择',
    showCancel: false
  })
}

function compressForSecCheck(filePath) {
  return new Promise((resolve) => {
    if (!wx.compressImage) {
      resolve(filePath)
      return
    }
    wx.compressImage({
      src: filePath,
      quality: 45,
      success: (res) => resolve(res.tempFilePath || filePath),
      fail: () => resolve(filePath)
    })
  })
}

/**
 * 校验用户选择的图片内容安全（对接微信 security.imgSecCheck）
 * @returns {Promise<boolean>} true=通过，false=拦截
 */
async function checkImage(filePath) {
  if (!filePath) return false
  wx.showLoading({ title: '安全检测中...', mask: true })
  try {
    const uploadPath = await compressForSecCheck(filePath)
    const res = await new Promise((resolve, reject) => {
      wx.uploadFile({
        url: `${getApiUrl()}/secCheck.php?type=image`,
        filePath: uploadPath,
        name: 'media',
        timeout: 15000,
        success: (r) => resolve(r),
        fail: (err) => reject(err)
      })
    })
    wx.hideLoading()

    let data = null
    try {
      data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
    } catch (e) {
      data = null
    }

    if (data && data.code === 0) {
      return true
    }

    if (data && data.code === 87014) {
      showRiskModal('所选图片含有违规信息，请重新选择')
      return false
    }

    showRiskModal((data && data.msg) || '图片安全校验未通过，请稍后重试')
    return false
  } catch (err) {
    wx.hideLoading()
    showRiskModal('图片安全检测失败，请检查网络后重试')
    return false
  }
}

/**
 * 校验用户输入的文本内容安全（对接微信 security.msgSecCheck）
 * @returns {Promise<boolean>} true=通过，false=拦截
 */
async function checkText(content) {
  const text = String(content || '').trim()
  if (!text) return true

  try {
    const res = await new Promise((resolve, reject) => {
      wx.request({
        url: `${getApiUrl()}/secCheck.php`,
        method: 'POST',
        timeout: 10000,
        data: {
          type: 'text',
          content: text
        },
        header: { 'Content-Type': 'application/json' },
        success: (r) => resolve(r),
        fail: (err) => reject(err)
      })
    })

    const data = res && res.data
    if (data && data.code === 0) {
      return true
    }

    if (data && data.code === 87014) {
      showRiskModal('输入内容含有违规信息，请修改后重试')
      return false
    }

    showRiskModal((data && data.msg) || '内容安全校验未通过，请稍后重试')
    return false
  } catch (err) {
    showRiskModal('内容安全检测失败，请检查网络后重试')
    return false
  }
}

module.exports = {
  checkImage,
  checkText
}
