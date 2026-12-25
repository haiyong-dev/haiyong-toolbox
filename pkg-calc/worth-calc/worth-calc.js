const toolShare = require('../../utils/tool-share')

Page(Object.assign({
  data: {
    age: '26',
    monthlyIncome: '12000',
    savings: '10',
    skillLevel: 1,
    skillOptions: ['入门新手 (1.0x)', '独当一面 (1.25x)', '行业骨干 (1.55x)', '顶级专家 (2.0x)'],
    healthLevel: 1,
    healthOptions: ['经常熬夜 (0.9x)', '作息尚可 (1.0x)', '规律运动 (1.2x)'],
    result: ''
  },

  onInput(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ [key]: e.detail.value })
  },

  onPicker(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ [key]: Number(e.detail.value) })
  },

  calc() {
    const age = Number(this.data.age)
    const monthly = Number(this.data.monthlyIncome)
    const savingsWan = Number(this.data.savings || 0)
    if (!(age >= 16 && age <= 80) || !(monthly >= 0) || !(savingsWan >= 0)) {
      wx.showToast({ title: '请输入有效的年龄、收入和存款', icon: 'none' })
      return
    }
    const skillFactors = [1, 1.25, 1.55, 2.0]
    const healthFactors = [0.9, 1.0, 1.2]
    const remainingYears = Math.max(5, 62 - age)
    const annual = monthly * 12
    const humanCapitalWan = (annual * remainingYears * 0.42 * skillFactors[this.data.skillLevel] * healthFactors[this.data.healthLevel]) / 10000
    const totalWorthWan = savingsWan + humanCapitalWan
    const hourlyValue = monthly / 174
    const minuteValue = hourlyValue / 60

    const rank = totalWorthWan >= 800
      ? '👑 顶级潜力股 · 人生赢家'
      : totalWorthWan >= 400
        ? '🔥 高价值核心人才'
        : totalWorthWan >= 180
          ? '🚀 稳步上升实力派'
          : '🌱 潜力无限成长股'

    const result = [
      `🏆 综合身价估值：${totalWorthWan.toFixed(1)} 万元`,
      `🏅 身价段位：${rank}`,
      `⏱️ 你的时间价值：${hourlyValue.toFixed(1)} 元/小时（${minuteValue.toFixed(2)} 元/分钟）`,
      `💼 未来人力资本估值：${humanCapitalWan.toFixed(1)} 万元`,
      `💡 娱乐估值仅供参考，投资健康与技能收益最高！`
    ].join('\n')

    this.setData({ result })
    wx.vibrateShort({ type: 'light' })
  },

  copy() {
    if (!this.data.result) return
    wx.setClipboardData({ data: `【我的身价估值】\n${this.data.result}` })
  }
}, toolShare('身价计算器', '/pkg-calc/worth-calc/worth-calc')))
