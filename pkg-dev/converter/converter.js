Page({
  data: {
    currentTab: 'english', // 当前选项卡：english/chinese
    englishInput: '',
    englishOutput: '',
    chineseInput: '',
    chineseOutput: ''
  },

  // 切换选项卡
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({
      currentTab: tab
    })
  },

  // 英文输入
  onEnglishInput(e) {
    this.setData({
      englishInput: e.detail.value,
      englishOutput: '' // 清空输出
    })
  },

  // 全部转大写
  toUpperCase() {
    const input = this.data.englishInput
    if (!input.trim()) {
      wx.showToast({
        title: '请输入要转换的内容',
        icon: 'none'
      })
      return
    }
    const result = input.toUpperCase()
    this.setData({
      englishOutput: result
    })
  },

  // 全部转小写
  toLowerCase() {
    const input = this.data.englishInput
    if (!input.trim()) {
      wx.showToast({
        title: '请输入要转换的内容',
        icon: 'none'
      })
      return
    }
    const result = input.toLowerCase()
    this.setData({
      englishOutput: result
    })
  },

  // 首字母大写
  toUpperCaseFirst() {
    const input = this.data.englishInput
    if (!input.trim()) {
      wx.showToast({
        title: '请输入要转换的内容',
        icon: 'none'
      })
      return
    }
    
    const result = input.replace(/\b\w+\b/g, function(word) {
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    })
    
    this.setData({
      englishOutput: result
    })
  },

  // 复制英文结果
  copyEnglish() {
    const output = this.data.englishOutput
    if (!output) {
      wx.showToast({
        title: '没有可复制的内容',
        icon: 'none'
      })
      return
    }
    wx.setClipboardData({
      data: output,
      success: () => {
        wx.showToast({
          title: '复制成功',
          icon: 'success'
        })
      }
    })
  },

  // 清空英文
  clearEnglish() {
    this.setData({
      englishInput: '',
      englishOutput: ''
    })
  },

  // 人民币输入
  onChineseInput(e) {
    this.setData({
      chineseInput: e.detail.value,
      chineseOutput: '' // 清空输出
    })
  },

  // 转换为中文大写
  convertToChinese() {
    const input = this.data.chineseInput.trim()
    if (!input) {
      wx.showToast({
        title: '请输入金额数字',
        icon: 'none'
      })
      return
    }
    
    // 验证数字格式
    const number = parseFloat(input)
    if (isNaN(number)) {
      wx.showToast({
        title: '请输入有效的数字',
        icon: 'none'
      })
      return
    }
    
    if (number < 0 || number > 99999999999999.99) {
      wx.showToast({
        title: '金额超出范围（0-99999999999999.99）',
        icon: 'none',
        duration: 2000
      })
      return
    }
    
    const result = this.convertCurrency(number)
    this.setData({
      chineseOutput: result
    })
  },

  // 转换金额的核心函数
  convertCurrency(money) {
    // 中文数字
    const cnNums = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
    // 基本单位
    const cnIntRadice = ['', '拾', '佰', '仟']
    // 整数部分扩展单位
    const cnIntUnits = ['', '万', '亿', '兆']
    // 小数部分单位
    const cnDecUnits = ['角', '分', '厘', '毫']
    // 整数部分
    const cnInteger = '整'
    // 金额整数部分
    const cnIntLast = '元'
    
    // 最大处理数字
    const maxNum = 99999999999999.99
    
    let integerNum
    let decimalNum
    let chineseStr = ''
    let parts
    
    if (money === '') {
      return ''
    }
    
    money = parseFloat(money)
    if (money >= maxNum) {
      return '超出最大处理数字'
    }
    
    if (money === 0) {
      chineseStr = cnNums[0] + cnIntLast + cnInteger
      return chineseStr
    }
    
    // 转换为字符串
    money = money.toString()
    if (money.indexOf('.') === -1) {
      integerNum = money
      decimalNum = ''
    } else {
      parts = money.split('.')
      integerNum = parts[0]
      decimalNum = parts[1].substr(0, 4)
    }
    
    // 获取整数部分
    if (parseInt(integerNum, 10) > 0) {
      let zeroCount = 0
      const IntLen = integerNum.length
      for (let i = 0; i < IntLen; i++) {
        const n = integerNum.substr(i, 1)
        const p = IntLen - i - 1
        const q = p / 4
        const m = p % 4
        if (n === '0') {
          zeroCount++
        } else {
          if (zeroCount > 0) {
            chineseStr += cnNums[0]
          }
          zeroCount = 0
          chineseStr += cnNums[parseInt(n)] + cnIntRadice[m]
        }
        if (m === 0 && zeroCount < 4) {
          chineseStr += cnIntUnits[q]
        }
      }
      chineseStr += cnIntLast
    }
    
    // 小数部分（精确处理零角有分、如 10.05 -> 壹拾元零伍分，10.00 -> 壹拾元整）
    const cleanDec = decimalNum.replace(/0+$/, '')
    if (cleanDec !== '') {
      const decLen = cleanDec.length
      for (let i = 0; i < decLen; i++) {
        const n = cleanDec.substr(i, 1)
        if (n !== '0') {
          if (i > 0 && cleanDec.substr(i - 1, 1) === '0' && parseInt(integerNum, 10) > 0) {
            chineseStr += cnNums[0]
          }
          chineseStr += cnNums[Number(n)] + cnDecUnits[i]
        }
      }
    }

    if (chineseStr === '') {
      chineseStr += cnNums[0] + cnIntLast + cnInteger
    } else if (cleanDec === '') {
      chineseStr += cnInteger
    }
    
    return chineseStr
  },

  // 复制中文结果
  copyChinese() {
    const output = this.data.chineseOutput
    if (!output) {
      wx.showToast({
        title: '没有可复制的内容',
        icon: 'none'
      })
      return
    }
    wx.setClipboardData({
      data: output,
      success: () => {
        wx.showToast({
          title: '复制成功',
          icon: 'success'
        })
      }
    })
  },

  // 清空中文
  clearChinese() {
    this.setData({
      chineseInput: '',
      chineseOutput: ''
    })
  },
  // 分享到好友
onShareAppMessage() {
  return {
    title: '大小写转换器 - 海拥工具箱',
    path: '/pkg-dev/converter/converter',
    imageUrl: ''
  }
},

// 分享到朋友圈
onShareTimeline() {
  return {
    title: '大小写转换器 - 海拥工具箱',
    query: ''
  }
}
})