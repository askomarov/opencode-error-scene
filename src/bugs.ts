import gsap from 'gsap'
import { reducedMotion } from './effects'

const POINTS = 100
const FRAME_MS = 90
const FRAME_ORDER = [0, 1, 2, 1]
const MAX_BUGS = 2

interface Flyer {
  el: HTMLElement
  img: HTMLImageElement
  frame: number
  alive: boolean
}

export interface Bugs {
  start: () => void
  stop: () => void
  tryHit: (x: number, y: number) => number
}

export function createBugs(options: { frames: string[]; layer: HTMLElement }): Bugs {
  const { frames, layer } = options
  const urls = [...frames]
  const flyers: Flyer[] = []

  let active = false
  let spawnTimer: number | null = null
  let frameTimer: number | null = null

  frames.forEach((src, index) => {
    void keyWhite(src, index)
  })

  function paint(flyer: Flyer) {
    const next = urls[FRAME_ORDER[flyer.frame]]
    if (flyer.img.getAttribute('src') !== next) flyer.img.src = next
  }

  function tickFrames() {
    for (const flyer of flyers) {
      flyer.frame = (flyer.frame + 1) % FRAME_ORDER.length
      paint(flyer)
    }
  }

  /** The frames ship on a white card. Key the white out once per frame. */
  async function keyWhite(src: string, index: number) {
    try {
      const image = new Image()
      image.src = src
      if (!image.complete) await image.decode()
      const maxEdge = 512
      const longest = Math.max(image.naturalWidth, image.naturalHeight)
      const scale = longest > maxEdge ? maxEdge / longest : 1
      const width = Math.max(1, Math.round(image.naturalWidth * scale))
      const height = Math.max(1, Math.round(image.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(image, 0, 0, width, height)
      const frame = ctx.getImageData(0, 0, width, height)
      const pixels = frame.data
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i]
        const g = pixels[i + 1]
        const b = pixels[i + 2]
        const min = Math.min(r, g, b)
        const max = Math.max(r, g, b)
        if (min > 195 && max - min < 28) {
          const cut = Math.min(1, (min - 195) / 48)
          pixels[i + 3] = Math.round(pixels[i + 3] * (1 - cut))
        }
      }
      ctx.putImageData(frame, 0, 0)
      urls[index] = canvas.toDataURL('image/png')
      for (const flyer of flyers) paint(flyer)
    } catch {
      /* if keying fails, keep the original artwork */
    }
  }

  function remove(flyer: Flyer) {
    if (!flyer.alive) return
    flyer.alive = false
    gsap.killTweensOf(flyer.el)
    flyer.el.remove()
    const index = flyers.indexOf(flyer)
    if (index !== -1) flyers.splice(index, 1)
  }

  function schedule(ms: number) {
    if (spawnTimer !== null) window.clearTimeout(spawnTimer)
    spawnTimer = window.setTimeout(() => {
      spawnTimer = null
      launch()
    }, ms)
  }

  function launch() {
    if (!active) return
    if (flyers.length >= MAX_BUGS) {
      schedule(gsap.utils.random(2500, 7000))
      return
    }

    const size = gsap.utils.random(96, 140)
    const fromLeft = Math.random() < 0.5
    const centerY = gsap.utils.random(
      window.innerHeight * 0.08,
      window.innerHeight * 0.62,
    )
    const baseY = centerY - size / 2
    const startX = fromLeft ? -size - 24 : window.innerWidth + 24
    const endX = fromLeft ? window.innerWidth + 24 : -size - 24

    const el = document.createElement('div')
    el.className = 'bug'
    el.style.width = `${size}px`
    el.style.height = `${size}px`

    const img = document.createElement('img')
    img.alt = ''
    img.draggable = false
    el.appendChild(img)
    layer.appendChild(el)

    const flyer: Flyer = { el, img, frame: 0, alive: true }
    flyers.push(flyer)
    paint(flyer)

    gsap.set(el, {
      x: startX,
      y: baseY,
      scaleX: fromLeft ? 1 : -1,
    })

    gsap.to(el, {
      x: endX,
      duration: gsap.utils.random(2.2, 4.2),
      ease: 'none',
      onComplete: () => remove(flyer),
    })

    if (!reducedMotion) {
      const lift = gsap.utils.random(16, 32) * (Math.random() < 0.5 ? 1 : -1)
      gsap.to(el, {
        y: baseY + lift,
        duration: gsap.utils.random(0.45, 0.8),
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
      })
    }

    schedule(gsap.utils.random(2500, 7000))
  }

  function start() {
    if (active) return
    active = true
    if (frameTimer === null) frameTimer = window.setInterval(tickFrames, FRAME_MS)
    schedule(gsap.utils.random(1500, 3000))
  }

  function stop() {
    if (!active && flyers.length === 0) return
    active = false
    if (spawnTimer !== null) {
      window.clearTimeout(spawnTimer)
      spawnTimer = null
    }
    if (frameTimer !== null) {
      window.clearInterval(frameTimer)
      frameTimer = null
    }
    for (const flyer of [...flyers]) remove(flyer)
  }

  function tryHit(x: number, y: number) {
    for (const flyer of flyers) {
      const rect = flyer.el.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const reachX = rect.width * 0.22
      const reachY = rect.height * 0.22
      if (Math.abs(x - cx) <= reachX && Math.abs(y - cy) <= reachY) {
        remove(flyer)
        return POINTS
      }
    }
    return 0
  }

  return { start, stop, tryHit }
}
