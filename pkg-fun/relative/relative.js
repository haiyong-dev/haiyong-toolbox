// 引入关系计算库
const relationship = require('./relationship.min.js')

Page({
  data: {
    // 关系链（存储为数组）
    relations: [],
    // 显示用
    relationChain: '',
    resultCall: '--',
    // 性别切换 1:男 0:女
    myGender: 1,
    // 是否为互换模式（显示对方对我的称呼）
    isExchangeMode: false
  },

  onLoad() {
    // 可选的初始化
  },

  // 性别切换
  onGenderChange(e) {
    const value = parseInt(e.currentTarget.dataset.value)
    this.setData({ myGender: value })
    // 性别切换后重新计算
    if (this.data.relations.length > 0) {
      this.refreshResult()
    }
  },

  // 添加关系
  addRelation(e) {
    const value = e.currentTarget.dataset.value
    const { relations } = this.data
    relations.push(value)
    this.setData({ relations: relations })
    this.refreshResult()
  },

  // 后退一步
  backRelation() {
    const { relations } = this.data
    if (relations.length === 0) return
    relations.pop()
    this.setData({ relations: relations })
    this.refreshResult()
  },

  // 清空
  clearRelation() {
    this.setData({ 
      relations: [], 
      relationChain: '', 
      resultCall: '--',
      isExchangeMode: false
    })
  },

// 互换（计算对方对我的称呼）
exchangeRelation() {
  const { relations, myGender, isExchangeMode } = this.data
  if (relations.length === 0) {
    wx.showToast({ title: '请先选择关系', icon: 'none' })
    return
  }
  
  const newMode = !isExchangeMode
  this.setData({ isExchangeMode: newMode })
  
  if (newMode) {
    const text = relations.join('的')
    let result = relationship({
      text: text,
      reverse: true,
      sex: myGender,
      type: 'default'
    })
    
    let callResult = '--'
    if (result && result.length > 0 && result[0]) {
      callResult = result[0]
    }
    this.setData({ resultCall: callResult })
  } else {
    this.refreshResult()
  }
},

  // 计算结果
  refreshResult() {
    const { relations, myGender, isExchangeMode } = this.data
    if (relations.length === 0) {
      this.setData({ resultCall: '--', relationChain: '' })
      return
    }
    
    // 构建查询文本
    const text = relations.join('的')
    
    // 根据模式调用不同的查询
    let result
    if (isExchangeMode) {
      // 互换模式：反向查询
      result = relationship({
        text: text,
        reverse: true,
        sex: myGender,
        type: 'default'
      })
    } else {
      // 正常模式：正向查询
      result = relationship({
        text: text,
        sex: myGender,
        type: 'default'
      })
    }
    
    let callResult = '--'
    if (result && result.length > 0 && result[0]) {
      callResult = result[0]
    }
    
    // 更新显示
    this.setData({
      resultCall: callResult,
      relationChain: text
    })
  },
    // 👇 转发给朋友
    onShareAppMessage() {
      return {
        title: '亲戚计算器｜复杂的亲戚关系一键理清',
        path: '/pkg-fun/relative/relative'
      }
    },
  
    // 👇 分享到朋友圈
    onShareTimeline() {
      return {
        title: '亲戚计算器｜一键理清亲戚关系',
        query: 'from=timeline'
      }
    }
})