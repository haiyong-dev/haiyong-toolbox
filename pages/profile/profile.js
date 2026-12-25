const app = getApp()
const userSync = require('../../utils/user-sync')
const themeUtil = require('../../utils/theme')
const secCheck = require('../../utils/sec-check')

Page({
  data: {
    statusBarHeight: 24,
    theme: themeUtil.getCurrentTheme(),
    themeList: themeUtil.THEME_LIST,
    isLogin: false,
    userId: null,
    userInfo: {},
    tempAvatarUrl: '',
    tempAvatarEmoji: '🐟',
    presetAvatars: ['🐟', '🐱', '🦊', '🐼', '🚀'],
    tempNickName: '',
    userLevel: userSync.LEVEL_LIST[0],
    totalMinutes: 0,
    todayMinutes: 0,
    totalSignDays: 0,
    continuousDays: 0,
    hasSignedToday: false,
    levelProgress: 0,
    nextLevelMinutes: 0,
    nextLevelSignDays: 0,
    nextLevelTitle: '',
    minutesStatus: '',
    signStatus: '',
    lastSyncTime: '',
    lastSyncError: '',
    pendingSyncCount: 0,
    isSyncing: false,
    isSigning: false,
    showLoginModal: false,
    showLevelModal: false,
    levelRankList: userSync.LEVEL_LIST
  },

  onLoad() {
    const nav = themeUtil.getNavMetrics()
    this.setData({ statusBarHeight: nav.statusBarHeight })
  },

  onShareAppMessage() {
    const { userInfo } = this.data
    return {
      title: userInfo.nickName ? `${userInfo.nickName}的摸鱼档案` : '我的摸鱼档案｜海拥工具箱',
      path: '/pages/profile/profile',
      imageUrl: userInfo.avatarUrl || ''
    }
  },

  onShareTimeline() {
    const { userInfo } = this.data
    return {
      title: userInfo.nickName ? `${userInfo.nickName}的摸鱼档案` : '看看我的摸鱼修炼等级',
      query: 'from=timeline'
    }
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.setData({ theme: themeUtil.getCurrentTheme() })
    app.settleOnlineTime(false)
    this.applySnapshot(userSync.getLocalSnapshot())

    if (this.data.isLogin && this.data.userId) {
      this.syncDataFromServer({ silent: true, pushMissingDelta: false })
    }
  },

  selectTheme(e) {
    const id = e.currentTarget.dataset.id
    const theme = themeUtil.setCurrentTheme(id)
    this.setData({ theme })
    wx.vibrateShort({ type: 'light' })
    wx.showToast({ title: `主题已切换：${theme.name}`, icon: 'none', duration: 900 })
  },

  applySnapshot(snapshot) {
    if (!snapshot) return
    const { levelInfo } = snapshot
    this.setData({
      isLogin: snapshot.isLogin,
      userId: snapshot.userId,
      userInfo: snapshot.userInfo,
      totalMinutes: snapshot.totalMinutes,
      todayMinutes: snapshot.todayMinutes,
      totalSignDays: snapshot.totalSignDays,
      continuousDays: snapshot.continuousDays,
      hasSignedToday: snapshot.hasSignedToday,
      userLevel: levelInfo.current,
      levelProgress: levelInfo.progress,
      nextLevelMinutes: levelInfo.minutesRemaining,
      nextLevelSignDays: levelInfo.signDaysRemaining,
      nextLevelTitle: levelInfo.nextLevelTitle,
      minutesStatus: levelInfo.minutesStatus,
      signStatus: levelInfo.signStatus,
      lastSyncTime: snapshot.lastSyncTime,
      lastSyncError: snapshot.lastSyncError || '',
      pendingSyncCount: snapshot.pendingSyncCount
    })
  },

  showLevelRank() {
    this.setData({ showLevelModal: true })
  },

  hideLevelModal() {
    this.setData({ showLevelModal: false })
  },

  async syncDataFromServer({ silent = false, pushMissingDelta = false } = {}) {
    if (!wx.getStorageSync('user_id') || this.data.isSyncing) return
    this.setData({ isSyncing: true })
    if (!silent) {
      wx.showLoading({ title: '同步中...' })
    }

    try {
      const res = await userSync.syncWithCloud({
        apiUrl: app.globalData.apiUrl,
        pushMissingDelta
      })
      if (!silent) wx.hideLoading()
      this.applySnapshot(res.snapshot)
      if (!silent) {
        wx.showToast({
          title: res.ok ? '✓ 云端同步成功' : (res.msg || '已加载本地数据'),
          icon: 'none',
          duration: 1400
        })
      }
    } catch (err) {
      if (!silent) wx.hideLoading()
      this.applySnapshot(userSync.getLocalSnapshot())
      if (!silent) {
        wx.showToast({ title: '网络异常，使用本地数据', icon: 'none', duration: 1500 })
      }
    } finally {
      this.setData({ isSyncing: false })
    }
  },

  showLoginModal() {
    this.setData({
      showLoginModal: true,
      tempAvatarUrl: (this.data.userInfo && this.data.userInfo.avatarUrl) || '',
      tempAvatarEmoji: (this.data.userInfo && this.data.userInfo.avatarEmoji) || '🐟',
      tempNickName: (this.data.userInfo && this.data.userInfo.nickName) || ''
    })
  },

  hideLoginModal() {
    this.setData({ showLoginModal: false })
  },

  selectPresetAvatar(e) {
    const emoji = e.currentTarget.dataset.emoji
    this.setData({ tempAvatarEmoji: emoji, tempAvatarUrl: '' })
    wx.vibrateShort({ type: 'light' })
  },

  chooseAlbumAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const filePath = res.tempFiles && res.tempFiles[0] && res.tempFiles[0].tempFilePath
        if (!filePath) return
        const pass = await secCheck.checkImage(filePath)
        if (!pass) return
        this.saveChosenAvatar(filePath)
      },
      fail: () => {}
    })
  },

  saveChosenAvatar(avatarUrl) {
    try {
      const fs = wx.getFileSystemManager()
      fs.saveFile({
        tempFilePath: avatarUrl,
        success: (saveRes) => {
          this.setData({ tempAvatarUrl: saveRes.savedFilePath || avatarUrl })
          wx.showToast({ title: '✓ 头像已选择', icon: 'none', duration: 1200 })
        },
        fail: () => {
          this.setData({ tempAvatarUrl: avatarUrl })
          wx.showToast({ title: '✓ 头像已选择', icon: 'none', duration: 1200 })
        }
      })
    } catch (err) {
      this.setData({ tempAvatarUrl: avatarUrl })
      wx.showToast({ title: '✓ 头像已选择', icon: 'none', duration: 1200 })
    }
  },

  async onChooseAvatar(e) {
    const { avatarUrl } = e.detail || {}
    if (!avatarUrl) {
      this.chooseAlbumAvatar()
      return
    }
    const pass = await secCheck.checkImage(avatarUrl)
    if (!pass) return
    this.saveChosenAvatar(avatarUrl)
  },

  onNicknameChange(e) {
    this.setData({ tempNickName: e.detail.value || '' })
  },

  async confirmLogin() {
    const { tempAvatarUrl, tempAvatarEmoji, tempNickName, isLogin, userId } = this.data
    if (!tempNickName || tempNickName.trim() === '') {
      wx.showToast({ title: '请先输入昵称', icon: 'none' })
      return
    }

    const cleanName = tempNickName.trim()
    const namePass = await secCheck.checkText(cleanName)
    if (!namePass) return

    // 已登录用户点击头像修改资料：直接更新资料，不重复走 wx.login
    if (isLogin && userId) {
      const userInfo = {
        avatarUrl: tempAvatarUrl || '',
        avatarEmoji: tempAvatarEmoji || '🐟',
        nickName: cleanName
      }
      wx.setStorageSync('user_info', userInfo)
      this.setData({ userInfo, showLoginModal: false })
      wx.request({
        url: `${app.globalData.apiUrl}/updateProfile.php`,
        method: 'POST',
        data: { user_id: Number(userId), nickname: cleanName, avatar: userInfo.avatarUrl },
        header: { 'Content-Type': 'application/json' }
      })
      wx.showToast({ title: '✓ 资料已更新', icon: 'none', duration: 1200 })
      return
    }

    wx.showLoading({ title: '登录中...' })

    wx.login({
      success: (loginRes) => {
        const code = loginRes.code
        wx.request({
          url: `${app.globalData.apiUrl}/login.php`,
          method: 'POST',
          data: { code },
          header: { 'Content-Type': 'application/x-www-form-urlencoded' },
          success: async (res) => {
            if (res.data && res.data.code === 0 && res.data.data) {
              const { token, user_id } = res.data.data
              const userInfo = {
                avatarUrl: tempAvatarUrl || '',
                avatarEmoji: tempAvatarEmoji || '🐟',
                nickName: cleanName
              }

              // 绑定账号归属：若是切换其他账号则先清空旧账号本地缓存，防止串号污染
              userSync.bindAccountOwnership(user_id)

              wx.setStorageSync('user_token', token)
              wx.setStorageSync('user_id', user_id)
              wx.setStorageSync('user_info', userInfo)

              wx.request({
                url: `${app.globalData.apiUrl}/updateProfile.php`,
                method: 'POST',
                data: {
                  user_id: Number(user_id),
                  nickname: userInfo.nickName,
                  avatar: userInfo.avatarUrl
                },
                header: { 'Content-Type': 'application/json' }
              })

              this.setData({
                isLogin: true,
                userId: user_id,
                userInfo,
                showLoginModal: false
              })

              try {
                const syncRes = await userSync.syncWithCloud({
                  apiUrl: app.globalData.apiUrl,
                  pushMissingDelta: true
                })
                this.applySnapshot(syncRes.snapshot)
              } catch (e) {
                this.applySnapshot(userSync.getLocalSnapshot())
              }

              wx.hideLoading()
              wx.showToast({ title: '✓ 登录并同步成功', icon: 'none', duration: 1400 })
            } else {
              wx.hideLoading()
              wx.showToast({ title: (res.data && res.data.msg) || '登录失败', icon: 'none' })
            }
          },
          fail: () => {
            wx.hideLoading()
            wx.showToast({ title: '网络错误，请重试', icon: 'none' })
          }
        })
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({ title: '微信登录失败', icon: 'none' })
      }
    })
  },

  handleLogout() {
    wx.showModal({
      title: '退出登录',
      content: '退出前将自动上传当前在线时长并清空本机账号缓存，重新登录可完整恢复云端数据。',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '正在同步退出...' })
          try {
            app.settleOnlineTime(false)
            await userSync.flushOnlineQueue(app.globalData.apiUrl)
          } catch (e) {
            // ignore network error on logout
          }
          wx.hideLoading()
          wx.removeStorageSync('user_token')
          wx.removeStorageSync('user_id')
          wx.removeStorageSync('user_info')
          // 清空账号维度本地统计，避免退出后残留或污染下一个登录账号
          userSync.clearUserScopedCache()
          this.applySnapshot(userSync.getLocalSnapshot())
          wx.showToast({ title: '✓ 已安全退出', icon: 'none', duration: 1200 })
        }
      }
    })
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
      this.applySnapshot(res.snapshot)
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

  syncToCloud() {
    if (!this.data.isLogin || !this.data.userId) {
      wx.showToast({ title: '请先登录后同步', icon: 'none' })
      this.showLoginModal()
      return
    }
    this.syncDataFromServer({ silent: false, pushMissingDelta: true })
  },

  openVideoTool() {
    app.openVideoMiniProgram()
  },

  goToHistory() {
    wx.navigateTo({ url: '/pkg-fun/what-to-eat/what-to-eat' })
  },

  showAbout() {
    wx.showModal({
      title: '关于海拥工具箱',
      content: '海拥工具箱 v2.0\n\n全新潮流波普 Bento 风格与分包极速架构：\n🛠️ 内置 56 款效率、计算、图片、开发与娱乐工具\n🎬 支持一键跳转「海拥视频」提取去水印\n🎨 支持 4 套多巴胺主题色一键切换\n☁️ 支持每日打卡与在线时长云端同步',
      showCancel: false
    })
  },

  preventClose() {}
})
