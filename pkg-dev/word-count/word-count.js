Page({
  data: {
    text: '海拥工具箱 - haiyong.site',
    stats: {
      totalChars: 0,
      totalCharsNoBlank: 0,
      blankChars: 0,
      chineseChars: 0,
      englishChars: 0,
      punctuationChars: 0,
      otherChars: 0,
      wordsCount: 0,
      nonChineseWords: 0,
      linesCount: 0
    }
  },

  onLoad() {
    this.calculateStats(this.data.text)
  },

  onTextInput(e) {
    const text = e.detail.value
    this.setData({ text })
    this.calculateStats(text)
  },

  trimWhitespace() {
    const text = this.data.text.replace(/^\s+|\s+$/g, '')
    this.setData({ text })
    this.calculateStats(text)
  },

  removeAllWhitespace() {
    const text = this.data.text.replace(/\s/g, '')
    this.setData({ text })
    this.calculateStats(text)
  },

  removeLineBreaks() {
    const text = this.data.text.replace(/[\r\n]/g, '')
    this.setData({ text })
    this.calculateStats(text)
  },

  clearContent() {
    this.setData({ text: '' })
    this.calculateStats('')
  },

  calculateStats(content) {
    if (!content) {
      this.setData({
        stats: {
          totalChars: 0,
          totalCharsNoBlank: 0,
          blankChars: 0,
          chineseChars: 0,
          englishChars: 0,
          punctuationChars: 0,
          otherChars: 0,
          wordsCount: 0,
          nonChineseWords: 0,
          linesCount: 0
        }
      })
      return
    }

    const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    const enWords = normalized.match(/[a-zA-Z0-9_]+/g) || []
    // 单字符测试严禁带 /g，避免正则 lastIndex 状态错位
    const chineseCharRe = /[\u4E00-\u9FA5\uF900-\uFA2D]/
    const punctuationRe = /[`~,.\!@#$%^&*()\-_+={}\[\]:;"'<>/?\\|。，、；：？！…—·ˉ¨‘’“”～々‖∶＂＇｀｜〃〔〕〈〉《》「」『』．〖〗【】（）［］｛｝]/

    let chineseCount = 0
    let blankChars = 0
    let englishChars = 0
    let punctuationChars = 0
    let otherChars = 0
    let lineBreaks = 0

    for (const char of normalized) {
      if (chineseCharRe.test(char)) {
        chineseCount++
      } else if (/[a-zA-Z]/.test(char)) {
        englishChars++
      } else if (punctuationRe.test(char)) {
        punctuationChars++
      } else if (char === '\n') {
        lineBreaks++
      } else if (/\s/.test(char)) {
        blankChars++
      } else {
        otherChars++
      }
    }

    const totalChars = chineseCount + englishChars + punctuationChars + otherChars + blankChars + lineBreaks
    const stats = {
      totalChars,
      totalCharsNoBlank: totalChars - blankChars - lineBreaks,
      blankChars,
      chineseChars: chineseCount,
      englishChars,
      punctuationChars,
      otherChars,
      wordsCount: chineseCount + enWords.length,
      nonChineseWords: enWords.length,
      linesCount: lineBreaks + 1
    }

    this.setData({ stats })
  },

  copyStats() {
    const { stats } = this.data
    const resultText = [
      '字数统计结果：',
      `总字符数：${stats.totalChars}`,
      `总字符数(不含空白)：${stats.totalCharsNoBlank}`,
      `空白字符数：${stats.blankChars}`,
      `中文字符数：${stats.chineseChars}`,
      `英文字符数：${stats.englishChars}`,
      `标点符号数：${stats.punctuationChars}`,
      `其它字符数：${stats.otherChars}`,
      `中英文单词数：${stats.wordsCount}`,
      `非中文单词数：${stats.nonChineseWords}`,
      `内容行数：${stats.linesCount}`
    ].join('\n')

    wx.setClipboardData({
      data: resultText,
      success: () => wx.showToast({ title: '统计结果已复制', icon: 'success' })
    })
  },

  onShareAppMessage() {
    return {
      title: '在线字数统计工具｜海拥工具箱',
      path: '/pkg-dev/word-count/word-count'
    }
  },

  onShareTimeline() {
    return {
      title: '在线字数统计工具｜海拥工具箱',
      query: 'from=timeline'
    }
  }
})
