const THEMES = {
  orange: {
    id: 'orange',
    name: '活力橙',
    dot: '#FF6B2C',
    heroBg: '#FF6B2C',
    heroText: '#161622',
    heroSubText: 'rgba(22, 22, 34, 0.72)',
    cardBg: '#FFF8F1',
    accentBg: '#C4F320',
    accentText: '#161622',
    pillBg: '#161622',
    pillText: '#FFFFFF',
    profileBg: '#A992FA',
    gaugeTrack: 'rgba(255, 255, 255, 0.36)',
    gaugeFillTop: '#38B6FF',
    gaugeFillBottom: '#1F7AFF'
  },
  purple: {
    id: 'purple',
    name: '香芋紫',
    dot: '#A992FA',
    heroBg: '#A992FA',
    heroText: '#161622',
    heroSubText: 'rgba(22, 22, 34, 0.7)',
    cardBg: '#FAF8FF',
    accentBg: '#C4F320',
    accentText: '#161622',
    pillBg: '#161622',
    pillText: '#FFFFFF',
    profileBg: '#FF6B2C',
    gaugeTrack: 'rgba(255, 255, 255, 0.42)',
    gaugeFillTop: '#C4F320',
    gaugeFillBottom: '#88E000'
  },
  lime: {
    id: 'lime',
    name: '酸橙绿',
    dot: '#C4F320',
    heroBg: '#C4F320',
    heroText: '#161622',
    heroSubText: 'rgba(22, 22, 34, 0.72)',
    cardBg: '#FCFFF0',
    accentBg: '#FF6B2C',
    accentText: '#FFFFFF',
    pillBg: '#161622',
    pillText: '#FFFFFF',
    profileBg: '#C4F320',
    gaugeTrack: 'rgba(22, 22, 34, 0.14)',
    gaugeFillTop: '#FF8A4C',
    gaugeFillBottom: '#FF6B2C'
  },
  cream: {
    id: 'cream',
    name: '奶油白',
    dot: '#F2EDE4',
    heroBg: '#F2EDE4',
    heroText: '#161622',
    heroSubText: 'rgba(22, 22, 34, 0.6)',
    cardBg: '#FFFFFF',
    accentBg: '#FF6B2C',
    accentText: '#FFFFFF',
    pillBg: '#161622',
    pillText: '#FFFFFF',
    profileBg: '#F2EDE4',
    gaugeTrack: 'rgba(22, 22, 34, 0.08)',
    gaugeFillTop: '#A992FA',
    gaugeFillBottom: '#6C5CE7'
  }
}

const THEME_LIST = Object.values(THEMES)

function getCurrentThemeId() {
  const saved = wx.getStorageSync('app_theme')
  return THEMES[saved] ? saved : 'orange'
}

function getCurrentTheme() {
  return THEMES[getCurrentThemeId()]
}

function setCurrentTheme(id) {
  const valid = THEMES[id] ? id : 'orange'
  wx.setStorageSync('app_theme', valid)
  return THEMES[valid]
}

function cycleTheme() {
  const ids = Object.keys(THEMES)
  const cur = getCurrentThemeId()
  const next = ids[(ids.indexOf(cur) + 1) % ids.length]
  return setCurrentTheme(next)
}

function getNavMetrics() {
  let statusBarHeight = 44
  let navBarHeight = 44
  let menuTop = 48
  try {
    const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
    if (win && win.statusBarHeight > 0) {
      statusBarHeight = win.statusBarHeight
    }
    if (wx.getMenuButtonBoundingClientRect) {
      const menu = wx.getMenuButtonBoundingClientRect()
      if (menu && menu.top > 0 && menu.height > 0) {
        menuTop = menu.top
        if (menu.top > statusBarHeight) {
          navBarHeight = (menu.top - statusBarHeight) * 2 + menu.height
        } else {
          statusBarHeight = menu.top
          navBarHeight = menu.height + 12
        }
      }
    }
  } catch (e) {
    // fallback defaults
  }
  const safeTop = Math.max(statusBarHeight + 8, menuTop)
  return {
    statusBarHeight: safeTop,
    navBarHeight,
    totalNavHeight: safeTop + navBarHeight
  }
}

module.exports = {
  THEMES,
  THEME_LIST,
  getCurrentThemeId,
  getCurrentTheme,
  setCurrentTheme,
  cycleTheme,
  getNavMetrics
}
