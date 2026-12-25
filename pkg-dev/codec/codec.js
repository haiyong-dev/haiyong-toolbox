const toolShare = require('../../utils/tool-share')
const secCheck = require('../../utils/sec-check')

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

function encodeBase64(str) {
  const bytes = []
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i)
    if (c < 0x80) bytes.push(c)
    else if (c < 0x800) bytes.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F))
    else bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F))
  }
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i], b2 = bytes[i + 1], b3 = bytes[i + 2]
    const n = (b1 << 16) | ((b2 || 0) << 8) | (b3 || 0)
    out += B64_CHARS[(n >> 18) & 63] + B64_CHARS[(n >> 12) & 63]
    out += b2 === undefined ? '=' : B64_CHARS[(n >> 6) & 63]
    out += b3 === undefined ? '=' : B64_CHARS[n & 63]
  }
  return out
}

function decodeBase64(b64) {
  const clean = b64.replace(/\s+/g, '')
  const buf = wx.base64ToArrayBuffer(clean)
  const arr = new Uint8Array(buf)
  let out = '', i = 0
  while (i < arr.length) {
    const c = arr[i++]
    if (c < 128) out += String.fromCharCode(c)
    else if (c > 191 && c < 224) out += String.fromCharCode(((c & 31) << 6) | (arr[i++] & 63))
    else out += String.fromCharCode(((c & 15) << 12) | ((arr[i++] & 63) << 6) | (arr[i++] & 63))
  }
  return out
}

Page(Object.assign({
  data: {
    modes: [
      { id: 'base64', name: 'Base64' },
      { id: 'url', name: 'URL' },
      { id: 'unicode', name: 'Unicode' },
      { id: 'html', name: 'HTML实体' }
    ],
    mode: 'base64',
    input: '',
    output: ''
  },

  setMode(e) {
    this.setData({ mode: e.currentTarget.dataset.mode, output: '' })
  },

  onInput(e) {
    this.setData({ input: e.detail.value })
  },

  runEncode() {
    const { mode, input } = this.data
    if (!input) { wx.showToast({ title: '请输入内容', icon: 'none' }); return }
    try {
      let out = ''
      if (mode === 'base64') out = encodeBase64(input)
      else if (mode === 'url') out = encodeURIComponent(input)
      else if (mode === 'unicode') {
        out = Array.from(input).map(ch => {
          const code = ch.charCodeAt(0)
          return code > 127 ? '\\u' + code.toString(16).padStart(4, '0') : ch
        }).join('')
      } else if (mode === 'html') {
        out = input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
      }
      this.setData({ output: out })
    } catch (err) {
      wx.showToast({ title: '编码失败', icon: 'none' })
    }
  },

  runDecode() {
    const { mode, input } = this.data
    if (!input) { wx.showToast({ title: '请输入内容', icon: 'none' }); return }
    try {
      let out = ''
      if (mode === 'base64') out = decodeBase64(input)
      else if (mode === 'url') out = decodeURIComponent(input)
      else if (mode === 'unicode') {
        out = input.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      } else if (mode === 'html') {
        out = input.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
      }
      this.setData({ output: out })
    } catch (err) {
      wx.showToast({ title: '解码失败，请检查输入格式', icon: 'none' })
    }
  },

  imageToBase64() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      success: async (res) => {
        const filePath = res.tempFiles[0].tempFilePath
        const pass = await secCheck.checkImage(filePath)
        if (!pass) return
        wx.getFileSystemManager().readFile({
          filePath,
          encoding: 'base64',
          success: (r) => {
            this.setData({ output: `data:image/jpeg;base64,${r.data}` })
            wx.showToast({ title: '图片已转 Base64', icon: 'success' })
          },
          fail: () => wx.showToast({ title: '读取图片失败', icon: 'none' })
        })
      }
    })
  },

  copy() {
    if (!this.data.output) return
    wx.setClipboardData({ data: this.data.output })
  }
}, toolShare('综合编解码', '/pkg-dev/codec/codec')))
