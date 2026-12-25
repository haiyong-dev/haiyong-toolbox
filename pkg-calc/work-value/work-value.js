Page({
  data: {
    // 输入值
    salary: '',
    workHours: '',
    commute: '',
    slack: '',
    
    // 系数选项
    educationOptions: ['专科及以下 (0.8)', '普通本科 (1.0)', '高级本科 (1.2)', '普通硕士 (1.4)', '高级硕士 (1.6)', '普通博士 (1.8)', '高级博士 (2.0)'],
    educationIndex: 1,
    educationValue: 1,
    
    environmentOptions: ['偏僻地区 (0.8)', '工厂户外 (0.9)', '普通办公室 (1.0)', '体制内 (1.1)'],
    environmentIndex: 2,
    environmentValue: 1,
    
    genderOptions: ['几乎没有异性 (0.9)', '不多不少 (1.0)', '有很多异性 (1.1)'],
    genderIndex: 1,
    genderValue: 1,
    
    colleagueOptions: ['SB同事很多 (0.95)', '普通同事 (1.0)', '优秀同事很多 (1.05)'],
    colleagueIndex: 1,
    colleagueValue: 1,
    
    qualificationOptions: ['无要求/普通 (1.0)', '建造/造价/监理 (1.05)', '建筑/岩土/结构 (1.1)', '主任医师/教授 (1.15)'],
    qualificationIndex: 0,
    qualificationValue: 1,
    
    startBefore830: false,
    
    // 结果显示
    showResult: false,
    score: 0,
    scoreText: '0.00',
    feedbackText: '',
    feedbackColor: '#ff7e5f'
  },

  onSalaryInput(e) {
    this.setData({ salary: e.detail.value })
  },
  onWorkHoursInput(e) {
    this.setData({ workHours: e.detail.value })
  },
  onCommuteInput(e) {
    this.setData({ commute: e.detail.value })
  },
  onSlackInput(e) {
    this.setData({ slack: e.detail.value })
  },
  
  onEducationChange(e) {
    const idx = Number(e.detail.value)
    const values = [0.8, 1, 1.2, 1.4, 1.6, 1.8, 2]
    this.setData({
      educationIndex: idx,
      educationValue: values[idx]
    })
  },
  
  onEnvironmentChange(e) {
    const idx = Number(e.detail.value)
    const values = [0.8, 0.9, 1, 1.1]
    this.setData({
      environmentIndex: idx,
      environmentValue: values[idx]
    })
  },
  
  onGenderChange(e) {
    const idx = Number(e.detail.value)
    const values = [0.9, 1, 1.1]
    this.setData({
      genderIndex: idx,
      genderValue: values[idx]
    })
  },
  
  onColleagueChange(e) {
    const idx = Number(e.detail.value)
    const values = [0.95, 1, 1.05]
    this.setData({
      colleagueIndex: idx,
      colleagueValue: values[idx]
    })
  },
  
  onQualificationChange(e) {
    const idx = Number(e.detail.value)
    const values = [1, 1.05, 1.1, 1.15]
    this.setData({
      qualificationIndex: idx,
      qualificationValue: values[idx]
    })
  },
  
  toggleStartBefore(e) {
    const value = e.currentTarget.dataset.value
    this.setData({ startBefore830: value })
  },

  calculate() {
    const { salary, workHours, commute, slack, educationValue, environmentValue, genderValue, colleagueValue, qualificationValue, startBefore830 } = this.data
    
    // 验证输入
    if (!salary || !workHours || !commute || !slack) {
      wx.showToast({ title: '请填写所有字段', icon: 'none' })
      return
    }
    
    const avgSalary = parseFloat(salary)
    const workH = parseFloat(workHours)
    const commuteH = parseFloat(commute)
    const slackH = parseFloat(slack)
    
    if (avgSalary <= 0 || workH <= 0 || commuteH < 0 || slackH < 0) {
      wx.showToast({ title: '数值必须大于0', icon: 'none' })
      return
    }
    
    // 计算公式（防止摸鱼时长超过工作+通勤导致分母 <= 0）
    const effectiveHours = Math.max(0.5, workH + commuteH - 0.5 * slackH)
    const environmentFactor = environmentValue * genderValue * colleagueValue
    const comprehensiveEnvironment = 1.05
    const startFactor = startBefore830 ? 0.95 : 1
    
    let score = (avgSalary * comprehensiveEnvironment) / (35 * effectiveHours * educationValue * environmentFactor) * qualificationValue * startFactor
    score = Math.min(score, 5) // 上限5分
    
    // 格式化显示
    const scoreText = score.toFixed(2)
    
    // 反馈
    let feedbackText = ''
    let feedbackColor = ''
    if (score < 0.8) {
      feedbackText = '低于0.8 · 很惨 💔 建议骑驴找马'
      feedbackColor = '#dc3545'
    } else if (score < 1.5) {
      feedbackText = '0.8-1.5 · 一般 😐 还可以接受'
      feedbackColor = '#ffc107'
    } else if (score < 2.0) {
      feedbackText = '1.5-2.0 · 很爽 😊 这份工作不错'
      feedbackColor = '#28a745'
    } else {
      feedbackText = '高于2.0 · 爽到爆 🤩 神仙工作！'
      feedbackColor = '#ff7e5f'
    }
    
    this.setData({
      showResult: true,
      score: score,
      scoreText: scoreText,
      feedbackText: feedbackText,
      feedbackColor: feedbackColor
    })
    
    // 震动反馈
    wx.vibrateShort({ type: 'light' })
  },
  
  shareResult() {
    wx.showModal({
      title: '分享结果',
      content: `我的工作性价比是 ${this.data.scoreText}，${this.data.feedbackText}。你也来测测吧！`,
      confirmText: '复制文案',
      success: (res) => {
        if (res.confirm) {
          wx.setClipboardData({
            data: `【工作性价比测试】我的分数是 ${this.data.scoreText}，${this.data.feedbackText}。测测你的工作值多少分？🐟`,
            success: () => {
              wx.showToast({ title: '复制成功，去朋友圈粘贴吧', icon: 'success' })
            }
          })
        }
      }
    })
  },
  
  onShareAppMessage() {
    return {
      title: '工作性价比计算器 - 测测你的工作值多少分',
      path: '/pkg-calc/work-value/work-value',
      imageUrl: ''
    }
  },
    // 分享到朋友圈
    onShareTimeline() {
      return {
        title: '工作性价比计算器｜测测你的工作值多少分',
        query: 'from=timeline'
      }
    }
})