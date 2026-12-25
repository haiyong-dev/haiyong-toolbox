const secCheck = require('../../utils/sec-check')

Page({
  data: {
    items: [],
    gradient: '',
    rotateDeg: 0,
    isSpinning: false,
    result: '',
    showResultModal: false,
    showAddModal: false,
    newItemName: '',
    colors: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#F7B731', '#A29BFE', '#55EFC4']
  },

  spinTimer: null,

  onLoad(options) {
    let sharedItems = null
    if (options && options.data) {
      try {
        const parsed = JSON.parse(decodeURIComponent(options.data))
        if (Array.isArray(parsed) && parsed.length >= 2) {
          sharedItems = parsed.map(x => String(x)).filter(Boolean).slice(0, 20)
        }
      } catch (e) {
        // ignore invalid share payload
      }
    }
    this.loadData(sharedItems)
  },

  onUnload() {
    if (this.spinTimer) {
      clearTimeout(this.spinTimer)
      this.spinTimer = null
    }
  },

  loadData(overrideList) {
    let saved = overrideList || wx.getStorageSync('wheel_items')
    if (!Array.isArray(saved) || saved.length < 2) {
      saved = ['一等奖', '二等奖', '三等奖', '四等奖', '五等奖']
    }

    const items = saved.map((name, i) => ({
      name,
      color: this.data.colors[i % this.data.colors.length]
    }))

    this.setData({ items })
    this.buildGradient()
  },

  saveData() {
    wx.setStorageSync('wheel_items', this.data.items.map(i => i.name))
  },

  buildGradient() {
    const items = this.data.items
    if (!items.length) return
    const step = 360 / items.length
    const gradient = items.map((item, i) => {
      const start = (i * step).toFixed(2)
      const end = ((i + 1) * step).toFixed(2)
      return `${item.color} ${start}deg ${end}deg`
    }).join(',')
    this.setData({ gradient })
  },

  spinWheel() {
    if (this.data.isSpinning) return
    const items = this.data.items
    if (items.length < 2) {
      wx.showToast({ title: '请至少添加 2 个选项', icon: 'none' })
      return
    }

    const len = items.length
    const step = 360 / len
    const index = Math.floor(Math.random() * len)

    // 修正连续抽奖时的余数偏移，确保指针始终精准落在该扇区中心
    const desiredMod = (360 - index * step - step / 2) % 360
    const currentMod = ((this.data.rotateDeg % 360) + 360) % 360
    const alignDelta = (desiredMod - currentMod + 360) % 360
    const targetRotate = this.data.rotateDeg + 6 * 360 + alignDelta

    this.setData({
      isSpinning: true,
      rotateDeg: targetRotate
    })

    this.spinTimer = setTimeout(() => {
      this.setData({
        isSpinning: false,
        result: items[index].name,
        showResultModal: true
      })
      wx.vibrateShort({ type: 'heavy' })
    }, 3000)
  },

  closeResult() {
    this.setData({ showResultModal: false })
  },

  onShareAppMessage() {
    const names = this.data.items.map(i => i.name)
    const dataStr = encodeURIComponent(JSON.stringify(names))
    return {
      title: '🎡 来试试我的专属转盘！',
      path: `/pkg-fun/wheel/wheel?data=${dataStr}`
    }
  },

  onShareTimeline() {
    return {
      title: '🎡 大转盘｜试试你的手气',
      query: 'from=timeline'
    }
  },

  addItem() {
    this.setData({
      showAddModal: true,
      newItemName: ''
    })
  },

  onItemInput(e) {
    this.setData({ newItemName: e.detail.value })
  },

  async confirmAdd() {
    const name = this.data.newItemName.trim()
    if (!name) {
      wx.showToast({ title: '请输入选项名称', icon: 'none' })
      return
    }
    const pass = await secCheck.checkText(name)
    if (!pass) return

    const newItems = [
      ...this.data.items,
      {
        name,
        color: this.data.colors[this.data.items.length % this.data.colors.length]
      }
    ]

    this.setData({
      items: newItems,
      showAddModal: false
    })
    this.buildGradient()
    this.saveData()
  },

  hideAddModal() {
    this.setData({ showAddModal: false })
  },

  deleteItem(e) {
    if (this.data.items.length <= 2) {
      wx.showToast({ title: '转盘至少保留 2 个选项', icon: 'none' })
      return
    }
    const index = Number(e.currentTarget.dataset.index)
    const items = [...this.data.items]
    items.splice(index, 1)
    const colored = items.map((item, idx) => ({
      name: item.name,
      color: this.data.colors[idx % this.data.colors.length]
    }))
    this.setData({ items: colored })
    this.buildGradient()
    this.saveData()
  },

  resetDefault() {
    const items = ['一等奖', '二等奖', '三等奖', '四等奖', '五等奖'].map((n, i) => ({
      name: n,
      color: this.data.colors[i]
    }))
    this.setData({ items, rotateDeg: 0, result: '' })
    this.buildGradient()
    this.saveData()
    wx.showToast({ title: '已恢复默认', icon: 'success' })
  }
})
