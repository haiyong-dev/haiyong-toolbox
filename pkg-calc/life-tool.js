function key(id) {
  return `life_tool_result_${id}`
}

function load(id) {
  return wx.getStorageSync(key(id)) || null
}

function save(id, data) {
  wx.setStorageSync(key(id), data)
}

function clear(id) {
  wx.removeStorageSync(key(id))
}

function num(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : NaN
}

function money(value) {
  return Number(value).toFixed(2)
}

function showInvalid(message = '请输入有效数字') {
  wx.showToast({ title: message, icon: 'none' })
}

module.exports = { load, save, clear, num, money, showInvalid }
