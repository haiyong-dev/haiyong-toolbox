const API_URL = 'https://api.haiyong.site/moyu'

const LEVEL_LIST = [
  { level: 1, title: '摸鱼散修', frame: '🪵 木制铭牌', needMinutes: 0, needSignDays: 0 },
  { level: 2, title: '摸鱼外门', frame: '🌿 草叶边框', needMinutes: 60, needSignDays: 3 },
  { level: 3, title: '摸鱼内门', frame: '🍃 竹简铭牌', needMinutes: 180, needSignDays: 7 },
  { level: 4, title: '摸鱼真传', frame: '📜 卷轴勋章', needMinutes: 480, needSignDays: 15 },
  { level: 5, title: '摸鱼堂主', frame: '🔥 烈焰铭牌', needMinutes: 1200, needSignDays: 30 },
  { level: 6, title: '摸鱼长老', frame: '🏅 长老勋章', needMinutes: 2400, needSignDays: 50 },
  { level: 7, title: '摸鱼护法', frame: '⚔️ 护法铭牌', needMinutes: 4200, needSignDays: 75 },
  { level: 8, title: '摸鱼掌门', frame: '👑 掌门勋章', needMinutes: 6600, needSignDays: 100 },
  { level: 9, title: '摸鱼宗主', frame: '✨ 宗主铭牌', needMinutes: 9600, needSignDays: 130 },
  { level: 10, title: '摸鱼老祖', frame: '🐉 老祖皇冠', needMinutes: 15000, needSignDays: 160 }
]

const USER_SCOPED_KEYS = [
  'total_seconds',
  'today_seconds',
  'total_sign_days',
  'continuous_sign_days',
  'sign_data',
  'online_sync_queue',
  'pending_local_sign_date',
  'last_sync_time',
  'last_sync_error',
  'server_total_seconds',
  'data_owner_user_id'
]

let inFlightBatchId = ''
let activeFlushPromise = null

function formatDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDateTime(date = new Date()) {
  const d = formatDate(date)
  const h = String(date.getHours()).padStart(2, '0')
  const m = String(date.getMinutes()).padStart(2, '0')
  const s = String(date.getSeconds()).padStart(2, '0')
  return `${d} ${h}:${m}:${s}`
}

/**
 * 将各种历史/服务端日期字符串统一转换为本地 YYYY-MM-DD，兼容 iOS
 */
function normalizeDateStr(raw) {
  if (!raw || typeof raw !== 'string') return ''
  const str = raw.trim()
  if (!str || str === '0000-00-00') return ''

  const match = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
  if (match) {
    const [, y, m, d] = match
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  }

  const parsed = new Date(str)
  if (!Number.isNaN(parsed.getTime())) {
    return formatDate(parsed)
  }
  return ''
}

function getYesterdayStr() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return formatDate(d)
}

function resetTodayIfNeeded() {
  const today = formatDate()
  if (wx.getStorageSync('last_today_date') !== today) {
    wx.setStorageSync('today_seconds', 0)
    wx.setStorageSync('last_today_date', today)
    return true
  }
  return false
}

/**
 * 清理账号维度本地缓存，防止退出登录或切换账号时数据串号污染
 */
function clearUserScopedCache() {
  USER_SCOPED_KEYS.forEach(k => wx.removeStorageSync(k))
  wx.setStorageSync('last_today_date', formatDate())
}

/**
 * 登录绑定账号时校验归属：
 * - 若本地数据属于其他已登录账号，先清库避免串号；
 * - 若本地为游客数据（无 owner），保留并在同步时合并上传。
 */
function bindAccountOwnership(newUserId) {
  const prevOwner = wx.getStorageSync('data_owner_user_id')
  const nextIdStr = String(newUserId || '')
  if (prevOwner && String(prevOwner) !== nextIdStr) {
    clearUserScopedCache()
  }
  if (nextIdStr) {
    wx.setStorageSync('data_owner_user_id', nextIdStr)
  }
}

function getLevelConfig(minutes, signDays) {
  let currentLevel = LEVEL_LIST[0]
  let nextLevel = null

  for (let i = LEVEL_LIST.length - 1; i >= 0; i--) {
    if (minutes >= LEVEL_LIST[i].needMinutes && signDays >= LEVEL_LIST[i].needSignDays) {
      currentLevel = LEVEL_LIST[i]
      nextLevel = LEVEL_LIST[i + 1] || null
      break
    }
  }

  let minutesRemaining = 0
  let signDaysRemaining = 0
  let minutesStatus = '已满足'
  let signStatus = '已满足'
  let nextLevelTitle = '已满级'
  let progress = 100

  if (nextLevel) {
    nextLevelTitle = nextLevel.title
    if (minutes < nextLevel.needMinutes) {
      minutesRemaining = nextLevel.needMinutes - minutes
      minutesStatus = `还需 ${minutesRemaining} 分钟`
    }
    if (signDays < nextLevel.needSignDays) {
      signDaysRemaining = nextLevel.needSignDays - signDays
      signStatus = `还需 ${signDaysRemaining} 天`
    }

    const minutesNeeded = nextLevel.needMinutes - currentLevel.needMinutes
    const signNeeded = nextLevel.needSignDays - currentLevel.needSignDays
    const minutesProgress = minutesNeeded > 0
      ? Math.min(1, Math.max(0, (minutes - currentLevel.needMinutes) / minutesNeeded))
      : 1
    const signProgress = signNeeded > 0
      ? Math.min(1, Math.max(0, (signDays - currentLevel.needSignDays) / signNeeded))
      : 1

    progress = Math.min(100, Math.max(0, Math.min(minutesProgress, signProgress) * 100))
  }

  return {
    current: currentLevel,
    next: nextLevel,
    progress: Math.floor(progress),
    minutesRemaining,
    signDaysRemaining,
    minutesStatus,
    signStatus,
    nextLevelTitle
  }
}

function readNormalizedSignData() {
  const raw = wx.getStorageSync('sign_data') || {}
  const fallbackTotal = Number(wx.getStorageSync('total_sign_days') || 0)
  const fallbackContinuous = Number(wx.getStorageSync('continuous_sign_days') || 0)
  const totalDays = Math.max(0, Number(raw.totalDays !== undefined ? raw.totalDays : fallbackTotal) || 0)
  const continuousDays = Math.max(0, Number(raw.continuousDays !== undefined ? raw.continuousDays : fallbackContinuous) || 0)
  const lastSignDate = normalizeDateStr(raw.lastSignDate || '')

  if (raw.lastSignDate && raw.lastSignDate !== lastSignDate) {
    wx.setStorageSync('sign_data', { totalDays, continuousDays, lastSignDate })
  }

  return { totalDays, continuousDays, lastSignDate }
}

function saveSignData(totalDays, continuousDays, lastSignDate) {
  const normalizedDate = normalizeDateStr(lastSignDate)
  const cleanTotal = Math.max(0, Number(totalDays) || 0)
  const cleanContinuous = Math.max(0, Number(continuousDays) || 0)
  wx.setStorageSync('total_sign_days', cleanTotal)
  wx.setStorageSync('continuous_sign_days', cleanContinuous)
  wx.setStorageSync('sign_data', {
    totalDays: cleanTotal,
    continuousDays: cleanContinuous,
    lastSignDate: normalizedDate
  })
}

function getLocalSnapshot() {
  resetTodayIfNeeded()
  const today = formatDate()
  const token = wx.getStorageSync('user_token') || ''
  const userId = wx.getStorageSync('user_id') || null
  const isLogin = Boolean(token && userId)
  const userInfo = wx.getStorageSync('user_info') || {}

  const totalSeconds = Math.max(0, Number(wx.getStorageSync('total_seconds') || 0))
  const todaySeconds = Math.max(0, Number(wx.getStorageSync('today_seconds') || 0))
  const totalMinutes = Math.floor(totalSeconds / 60)
  const todayMinutes = Math.floor(todaySeconds / 60)

  const signData = readNormalizedSignData()
  const hasSignedToday = signData.lastSignDate === today
  const levelInfo = getLevelConfig(totalMinutes, signData.totalDays)
  const lastSyncTime = wx.getStorageSync('last_sync_time') || ''
  const lastSyncError = wx.getStorageSync('last_sync_error') || ''
  const pendingQueue = wx.getStorageSync('online_sync_queue') || []

  return {
    isLogin,
    userId,
    userInfo,
    totalSeconds,
    todaySeconds,
    totalMinutes,
    todayMinutes,
    totalSignDays: signData.totalDays,
    continuousDays: signData.continuousDays,
    lastSignDate: signData.lastSignDate,
    hasSignedToday,
    levelInfo,
    lastSyncTime,
    lastSyncError,
    pendingSyncCount: pendingQueue.length
  }
}

function enqueueOnlineIncrement(seconds, date = formatDate()) {
  const inc = Math.floor(Number(seconds) || 0)
  if (inc <= 0) return
  const queue = wx.getStorageSync('online_sync_queue') || []
  const last = queue[queue.length - 1]
  if (last && last.date === date && last.batch_id !== inFlightBatchId) {
    last.increment_seconds = Number(last.increment_seconds || 0) + inc
  } else {
    queue.push({
      batch_id: `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      date,
      increment_seconds: inc
    })
  }
  wx.setStorageSync('online_sync_queue', queue)
}

function requestJson({ url, method = 'GET', data = {}, header = {} }) {
  return new Promise((resolve, reject) => {
    wx.request({
      url,
      method,
      data,
      timeout: 10000,
      header: Object.assign({ 'Content-Type': 'application/json' }, header),
      success: (res) => resolve(res),
      fail: (err) => reject(err)
    })
  })
}

function flushOnlineQueue(apiUrl = API_URL) {
  const userId = wx.getStorageSync('user_id')
  const queue = wx.getStorageSync('online_sync_queue') || []
  if (!userId || !queue.length) return Promise.resolve({ synced: 0, error: '' })
  if (activeFlushPromise) return activeFlushPromise

  activeFlushPromise = (async () => {
    let synced = 0
    let error = ''
    while (true) {
      const currentUserId = wx.getStorageSync('user_id')
      const currentQueue = wx.getStorageSync('online_sync_queue') || []
      if (!currentUserId || !currentQueue.length) break

      const item = currentQueue[0]
      inFlightBatchId = item.batch_id
      try {
        const signData = readNormalizedSignData()
        const knownServerTotal = Number(wx.getStorageSync('server_total_seconds') || 0)
        const safeTotalSeconds = Math.max(Number(wx.getStorageSync('total_seconds') || 0), knownServerTotal)
        const res = await requestJson({
          url: `${apiUrl}/sync.php`,
          method: 'POST',
          data: {
            mode: 'increment',
            user_id: Number(currentUserId),
            batch_id: item.batch_id,
            date: item.date,
            increment_seconds: Number(item.increment_seconds || 0),
            total_seconds: safeTotalSeconds,
            today_seconds: Number(wx.getStorageSync('today_seconds') || 0),
            sign_days: signData.totalDays
          }
        })
        if (res.data && res.data.code === 0) {
          const latest = wx.getStorageSync('online_sync_queue') || []
          wx.setStorageSync('online_sync_queue', latest.filter(b => b.batch_id !== item.batch_id))
          wx.removeStorageSync('last_sync_error')
          synced++
          inFlightBatchId = ''
        } else {
          error = (res.data && res.data.msg) || `sync.php 返回异常(${res.statusCode})`
          wx.setStorageSync('last_sync_error', error)
          inFlightBatchId = ''
          break
        }
      } catch (e) {
        error = (e && e.errMsg) || '网络请求失败'
        wx.setStorageSync('last_sync_error', error)
        inFlightBatchId = ''
        break
      }
    }
    return { synced, error }
  })().finally(() => {
    inFlightBatchId = ''
    activeFlushPromise = null
  })

  return activeFlushPromise
}

function applyServerData(data = {}) {
  resetTodayIfNeeded()
  const today = formatDate()
  const serverTotal = Math.max(0, Number(data.total_seconds || 0))
  const serverToday = Math.max(0, Number(data.today_seconds || 0))
  const localTotal = Math.max(0, Number(wx.getStorageSync('total_seconds') || 0))
  const localToday = Math.max(0, Number(wx.getStorageSync('today_seconds') || 0))

  wx.setStorageSync('server_total_seconds', serverTotal)
  const mergedTotal = Math.max(localTotal, serverTotal)
  const mergedToday = Math.max(localToday, serverToday)
  wx.setStorageSync('total_seconds', mergedTotal)
  wx.setStorageSync('today_seconds', mergedToday)

  const localSign = readNormalizedSignData()
  const serverSignDate = normalizeDateStr(data.last_sign_date || '')
  let totalSignDays = Math.max(0, Number(data.total_sign_days || 0))
  let continuousDays = Math.max(0, Number(data.continuous_sign_days || 0))
  let finalSignDate = serverSignDate

  if (serverSignDate === today) {
    wx.removeStorageSync('pending_local_sign_date')
  } else if (wx.getStorageSync('pending_local_sign_date') === today && localSign.lastSignDate === today) {
    finalSignDate = today
    totalSignDays = Math.max(totalSignDays, localSign.totalDays)
    continuousDays = Math.max(continuousDays, localSign.continuousDays)
  }

  saveSignData(totalSignDays, continuousDays, finalSignDate)
  wx.setStorageSync('last_sync_time', formatDateTime())
  wx.removeStorageSync('last_sync_error')

  return {
    serverTotal,
    localTotal,
    serverToday,
    localToday,
    serverSignDate,
    snapshot: getLocalSnapshot()
  }
}

function localSign(markPending = true) {
  const today = formatDate()
  const signData = readNormalizedSignData()

  if (signData.lastSignDate === today) {
    return {
      ok: false,
      alreadySigned: true,
      mode: 'local',
      msg: '今天已经打卡啦',
      snapshot: getLocalSnapshot()
    }
  }

  const yesterday = getYesterdayStr()
  const nextContinuous = signData.lastSignDate === yesterday ? signData.continuousDays + 1 : 1
  const nextTotal = signData.totalDays + 1

  saveSignData(nextTotal, nextContinuous, today)
  if (markPending) {
    wx.setStorageSync('pending_local_sign_date', today)
  }

  return {
    ok: true,
    alreadySigned: false,
    mode: 'local',
    msg: '签到成功（本地已记录，登录后可同步）',
    snapshot: getLocalSnapshot()
  }
}

async function syncWithCloud({ apiUrl = API_URL, pushMissingDelta = false } = {}) {
  const app = typeof getApp === 'function' ? getApp() : null
  if (app && typeof app.settleOnlineTime === 'function') {
    app.settleOnlineTime(false)
  }

  const userId = wx.getStorageSync('user_id')
  if (!userId) {
    return { ok: false, reason: 'not_login', snapshot: getLocalSnapshot() }
  }

  bindAccountOwnership(userId)

  const flushInit = await flushOnlineQueue(apiUrl)
  const today = formatDate()

  let res
  try {
    res = await requestJson({
      url: `${apiUrl}/getData.php`,
      method: 'GET',
      data: { user_id: userId }
    })
  } catch (err) {
    const msg = (err && err.errMsg) || '网络异常，无法连接同步服务'
    wx.setStorageSync('last_sync_error', msg)
    return { ok: false, reason: 'network_error', msg, snapshot: getLocalSnapshot() }
  }

  if (!res.data || res.data.code !== 0 || !res.data.data) {
    const msg = (res.data && res.data.msg) || '拉取云端数据失败'
    wx.setStorageSync('last_sync_error', msg)
    return { ok: false, reason: 'server_error', msg, snapshot: getLocalSnapshot() }
  }

  let serverData = res.data.data
  let needRefetch = false

  const pendingSignDate = normalizeDateStr(wx.getStorageSync('pending_local_sign_date') || '')
  const serverSignDate = normalizeDateStr(serverData.last_sign_date || '')
  if (pendingSignDate === today && serverSignDate !== today) {
    try {
      const signRes = await requestJson({
        url: `${apiUrl}/sign.php`,
        method: 'POST',
        data: { user_id: Number(userId) }
      })
      if (signRes.data && (signRes.data.code === 0 || /已签到|已打卡/.test(signRes.data.msg || ''))) {
        wx.removeStorageSync('pending_local_sign_date')
        needRefetch = true
      }
    } catch (e) {
      // keep pending_local_sign_date for next retry
    }
  }

  const localTotal = Math.max(0, Number(wx.getStorageSync('total_seconds') || 0))
  const serverTotal = Math.max(0, Number(serverData.total_seconds || 0))
  const remainingQueue = wx.getStorageSync('online_sync_queue') || []
  if (pushMissingDelta && localTotal > serverTotal && remainingQueue.length === 0) {
    const delta = localTotal - serverTotal
    enqueueOnlineIncrement(delta, today)
    const flushRes = await flushOnlineQueue(apiUrl)
    if (flushRes.synced > 0) needRefetch = true
  }

  if (needRefetch) {
    try {
      const latestRes = await requestJson({
        url: `${apiUrl}/getData.php`,
        method: 'GET',
        data: { user_id: userId }
      })
      if (latestRes.data && latestRes.data.code === 0 && latestRes.data.data) {
        serverData = latestRes.data.data
      }
    } catch (e) {
      // ignore refetch error
    }
  }

  const applied = applyServerData(serverData)
  if (flushInit.error) {
    wx.setStorageSync('last_sync_error', flushInit.error)
  }
  return { ok: !flushInit.error, msg: flushInit.error || '', snapshot: getLocalSnapshot() }
}

async function performSign(apiUrl = API_URL) {
  const today = formatDate()
  const userId = wx.getStorageSync('user_id')
  const pendingSignDate = normalizeDateStr(wx.getStorageSync('pending_local_sign_date') || '')
  const current = getLocalSnapshot()

  if (!userId) {
    return localSign(true)
  }

  if (current.hasSignedToday && pendingSignDate !== today) {
    return {
      ok: false,
      alreadySigned: true,
      mode: 'cloud',
      msg: '今天已经打卡啦',
      snapshot: current
    }
  }

  try {
    const res = await requestJson({
      url: `${apiUrl}/sign.php`,
      method: 'POST',
      data: { user_id: Number(userId) }
    })

    if (res.data && res.data.code === 0) {
      wx.removeStorageSync('pending_local_sign_date')
      const payload = res.data.data
      if (payload && payload.total_sign_days !== undefined) {
        const applied = applyServerData(Object.assign({}, payload, {
          last_sign_date: payload.last_sign_date || today
        }))
        return {
          ok: true,
          alreadySigned: false,
          mode: 'cloud',
          msg: '签到成功',
          snapshot: applied.snapshot
        }
      }
      const synced = await syncWithCloud({ apiUrl })
      if (!synced.snapshot.hasSignedToday) {
        const s = readNormalizedSignData()
        saveSignData(Math.max(1, s.totalDays), Math.max(1, s.continuousDays), today)
      }
      return {
        ok: true,
        alreadySigned: false,
        mode: 'cloud',
        msg: '签到成功',
        snapshot: getLocalSnapshot()
      }
    }

    const msg = (res.data && res.data.msg) || '签到失败'
    if (/已签到|已打卡|重复|already/i.test(msg)) {
      wx.removeStorageSync('pending_local_sign_date')
      await syncWithCloud({ apiUrl })
      if (!getLocalSnapshot().hasSignedToday) {
        const s = readNormalizedSignData()
        saveSignData(Math.max(1, s.totalDays), Math.max(1, s.continuousDays), today)
      }
      return {
        ok: false,
        alreadySigned: true,
        mode: 'cloud',
        msg: '今天已经打卡啦',
        snapshot: getLocalSnapshot()
      }
    }

    return {
      ok: false,
      alreadySigned: false,
      mode: 'cloud',
      msg,
      snapshot: getLocalSnapshot()
    }
  } catch (err) {
    const fallback = localSign(true)
    return Object.assign({}, fallback, {
      mode: 'local_fallback',
      msg: fallback.alreadySigned ? '今天已经打卡啦' : '网络波动，已本地打卡，联网后自动同步'
    })
  }
}

module.exports = {
  API_URL,
  LEVEL_LIST,
  formatDate,
  formatDateTime,
  normalizeDateStr,
  resetTodayIfNeeded,
  clearUserScopedCache,
  bindAccountOwnership,
  getLevelConfig,
  getLocalSnapshot,
  enqueueOnlineIncrement,
  flushOnlineQueue,
  syncWithCloud,
  performSign
}
