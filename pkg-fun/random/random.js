Page({
  data: {
    // 设置参数
    count: 1,
    minValue: 1,
    maxValue: 100,
    allowRepeat: false,
    
    // 结果
    resultText: '',
    resultList: [],
    
    // 自动生成相关
    isAutoRunning: false,
    autoTimer: null,
    speed: 50,  // 改为 50ms（最快速度作为默认值）
    
    // 历史记录
    historyList: [],
    
    // 快捷选项
    quickCounts: [1, 2, 3, 5, 10],
    quickRanges: [
      { min: 1, max: 10 },
      { min: 1, max: 100 },
      { min: 100, max: 200 },
      { min: 1, max: 1000 }
    ],
    
    maxCount: 100  // 最大生成数量
  },

  onUnload() {
    // 页面卸载时清除定时器
    if (this.data.autoTimer) {
      clearInterval(this.data.autoTimer)
    }
  },

  // 生成随机数（核心函数）
  generateRandomNumbers() {
    let { count, minValue, maxValue, allowRepeat } = this.data
    
    // 参数验证
    count = parseInt(count) || 1
    minValue = parseInt(minValue) || 1
    maxValue = parseInt(maxValue) || 100
    
    if (minValue >= maxValue) {
      wx.showToast({
        title: '最小值必须小于最大值',
        icon: 'none'
      })
      return null
    }
    
    const range = maxValue - minValue + 1
    
    // 如果不重复且数量超出范围
    if (!allowRepeat && count > range) {
      wx.showToast({
        title: `不重复模式下最多生成${range}个数字`,
        icon: 'none'
      })
      count = range
      this.setData({ count: range })
    }
    
    // 限制最大数量
    if (count > this.data.maxCount) {
      count = this.data.maxCount
      this.setData({ count: this.data.maxCount })
    }
    
    const results = []
    
    if (allowRepeat) {
      // 可重复模式
      for (let i = 0; i < count; i++) {
        const num = Math.floor(Math.random() * range) + minValue
        results.push(num)
      }
    } else {
      // 不重复模式（Fisher-Yates洗牌算法）
      const numbers = []
      for (let i = minValue; i <= maxValue; i++) {
        numbers.push(i)
      }
      // 随机排序
      for (let i = numbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [numbers[i], numbers[j]] = [numbers[j], numbers[i]]
      }
      for (let i = 0; i < count; i++) {
        results.push(numbers[i])
      }
    }
    
    return results
  },

  // 更新显示结果
  updateResult(recordHistory = true) {
    const results = this.generateRandomNumbers()
    if (!results) return
    
    let resultText
    if (results.length === 1) {
      resultText = results[0].toString()
    } else {
      resultText = results.join('  ')
    }
    
    this.setData({
      resultList: results,
      resultText: resultText
    })
    
    if (recordHistory) {
      this.addToHistory(resultText)
    }
  },

  // 添加到历史记录
  addToHistory(result) {
    const now = new Date()
    const timeStr = `${now.getMonth()+1}/${now.getDate()} ${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}:${now.getSeconds().toString().padStart(2,'0')}`
    
    const newHistory = {
      time: timeStr,
      result: result
    }
    
    let historyList = [newHistory, ...this.data.historyList]
    // 只保留最近20条
    if (historyList.length > 20) {
      historyList = historyList.slice(0, 20)
    }
    
    this.setData({ historyList })
  },

  // 清空历史记录
  clearHistory() {
    this.setData({ historyList: [] })
    wx.showToast({
      title: '已清空',
      icon: 'success'
    })
  },

  // 直接生成
  generateOnce() {
    this.updateResult()
  },

  // 停止自动生成
  stopAutoGenerate() {
    if (this.data.autoTimer) {
      clearInterval(this.data.autoTimer)
      this.setData({
        autoTimer: null
      })
    }
  },

  // 开始自动生成
  startAutoGenerate() {
    // 先清除已有的定时器
    if (this.data.autoTimer) {
      clearInterval(this.data.autoTimer)
    }
    
    const timer = setInterval(() => {
      this.updateResult(false)
    }, this.data.speed)
    
    this.setData({
      isAutoRunning: true,
      autoTimer: timer
    })
  },

  // 切换自动生成
  toggleAuto() {
    if (this.data.isAutoRunning) {
      this.stopAutoGenerate()
      this.setData({ isAutoRunning: false })
      if (this.data.resultText) {
        this.addToHistory(this.data.resultText)
      }
      wx.showToast({
        title: '已停止',
        icon: 'success'
      })
    } else {
      this.startAutoGenerate()
      wx.showToast({
        title: `开始滚动（${this.data.speed}ms/次）`,
        icon: 'none',
        duration: 1500
      })
    }
  },

  // 速度变化时重新启动定时器（如果正在运行）
  onSpeedChange(e) {
    const newSpeed = e.detail.value
    this.setData({ speed: newSpeed })
    
    // 如果正在自动生成，实时重启定时器以应用新速度
    if (this.data.isAutoRunning) {
      // 先停止
      if (this.data.autoTimer) {
        clearInterval(this.data.autoTimer)
      }
      // 用新速度重新开始
      const timer = setInterval(() => {
        this.updateResult(false)
      }, newSpeed)
      this.setData({ autoTimer: timer })
      
      // 可选：显示速度变化提示（太多提示可能烦人，注释掉）
      // wx.showToast({
      //   title: `速度调整为 ${newSpeed}ms`,
      //   icon: 'none',
      //   duration: 800
      // })
    }
  },

  // 复制结果
  copyResult() {
    if (!this.data.resultText) {
      wx.showToast({
        title: '没有可复制的内容',
        icon: 'none'
      })
      return
    }
    
    let copyText = this.data.resultText
    // 如果是多个数字，格式化一下
    if (this.data.resultList.length > 1) {
      copyText = this.data.resultList.join('\n')
    }
    
    wx.setClipboardData({
      data: copyText,
      success: () => {
        wx.showToast({
          title: '复制成功',
          icon: 'success'
        })
      }
    })
  },

  // 快捷数量
  setQuickCount(e) {
    const count = e.currentTarget.dataset.count
    this.setData({ count: count })
    if (!this.data.isAutoRunning) {
      this.updateResult()
    }
  },

  // 快捷范围
  setQuickRange(e) {
    const { min, max } = e.currentTarget.dataset
    this.setData({
      minValue: min,
      maxValue: max
    })
    if (!this.data.isAutoRunning) {
      this.updateResult()
    }
  },

  // 数量增减
  decrementCount() {
    let count = this.data.count - 1
    if (count < 1) count = 1
    this.setData({ count: count })
    if (!this.data.isAutoRunning) {
      this.updateResult()
    }
  },

  incrementCount() {
    let count = this.data.count + 1
    if (count > this.data.maxCount) {
      wx.showToast({
        title: `最多${this.data.maxCount}个`,
        icon: 'none'
      })
      count = this.data.maxCount
    }
    this.setData({ count: count })
    if (!this.data.isAutoRunning) {
      this.updateResult()
    }
  },

  // 输入数量
  onCountInput(e) {
    let count = parseInt(e.detail.value) || 1
    if (count < 1) count = 1
    if (count > this.data.maxCount) {
      wx.showToast({
        title: `最多${this.data.maxCount}个`,
        icon: 'none'
      })
      count = this.data.maxCount
    }
    this.setData({ count: count })
    if (!this.data.isAutoRunning) {
      this.updateResult()
    }
  },

  // 最小值输入
  onMinInput(e) {
    let minValue = parseInt(e.detail.value) || 0
    if (minValue < 0) minValue = 0
    if (minValue >= this.data.maxValue) {
      wx.showToast({
        title: '最小值不能大于等于最大值',
        icon: 'none'
      })
    }
    this.setData({ minValue: minValue })
    if (!this.data.isAutoRunning) {
      this.updateResult()
    }
  },

  // 最大值输入
  onMaxInput(e) {
    let maxValue = parseInt(e.detail.value) || 1
    if (maxValue <= this.data.minValue) {
      wx.showToast({
        title: '最大值必须大于最小值',
        icon: 'none'
      })
    }
    this.setData({ maxValue: maxValue })
    if (!this.data.isAutoRunning) {
      this.updateResult()
    }
  },

  // 设置是否允许重复
  setAllowRepeat(e) {
    const allowRepeat = e.currentTarget.dataset.allow
    this.setData({ allowRepeat: allowRepeat })
    if (!this.data.isAutoRunning) {
      this.updateResult()
    }
  },

  // 页面隐藏时可选：自动停止定时器节省资源
  onHide() {
    if (this.data.isAutoRunning) {
      this.stopAutoGenerate()
      this.setData({ isAutoRunning: false })
    }
  },
  // 分享到好友
onShareAppMessage() {
  return {
    title: '随机数生成器 - 海拥工具箱',
    path: '/pkg-fun/random/random',
    imageUrl: ''
  }
},

// 分享到朋友圈
onShareTimeline() {
  return {
    title: '随机数生成器 - 海拥工具箱',
    query: ''
  }
}
})