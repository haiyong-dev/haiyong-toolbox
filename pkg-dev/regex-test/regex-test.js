const toolShare = require('../../utils/tool-share')

const TEMPLATES = [
  { name: '手机号', pattern: '1[3-9]\\d{9}' },
  { name: '邮箱', pattern: '[\\w.-]+@[\\w.-]+\\.\\w+' },
  { name: '网址URL', pattern: 'https?:\\/\\/[^\\s]+' },
  { name: '中文字符', pattern: '[\\u4e00-\\u9fa5]+' },
  { name: '数字', pattern: '-?\\d+(?:\\.\\d+)?' }
]

Page(Object.assign({
  data: {
    templates: TEMPLATES,
    pattern: '1[3-9]\\d{9}',
    flags: 'g',
    sample: '联系手机号：13800138000，备用：18612345678，邮箱 test@haiyong.site',
    matches: [],
    error: ''
  },

  onLoad() {
    this.runTest()
  },

  onPattern(e) { this.setData({ pattern: e.detail.value }, () => this.runTest()) },
  onFlags(e) { this.setData({ flags: e.detail.value }, () => this.runTest()) },
  onSample(e) { this.setData({ sample: e.detail.value }, () => this.runTest()) },

  useTemplate(e) {
    this.setData({ pattern: e.currentTarget.dataset.pattern }, () => this.runTest())
  },

  runTest() {
    const { pattern, flags, sample } = this.data
    if (!pattern) {
      this.setData({ matches: [], error: '' })
      return
    }
    try {
      const re = new RegExp(pattern, flags || 'g')
      const matches = []
      if (re.global) {
        let m
        let guard = 0
        while ((m = re.exec(sample)) !== null && guard < 100) {
          matches.push(m[0])
          if (m.index === re.lastIndex) re.lastIndex++
          guard++
        }
      } else {
        const m = re.exec(sample)
        if (m) matches.push(m[0])
      }
      this.setData({ matches, error: '' })
    } catch (err) {
      this.setData({ matches: [], error: `正则语法错误：${err.message}` })
    }
  },

  copyMatches() {
    if (!this.data.matches.length) return
    wx.setClipboardData({ data: this.data.matches.join('\n') })
  }
}, toolShare('正则测试', '/pkg-dev/regex-test/regex-test')))
