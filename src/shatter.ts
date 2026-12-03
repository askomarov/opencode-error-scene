import gsap from 'gsap'
import { reducedMotion } from './effects'

interface Capture {
  clone: HTMLElement
  width: number
  height: number
  rot: number
  cx: number
  cy: number
}

interface Shard {
  image: HTMLCanvasElement
  sx: number
  sy: number
  sw: number
  sh: number
  w: number
  h: number
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
}

const COLS = 6
const ROWS = 4

let debrisCanvas: HTMLCanvasElement | null = null
let debrisCtx: CanvasRenderingContext2D | null = null
let shards: Shard[] = []
let raf = 0
let lastTick = 0

function cardAt(x: number, y: number) {
  const seen = new Set<HTMLElement>()
  for (const node of document.elementsFromPoint(x, y)) {
    if (!(node instanceof Element)) continue
    const card = node.closest<HTMLElement>('.card')
    if (!card || seen.has(card)) continue
    seen.add(card)
    if (card.dataset.shattering === '1') continue
    return card
  }
  return null
}

function retire(card: HTMLElement) {
  gsap.killTweensOf(card)
  const inner = card.querySelector('.card__inner')
  if (inner) gsap.killTweensOf(inner)
  card.dataset.shattering = '1'
  card.style.visibility = 'hidden'
  card.style.pointerEvents = 'none'
}

function inlineStyles(source: Element, target: Element) {
  const computed = getComputedStyle(source)
  let css = ''
  for (let i = 0; i < computed.length; i += 1) {
    const prop = computed[i]
    css += `${prop}:${computed.getPropertyValue(prop)};`
  }
  target.setAttribute('style', css)
  const sourceKids = source.children
  const targetKids = target.children
  for (let i = 0; i < sourceKids.length; i += 1) {
    const child = targetKids[i]
    if (child) inlineStyles(sourceKids[i], child)
  }
}

function captureCard(card: HTMLElement): Capture | null {
  const width = card.offsetWidth
  const height = card.offsetHeight
  if (width < 2 || height < 2) return null
  const rect = card.getBoundingClientRect()
  const raw = getComputedStyle(card).transform
  const transform = raw && raw !== 'none' ? new DOMMatrix(raw) : new DOMMatrix()
  const clone = card.cloneNode(true) as HTMLElement
  inlineStyles(card, clone)
  clone.querySelectorAll('svg').forEach((svg) => {
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  })
  return {
    clone,
    width,
    height,
    rot: Math.atan2(transform.b, transform.a),
    cx: rect.left + rect.width / 2,
    cy: rect.top + rect.height / 2,
  }
}

/** Page CSS does not apply inside an SVG image, so the clone carries computed styles. */
function rasterize(capture: Capture): Promise<HTMLCanvasElement | null> {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const { clone, width, height } = capture
  const bw = Math.max(1, Math.round(width * dpr))
  const bh = Math.max(1, Math.round(height * dpr))

  clone.style.position = 'absolute'
  clone.style.left = '0px'
  clone.style.top = '0px'
  clone.style.right = 'auto'
  clone.style.bottom = 'auto'
  clone.style.margin = '0'
  clone.style.visibility = 'visible'
  clone.style.opacity = '1'
  clone.style.filter = 'none'
  clone.style.width = `${width}px`
  clone.style.height = `${height}px`
  clone.style.transformOrigin = 'top left'
  clone.style.transform = dpr === 1 ? 'none' : `scale(${dpr})`
  clone.style.animation = 'none'
  clone.style.transition = 'none'

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  svg.setAttribute('width', String(bw))
  svg.setAttribute('height', String(bh))
  const foreign = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject')
  foreign.setAttribute('width', String(bw))
  foreign.setAttribute('height', String(bh))
  const wrap = document.createElementNS('http://www.w3.org/1999/xhtml', 'div')
  wrap.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml')
  wrap.setAttribute(
    'style',
    `position:relative;margin:0;padding:0;width:${bw}px;height:${bh}px;overflow:hidden;background:transparent;`,
  )
  wrap.appendChild(clone)
  foreign.appendChild(wrap)
  svg.appendChild(foreign)

  const xml = new XMLSerializer().serializeToString(svg)
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`

  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = bw
      canvas.height = bh
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) {
        resolve(null)
        return
      }
      ctx.drawImage(img, 0, 0)
      resolve(hasPaint(ctx, bw, bh) ? canvas : null)
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
}

function hasPaint(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const pixels = ctx.getImageData(0, 0, width, height).data
  for (let i = 3; i < pixels.length; i += 64) {
    if (pixels[i] > 16) return true
  }
  return false
}

function split(size: number, parts: number) {
  const edges = [0]
  const min = 4
  for (let i = 1; i < parts; i += 1) {
    const ideal = (size * i) / parts
    const jitter = (Math.random() - 0.5) * (size / parts) * 0.45
    const room = size - min * (parts - i)
    const edge = Math.round(Math.min(room, Math.max(edges[i - 1] + min, ideal + jitter)))
    edges.push(edge)
  }
  edges.push(Math.round(size))
  return edges
}

function cellVisible(
  pixels: Uint8ClampedArray,
  bitmapWidth: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const step = 4
  for (let py = y; py < y + h; py += step) {
    for (let px = x; px < x + w; px += step) {
      if (pixels[(py * bitmapWidth + px) * 4 + 3] > 16) return true
    }
  }
  return false
}

function toWorld(lx: number, ly: number, capture: Capture) {
  const dx = lx - capture.width / 2
  const dy = ly - capture.height / 2
  const cos = Math.cos(capture.rot)
  const sin = Math.sin(capture.rot)
  return {
    x: capture.cx + dx * cos - dy * sin,
    y: capture.cy + dx * sin + dy * cos,
  }
}

function toLocal(x: number, y: number, capture: Capture) {
  const dx = x - capture.cx
  const dy = y - capture.cy
  const cos = Math.cos(capture.rot)
  const sin = Math.sin(capture.rot)
  return {
    x: capture.width / 2 + dx * cos + dy * sin,
    y: capture.height / 2 - dx * sin + dy * cos,
  }
}

function spawn(bitmap: HTMLCanvasElement, capture: Capture, impactX: number, impactY: number) {
  const scale = bitmap.width / capture.width
  const ctx = bitmap.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  const pixels = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data
  const xs = split(capture.width, COLS)
  const ys = split(capture.height, ROWS)
  const impact = toLocal(impactX, impactY, capture)
  const cos = Math.cos(capture.rot)
  const sin = Math.sin(capture.rot)

  for (let row = 0; row < ys.length - 1; row += 1) {
    for (let col = 0; col < xs.length - 1; col += 1) {
      const x0 = xs[col]
      const y0 = ys[row]
      const w = xs[col + 1] - x0
      const h = ys[row + 1] - y0
      if (w < 2 || h < 2) continue
      const sx = Math.round(x0 * scale)
      const sy = Math.round(y0 * scale)
      const sw = Math.max(1, Math.round(w * scale))
      const sh = Math.max(1, Math.round(h * scale))
      if (!cellVisible(pixels, bitmap.width, sx, sy, sw, sh)) continue

      const localX = x0 + w / 2
      const localY = y0 + h / 2
      const place = toWorld(localX, localY, capture)
      let dirX = localX - impact.x
      let dirY = localY - impact.y
      const dist = Math.hypot(dirX, dirY)
      const closeness = 1 - Math.min(dist, 240) / 240
      if (dist < 8) {
        const angle = Math.random() * Math.PI * 2
        dirX = Math.cos(angle)
        dirY = Math.sin(angle)
      } else {
        dirX = dirX / dist + (Math.random() - 0.5) * 0.35
        dirY = dirY / dist + (Math.random() - 0.5) * 0.35
      }
      const speed = 70 + closeness * 560
      const lvX = dirX * speed
      const lvY = dirY * speed

      shards.push({
        image: bitmap,
        sx,
        sy,
        sw,
        sh,
        w,
        h,
        x: place.x,
        y: place.y,
        vx: lvX * cos - lvY * sin,
        vy: lvX * sin + lvY * cos,
        rot: capture.rot,
        vr: (Math.random() - 0.5) * (4 + closeness * 14),
      })
    }
  }
  ensureLoop()
}

function sizeDebris() {
  if (!debrisCanvas || !debrisCtx) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  debrisCanvas.width = Math.floor(window.innerWidth * dpr)
  debrisCanvas.height = Math.floor(window.innerHeight * dpr)
  debrisCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function ensureCanvas() {
  if (debrisCanvas && debrisCtx) return
  const stage = document.querySelector('.stage') ?? document.body
  const canvas = document.createElement('canvas')
  canvas.className = 'shatter'
  canvas.setAttribute('aria-hidden', 'true')
  stage.appendChild(canvas)
  debrisCanvas = canvas
  debrisCtx = canvas.getContext('2d')
  sizeDebris()
  window.addEventListener('resize', sizeDebris)
}

function debrisTick(now: number) {
  const ctx = debrisCtx
  if (!ctx) return
  const dt = Math.min(0.033, Math.max(0.001, (now - lastTick) / 1000))
  lastTick = now
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

  shards = shards.filter((shard) => {
    shard.vy += 1700 * dt
    shard.vx *= Math.exp(-0.5 * dt)
    shard.x += shard.vx * dt
    shard.y += shard.vy * dt
    shard.rot += shard.vr * dt
    const off =
      shard.y - shard.h / 2 > window.innerHeight + 30 ||
      shard.x < -300 ||
      shard.x > window.innerWidth + 300
    return !off
  })

  for (const shard of shards) {
    ctx.save()
    ctx.translate(shard.x, shard.y)
    ctx.rotate(shard.rot)
    ctx.drawImage(
      shard.image,
      shard.sx,
      shard.sy,
      shard.sw,
      shard.sh,
      -shard.w / 2,
      -shard.h / 2,
      shard.w,
      shard.h,
    )
    ctx.restore()
  }

  if (shards.length > 0) raf = requestAnimationFrame(debrisTick)
  else raf = 0
}

function ensureLoop() {
  ensureCanvas()
  if (raf !== 0 || shards.length === 0) return
  lastTick = performance.now()
  raf = requestAnimationFrame(debrisTick)
}

export function shatterAt(x: number, y: number): boolean {
  const card = cardAt(x, y)
  if (!card) return false
  card.dataset.shattering = '1'
  if (reducedMotion) {
    retire(card)
    return true
  }
  const capture = captureCard(card)
  if (!capture) {
    retire(card)
    return true
  }
  void rasterize(capture)
    .then((bitmap) => {
      if (!bitmap) {
        retire(card)
        return
      }
      spawn(bitmap, capture, x, y)
      retire(card)
    })
    .catch(() => retire(card))
  return true
}
