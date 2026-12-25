const toolShare = require('../../utils/tool-share')

// 安全数学表达式解析器（不依赖 eval / Function，100% 兼容微信小程序沙箱）
function evaluateExpression(rawExpr) {
  const expr = String(rawExpr || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, String(Math.PI))
    .replace(/\s+/g, '')
  if (!expr) return 0

  const tokens = []
  let i = 0
  while (i < expr.length) {
    const ch = expr[i]
    if (/[0-9.]/.test(ch)) {
      let numStr = ''
      while (i < expr.length && /[0-9.]/.test(expr[i])) numStr += expr[i++]
      const val = Number(numStr)
      if (!Number.isFinite(val)) throw new Error('数字格式错误')
      tokens.push({ type: 'num', value: val })
    } else if ('+-*/()%^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i++
    } else {
      throw new Error('不支持的符号')
    }
  }

  let pos = 0
  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]

  function parseExpr() {
    let left = parseTerm()
    while (peek() && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const right = parseTerm()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  function parseTerm() {
    let left = parsePower()
    while (peek() && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value
      const right = parsePower()
      if (op === '/' && right === 0) throw new Error('除数不能为 0')
      left = op === '*' ? left * right : left / right
    }
    return left
  }

  function parsePower() {
    let base = parseUnary()
    if (peek() && peek().value === '^') {
      consume()
      const exp = parsePower()
      base = Math.pow(base, exp)
    }
    return base
  }

  function parseUnary() {
    if (peek() && peek().value === '+') { consume(); return parseUnary() }
    if (peek() && peek().value === '-') { consume(); return -parseUnary() }
    let val = parsePrimary()
    while (peek() && peek().value === '%') {
      consume()
      val = val / 100
    }
    return val
  }

  function parsePrimary() {
    const tok = peek()
    if (!tok) throw new Error('表达式不完整')
    if (tok.type === 'num') {
      consume()
      return tok.value
    }
    if (tok.value === '(') {
      consume()
      const val = parseExpr()
      if (!peek() || peek().value !== ')') throw new Error('括号未闭合')
      consume()
      return val
    }
    throw new Error('语法错误')
  }

  const res = parseExpr()
  if (pos < tokens.length) throw new Error('表达式语法错误')
  if (!Number.isFinite(res)) throw new Error('结果超出范围')
  return Number(res.toFixed(10))
}

Page(Object.assign({
  data: {
    expr: '',
    display: '0',
    history: []
  },

  tapKey(e) {
    const val = e.currentTarget.dataset.val
    this.setData({ expr: this.data.expr + val })
  },

  clearAll() {
    this.setData({ expr: '', display: '0' })
  },

  backspace() {
    this.setData({ expr: this.data.expr.slice(0, -1) })
  },

  applyFunc(e) {
    const fn = e.currentTarget.dataset.fn
    try {
      const cur = this.data.expr ? evaluateExpression(this.data.expr) : Number(this.data.display) || 0
      let out = cur
      if (fn === 'sqrt') {
        if (cur < 0) throw new Error('负数不能开方')
        out = Math.sqrt(cur)
      } else if (fn === 'sq') {
        out = cur * cur
      } else if (fn === 'sin') {
        out = Math.sin(cur * Math.PI / 180)
      } else if (fn === 'cos') {
        out = Math.cos(cur * Math.PI / 180)
      } else if (fn === 'tan') {
        out = Math.tan(cur * Math.PI / 180)
      } else if (fn === 'inv') {
        if (cur === 0) throw new Error('不能除以 0')
        out = 1 / cur
      }
      const clean = String(Number(out.toFixed(10)))
      this.setData({ expr: clean, display: clean })
    } catch (err) {
      wx.showToast({ title: err.message || '计算错误', icon: 'none' })
    }
  },

  calculate() {
    if (!this.data.expr.trim()) return
    try {
      const val = evaluateExpression(this.data.expr)
      const valStr = String(val)
      const record = `${this.data.expr} = ${valStr}`
      const history = [record, ...this.data.history].slice(0, 8)
      this.setData({ display: valStr, expr: valStr, history })
      wx.vibrateShort({ type: 'light' })
    } catch (err) {
      wx.showToast({ title: err.message || '表达式有误', icon: 'none' })
    }
  },

  copyResult() {
    wx.setClipboardData({ data: this.data.display })
  }
}, toolShare('科学计算器', '/pkg-calc/calculator/calculator')))
