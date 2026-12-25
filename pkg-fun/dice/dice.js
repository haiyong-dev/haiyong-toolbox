const toolShare = require('../../utils/tool-share')

const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']

Page(Object.assign({
  data: {
    count: 2,
    counts: [1, 2, 3, 4, 5, 6],
    dices: [{ num: 6, icon: '⚅' }, { num: 6, icon: '⚅' }],
    total: 12,
    rolling: false,
    history: []
  },

  setCount(e) {
    const count = Number(e.currentTarget.dataset.count)
    const dices = Array.from({ length: count }, () => ({ num: 6, icon: '⚅' }))
    this.setData({ count, dices, total: count * 6 })
  },

  roll() {
    if (this.data.rolling) return
    this.setData({ rolling: true })
    wx.vibrateShort({ type: 'medium' })

    let ticks = 0
    const timer = setInterval(() => {
      ticks++
      const dices = Array.from({ length: this.data.count }, () => {
        const num = Math.floor(Math.random() * 6) + 1
        return { num, icon: FACES[num - 1] }
      })
      const total = dices.reduce((s, d) => s + d.num, 0)
      this.setData({ dices, total })
      if (ticks >= 10) {
        clearInterval(timer)
        const record = `${dices.map(d => d.num).join(' + ')} = ${total} 点`
        this.setData({
          rolling: false,
          history: [record, ...this.data.history].slice(0, 8)
        })
        wx.vibrateShort({ type: 'heavy' })
      }
    }, 65)
  }
}, toolShare('自定义骰子', '/pkg-fun/dice/dice')))
