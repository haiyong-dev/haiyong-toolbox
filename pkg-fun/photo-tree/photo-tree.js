const imgTool = require('../../utils/image-tool')
const secCheck = require('../../utils/sec-check')
const toolShare = require('../../utils/tool-share')

const TAU = Math.PI * 2
const PALETTES = [
  ['#06151b', '#164a40', '#ffdf9a'],
  ['#06091f', '#253671', '#a7ecff'],
  ['#1c0718', '#772046', '#ffc6d3']
]
// 完整两段副歌《铃儿响叮当》八音盒谱：[主旋律 MIDI（高八度更清脆）, 和弦伴奏 MIDI 数组]
// C5=72 D5=74 E5=76 F5=77 G5=79 A5=81 | 和弦低音 C4=60 F3=53 G3=55
const JINGLE_SCORE = [
  // 第1段：Jingle bells, jingle bells, jingle all the way
  [76, [60, 64, 67]], [76, null], [76, [64, 67]], [0, null],
  [76, [60, 64, 67]], [76, null], [76, [64, 67]], [0, null],
  [76, [60, 64, 67]], [79, null], [72, [64, 67]], [74, null],
  [76, [60, 64, 67]], [0, [67]], [0, [64]], [0, null],
  // Oh what fun it is to ride in a one-horse open sleigh
  [77, [53, 60, 65]], [77, null], [77, [60, 65]], [77, null],
  [77, [60, 64, 67]], [76, null], [76, [64, 67]], [76, null],
  [76, [55, 62, 67]], [74, null], [74, [62, 67]], [76, null],
  [74, [55, 62, 67]], [0, null], [79, [59, 62, 67]], [0, null],
  // 第2段：Jingle bells, jingle bells, jingle all the way
  [76, [60, 64, 67]], [76, null], [76, [64, 67]], [0, null],
  [76, [60, 64, 67]], [76, null], [76, [64, 67]], [0, null],
  [76, [60, 64, 67]], [79, null], [72, [64, 67]], [74, null],
  [76, [60, 64, 67]], [0, [67]], [0, [64]], [0, null],
  // Oh what fun it is to ride in a one-horse open sleigh!
  [77, [53, 60, 65]], [77, null], [77, [60, 65]], [77, null],
  [77, [60, 64, 67]], [76, null], [76, [64, 67]], [76, null],
  [79, [55, 62, 67]], [79, null], [77, [59, 65]], [74, null],
  [72, [60, 64, 67]], [0, [64]], [0, [67]], [0, null]
]

Page(Object.assign({
  data: {
    spin: true,
    open: false,
    musicOn: false,
    wish: 'Merry Christmas',
    from: '',
    thumbs: [], // [{ id, path }]
    tip: '可添加 15 张照片，仅在本机处理',

    // 抠图弹窗状态
    showCutModal: false,
    canFinishCut: false,
    maskCssW: 560,
    maskCssH: 560
  },

  // 主画布状态（1:1 复刻 tools.haiyong.site/tree/app.js）
  canvas: null,
  c: null,
  bgs: [],
  catImg: null,
  catReady: false,
  photoImgs: [], // [{ id, path, img }]
  snow: [],
  toys: [],
  front: [],

  clock: 0,
  lastMs: 0,
  angle: 0,
  spread: 0,
  theme: 0,
  shake: -10,
  wave: -10,
  drag: null,
  treeRect: null,
  rafId: null,
  destroyed: false,

  // 抠图画布状态
  maskCanvas: null,
  maskCtx: null,
  maskRect: null,
  cutImg: null,
  cutPoints: [],

  // WebAudio 音乐状态
  audioCtx: null,
  musicTimer: null,
  beat: 0,

  onReady() {
    this.initScene()
    this.initMainCanvas()
  },

  onShow() {
    if (this.canvas && !this.rafId && !this.destroyed) {
      this.lastMs = Date.now()
      this.startLoop()
    }
  },

  onHide() {
    this.stopLoop()
    this.stopMusic()
  },

  onUnload() {
    this.destroyed = true
    this.stopLoop()
    this.stopMusic()
  },

  initScene() {
    let seed = 1
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    this.snow = Array.from({ length: 510 }, () => [
      rand() * 900,
      rand() * 1350,
      Math.pow(rand(), 3) * 3 + 0.6
    ])
    this.toys = Array.from({ length: 90 }, (_, i) => {
      const f = Math.sqrt((i + 1) / 90)
      const z = 1 - (2 * (i + 0.5)) / 90
      return { f, a: i * 2.39996, z, r: Math.sqrt(Math.max(0, 1 - z * z)), dx: 0, dy: 0, b: -10 }
    })
  },

  initMainCanvas() {
    const query = wx.createSelectorQuery().in(this)
    query.select('#treeCanvas')
      .fields({ node: true, size: true, rect: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          setTimeout(() => { if (!this.destroyed) this.initMainCanvas() }, 100)
          return
        }
        const canvas = res[0].node
        const c = canvas.getContext('2d')
        canvas.width = 900
        canvas.height = 1350
        this.canvas = canvas
        this.c = c
        this.treeRect = { left: res[0].left, top: res[0].top, width: res[0].width, height: res[0].height }

        this.bgs = PALETTES.map(([edge, mid]) => {
          const g = c.createRadialGradient(450, 650, 10, 450, 650, 850)
          g.addColorStop(0, mid)
          g.addColorStop(1, edge)
          return g
        })

        // 加载默认小猫贴纸 cat.png（iOS Canvas 2D 不支持本地 .webp，改用透明 PNG 全端兼容）
        const cat = canvas.createImage()
        cat.onload = () => { this.catReady = true }
        cat.onerror = () => {
          try {
            const b64 = wx.getFileSystemManager().readFileSync('/pkg-fun/photo-tree/cat.png', 'base64')
            cat.src = `data:image/png;base64,${b64}`
          } catch (e) {}
        }
        cat.src = '/pkg-fun/photo-tree/cat.png'
        this.catImg = cat

        this.lastMs = Date.now()
        this.startLoop()
      })
  },

  startLoop() {
    if (!this.canvas || this.destroyed) return
    const tick = () => {
      if (this.destroyed) return
      const now = Date.now()
      const dt = Math.min(0.06, (now - this.lastMs) / 1000)
      if (dt >= 0.025) {
        this.lastMs = now
        this.frame(dt)
      }
      this.rafId = this.canvas.requestAnimationFrame(tick)
    }
    this.rafId = this.canvas.requestAnimationFrame(tick)
  },

  stopLoop() {
    if (this.canvas && this.rafId) {
      try { this.canvas.cancelAnimationFrame(this.rafId) } catch (e) {}
      this.rafId = null
    }
  },

  oval(x, y, r, h, color) {
    const c = this.c
    c.beginPath()
    c.ellipse(x, y, r, h, 0, 0, TAU)
    c.fillStyle = color
    c.fill()
  },

  glow(x, y, r) {
    const c = this.c
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, '#fff4b5')
    g.addColorStop(0.2, '#ffcb5990')
    g.addColorStop(1, '#ffad4a00')
    this.oval(x, y, r, r, g)
  },

  spark(x, y, r, n = 4) {
    const c = this.c
    c.beginPath()
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n
      const d = i % 2 ? r * (n === 5 ? 0.48 : 0.22) : r
      const px = x + Math.sin(a) * d
      const py = y - Math.cos(a) * d
      if (i === 0) c.moveTo(px, py)
      else c.lineTo(px, py)
    }
    c.closePath()
    c.fillStyle = '#ffe29a'
    c.fill()
  },

  ring(x, y, w, h, color) {
    const c = this.c
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, TAU)
    c.strokeStyle = color
    c.lineWidth = 2
    c.stroke()
  },

  drawCat() {
    const c = this.c
    const cat = this.catImg
    if (!this.catReady || !cat || !cat.width || !cat.height) {
      this.spark(0, 0, 34, 5)
      return
    }
    const height = 150
    const width = (height * cat.width) / cat.height
    c.drawImage(cat, -width / 2, -height / 2, width, height)
  },

  frame(dt) {
    const c = this.c
    if (!c) return

    this.clock += dt
    if (this.data.spin) this.angle += dt * 0.39
    this.spread += ((this.data.open ? 1 : 0) - this.spread) * (1 - Math.exp(-dt * 3.8))

    const clock = this.clock
    const gold = PALETTES[this.theme][2]
    const swing = Math.max(0, 1 - (clock - this.shake) / 2) * Math.sin((clock - this.shake) * 14)

    c.fillStyle = this.bgs[this.theme]
    c.fillRect(0, 0, 900, 1350)

    for (let i = 0; i < this.snow.length; i++) {
      const [x, y, s] = this.snow[i]
      this.oval((x + 20 * Math.sin(y + clock * 0.5) + 900) % 900, (y + clock * s * 12) % 1350, s, s, '#ffffff87')
    }

    for (let i = 1; i <= 5; i++) {
      this.ring(450, 1130, 76 * i, 12 * i, gold + '55')
    }

    c.save()
    c.translate(450, 1130)
    c.rotate(swing * 0.08)
    c.translate(-450, -1130)

    c.globalAlpha = 1 - this.spread
    for (let i = 0; i < 13; i++) {
      const y = 302 + i * 65
      const r = 18 + i * 26
      this.ring(450, y, r, r * 0.14, gold + '99')
      for (let j = 0; j < 22; j++) {
        const a = (j * TAU) / 22 + this.angle + i
        this.oval(450 + r * Math.sin(a), y + r * 0.14 * Math.cos(a), 3, 3, gold)
      }
    }
    c.globalAlpha = 1

    this.glow(450, 240, 104)
    c.save()
    c.translate(450, 240)
    c.rotate(0.16 * Math.sin(clock * 2))
    this.spark(0, 0, 56, 5)
    this.ring(0, 0, 71, 16, gold)
    c.restore()

    const spread = this.spread
    const angle = this.angle
    const drag = this.drag
    this.front = this.toys.map((o, i) => {
      const { f, r, z } = o
      const a = o.a + angle
      const depth = Math.cos(a)
      const radius = 336 * f * (1 - spread) + 350 * r * spread
      const pulse = Math.max(0, 1 - (clock - this.wave) / 3) * Math.sin(clock * 7 - f * 12)
      const x = 450 + Math.sin(a) * radius
      const y = (300 + 790 * f + depth * radius * 0.14) * (1 - spread) + (714 + 355 * z) * spread + pulse * 55
      const held = drag && drag.o === o
      const size = (29 + 58 * f) * (1 + depth * 0.22) * (held && clock - drag.time > 0.45 ? 2.2 : 1)
      const jump = clock - o.b
      return {
        o,
        i,
        x: x + o.dx,
        y: y + o.dy - (jump < 0.65 ? 85 * Math.sin((jump * Math.PI) / 0.65) : 0),
        size,
        d: held ? 2 : (depth * radius) / 350
      }
    }).sort((a, b) => a.d - b.d)

    const readyPhotos = this.photoImgs.filter(p => p && p.ready && p.img)
    for (let k = 0; k < this.front.length; k++) {
      const { x, y, size, i, d } = this.front[k]
      c.save()
      c.translate(x, y)
      c.rotate(0.1 * Math.sin(clock * 1.8 + i))
      c.globalAlpha = Math.min(1, 0.84 + d * 0.26)
      const s = size / 130
      c.scale(s, s)
      if (readyPhotos.length) {
        const pImg = readyPhotos[i % readyPhotos.length].img
        c.drawImage(pImg, -65, -65, 130, 130)
      } else {
        this.drawCat()
      }
      c.restore()
      if (i % 3 === 0) {
        this.glow(x + size * 0.56, y, 18)
        this.spark(x + size * 0.56, y, 9)
      }
    }
    c.restore()

    c.textAlign = 'center'
    c.fillStyle = gold
    c.font = 'italic bold 66px Georgia, serif'
    c.fillText(this.data.wish || '', 450, 1242, 810)
    c.font = '30px sans-serif'
    c.fillText(this.data.from || '', 450, 1300, 790)
  },

  // 主画布触摸交互（轻点弹跳 · 拖动挂件 · 拖动空白旋转 · 长按放大）
  updateTreeRect(cb) {
    const query = wx.createSelectorQuery().in(this)
    query.select('#treeCanvas').boundingClientRect()
    query.exec((res) => {
      if (res && res[0]) this.treeRect = res[0]
      if (cb) cb()
    })
  },

  toTreeCoord(touch) {
    const r = this.treeRect
    if (!r || !r.width || !r.height) return [450, 675]
    return [
      ((touch.clientX - r.left) * 900) / r.width,
      ((touch.clientY - r.top) * 1350) / r.height
    ]
  },

  onTreeTouchStart(e) {
    const touch = e.touches && e.touches[0]
    if (!touch) return
    this.updateTreeRect(() => {
      const [x, y] = this.toTreeCoord(touch)
      const hit = this.front.slice().reverse().find(p => Math.hypot(x - p.x, y - p.y) < p.size * 0.58)
      this.drag = { o: hit ? hit.o : null, x, y, time: this.clock, dist: 0 }
    })
  },

  onTreeTouchMove(e) {
    const touch = e.touches && e.touches[0]
    if (!this.drag || !touch) return
    const [x, y] = this.toTreeCoord(touch)
    const dx = x - this.drag.x
    const dy = y - this.drag.y
    if (this.drag.o) {
      this.drag.o.dx += dx
      this.drag.o.dy += dy
    } else {
      this.angle += dx * 0.008
    }
    this.drag.x = x
    this.drag.y = y
    this.drag.dist += Math.hypot(dx, dy)
  },

  onTreeTouchEnd() {
    if (this.drag && this.drag.o && this.drag.dist < 12) {
      this.drag.o.b = this.clock
      wx.vibrateShort({ type: 'light' })
    }
    this.drag = null
  },

  // 底部 5 个特效按钮
  onColor() { this.theme = (this.theme + 1) % 3 },
  onSpin() { this.setData({ spin: !this.data.spin }) },
  onShake() { this.shake = this.clock; wx.vibrateShort({ type: 'light' }) },
  onWave() { this.wave = this.clock; wx.vibrateShort({ type: 'light' }) },
  onBurst() {
    const open = !this.data.open
    for (let i = 0; i < this.toys.length; i++) {
      this.toys[i].dx = 0
      this.toys[i].dy = 0
    }
    this.setData({ open })
  },

  // 选择照片 -> 安全检测 -> 打开「沿着主角的轮廓画一圈」抠图弹窗
  pickPhoto() {
    if (this.data.thumbs.length >= 15) {
      wx.showToast({ title: '最多添加 15 张照片', icon: 'none' })
      return
    }
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const filePath = res.tempFiles && res.tempFiles[0] && res.tempFiles[0].tempFilePath
        if (!filePath) return
        const pass = await secCheck.checkImage(filePath)
        if (!pass) return

        wx.getImageInfo({
          src: filePath,
          success: (info) => {
            const maxCss = 560
            const ratio = info.width / Math.max(1, info.height)
            const maskCssW = ratio >= 1 ? maxCss : Math.max(220, Math.round(maxCss * ratio))
            const maskCssH = ratio >= 1 ? Math.max(220, Math.round(maxCss / ratio)) : maxCss
            this.cutPoints = []
            this.setData({
              showCutModal: true,
              canFinishCut: false,
              maskCssW,
              maskCssH
            }, () => {
              setTimeout(() => this.initMaskCanvas(filePath, info.width, info.height), 60)
            })
          },
          fail: () => wx.showToast({ title: '无法读取图片，请换一张试试', icon: 'none' })
        })
      }
    })
  },

  initMaskCanvas(filePath, iw, ih) {
    const query = wx.createSelectorQuery().in(this)
    query.select('#maskCanvas')
      .fields({ node: true, size: true, rect: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) return
        const mask = res[0].node
        const m = mask.getContext('2d')
        const scale = 600 / Math.max(iw, ih)
        mask.width = Math.max(1, Math.round(iw * scale))
        mask.height = Math.max(1, Math.round(ih * scale))
        this.maskCanvas = mask
        this.maskCtx = m
        this.maskRect = { left: res[0].left, top: res[0].top, width: res[0].width, height: res[0].height }

        const img = mask.createImage()
        img.onload = () => {
          this.cutImg = img
          this.cutPoints = []
          this.maskDraw()
        }
        img.src = filePath
      })
  },

  outline(ctx) {
    ctx.beginPath()
    for (let i = 0; i < this.cutPoints.length; i++) {
      const [x, y] = this.cutPoints[i]
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
  },

  maskDraw() {
    const mask = this.maskCanvas
    const m = this.maskCtx
    const img = this.cutImg
    if (!mask || !m || !img) return

    m.clearRect(0, 0, mask.width, mask.height)
    m.drawImage(img, 0, 0, mask.width, mask.height)
    m.fillStyle = '#ffffff99'
    m.fillRect(0, 0, mask.width, mask.height)

    if (this.cutPoints.length >= 2) {
      m.save()
      this.outline(m)
      m.clip()
      m.drawImage(img, 0, 0, mask.width, mask.height)
      m.restore()

      this.outline(m)
      m.strokeStyle = '#3584ff'
      m.lineWidth = Math.max(mask.width, mask.height) / 140
      m.stroke()
    }

    const canFinishCut = this.cutPoints.length >= 3
    if (canFinishCut !== this.data.canFinishCut) {
      this.setData({ canFinishCut })
    }
  },

  toMaskCoord(touch) {
    const r = this.maskRect
    const mask = this.maskCanvas
    if (!r || !mask || !r.width || !r.height) return [0, 0]
    return [
      ((touch.clientX - r.left) * mask.width) / r.width,
      ((touch.clientY - r.top) * mask.height) / r.height
    ]
  },

  onMaskStart(e) {
    const touch = e.touches && e.touches[0]
    if (!touch) return
    const query = wx.createSelectorQuery().in(this)
    query.select('#maskCanvas').boundingClientRect()
    query.exec((res) => {
      if (res && res[0]) this.maskRect = res[0]
      this.cutPoints = [this.toMaskCoord(touch)]
      this.maskDraw()
    })
  },

  onMaskMove(e) {
    const touch = e.touches && e.touches[0]
    if (!touch) return
    this.cutPoints.push(this.toMaskCoord(touch))
    this.maskDraw()
  },

  onMaskEnd() {},

  redoCut() {
    this.cutPoints = []
    this.maskDraw()
  },

  cancelCut() {
    this.cutImg = null
    this.cutPoints = []
    this.setData({ showCutModal: false, canFinishCut: false })
  },

  addCutWhole() { this.finishCut(true) },
  addCutDone() { this.finishCut(false) },

  finishCut(whole) {
    const mask = this.maskCanvas
    const img = this.cutImg
    if (!mask || !img) return

    const xs = this.cutPoints.map(p => p[0])
    const ys = this.cutPoints.map(p => p[1])
    const x = whole ? 0 : Math.max(0, Math.min(...xs))
    const y = whole ? 0 : Math.max(0, Math.min(...ys))
    const w = (whole ? mask.width : Math.min(mask.width, Math.max(...xs))) - x
    const h = (whole ? mask.height : Math.min(mask.height, Math.max(...ys))) - y
    if (Math.min(w, h) < 3) return

    // 用隐藏导出画布生成 360x360 透明底挂件 PNG，100% 兼容真机渲染与缩略图展示
    const query = wx.createSelectorQuery().in(this)
    query.select('#cutExportCanvas')
      .fields({ node: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) return
        const outCanvas = res[0].node
        outCanvas.width = 360
        outCanvas.height = 360
        const ctx = outCanvas.getContext('2d')
        ctx.clearRect(0, 0, 360, 360)

        const s = 350 / Math.max(w, h)
        ctx.save()
        ctx.translate(180, 180)
        ctx.scale(s, s)
        ctx.translate(-x - w / 2, -y - h / 2)
        if (!whole) {
          this.outline(ctx)
          ctx.clip()
        }
        ctx.drawImage(img, 0, 0, mask.width, mask.height)
        ctx.restore()

        wx.canvasToTempFilePath({
          canvas: outCanvas,
          width: 360,
          height: 360,
          destWidth: 360,
          destHeight: 360,
          fileType: 'png',
          success: (r) => {
            const path = r.tempFilePath
            const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
            const pImg = this.canvas.createImage()
            // 先强引用保存，避免 iOS JSCore GC 回收未完成加载的 Image 对象
            const entry = { id, path, img: pImg, ready: false }
            this.photoImgs.push(entry)

            let triedBase64 = false
            const loadViaBase64 = () => {
              if (triedBase64 || entry.ready) return
              triedBase64 = true
              wx.getFileSystemManager().readFile({
                filePath: path,
                encoding: 'base64',
                success: (rf) => {
                  pImg.src = `data:image/png;base64,${rf.data}`
                }
              })
            }

            pImg.onload = () => {
              entry.ready = true
            }
            pImg.onerror = loadViaBase64
            pImg.src = path
            // 兜底：若 iOS 真机 wxfile:// 350ms 未触发 onload，自动切换为 Base64 data URI 立即解码
            setTimeout(() => {
              if (!entry.ready) loadViaBase64()
            }, 350)

            const thumbs = [...this.data.thumbs, { id, path }]
            this.setData({
              thumbs,
              tip: `已挂上 ${thumbs.length} 张照片（最多 15 张），点击缩略图可移除`,
              showCutModal: false,
              canFinishCut: false
            })
            this.cutImg = null
            this.cutPoints = []
          },
          fail: () => wx.showToast({ title: '生成挂件失败，请重试', icon: 'none' })
        })
      })
  },

  removeThumb(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const target = this.data.thumbs[idx]
    const thumbs = this.data.thumbs.filter((_, i) => i !== idx)
    this.photoImgs = this.photoImgs.filter(p => !target || p.id !== target.id)
    this.setData({
      thumbs,
      tip: (thumbs.length ? `已添加 ${thumbs.length} / 15 张` : '可添加 15 张') + '，照片仅在本机处理'
    })
  },

  onWishInput(e) { this.setData({ wish: e.detail.value }) },
  onFromInput(e) { this.setData({ from: e.detail.value }) },

  resetAll() {
    this.photoImgs = []
    this.theme = 0
    for (let i = 0; i < this.toys.length; i++) {
      this.toys[i].dx = 0
      this.toys[i].dy = 0
    }
    this.setData({
      thumbs: [],
      open: false,
      wish: 'Merry Christmas',
      from: '',
      tip: '可添加 15 张照片，仅在本机处理'
    })
  },

  // 合成八音盒 / 钢片琴音色（主音 + 清脆倍频泛音，音量清晰柔和不刺耳）
  playMusicBoxNote(midi, volume = 0.28, duration = 0.95, isChord = false) {
    if (!midi || !this.audioCtx) return
    const ctx = this.audioCtx
    const t = ctx.currentTime
    const freq = 440 * Math.pow(2, (midi - 69) / 12)

    // 1. 主体音色（温暖三角波）
    const osc1 = ctx.createOscillator()
    const g1 = ctx.createGain()
    osc1.type = isChord ? 'sine' : 'triangle'
    osc1.frequency.value = freq
    g1.gain.setValueAtTime(0.0001, t)
    g1.gain.linearRampToValueAtTime(volume, t + 0.008)
    g1.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc1.connect(g1)
    g1.connect(ctx.destination)
    osc1.start(t)
    osc1.stop(t + duration + 0.02)

    // 2. 八音盒清脆高次泛音（仅主旋律叠加，营造叮咚金属感）
    if (!isChord) {
      const osc2 = ctx.createOscillator()
      const g2 = ctx.createGain()
      osc2.type = 'sine'
      osc2.frequency.value = freq * 2
      g2.gain.setValueAtTime(0.0001, t)
      g2.gain.linearRampToValueAtTime(volume * 0.36, t + 0.005)
      g2.gain.exponentialRampToValueAtTime(0.0001, t + duration * 0.45)
      osc2.connect(g2)
      g2.connect(ctx.destination)
      osc2.start(t)
      osc2.stop(t + duration * 0.5)
    }
  },

  // 完整八音盒和弦版《铃儿响叮当》
  toggleMusic() {
    if (this.musicTimer) {
      this.stopMusic()
      return
    }
    if (!wx.createWebAudioContext) {
      wx.showToast({ title: '当前微信版本暂不支持合成音乐', icon: 'none' })
      return
    }
    try {
      if (!this.audioCtx) this.audioCtx = wx.createWebAudioContext()
      if (this.audioCtx.resume) this.audioCtx.resume()

      const step = () => {
        const [melody, chord] = JINGLE_SCORE[this.beat++ % JINGLE_SCORE.length]
        if (chord && chord.length) {
          chord.forEach(n => this.playMusicBoxNote(n, 0.09, 0.72, true))
        }
        if (melody) {
          this.playMusicBoxNote(melody, 0.3, 0.92, false)
        }
      }

      step()
      this.musicTimer = setInterval(step, 230)
      this.setData({ musicOn: true })
    } catch (e) {
      wx.showToast({ title: '开启音乐失败', icon: 'none' })
    }
  },

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer)
      this.musicTimer = null
    }
    if (this.audioCtx && this.audioCtx.suspend) {
      try { this.audioCtx.suspend() } catch (e) {}
    }
    if (this.data.musicOn) this.setData({ musicOn: false })
  },

  async saveImage() {
    if (!this.canvas) return
    const checkStr = `${this.data.wish || ''} ${this.data.from || ''}`.trim()
    const pass = await secCheck.checkText(checkStr)
    if (!pass) return

    wx.showLoading({ title: '正在导出高清图...' })
    wx.canvasToTempFilePath({
      canvas: this.canvas,
      width: 900,
      height: 1350,
      destWidth: 900,
      destHeight: 1350,
      fileType: 'png',
      success: (res) => {
        wx.hideLoading()
        imgTool.saveImage(res.tempFilePath)
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({ title: '导出失败，请重试', icon: 'none' })
      }
    })
  }
}, toolShare('照片圣诞树', '/pkg-fun/photo-tree/photo-tree')))
