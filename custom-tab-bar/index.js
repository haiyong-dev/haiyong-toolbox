Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: '/pages/index/index',
        text: '工具箱',
        icon: '⚡'
      },
      {
        pagePath: '/pages/profile/profile',
        text: '我的',
        icon: '🐟'
      }
    ]
  },

  methods: {
    switchTab(e) {
      const { path, index } = e.currentTarget.dataset
      if (Number(index) === this.data.selected) return
      wx.switchTab({ url: path })
    }
  }
})
