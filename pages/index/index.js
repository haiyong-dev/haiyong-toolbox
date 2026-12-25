const app = getApp()
const userSync = require('../../utils/user-sync')
const themeUtil = require('../../utils/theme')

const TOOL_DEFINITIONS = [
  // 最新上新（排在最前，后续新增工具直接加在顶部即可在「最新」Tab 第一位曝光）
  { id: 'christmasAvatar', name: '头像加圣诞帽', icon: '🎅', category: '图片', page: '/pkg-image/christmas-avatar/christmas-avatar', keywords: '圣诞帽 圣诞头像 麋鹿角 挂件 相框 节日', badge: '限定' },
  { id: 'photoTree', name: '照片圣诞树', icon: '🎄', category: '娱乐', page: '/pkg-fun/photo-tree/photo-tree', keywords: '圣诞节 3D 照片 海报 祝福 雪花', badge: '限定' },
  { id: 'videoWatermark', name: '视频去水印', icon: '🎬', category: '日常', keywords: '海拥视频 提取 无水印 下载 短视频', isMiniProgram: true, badge: '直达' },
  { id: 'doodleSign', name: '手写签名板', icon: '✍️', category: '图片', page: '/pkg-image/doodle-sign/doodle-sign', keywords: '涂鸦 画板 电子签名 写字', badge: '新' },
  { id: 'calculator', name: '科学计算器', icon: '🧮', category: '计算', page: '/pkg-calc/calculator/calculator', keywords: '加减乘除 括号 三角函数 平方 开方', badge: '新' },
  { id: 'worthCalc', name: '身价计算器', icon: '💰', category: '计算', page: '/pkg-calc/worth-calc/worth-calc', keywords: '时间价值 时薪 评估 趣味', badge: '新' },
  { id: 'dice', name: '自定义骰子', icon: '🎲', category: '娱乐', page: '/pkg-fun/dice/dice', keywords: '摇骰子 色子 聚会 抽签', badge: '新' },
  { id: 'worldClock', name: '世界时间', icon: '🌍', category: '日常', page: '/pkg-fun/world-clock/world-clock', keywords: '时区 纽约 伦敦 东京 悉尼 时差', badge: '新' },
  { id: 'timestamp', name: '时间戳转换', icon: '⏱️', category: '开发', page: '/pkg-dev/timestamp/timestamp', keywords: 'unix 毫秒 秒 日期 互转', badge: '新' },
  { id: 'hashCrypto', name: 'MD5/SHA加密', icon: '🔒', category: '开发', page: '/pkg-dev/hash-crypto/hash-crypto', keywords: '哈希 hash sha1 sha256 摘要', badge: '新' },
  { id: 'codec', name: '综合编解码', icon: '🧬', category: '开发', page: '/pkg-dev/codec/codec', keywords: 'base64 url unicode html 转义 图片转base64', badge: '新' },
  { id: 'colorConvert', name: '颜色转换板', icon: '🌈', category: '开发', page: '/pkg-dev/color-convert/color-convert', keywords: 'hex rgb hsv cmyk 调色板 配色', badge: '新' },
  { id: 'textDiff', name: '文本比对', icon: '🔍', category: '文本', page: '/pkg-dev/text-diff/text-diff', keywords: 'diff 差异 对比 找不同', badge: '新' },
  { id: 'regexTest', name: '正则测试', icon: '🧩', category: '开发', page: '/pkg-dev/regex-test/regex-test', keywords: '正则表达式 匹配 提取 校验', badge: '新' },

  // 原有 44 款工具（已全部迁入分包）
  { id: 'food', name: '今天吃什么', icon: '🍜', category: '日常', page: '/pkg-fun/what-to-eat/what-to-eat', keywords: '美食 午餐 晚餐 随机' },
  { id: 'offwork', name: '下班倒计时', icon: '🏃', category: '日常', page: '/pkg-fun/offwork/offwork', keywords: '摸鱼 上班 时间' },
  { id: 'woodfish', name: '电子木鱼', icon: '🐟', category: '娱乐', page: '/pkg-fun/woodfish/woodfish', keywords: '功德 解压 敲木鱼' },
  { id: 'kfc', name: '疯狂星期四', icon: '🍟', category: '娱乐', page: '/pkg-fun/kfc/kfc', keywords: '肯德基 文案 v50 段子' },
  { id: 'work', name: '工作性价比', icon: '💼', category: '计算', page: '/pkg-calc/work-value/work-value', keywords: '工资 薪资 牛马 打工' },
  { id: 'holiday', name: '假期倒计时', icon: '🏖️', category: '日常', page: '/pkg-fun/holiday/holiday', keywords: '节假日 放假 春节 国庆' },
  { id: 'retire', name: '退休年龄', icon: '👴', category: '计算', page: '/pkg-calc/retire/retire', keywords: '延迟退休 社保 养老' },
  { id: 'relative', name: '亲戚计算器', icon: '👨‍👩‍👧', category: '日常', page: '/pkg-fun/relative/relative', keywords: '称呼 辈分 过年' },
  { id: 'wheel', name: '大转盘', icon: '🎡', category: '娱乐', page: '/pkg-fun/wheel/wheel', keywords: '抽奖 决定 选择困难' },
  { id: 'colorPicker', name: '图片取色器', icon: '🎨', category: '图片', page: '/pkg-image/color-picker/color-picker', keywords: '拾色器 颜色 hex rgb 色卡' },
  { id: 'wordCount', name: '字数统计', icon: '📊', category: '文本', page: '/pkg-dev/word-count/word-count', keywords: '字符 单词 行数' },
  { id: 'converter', name: '大小写转换', icon: '📝', category: '文本', page: '/pkg-dev/converter/converter', keywords: '英文 人民币 金额大写' },
  { id: 'baseConverter', name: '进制转换', icon: '🔢', category: '开发', page: '/pkg-dev/baseConverter/baseConverter', keywords: '二进制 十六进制 八进制 十进制' },
  { id: 'random', name: '随机数生成器', icon: '🎰', category: '娱乐', page: '/pkg-fun/random/random', keywords: '抽号 摇号 随机数字' },
  { id: 'unitConverter', name: '单位换算', icon: '📏', category: '计算', page: '/pkg-calc/unit-converter/unit-converter', keywords: '长度 重量 面积 温度 体积 压力 功率' },
  { id: 'dateCalc', name: '日期计算', icon: '🗓️', category: '日常', page: '/pkg-calc/date-calc/date-calc', keywords: '天数 间隔 倒数日' },
  { id: 'ageCalc', name: '年龄计算', icon: '🎂', category: '计算', page: '/pkg-calc/age-calc/age-calc', keywords: '周岁 生日 出生天数' },
  { id: 'bmi', name: 'BMI计算', icon: '⚖️', category: '计算', page: '/pkg-calc/bmi/bmi', keywords: '身高 体重 减肥 健康' },
  { id: 'mortgage', name: '房贷计算', icon: '🏠', category: '计算', page: '/pkg-calc/mortgage/mortgage', keywords: '贷款 公积金 等额本息 等额本金 月供' },
  { id: 'password', name: '密码生成', icon: '🔐', category: '开发', page: '/pkg-dev/password/password', keywords: '随机密码 安全' },
  { id: 'uuid', name: 'UUID生成', icon: '🆔', category: '开发', page: '/pkg-dev/uuid/uuid', keywords: 'guid 唯一标识' },
  { id: 'qrcode', name: '二维码生成', icon: '▦', category: '日常', page: '/pkg-dev/qrcode/qrcode', keywords: '扫码 网址转二维码' },
  { id: 'dedupe', name: '文本去重', icon: '📋', category: '文本', page: '/pkg-dev/text-dedupe/text-dedupe', keywords: '按行去重 清理空行' },
  { id: 'json', name: 'JSON格式化', icon: '{}', category: '开发', page: '/pkg-dev/json-format/json-format', keywords: '美化 压缩 校验' },
  { id: 'imageCompress', name: '图片压缩', icon: '🗜️', category: '图片', page: '/pkg-image/image-compress/image-compress', keywords: '缩小体积 画质' },
  { id: 'imageCrop', name: '图片裁剪', icon: '✂️', category: '图片', page: '/pkg-image/image-crop/image-crop', keywords: '比例 1:1 16:9' },
  { id: 'imageRotate', name: '旋转翻转', icon: '🔄', category: '图片', page: '/pkg-image/image-rotate/image-rotate', keywords: '镜像 水平 垂直' },
  { id: 'imageWatermark', name: '图片加水印', icon: '💧', category: '图片', page: '/pkg-image/image-watermark/image-watermark', keywords: '文字防盗' },
  { id: 'imageGrid', name: '九宫格切图', icon: '🔳', category: '图片', page: '/pkg-image/image-grid/image-grid', keywords: '朋友圈 切图 9宫格' },
  { id: 'avatarRound', name: '圆角头像', icon: '🙂', category: '图片', page: '/pkg-image/avatar-round/avatar-round', keywords: '圆形头像 透明' },
  { id: 'solidImage', name: '纯色图生成', icon: '🖼️', category: '图片', page: '/pkg-image/solid-image/solid-image', keywords: '背景图 壁纸 纯色' },
  { id: 'imageInfo', name: '图片尺寸信息', icon: 'ℹ️', category: '图片', page: '/pkg-image/image-info/image-info', keywords: '分辨率 宽高 大小' },
  { id: 'discountCalc', name: '折扣计算', icon: '🏷️', category: '计算', page: '/pkg-calc/discount-calc/discount-calc', keywords: '打折 促销 到手价' },
  { id: 'fullReduction', name: '满减计算', icon: '🧾', category: '计算', page: '/pkg-calc/full-reduction/full-reduction', keywords: '凑单 优惠' },
  { id: 'aaSplit', name: 'AA分账', icon: '👥', category: '日常', page: '/pkg-calc/aa-split/aa-split', keywords: '聚餐 均摊 平摊' },
  { id: 'fuelCost', name: '油耗计算', icon: '⛽', category: '计算', page: '/pkg-calc/fuel-cost/fuel-cost', keywords: '加油 百公里 油费' },
  { id: 'electricityCost', name: '电费计算', icon: '💡', category: '计算', page: '/pkg-calc/electricity-cost/electricity-cost', keywords: '度数 用电' },
  { id: 'waterCost', name: '水费计算', icon: '🚰', category: '计算', page: '/pkg-calc/water-cost/water-cost', keywords: '吨数 用水' },
  { id: 'gasCost', name: '燃气费计算', icon: '🔥', category: '计算', page: '/pkg-calc/gas-cost/gas-cost', keywords: '天然气 立方' },
  { id: 'timeOffset', name: '时间加减', icon: '⏰', category: '日常', page: '/pkg-calc/time-offset/time-offset', keywords: '推算 小时 分钟' },
  { id: 'durationConverter', name: '时长换算', icon: '⌛', category: '计算', page: '/pkg-calc/duration-converter/duration-converter', keywords: '秒 分钟 小时 天' },
  { id: 'paceSpeed', name: '速度配速', icon: '👟', category: '计算', page: '/pkg-calc/pace-speed/pace-speed', keywords: '跑步 马拉松 公里' },
  { id: 'unitPrice', name: '购物比价', icon: '🛒', category: '日常', page: '/pkg-calc/unit-price/unit-price', keywords: '单价 性价比 划算' },
  { id: 'expressWeight', name: '快递体积重', icon: '📦', category: '计算', page: '/pkg-calc/express-weight/express-weight', keywords: '运费 抛货 计费重' }
]

const WEEK_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

Page({
  data: {
    statusBarHeight: 24,
    theme: themeUtil.getCurrentTheme(),
    todayDateLabel: '',
    totalMinutes: 0,
    todayMinutes: 0,
    focusGoalMinutes: 60,
    focusPercent: 18,
    weekendDays: 0,
    totalSignDays: 0,
    continuousDays: 0,
    hasSignedToday: false,
    isSigning: false,
    offworkCountdown: '--:--:--',
    categories: ['最新', '全部', '日常', '计算', '开发', '图片', '文本', '娱乐'],
    activeCategory: '最新',
    sortByHot: false,
    searchKeyword: '',
    tools: [],
    filteredTools: [],
    favoriteTools: [],
    recentTools: [],
    showModal: false,
    modalIcon: '🐟',
    modalTitle: '',
    modalDesc: ''
  },

  offworkTimer: null,
  onlineUiTimer: null,

  onLoad() {
    const nav = themeUtil.getNavMetrics()
    this.setData({
      statusBarHeight: nav.statusBarHeight,
      todayDateLabel: this.getTodayLabel()
    })
    this.initTools()
    this.refreshLocalSnapshot()
    this.updateWeekendDistance()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
    this.setData({
      theme: themeUtil.getCurrentTheme(),
      todayDateLabel: this.getTodayLabel()
    })
    app.settleOnlineTime(false)
    this.refreshLocalSnapshot()
    this.updateWeekendDistance()
    this.startPageTimers()
    this.loadToolShortcuts()
    this.fetchToolVisitStats()
    this.syncFromServer()
  },

  onHide() {
    this.clearPageTimers()
  },

  onUnload() {
    this.clearPageTimers()
  },

  onShareAppMessage() {
    return {
      title: `海拥工具箱｜${TOOL_DEFINITIONS.length}款实用效率与潮流摸鱼工具`,
      path: '/pages/index/index'
    }
  },

  onShareTimeline() {
    return {
      title: `海拥工具箱｜${TOOL_DEFINITIONS.length}款实用效率与潮流摸鱼工具`,
      query: 'from=timeline'
    }
  },

  getTodayLabel() {
    const d = new Date()
    return `${WEEK_NAMES[d.getDay()]} · ${d.getMonth() + 1}月${d.getDate()}日`
  },

  switchTheme() {
    const next = themeUtil.cycleTheme()
    this.setData({ theme: next })
    wx.vibrateShort({ type: 'light' })
    wx.showToast({ title: `已切换：${next.name}`, icon: 'none', duration: 900 })
  },

  startPageTimers() {
    this.clearPageTimers()
    this.updateOffworkCountdown()
    this.offworkTimer = setInterval(() => {
      this.updateOffworkCountdown()
    }, 1000)

    this.onlineUiTimer = setInterval(() => {
      app.settleOnlineTime(false)
      const snap = userSync.getLocalSnapshot()
      if (snap.todayMinutes !== this.data.todayMinutes || snap.totalMinutes !== this.data.totalMinutes) {
        this.refreshLocalSnapshot(snap)
      }
    }, 15000)
  },

  clearPageTimers() {
    if (this.offworkTimer) {
      clearInterval(this.offworkTimer)
      this.offworkTimer = null
    }
    if (this.onlineUiTimer) {
      clearInterval(this.onlineUiTimer)
      this.onlineUiTimer = null
    }
  },

  initTools() {
    const toolsWithOrder = TOOL_DEFINITIONS.map((tool, index) => ({
      ...tool,
      sortIndex: index
    }))
    this.setData({ tools: toolsWithOrder, filteredTools: toolsWithOrder }, () => {
      this.loadToolShortcuts()
    })
  },

  loadToolShortcuts() {
    const favoriteIds = wx.getStorageSync('favorite_tool_ids') || []
    const recentIds = wx.getStorageSync('recent_tool_ids') || []
    const visitStats = this.getDisplayVisitStats()
    const favoriteSet = new Set(favoriteIds)
    const tools = this.data.tools.map(tool => ({
      ...tool,
      favorite: favoriteSet.has(tool.id),
      visitCount: Number(visitStats[tool.id] || 0)
    }))
    const toolMap = tools.reduce((map, tool) => {
      map[tool.id] = tool
      return map
    }, {})
    this.setData({
      tools,
      favoriteTools: favoriteIds.map(id => toolMap[id]).filter(Boolean),
      recentTools: recentIds.map(id => toolMap[id]).filter(Boolean)
    }, () => this.filterTools())
  },

  toggleFavorite(e) {
    const id = e.currentTarget.dataset.id
    const favoriteIds = wx.getStorageSync('favorite_tool_ids') || []
    const isFav = favoriteIds.includes(id)
    const nextIds = isFav
      ? favoriteIds.filter(item => item !== id)
      : [id, ...favoriteIds]
    wx.setStorageSync('favorite_tool_ids', nextIds)
    this.loadToolShortcuts()
    wx.showToast({ title: isFav ? '已取消收藏' : '已加入收藏', icon: 'none', duration: 900 })
  },

  addRecentTool(id) {
    const recentIds = wx.getStorageSync('recent_tool_ids') || []
    const nextIds = [id, ...recentIds.filter(item => item !== id)].slice(0, 8)
    wx.setStorageSync('recent_tool_ids', nextIds)
    this.loadToolShortcuts()
  },

  recordToolVisit(id) {
    const localStats = wx.getStorageSync('tool_visit_stats') || {}
    localStats[id] = Number(localStats[id] || 0) + 1
    wx.setStorageSync('tool_visit_stats', localStats)
  },

  getDisplayVisitStats() {
    const globalStats = wx.getStorageSync('global_tool_visit_stats') || {}
    const localStats = wx.getStorageSync('tool_visit_stats') || {}
    if (!Object.keys(globalStats).length) return localStats
    const merged = Object.assign({}, localStats)
    Object.keys(globalStats).forEach(key => {
      merged[key] = Math.max(Number(globalStats[key] || 0), Number(localStats[key] || 0))
    })
    return merged
  },

  getToolVisitClientId() {
    let clientId = wx.getStorageSync('tool_visit_client_id')
    if (!clientId) {
      clientId = `client_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
      wx.setStorageSync('tool_visit_client_id', clientId)
    }
    return clientId
  },

  normalizeToolStats(data) {
    const list = Array.isArray(data) ? data : (Array.isArray(data && data.list) ? data.list : [])
    return list.reduce((stats, item) => {
      const id = item.tool_id || item.id
      if (id) stats[id] = Number(item.visit_count || item.visitCount || 0)
      return stats
    }, {})
  },

  fetchToolVisitStats() {
    wx.request({
      url: `${app.globalData.apiUrl}/toolStats.php`,
      method: 'GET',
      success: (res) => {
        if (res.data && res.data.code === 0) {
          const stats = this.normalizeToolStats(res.data.data)
          wx.setStorageSync('global_tool_visit_stats', stats)
          this.loadToolShortcuts()
        }
      }
    })
  },

  reportToolVisit(tool) {
    if (!tool || !tool.id) return
    wx.request({
      url: `${app.globalData.apiUrl}/toolVisit.php`,
      method: 'POST',
      data: {
        tool_id: tool.id,
        tool_name: tool.name,
        category: tool.category,
        client_id: this.getToolVisitClientId(),
        user_id: wx.getStorageSync('user_id') || ''
      },
      header: { 'Content-Type': 'application/json' },
      success: (res) => {
        const visitCount = Number(res.data && res.data.data && res.data.data.visit_count || 0)
        if (res.data && res.data.code === 0 && visitCount) {
          const globalStats = wx.getStorageSync('global_tool_visit_stats') || {}
          globalStats[tool.id] = visitCount
          wx.setStorageSync('global_tool_visit_stats', globalStats)
          this.loadToolShortcuts()
        }
      }
    })
  },

  onCategoryTap(e) {
    const category = e.currentTarget.dataset.category
    // 「最新」默认按上新顺序排列；「全部」及其他分类默认按使用次数热门降序
    const sortByHot = category !== '最新'
    this.setData({ activeCategory: category, sortByHot }, () => this.filterTools())
  },

  toggleSortMode() {
    this.setData({ sortByHot: !this.data.sortByHot }, () => this.filterTools())
  },

  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value }, () => this.filterTools())
  },

  clearSearch() {
    this.setData({ searchKeyword: '', activeCategory: '最新', sortByHot: false }, () => this.filterTools())
  },

  filterTools() {
    const { tools, activeCategory, searchKeyword, sortByHot } = this.data
    const keyword = searchKeyword.trim().toLowerCase()
    const filteredTools = tools.filter(tool => {
      const categoryMatch = activeCategory === '全部' || activeCategory === '最新' || tool.category === activeCategory
      if (!categoryMatch) return false
      if (!keyword) return true
      const haystack = `${tool.name} ${tool.category} ${tool.keywords || ''}`.toLowerCase()
      return haystack.includes(keyword)
    }).sort((a, b) => {
      if (!sortByHot) {
        return Number(a.sortIndex || 0) - Number(b.sortIndex || 0)
      }
      return Number(b.visitCount || 0) - Number(a.visitCount || 0) ||
        Number(a.sortIndex || 0) - Number(b.sortIndex || 0)
    })
    this.setData({ filteredTools })
  },

  refreshLocalSnapshot(snapshot) {
    const snap = snapshot || userSync.getLocalSnapshot()
    const focusPercent = Math.min(100, Math.max(14, Math.round((snap.todayMinutes / this.data.focusGoalMinutes) * 100)))
    this.setData({
      totalMinutes: snap.totalMinutes,
      todayMinutes: snap.todayMinutes,
      focusPercent,
      totalSignDays: snap.totalSignDays,
      continuousDays: snap.continuousDays,
      hasSignedToday: snap.hasSignedToday
    })
  },

  async syncFromServer() {
    const userId = wx.getStorageSync('user_id')
    if (!userId) {
      this.refreshLocalSnapshot()
      return
    }
    try {
      const res = await userSync.syncWithCloud({ apiUrl: app.globalData.apiUrl })
      this.refreshLocalSnapshot(res.snapshot)
    } catch (e) {
      this.refreshLocalSnapshot()
    }
  },

  async doSign() {
    if (this.data.isSigning) return
    if (this.data.hasSignedToday) {
      wx.showToast({ title: '今天已经打卡啦', icon: 'none' })
      return
    }

    this.setData({ isSigning: true })
    wx.showLoading({ title: '签到中...' })
    try {
      const res = await userSync.performSign(app.globalData.apiUrl)
      wx.hideLoading()
      this.refreshLocalSnapshot(res.snapshot)
      wx.vibrateShort({ type: 'light' })
      wx.showToast({
        title: res.ok ? `✓ ${res.msg || '签到成功'}` : (res.msg || '签到失败'),
        icon: 'none',
        duration: 1400
      })
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: '签到失败，请稍后重试', icon: 'none' })
    } finally {
      this.setData({ isSigning: false })
    }
  },

  updateWeekendDistance() {
    const dayOfWeek = new Date().getDay()
    const daysToWeekend = (dayOfWeek === 0 || dayOfWeek === 6) ? 0 : (6 - dayOfWeek)
    this.setData({ weekendDays: daysToWeekend })
  },

  updateOffworkCountdown() {
    const now = new Date()
    const hour = now.getHours()
    const minute = now.getMinutes()
    const second = now.getSeconds()

    const workDays = wx.getStorageSync('work_days') || 'weekday'
    const workEndTime = wx.getStorageSync('work_end_time') || '17:30'
    const weekendEndTime = wx.getStorageSync('weekend_end_time') || '17:30'
    const dayOfWeek = now.getDay()

    let isWorkDay = true
    if (workDays === 'weekday') {
      isWorkDay = dayOfWeek >= 1 && dayOfWeek <= 5
    } else if (workDays === 'weekday_sat') {
      isWorkDay = dayOfWeek >= 1 && dayOfWeek <= 6
    }

    if (!isWorkDay) {
      if (this.data.offworkCountdown !== '休息日🎉') {
        this.setData({ offworkCountdown: '休息日🎉' })
      }
      return
    }

    const timeStr = (dayOfWeek === 0 || dayOfWeek === 6) ? weekendEndTime : workEndTime
    const [endH, endM] = timeStr.split(':').map(n => parseInt(n, 10) || 0)

    const currentSeconds = hour * 3600 + minute * 60 + second
    const endSeconds = endH * 3600 + endM * 60
    const diffSeconds = endSeconds - currentSeconds

    if (diffSeconds <= 0) {
      if (this.data.offworkCountdown !== '已下班🏃') {
        this.setData({ offworkCountdown: '已下班🏃' })
      }
      return
    }

    const hoursLeft = Math.floor(diffSeconds / 3600)
    const minutesLeft = Math.floor((diffSeconds % 3600) / 60)
    const secondsLeft = diffSeconds % 60
    this.setData({
      offworkCountdown: `${String(hoursLeft).padStart(2, '0')}:${String(minutesLeft).padStart(2, '0')}:${String(secondsLeft).padStart(2, '0')}`
    })
  },

  goToOffwork() {
    wx.navigateTo({ url: '/pkg-fun/offwork/offwork' })
  },

  openFeaturedVideoTool() {
    const tool = this.data.tools.find(item => item.id === 'videoWatermark') || {
      id: 'videoWatermark',
      name: '视频去水印',
      category: '日常'
    }
    this.recordToolVisit(tool.id)
    this.reportToolVisit(tool)
    this.addRecentTool(tool.id)
    app.openVideoMiniProgram()
  },

  onToolTap(e) {
    const { id, name } = e.currentTarget.dataset
    const tool = this.data.tools.find(item => item.id === id)
    this.recordToolVisit(id)
    this.reportToolVisit(tool || { id, name, category: '' })
    this.addRecentTool(id)

    if (id === 'videoWatermark' || (tool && tool.isMiniProgram)) {
      app.openVideoMiniProgram()
      return
    }

    if (tool && tool.page) {
      wx.navigateTo({ url: tool.page })
      return
    }

    this.showModal('🛠️', name, '功能准备中，敬请期待~')
  },

  showModal(icon, title, desc) {
    this.setData({
      showModal: true,
      modalIcon: icon || '🐟',
      modalTitle: title,
      modalDesc: desc
    })
  },

  hideModal() {
    this.setData({ showModal: false })
  },

  goToProfileTab() {
    this.hideModal()
    wx.switchTab({ url: '/pages/profile/profile' })
  },

  preventClose() {},

  showProfile() {
    app.settleOnlineTime(false)
    const snap = userSync.getLocalSnapshot()
    const level = snap.levelInfo.current
    const content = `🏆 修炼等级：${level.title} (Lv.${level.level})\n🖼️ 当前铭牌：${level.frame}\n📅 累计打卡：${snap.totalSignDays} 天（连续 ${snap.continuousDays} 天）\n⏱️ 今日时长：${snap.todayMinutes} 分钟\n⏱️ 累计时长：${snap.totalMinutes} 分钟\n\n🌊 坚持打卡，提升等级解锁专属铭牌！`
    this.showModal('🐟', '我的摸鱼档案', content)
  }
})
