import gsap from 'gsap'
import type { StageEls } from './stage'

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  hue: number
}

interface Shockwave {
  x: number
  y: number
  r: number
  life: number
  maxLife: number
}

export interface Fx {
  burst: (x: number, y: number, scale?: number) => void
  spawnMuzzleFlash: (x: number, y: number) => void
  spawnExplosion: (x: number, y: number, minSize?: number, maxSize?: number) => void
}

export function createFx(
  els: Pick<StageEls, 'fxCanvas' | 'fxCtx' | 'blastLayer' | 'flashLayer'>,
  explosionSources: string[],
): Fx {
  const { fxCanvas, fxCtx, blastLayer, flashLayer } = els

  const explosionUrls = [...explosionSources]

  /** The blast artwork ships on a white card. Key the white out once per frame. */
  async function prepareExplosionSprite(src: string, index: number) {
    try {
      const explosionSprite = new Image()
      explosionSprite.src = src
      if (!explosionSprite.complete) await explosionSprite.decode()
      const size = 720
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(explosionSprite, 0, 0, size, size)
      const frame = ctx.getImageData(0, 0, size, size)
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
      explosionUrls[index] = canvas.toDataURL('image/png')
    } catch {
      /* if keying fails, keep the original artwork */
    }
  }
  explosionSources.forEach((src, index) => {
    void prepareExplosionSprite(src, index)
  })

  let sparks: Spark[] = []
  let shockwaves: Shockwave[] = []
  let fxRaf: number | null = null
  let fxLast = 0

  function sizeFxCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    fxCanvas.width = Math.floor(window.innerWidth * dpr)
    fxCanvas.height = Math.floor(window.innerHeight * dpr)
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  sizeFxCanvas()
  window.addEventListener('resize', sizeFxCanvas)

  function fxTick(now: number) {
    const dt = Math.min(0.033, Math.max(0.001, (now - fxLast) / 1000))
    fxLast = now
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    fxCtx.save()
    fxCtx.globalCompositeOperation = 'lighter'

    sparks = sparks.filter((spark) => {
      spark.life -= dt
      if (spark.life <= 0) return false
      spark.vy += 980 * dt
      spark.vx *= 0.984
      spark.x += spark.vx * dt
      spark.y += spark.vy * dt
      const alpha = Math.min(1, spark.life / spark.maxLife)
      fxCtx.strokeStyle = `hsla(${spark.hue}, 100%, ${55 + alpha * 30}%, ${alpha})`
      fxCtx.lineWidth = spark.size
      fxCtx.lineCap = 'round'
      fxCtx.beginPath()
      fxCtx.moveTo(spark.x, spark.y)
      fxCtx.lineTo(spark.x - spark.vx * 0.017, spark.y - spark.vy * 0.017)
      fxCtx.stroke()
      return true
    })

    shockwaves = shockwaves.filter((wave) => {
      wave.life -= dt
      if (wave.life <= 0) return false
      wave.r += 660 * dt
      const alpha = Math.max(0, wave.life / wave.maxLife) * 0.22
      fxCtx.strokeStyle = `rgba(255, 178, 82, ${alpha})`
      fxCtx.lineWidth = 1.5
      fxCtx.beginPath()
      fxCtx.arc(wave.x, wave.y, wave.r, 0, Math.PI * 2)
      fxCtx.stroke()
      return true
    })

    fxCtx.restore()
    if (sparks.length > 0 || shockwaves.length > 0) {
      fxRaf = requestAnimationFrame(fxTick)
    } else {
      fxRaf = null
      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    }
  }

  function ensureFxLoop() {
    if (fxRaf !== null) return
    fxLast = performance.now()
    fxRaf = requestAnimationFrame(fxTick)
  }

  function burst(x: number, y: number, scale = 1) {
    const fast = Math.round(26 * scale)
    const embers = Math.round(10 * scale)
    for (let i = 0; i < fast; i += 1) {
      const angle = Math.random() * Math.PI * 2
      const speed = 90 + Math.random() * 440
      const maxLife = 0.22 + Math.random() * 0.55
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: maxLife,
        maxLife,
        size: 0.8 + Math.random() * 2.1,
        hue: 18 + Math.random() * 34,
      })
    }
    for (let i = 0; i < embers; i += 1) {
      const angle = Math.random() * Math.PI * 2
      const speed = 20 + Math.random() * 110
      const maxLife = 0.4 + Math.random() * 0.5
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: maxLife,
        maxLife,
        size: 1 + Math.random() * 2.4,
        hue: 8 + Math.random() * 22,
      })
    }
    if (sparks.length > 460) sparks.splice(0, sparks.length - 460)
    shockwaves.push({ x, y, r: 6, life: 0.45, maxLife: 0.45 })
    ensureFxLoop()
  }

  function spawnMuzzleFlash(x: number, y: number) {
    const el = document.createElement('div')
    el.className = 'muzzle-flash'
    el.style.left = `${x}px`
    el.style.top = `${y}px`
    flashLayer.appendChild(el)
    gsap.set(el, {
      xPercent: -50,
      yPercent: -50,
      scale: 0.25,
      opacity: 1,
      rotation: gsap.utils.random(0, 360),
    })
    gsap
      .timeline({ onComplete: () => el.remove() })
      .to(el, { scale: 1.05, opacity: 0.9, duration: 0.06, ease: 'power2.out' })
      .to(el, { scale: 1.85, opacity: 0, duration: 0.18, ease: 'power2.out' }, 0.02)
  }

  function spawnExplosion(x: number, y: number, minSize = 210, maxSize = 300) {
    const el = document.createElement('div')
    el.className = 'explosion'
    const img = document.createElement('img')
    img.src = explosionUrls[Math.floor(Math.random() * explosionUrls.length)]
    img.alt = ''
    el.appendChild(img)
    blastLayer.appendChild(el)

    const size = gsap.utils.random(minSize, maxSize) * gsap.utils.random(0.8, 1.35)
    gsap.set(el, {
      left: x,
      top: y,
      width: size,
      height: size,
      xPercent: -50,
      yPercent: -50,
      scale: 0.2,
      opacity: 0,
      rotation: gsap.utils.random(0, 360),
    })
    gsap
      .timeline({ onComplete: () => el.remove() })
      .to(el, { opacity: 1, scale: 1, duration: 0.09, ease: 'power2.out' })
      .to(
        el,
        {
          scale: 1.32,
          rotation: `+=${gsap.utils.random(10, 30)}`,
          duration: 0.48,
          ease: 'power2.out',
        },
        0.02,
      )
      .to(el, { opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.23)
  }

  return { burst, spawnMuzzleFlash, spawnExplosion }
}
