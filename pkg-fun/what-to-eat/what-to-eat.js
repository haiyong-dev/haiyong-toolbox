const secCheck = require('../../utils/sec-check')

Page({
  data: {
    foodList: [],           // 食物列表
    currentFood: '',        // 当前显示的食物
    isRolling: false,       // 是否在滚动
    isAnimating: false,     // 动画效果
    rollTimer: null,        // 滚动定时器
    historyList: [],        // 历史记录
    newFoodName: '',        // 新食物名称
    foodIconMap: {
      '火锅': '🍲', '烧烤': '🍖', '麻辣烫': '🥘', '酸菜鱼': '🐟',
      '披萨': '🍕', '汉堡': '🍔', '炸鸡': '🍗', '寿司': '🍣',
      '拉面': '🍜', '炒饭': '🍚', '饺子': '🥟', '馄饨': '🥣',
      '螺蛳粉': '🍜', '麻辣香锅': '🌶️', '烤肉': '🥩', '牛排': '🥩',
      '沙拉': '🥗', '三明治': '🥪', '意面': '🍝', '咖喱饭': '🍛',
      '粥': '🥣', '包子': '🥟', '馒头': '🥖', '蛋糕': '🍰',
      '冰淇淋': '🍦', '奶茶': '🧋', '咖啡': '☕'
    }
  },

  // 默认食物列表
  defaultFoods: [
    '火锅', '烧烤', '麻辣烫', '酸菜鱼', '披萨', '汉堡', '炸鸡', '寿司',
    '拉面', '炒饭', '饺子', '馄饨', '螺蛳粉', '麻辣香锅', '烤肉', '牛排',
    '沙拉', '三明治', '意面', '咖喱饭', '粥', '包子', '蛋糕', '冰淇淋'
  ],

  onLoad() {
    this.loadData()
  },

  onHide() {
    this.stopRoll()
  },

  onUnload() {
    this.stopRoll()
  },

    // 转发给朋友
    onShareAppMessage() {
      return {
        title: '今天吃什么｜海拥工具箱',
        path: '/pkg-fun/what-to-eat/what-to-eat'
      }
    },
  
    // 分享到朋友圈
    onShareTimeline() {
      return {
        title: '今天吃什么｜海拥工具箱',
        query: 'from=timeline'
      }
    },

  // 加载数据
  loadData() {
    // 加载食物列表
    let foodList = wx.getStorageSync('what_food_list')
    if (!foodList || foodList.length === 0) {
      foodList = [...this.defaultFoods]
      wx.setStorageSync('what_food_list', foodList)
    }
    
    // 加载历史记录
    const historyList = wx.getStorageSync('what_food_history') || []
    
    this.setData({ foodList, historyList })
  },

  // 保存食物列表
  saveFoodList() {
    wx.setStorageSync('what_food_list', this.data.foodList)
  },

  // 添加历史记录
  addHistory(food) {
    let historyList = [food, ...this.data.historyList]
    // 只保留最近20条
    if (historyList.length > 20) {
      historyList = historyList.slice(0, 20)
    }
    this.setData({ historyList })
    wx.setStorageSync('what_food_history', historyList)
  },

  // 清空历史记录
  clearHistory() {
    wx.showModal({
      title: '清空历史',
      content: '确定要清空所有历史记录吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({ historyList: [] })
          wx.setStorageSync('what_food_history', [])
          wx.showToast({ title: '已清空', icon: 'success' })
        }
      }
    })
  },

  // 随机选择一个食物
  pickRandomFood() {
    const { foodList } = this.data
    if (foodList.length === 0) {
      wx.showToast({ title: '食物库是空的，先添加一些吧', icon: 'none' })
      return null
    }
    const randomIndex = Math.floor(Math.random() * foodList.length)
    return foodList[randomIndex]
  },

  // 开始滚动
  startRoll() {
    if (this.data.rollTimer) {
      clearInterval(this.data.rollTimer)
    }
    
    const rollTimer = setInterval(() => {
      const randomFood = this.pickRandomFood()
      if (randomFood) {
        // 添加动画效果
        this.setData({ 
          currentFood: randomFood,
          isAnimating: true
        })
        setTimeout(() => {
          this.setData({ isAnimating: false })
        }, 200)
      }
    }, 50)
    
    this.setData({ rollTimer, isRolling: true })
  },

  // 停止滚动
  stopRoll() {
    if (this.data.rollTimer) {
      clearInterval(this.data.rollTimer)
      this.setData({ 
        rollTimer: null,
        isRolling: false 
      })
    }
  },

  // 选中当前食物（停止滚动时调用）
  selectCurrent() {
    if (this.data.currentFood) {
      this.addHistory(this.data.currentFood)
      wx.vibrateShort({ type: 'light' })
    }
  },

  // 切换滚动/停止
  toggleRoll() {
    if (this.data.isRolling) {
      // 正在滚动，停止并选中
      this.stopRoll()
      this.selectCurrent()
    } else {
      // 没在滚动，开始滚动
      if (this.data.foodList.length === 0) {
        wx.showToast({ title: '请先添加食物', icon: 'none' })
        return
      }
      this.startRoll()
    }
  },

  // 随机一下（不滚动直接出结果）
  pickOne() {
    if (this.data.foodList.length === 0) {
      wx.showToast({ title: '食物库是空的，先添加一些吧', icon: 'none' })
      return
    }
    
    const food = this.pickRandomFood()
    if (food) {
      this.setData({ 
        currentFood: food,
        isAnimating: true
      })
      setTimeout(() => {
        this.setData({ isAnimating: false })
      }, 200)
      this.addHistory(food)
      wx.vibrateShort({ type: 'light' })
    }
  },

  // 添加新食物
  async addFood() {
    let newFood = this.data.newFoodName.trim()
    if (!newFood) {
      wx.showToast({ title: '请输入食物名称', icon: 'none' })
      return
    }
    const pass = await secCheck.checkText(newFood)
    if (!pass) return
    
    // 检查是否已存在
    if (this.data.foodList.includes(newFood)) {
      wx.showToast({ title: '这个食物已经存在啦', icon: 'none' })
      return
    }
    
    const newList = [...this.data.foodList, newFood]
    this.setData({ 
      foodList: newList,
      newFoodName: ''
    })
    this.saveFoodList()
    wx.showToast({ title: '添加成功', icon: 'success' })
  },

  // 删除食物
  deleteFood(e) {
    const { name, index } = e.currentTarget.dataset
    
    wx.showModal({
      title: '删除确认',
      content: `确定要删除「${name}」吗？`,
      success: (res) => {
        if (res.confirm) {
          const newList = [...this.data.foodList]
          newList.splice(index, 1)
          this.setData({ foodList: newList })
          this.saveFoodList()
          
          // 如果删除的是当前显示的食物，清空显示
          if (this.data.currentFood === name) {
            this.setData({ currentFood: '' })
          }
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      }
    })
  },

  // 重置默认食物
  resetDefaultFoods() {
    wx.showModal({
      title: '重置确认',
      content: '确定要恢复默认食物列表吗？当前列表将被覆盖。',
      success: (res) => {
        if (res.confirm) {
          this.setData({ 
            foodList: [...this.defaultFoods],
            currentFood: ''
          })
          this.saveFoodList()
          wx.showToast({ title: '已恢复默认', icon: 'success' })
        }
      }
    })
  },

  // 输入新食物名称
  onNewFoodInput(e) {
    this.setData({ newFoodName: e.detail.value })
  }
})