Page({
  data: {
    // 进制选项（2-36）
    baseOptions: [],
    inputBaseIndex: 8,  // 默认十进制（索引8对应10）
    outputBaseIndex: 2, // 默认二进制（索引2对应2）
    inputType: '10',    // 快捷选择的进制
    outputType: '2',    // 快捷选择的进制
    inputValue: '',
    outputValue: '',
    showTable: false,
    conversionTable: []
  },

  onLoad() {
    this.initBaseOptions()
    this.initConversionTable()
  },

  // 初始化进制选项
  initBaseOptions() {
    const options = []
    for (let i = 2; i <= 36; i++) {
      options.push(`${i}进制`)
    }
    this.setData({
      baseOptions: options,
      inputBaseIndex: 8,   // 10进制
      outputBaseIndex: 0   // 2进制
    })
  },

  // 初始化对照表（0-15）
  initConversionTable() {
    const table = []
    for (let i = 0; i <= 15; i++) {
      table.push({
        dec: i,
        bin: this.toBase(i, 2),
        oct: this.toBase(i, 8),
        hex: this.toBase(i, 16)
      })
    }
    this.setData({ conversionTable: table })
  },

  // 设置输入快捷进制
  setInputType(e) {
    const type = e.currentTarget.dataset.type
    let index = parseInt(type) - 2
    this.setData({
      inputType: type,
      inputBaseIndex: index
    })
    this.performConversion()
  },

  // 设置输出快捷进制
  setOutputType(e) {
    const type = e.currentTarget.dataset.type
    let index = parseInt(type) - 2
    this.setData({
      outputType: type,
      outputBaseIndex: index
    })
    this.performConversion()
  },

  // 输入进制下拉变化
  onInputBaseChange(e) {
    const index = Number(e.detail.value)
    const base = index + 2
    this.setData({
      inputBaseIndex: index,
      inputType: base.toString()
    })
    this.performConversion()
  },

  // 输出进制下拉变化
  onOutputBaseChange(e) {
    const index = Number(e.detail.value)
    const base = index + 2
    this.setData({
      outputBaseIndex: index,
      outputType: base.toString()
    })
    this.performConversion()
  },

  // 输入内容变化
  onInputChange(e) {
    this.setData({
      inputValue: e.detail.value
    })
    this.performConversion()
  },

  // 执行转换
  performConversion() {
    const { inputValue, inputBaseIndex, outputBaseIndex } = this.data
    if (!inputValue || inputValue.trim() === '') {
      this.setData({ outputValue: '' })
      return
    }

    const fromBase = inputBaseIndex + 2
    const toBase = outputBaseIndex + 2

    try {
      // 验证输入是否合法
      if (!this.isValidNumber(inputValue, fromBase)) {
        wx.showToast({
          title: `请输入有效的${fromBase}进制数字`,
          icon: 'none',
          duration: 1500
        })
        this.setData({ outputValue: '' })
        return
      }

      // 转换为十进制
      let decimalValue
      if (inputValue.includes('.')) {
        // 处理小数
        decimalValue = this.parseFloatBase(inputValue, fromBase)
      } else {
        // 处理整数
        decimalValue = parseInt(inputValue, fromBase)
      }

      if (isNaN(decimalValue)) {
        this.setData({ outputValue: '' })
        return
      }

      // 从十进制转换到目标进制
      let result
      if (Number.isInteger(decimalValue)) {
        result = decimalValue.toString(toBase)
      } else {
        result = this.toFloatBase(decimalValue, toBase)
      }

      this.setData({ outputValue: result.toUpperCase() })
    } catch (e) {
      this.setData({ outputValue: '' })
    }
  },

  // 验证数字是否合法
  isValidNumber(str, base) {
    if (!str) return false
    const validChars = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, base)
    const lowerStr = str.toLowerCase()
    for (let i = 0; i < lowerStr.length; i++) {
      const char = lowerStr[i]
      if (char !== '.' && !validChars.includes(char)) {
        return false
      }
    }
    return true
  },

  // 解析任意进制小数
  parseFloatBase(str, base) {
    const parts = str.toString().split('.')
    let integerPart = parseInt(parts[0], base)
    let fractionalPart = 0

    if (parts.length > 1) {
      const fracStr = parts[1]
      for (let i = 0; i < fracStr.length; i++) {
        const digit = parseInt(fracStr[i], base)
        fractionalPart += digit * Math.pow(base, -(i + 1))
      }
    }

    return integerPart + fractionalPart
  },

  // 转换小数到任意进制
  toFloatBase(num, base, precision = 10) {
    const integerPart = Math.floor(num)
    let fractionalPart = num - integerPart
    
    let integerStr = integerPart.toString(base)
    let fractionalStr = ''
    
    let count = 0
    while (fractionalPart > 0 && count < precision) {
      fractionalPart *= base
      const digit = Math.floor(fractionalPart)
      fractionalStr += digit.toString(base)
      fractionalPart -= digit
      count++
    }
    
    return fractionalStr ? `${integerStr}.${fractionalStr}` : integerStr
  },

  // 辅助转换函数
  toBase(num, base) {
    return num.toString(base).toUpperCase()
  },

  // 互换输入输出进制
  swapBases() {
    const { inputBaseIndex, outputBaseIndex, inputValue } = this.data
    
    // 如果有输入值，互换后同时互换值
    if (inputValue && this.data.outputValue) {
      this.setData({
        inputValue: this.data.outputValue,
        inputBaseIndex: outputBaseIndex,
        outputBaseIndex: inputBaseIndex,
        inputType: (outputBaseIndex + 2).toString(),
        outputType: (inputBaseIndex + 2).toString()
      })
    } else {
      this.setData({
        inputBaseIndex: outputBaseIndex,
        outputBaseIndex: inputBaseIndex,
        inputType: (outputBaseIndex + 2).toString(),
        outputType: (inputBaseIndex + 2).toString()
      })
    }
    
    // 重新执行转换
    this.performConversion()
    
    wx.showToast({
      title: '已互换',
      icon: 'success',
      duration: 1000
    })
  },

  // 复制结果
  copyResult() {
    const { outputValue } = this.data
    if (!outputValue) {
      wx.showToast({
        title: '没有可复制的内容',
        icon: 'none'
      })
      return
    }
    
    wx.setClipboardData({
      data: outputValue,
      success: () => {
        wx.showToast({
          title: '复制成功',
          icon: 'success'
        })
      }
    })
  },

  // 切换对照表显示
  toggleTable() {
    this.setData({
      showTable: !this.data.showTable
    })
  },
  // 分享到好友
onShareAppMessage() {
  return {
    title: '进制转换器 - 海拥工具箱',
    path: '/pkg-dev/baseConverter/baseConverter',
    imageUrl: ''
  }
},

// 分享到朋友圈
onShareTimeline() {
  return {
    title: '进制转换器 - 海拥工具箱',
    query: ''
  }
}
})