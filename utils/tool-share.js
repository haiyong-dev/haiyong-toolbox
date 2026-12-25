function createToolShare(title, path) {
  return {
    onShow() {
      wx.showShareMenu({ menus: ['shareAppMessage', 'shareTimeline'] })
    },

    onShareAppMessage() {
      return { title: `${title} - 海拥工具箱`, path }
    },

    onShareTimeline() {
      return { title: `${title} - 海拥工具箱`, query: '' }
    },

  }
}

module.exports = createToolShare
