const imgTool = require('../../utils/image-tool')
const secCheck = require('../../utils/sec-check')
const toolShare = require('../../utils/tool-share')

// 以帽檐中心为旋转轴，切换左右垂坠款时保持贴合。
const HATS = [
  { id: 'hat_classic', name: '冬青红绒', offset: 23 },
  { id: 'hat_pink', name: '蜜桃丝绒', offset: -19 },
  { id: 'hat_green', name: '松绿针织', offset: 24 },
  { id: 'hat_gold', name: '鎏金酒红', offset: -22 }
].map(hat => ({ ...hat, src: '/pkg-image/christmas-avatar/' + hat.id + '.png' }))

const decorPath = id => '/pkg-image/christmas-avatar/xmas_' + id + '.png'
const STICKER_TYPES = [
  { id: 'antler', name: '麋鹿发箍', size: 284 },
  { id: 'bow', name: '丝绒蝴蝶结', size: 164 },
  { id: 'bell', name: '冬青金铃', size: 172 },
  { id: 'snow', name: '水晶雪花', size: 138 },
  { id: 'tree', name: '星光圣诞树', size: 182 },
  { id: 'gift', name: '松绿礼盒', size: 160 }
].map(item => ({ ...item, src: decorPath(item.id) }))

const FRAME_OPTIONS = [
  { id: 'none', name: '无边框' },
  { id: 'candy', name: '糖果红框', roundId: 'round_candy' },
  { id: 'snow_ribbon', name: '飘雪祝福', roundId: 'round_snow_ribbon' },
  { id: 'wreath', name: '松枝花环' },
  { id: 'badge2026', name: '圣诞角饰' }
].map(item => ({
  ...item,
  src: item.id === 'none' ? '' : decorPath(item.id),
  roundSrc: item.roundId ? decorPath(item.roundId) : ''
}))

const ASSETS = {}
for (const item of [...HATS, ...STICKER_TYPES, ...FRAME_OPTIONS]) {
  if (item.src) ASSETS[item.id] = item.src
  if (item.roundId) ASSETS[item.roundId] = item.roundSrc
}

let nextStickerId = 1
const SIZE = 900
const CENTER = 300
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))

function defaultHat(type = 'hat_classic') {
  return { id: nextStickerId++, type, x: CENTER, y: 150, scale: 1, rotate: -9, flip: false }
}

// 矩形原图保留画面外的区域，平移时优先显示原图内容。
function photoRect(img, zoom, x, y) {
  const factor = 6 * zoom / Math.min(img.width, img.height)
  const w = img.width * factor
  const h = img.height * factor
  const dx = clamp(x, 60 - w / 2, w / 2 - 60)
  const dy = clamp(y, 60 - h / 2, h / 2 - 60)
  return { x: dx, y: dy, left: CENTER + dx - w / 2, top: CENTER + dy - h / 2, w, h }
}

function stickerBounds(type) {
  const hat = HATS.find(item => item.id === type)
  if (hat) return [hat.offset - 144, -96, 288, 192]
  const { size } = STICKER_TYPES.find(item => item.id === type)
  return [-size / 2, -size / 2, size, size]
}

Page(Object.assign({
  data: {
    hats: HATS,
    selectedType: HATS[0].id,
    stickerTypes: STICKER_TYPES,
    stickerSources: ASSETS,
    frameOptions: FRAME_OPTIONS,
    frameId: 'none',
    roundAvatar: false,
    snowOverlay: true,
    hasAvatar: false,
    movingPhoto: false,
    photoZoom: 100,
    stickers: [], // [{ id, type, x, y, scale, rotate, flip }]
    activeId: 0,
    activeScale: 100,
    activeRotate: 0,
    exporting: false
  },

  canvas: null,
  ctx: null,
  canvasRect: null,
  avatarImg: null,
  draggingId: 0,
  dragOffsetX: 0,
  dragOffsetY: 0,

  onReady() {
    this.initCanvas()
  },

  initCanvas() {
    const query = wx.createSelectorQuery().in(this)
    query.select('#avatarCanvas')
      .fields({ node: true, size: true, rect: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          setTimeout(() => this.initCanvas(), 100)
          return
        }
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        canvas.width = SIZE
        canvas.height = SIZE
        ctx.scale(SIZE / 600, SIZE / 600)
        this.canvas = canvas
        this.ctx = ctx
        this.images = {}
        this.loadingAssets = new Set()
        HATS.forEach(hat => this.loadAsset(hat.id))
        this.canvasRect = { left: res[0].left, top: res[0].top, width: res[0].width, height: res[0].height }

        // 默认放一顶经典圣诞帽在头顶，进去就能直接体验
        const initHat = defaultHat()
        this.setData({
          stickers: [initHat],
          activeId: initHat.id,
          activeScale: 100,
          activeRotate: -9
        }, () => this.render(true))
      })
  },

  frameAssetId() {
    const frame = FRAME_OPTIONS.find(f => f.id === this.data.frameId)
    return this.data.roundAvatar && frame.roundId ? frame.roundId : frame.id
  },

  loadAsset(id) {
    if (!this.canvas || !ASSETS[id] || this.images[id] || this.loadingAssets.has(id)) return
    this.loadingAssets.add(id)
    const inUse = () => this.frameAssetId() === id || this.data.stickers.some(s => s.type === id)
    const img = this.canvas.createImage()
    img.onload = () => {
      this.images[id] = img
      this.loadingAssets.delete(id)
      if (inUse()) this.render()
    }
    img.onerror = () => {
      this.loadingAssets.delete(id)
      if (inUse()) wx.showToast({ title: '素材加载失败，预览时重试', icon: 'none' })
    }
    img.src = ASSETS[id]
  },

  showStickerPreview() {
    this.render()
    const query = wx.createSelectorQuery().in(this)
    query.select('#avatarCanvas').boundingClientRect()
    query.exec(res => {
      if (res && res[0] && res[0].top < 0) {
        wx.pageScrollTo({ selector: '.canvas-wrap', duration: 200 })
      }
    })
  },

  chooseHat(e) {
    if (!this.canvas) return
    this.finishPhotoEdit()
    const type = e.currentTarget.dataset.type
    const active = this.data.stickers.find(s => s.id === this.data.activeId)
    const target = active && active.type.startsWith('hat_') ? active :
      this.data.stickers.slice().reverse().find(s => s.type.startsWith('hat_'))
    if (!target) return this.addSticker(e)
    this.loadAsset(type)
    this.setData({
      stickers: this.data.stickers.map(s => s === target ? { ...s, type } : s),
      selectedType: type,
      activeId: target.id,
      activeScale: Math.round(target.scale * 100),
      activeRotate: target.rotate
    }, () => this.showStickerPreview())
  },

  // 1. 相册选图
  chooseAlbum() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const path = res.tempFiles && res.tempFiles[0] && res.tempFiles[0].tempFilePath
        if (!path) return
        const pass = await secCheck.checkImage(path)
        if (!pass) return
        this.loadAvatarImage(path)
      }
    })
  },

  // 2. 一键用微信头像
  async onChooseWxAvatar(e) {
    const url = e.detail && e.detail.avatarUrl
    if (!url) {
      this.chooseAlbum()
      return
    }
    const pass = await secCheck.checkImage(url)
    if (!pass) return
    this.loadAvatarImage(url)
  },

  loadAvatarImage(path) {
    if (!this.canvas) return
    const img = this.canvas.createImage()
    let triedB64 = false
    const fallbackB64 = () => {
      if (triedB64) return
      triedB64 = true
      wx.getFileSystemManager().readFile({
        filePath: path,
        encoding: 'base64',
        success: (r) => { img.src = `data:image/jpeg;base64,${r.data}` }
      })
    }
    img.onload = () => {
      this.avatarImg = img
      this.photo = photoRect(img, 100, 0, 0)
      this.setData({ hasAvatar: true, photoZoom: 100, movingPhoto: false }, () => this.render(true))
      wx.showToast({ title: '✓ 头像已加载', icon: 'none', duration: 900 })
    }
    img.onerror = fallbackB64
    img.src = path
  },

  // 添加贴纸（支持多贴纸叠加）
  addSticker(e) {
    if (!this.canvas) return
    this.finishPhotoEdit()
    const requested = e.currentTarget.dataset.type
    const type = requested === 'newHat'
      ? (this.data.selectedType.startsWith('hat_') ? this.data.selectedType : 'hat_classic')
      : requested
    const hat = HATS.find(h => h.id === type)
    this.loadAsset(type)
    const onHead = hat || type === 'antler'
    const count = this.data.stickers.filter(s => s.type.startsWith('hat_')).length
    const sticker = {
      id: nextStickerId++,
      type,
      x: hat && count ? (count % 2 ? 165 : 435) : onHead ? 300 : 180 + Math.round(Math.random() * 240),
      y: hat && count ? 250 : onHead ? 150 : 180 + Math.round(Math.random() * 260),
      scale: hat && count ? 0.8 : onHead ? 1 : 0.78,
      rotate: onHead ? -9 : 0,
      flip: false
    }
    const stickers = [...this.data.stickers, sticker]
    this.setData({
      stickers,
      selectedType: type,
      activeId: sticker.id,
      activeScale: Math.round(sticker.scale * 100),
      activeRotate: sticker.rotate
    }, () => this.showStickerPreview())
    wx.vibrateShort({ type: 'light' })
  },

  updateActiveSticker(patch) {
    const { stickers, activeId } = this.data
    if (!activeId) return
    const next = stickers.map(s => (s.id === activeId ? Object.assign({}, s, patch) : s))
    this.setData({ stickers: next }, () => this.render(true))
  },

  onScaleChange(e) {
    const val = Number(e.detail.value)
    this.setData({ activeScale: val })
    this.updateActiveSticker({ scale: val / 100 })
  },

  onRotateChange(e) {
    const val = Number(e.detail.value)
    this.setData({ activeRotate: val })
    this.updateActiveSticker({ rotate: val })
  },

  flipActive() {
    const cur = this.data.stickers.find(s => s.id === this.data.activeId)
    if (!cur) return
    this.updateActiveSticker({ flip: !cur.flip })
  },

  deleteActive() {
    const { stickers, activeId, movingPhoto } = this.data
    if (!activeId || movingPhoto) {
      this.finishPhotoEdit()
      this.showStickerPreview()
      wx.showToast({ title: '请先点选头像上要删除的贴纸', icon: 'none' })
      return
    }
    const next = stickers.filter(s => s.id !== activeId)
    const last = next[next.length - 1]
    this.setData({
      stickers: next,
      selectedType: last ? last.type : '',
      activeId: last ? last.id : 0,
      activeScale: last ? Math.round(last.scale * 100) : 100,
      activeRotate: last ? last.rotate : 0
    }, () => this.render(true))
  },

  clearStickers() {
    const count = this.data.stickers.length
    if (!count) return
    wx.showModal({
      title: '清空全部贴纸？',
      content: `将移除画布上的 ${count} 张贴纸，保留照片和相框。`,
      confirmText: '全部清空',
      confirmColor: '#B52836',
      success: ({ confirm }) => {
        if (!confirm) return
        this.setData({ stickers: [], activeId: 0, selectedType: '', activeScale: 100, activeRotate: 0 }, () => this.render())
      }
    })
  },

  setFrame(e) {
    this.setData({ frameId: e.currentTarget.dataset.id }, () => {
      this.loadAsset(this.frameAssetId())
      this.showStickerPreview()
    })
  },

  toggleRound(e) {
    this.setData({ roundAvatar: e.detail.value }, () => {
      this.loadAsset(this.frameAssetId())
      this.render()
    })
  },

  toggleSnow(e) {
    this.setData({ snowOverlay: e.detail.value }, () => this.render(true))
  },

  // 只移动当前帽子，保留其他人物的帽子和挂件。
  fitHat(e) {
    if (!this.avatarImg) return
    const reset = e.currentTarget.dataset.side === 'reset'
    const side = reset ? 0 : Number(e.currentTarget.dataset.side)
    const { stickers, activeId } = this.data
    const hats = stickers.filter(s => s.type.startsWith('hat_'))
    const target = hats.find(s => s.id === activeId) || hats[hats.length - 1]
    this.photoGesture = null
    this.draggingId = 0
    this.photo = photoRect(this.avatarImg, 100, 0, reset ? 0 : 96)
    if (reset && !target) {
      this.setData({ photoZoom: 100, movingPhoto: false }, () => this.render())
      return
    }
    const hat = target ? { ...target } : defaultHat()
    const style = HATS.find(item => item.id === hat.type)
    this.loadAsset(style.id)
    Object.assign(hat, {
      x: CENTER + side * 110,
      y: 150,
      scale: 1,
      rotate: side ? side * 14 : -9,
      flip: side * style.offset > 0
    })
    this.setData({
      photoZoom: 100, movingPhoto: false,
      stickers: target ? stickers.map(s => s.id === hat.id ? hat : s) : [...stickers, hat],
      activeId: hat.id, selectedType: hat.type, activeScale: 100, activeRotate: hat.rotate
    }, () => this.showStickerPreview())
  },

  finishPhotoEdit() {
    this.photoGesture = null
    if (this.data.movingPhoto) this.setData({ movingPhoto: false })
  },

  togglePhotoEdit() {
    this.draggingId = 0
    this.photoGesture = null
    if (!this.data.movingPhoto) {
      const query = wx.createSelectorQuery().in(this)
      query.select('#avatarCanvas').boundingClientRect()
      query.exec(res => {
        if (res && res[0]) this.canvasRect = res[0]
      })
    }
    this.setData({ movingPhoto: !this.data.movingPhoto }, () => this.render())
  },

  zoomPhoto(e) {
    const photoZoom = Number(e.detail.value)
    this.photo = photoRect(this.avatarImg, photoZoom, this.photo.x, this.photo.y)
    this.setData({ photoZoom })
    this.render()
  },

  photoTouch(touches) {
    const [a, b = a] = touches
    const [ax, ay] = this.toCanvasCoord(a)
    const [bx, by] = this.toCanvasCoord(b)
    return { x: (ax + bx) / 2, y: (ay + by) / 2, distance: Math.hypot(ax - bx, ay - by) }
  },

  startPhotoGesture(touches) {
    this.photoGesture = { photo: this.photo, zoom: this.data.photoZoom, ...this.photoTouch(touches) }
  },

  movePhoto(touches) {
    const start = this.photoGesture
    if (!start || !!start.distance !== (touches.length > 1)) return this.startPhotoGesture(touches)
    const touch = this.photoTouch(touches)
    const ratio = start.distance ? touch.distance / start.distance : 1
    const photoZoom = clamp(Math.round(start.zoom * ratio), 60, 200)
    // 双指中点对应的图像内容随手指移动。
    const scale = photoZoom / start.zoom
    const x = touch.x - CENTER - (start.x - CENTER - start.photo.x) * scale
    const y = touch.y - CENTER - (start.y - CENTER - start.photo.y) * scale
    this.photo = photoRect(this.avatarImg, photoZoom, x, y)
    if (photoZoom !== this.data.photoZoom) this.setData({ photoZoom })
    this.render()
  },

  // 画布触摸拖动贴纸
  toCanvasCoord(touch) {
    const r = this.canvasRect
    if (!r || !r.width) return [300, 300]
    return [
      ((typeof touch.x === 'number' ? touch.x : touch.clientX - r.left) * 600) / r.width,
      ((typeof touch.y === 'number' ? touch.y : touch.clientY - r.top) * 600) / r.height
    ]
  },

  onTouchStart(e) {
    const touch = e.touches && e.touches[0]
    if (!touch) return
    if (this.data.movingPhoto) return this.startPhotoGesture(e.touches)
    const query = wx.createSelectorQuery().in(this)
    query.select('#avatarCanvas').boundingClientRect()
    query.exec((res) => {
      if (this.data.movingPhoto) return
      if (res && res[0]) this.canvasRect = res[0]
      const [x, y] = this.toCanvasCoord(touch)
      const list = this.data.stickers
      let hit = null
      for (let i = list.length - 1; i >= 0; i--) {
        const s = list[i]
        const angle = s.rotate * Math.PI / 180
        const dx = (x - s.x) / s.scale
        const dy = (y - s.y) / s.scale
        const u = (dx * Math.cos(angle) + dy * Math.sin(angle)) * (s.flip ? -1 : 1)
        const v = dy * Math.cos(angle) - dx * Math.sin(angle)
        const [left, top, width, height] = stickerBounds(s.type)
        if (u >= left && u <= left + width && v >= top && v <= top + height) {
          hit = s
          break
        }
      }
      if (hit) {
        this.draggingId = hit.id
        this.dragOffsetX = x - hit.x
        this.dragOffsetY = y - hit.y
        // 选中并置顶到最前层
        const reordered = [...list.filter(s => s.id !== hit.id), hit]
        this.setData({
          stickers: reordered,
          selectedType: hit.type,
          activeId: hit.id,
          activeScale: Math.round(hit.scale * 100),
          activeRotate: hit.rotate
        }, () => this.render(true))
      } else {
        this.draggingId = 0
        this.setData({ activeId: 0, selectedType: '' }, () => this.render(true))
      }
    })
  },

  onTouchMove(e) {
    const touch = e.touches && e.touches[0]
    if (touch && this.data.movingPhoto) return this.movePhoto(e.touches)
    if (!touch || !this.draggingId) return
    const [x, y] = this.toCanvasCoord(touch)
    const nx = Math.max(20, Math.min(580, x - this.dragOffsetX))
    const ny = Math.max(20, Math.min(580, y - this.dragOffsetY))
    const next = this.data.stickers.map(s => (s.id === this.draggingId ? Object.assign({}, s, { x: nx, y: ny }) : s))
    this.data.stickers = next
    this.render(true)
  },

  onTouchEnd(e) {
    if (this.data.movingPhoto) {
      this.photoGesture = null
      if (e && e.touches && e.touches.length) this.startPhotoGesture(e.touches)
      return
    }
    if (this.draggingId) {
      this.draggingId = 0
      this.setData({ stickers: this.data.stickers })
    }
  },

  drawSelection(ctx, bounds, scale) {
    const [x, y, width, height] = bounds
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3 / scale
    ctx.lineCap = 'round'
    ctx.shadowColor = 'rgba(32, 14, 8, .65)'
    ctx.shadowBlur = 5
    ctx.beginPath()
    for (const dx of [1, -1]) {
      for (const dy of [1, -1]) {
        const left = dx > 0 ? x : x + width
        const top = dy > 0 ? y : y + height
        ctx.moveTo(left, top + dy * 15)
        ctx.quadraticCurveTo(left, top, left + dx * 7, top)
        ctx.lineTo(left + dx * 15, top)
      }
    }
    ctx.stroke()
  },

  drawStickerItem(ctx, s, showSelection) {
    const img = this.images[s.type]
    if (!img) return
    const bounds = stickerBounds(s.type)
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(s.rotate * Math.PI / 180)
    ctx.scale(s.flip ? -s.scale : s.scale, s.scale)
    ctx.save()
    ctx.shadowColor = 'rgba(38, 12, 7, 0.24)'
    ctx.shadowBlur = 9 * s.scale
    ctx.shadowOffsetY = 6 * s.scale
    ctx.drawImage(img, ...bounds)
    ctx.restore()
    if (showSelection && s.id === this.data.activeId) this.drawSelection(ctx, bounds, s.scale)
    ctx.restore()
  },

  drawFrameOverlay(ctx) {
    const id = this.frameAssetId()
    const img = this.images[id]
    if (!img) return
    const round = this.data.roundAvatar
    if (id === 'badge2026') {
      const edge = round ? 515 : 600
      ctx.drawImage(img, edge - 228, edge - 228, 228, 228)
    } else if (id === 'round_candy' || id === 'round_snow_ribbon') {
      // 圆环外的冬青与雪花也要留在裁切半径内。
      const inset = id === 'round_candy' ? 47 : 42
      ctx.drawImage(img, inset, inset, 600 - 2 * inset, 600 - 2 * inset)
    } else if (id === 'wreath') {
      ctx.drawImage(img, -4, 2, 600, 588)
    } else {
      ctx.drawImage(img, 0, 0, 600, 600)
    }
  },

  drawPhoto(ctx) {
    const img = this.avatarImg
    const { left, top, w, h } = this.photo
    const right = left + w
    const bottom = top + h
    // 用原图边缘补齐露出的区域，四角单独取样，避免拉伸人物或镜像出第二张脸。
    const xs = [[0, img.width, left, w]]
    const ys = [[0, img.height, top, h]]
    if (left > 0) xs.push([0, 1, 0, left + 1])
    if (right < 600) xs.push([img.width - 1, 1, right - 1, 601 - right])
    if (top > 0) ys.push([0, 1, 0, top + 1])
    if (bottom < 600) ys.push([img.height - 1, 1, bottom - 1, 601 - bottom])
    for (let i = xs.length - 1; i >= 0; i--) {
      const [sx, sw, dx, dw] = xs[i]
      for (let j = ys.length - 1; j >= 0; j--) {
        const [sy, sh, dy, dh] = ys[j]
        ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
      }
    }
    if (top > 0) {
      const shade = ctx.createLinearGradient(0, 0, 0, top + 18)
      shade.addColorStop(0, 'rgba(19, 31, 42, 0.38)')
      shade.addColorStop(1, 'rgba(19, 31, 42, 0)')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, 600, top + 18)
    }
  },

  render(showSelection = true) {
    if (this.data.exporting && showSelection) return
    const ctx = this.ctx
    if (!ctx) return
    const W = 600
    ctx.clearRect(0, 0, W, W)

    ctx.save()
    if (this.data.roundAvatar) {
      ctx.beginPath()
      ctx.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2)
      ctx.clip()
    }

    // 1. 头像底图或暖色默认示例
    if (this.avatarImg) {
      this.drawPhoto(ctx)
    } else {
      const bg = ctx.createLinearGradient(0, 0, W, W)
      bg.addColorStop(0, '#235c55')
      bg.addColorStop(1, '#0e2e31')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, W)
      ctx.font = '258px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('😊', W / 2, W / 2 + 18)
    }

    // 柔光与星芒固定在边缘，预览和导出位置一致。
    if (this.data.snowOverlay) {
      const spots = [[68, 72, 6], [530, 88, 8], [105, 490, 5], [512, 460, 7], [460, 150, 4], [140, 160, 5], [80, 310, 4], [540, 290, 6], [44, 244, 3], [178, 530, 3], [410, 550, 5], [496, 205, 3]]
      ctx.save()
      ctx.shadowColor = '#fff3d2'
      ctx.shadowBlur = 12
      ctx.fillStyle = 'rgba(255,255,255,0.74)'
      spots.forEach(([sx, sy, sr]) => {
        ctx.beginPath()
        ctx.arc(sx, sy, sr, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.fillStyle = '#fff4d1'
      for (const [x, y, r] of [[104, 124, 13], [488, 87, 9], [536, 392, 15], [62, 434, 10]]) {
        ctx.beginPath()
        ctx.moveTo(x, y - r)
        ctx.quadraticCurveTo(x, y, x + r * 0.72, y)
        ctx.quadraticCurveTo(x, y, x, y + r)
        ctx.quadraticCurveTo(x, y, x - r * 0.72, y)
        ctx.quadraticCurveTo(x, y, x, y - r)
        ctx.fill()
      }
      ctx.restore()
    }

    // 3. 相框层
    this.drawFrameOverlay(ctx)

    // 4. 全部圣诞贴纸
    const list = this.data.stickers
    for (let i = 0; i < list.length; i++) {
      this.drawStickerItem(ctx, list[i], showSelection && !this.data.movingPhoto)
    }
    ctx.restore()
  },

  exportAvatar(previewOnly = false) {
    if (!this.canvas || this.data.exporting) return
    const required = [...this.data.stickers.map(s => s.type), this.frameAssetId()]
    const missing = required.filter(id => id !== 'none' && !this.images[id])
    if (missing.length) {
      missing.forEach(id => this.loadAsset(id))
      wx.showToast({ title: '正在加载素材，请稍后重试', icon: 'none' })
      return
    }
    this.setData({ exporting: true })
    this.render(false)
    wx.showLoading({ title: '生成高清头像...', mask: true })
    setTimeout(() => {
      wx.canvasToTempFilePath({
        canvas: this.canvas,
        width: SIZE,
        height: SIZE,
        destWidth: SIZE,
        destHeight: SIZE,
        fileType: 'png',
        success: (res) => {
          wx.hideLoading()
          this.setData({ exporting: false }, () => this.render())
          if (previewOnly) {
            wx.previewImage({ urls: [res.tempFilePath] })
          } else {
            imgTool.saveImage(res.tempFilePath)
          }
        },
        fail: () => {
          wx.hideLoading()
          this.setData({ exporting: false }, () => this.render())
          wx.showToast({ title: '导出失败，请重试', icon: 'none' })
        }
      })
    }, 60)
  },

  previewAvatar() { this.exportAvatar(true) },
  saveAvatar() { this.exportAvatar(false) }
}, toolShare('头像加圣诞帽', '/pkg-image/christmas-avatar/christmas-avatar')))
