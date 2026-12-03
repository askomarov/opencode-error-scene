import gsap from 'gsap'

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

let shakeTl: ReturnType<typeof gsap.timeline> | null = null

export function flash(intensity = 0.2, duration = 0.45) {
  gsap.fromTo(
    '#flash',
    { opacity: intensity },
    { opacity: 0, duration, ease: 'power2.out', overwrite: 'auto' },
  )
}

export function shake(target: Element, amount = 8) {
  if (reducedMotion) return
  shakeTl?.kill()
  const tl = gsap.timeline()
  for (let i = 0; i < 7; i += 1) {
    tl.to(target, {
      x: gsap.utils.random(-amount, amount),
      y: gsap.utils.random(-amount * 0.55, amount * 0.55),
      duration: 0.035,
      ease: 'none',
    })
  }
  tl.to(target, { x: 0, y: 0, duration: 0.16, ease: 'power2.out' })
  shakeTl = tl
}

export function showToast(text: string, x: number, y: number) {
  const el = document.createElement('div')
  el.className = 'micro-toast'
  el.textContent = text
  document.body.appendChild(el)
  gsap.set(el, {
    left: Math.max(90, Math.min(window.innerWidth - 90, x)),
    top: Math.max(14, Math.min(window.innerHeight - 50, y)),
    xPercent: -50,
  })
  gsap.fromTo(
    el,
    { opacity: 0, y: 6, scale: 0.92 },
    { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: 'back.out(2.4)' },
  )
  gsap.to(el, {
    opacity: 0,
    y: -8,
    duration: 0.3,
    delay: 1.05,
    onComplete: () => el.remove(),
  })
}

export type Effects = {
  reducedMotion: boolean
  flash: typeof flash
  shake: typeof shake
  showToast: typeof showToast
}

export function createEffects(): Effects {
  return { reducedMotion, flash, shake, showToast }
}
