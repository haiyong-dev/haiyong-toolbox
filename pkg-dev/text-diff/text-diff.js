const toolShare = require('../../utils/tool-share')

Page(Object.assign({
  data: {
    leftText: '',
    rightText: '',
    diffLines: [],
    summary: ''
  },

  onLeft(e) { this.setData({ leftText: e.detail.value }) },
  onRight(e) { this.setData({ rightText: e.detail.value }) },

  compare() {
    const a = this.data.leftText.split(/\r?\n/)
    const b = this.data.rightText.split(/\r?\n/)
    const maxLen = Math.max(a.length, b.length)
    const diffLines = []
    let same = 0, changed = 0, added = 0, removed = 0

    for (let i = 0; i < maxLen; i++) {
      const la = a[i]
      const lb = b[i]
      if (la === lb) {
        same++
        diffLines.push({ line: i + 1, type: 'same', text: `  ${la || ''}` })
      } else {
        if (la !== undefined && lb !== undefined) {
          changed++
          diffLines.push({ line: i + 1, type: 'del', text: `- ${la}` })
          diffLines.push({ line: i + 1, type: 'add', text: `+ ${lb}` })
        } else if (la !== undefined) {
          removed++
          diffLines.push({ line: i + 1, type: 'del', text: `- ${la}` })
        } else {
          added++
          diffLines.push({ line: i + 1, type: 'add', text: `+ ${lb}` })
        }
      }
    }

    this.setData({
      diffLines,
      summary: `相同 ${same} 行 · 修改 ${changed} 行 · 新增 ${added} 行 · 删除 ${removed} 行`
    })
  },

  clear() {
    this.setData({ leftText: '', rightText: '', diffLines: [], summary: '' })
  }
}, toolShare('文本比对', '/pkg-dev/text-diff/text-diff')))
