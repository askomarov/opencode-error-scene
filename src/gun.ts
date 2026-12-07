import gsap from 'gsap'
import type { SoundEngine } from './audio'
import type { Fx } from './fx'
import type { StageEls } from './stage'

export type FaceMood = 'ok' | 'hurt' | 'critical' | 'down' | 'reload'

export interface GunState {
  ammo: number
  magSize: number
  health: number
  maxHealth: number
  reloading: boolean
  mood: FaceMood
}

export interface ImpactResult {
  points: number
  destroyed: boolean
}

export interface Gun {
  reveal: () => void
  disarm: () => void
  reload: () => void
}

const MAG_SIZE = 12
const MAX_HEALTH = 100
const RELOAD_MS = 1050
const AUTO_RELOAD_DELAY = 620
const MISS_HEALTH_COST = 2
const BUG_HEAL = 6
const CARD_HEAL = 3
const DRY_COOLDOWN = 450

export function createGun(options: {
  els: Pick<
    StageEls,
    'gun' | 'gunRecoil' | 'gunArm' | 'gunMuzzle' | 'crosshair' | 'crosshairInner'
  >
  sound: SoundEngine
  fx: Fx
  flash: (intensity?: number, duration?: number) => void
  onImpact: (x: number, y: number) => ImpactResult
  onState: (state: GunState) => void
  onDry: () => void
  onDefeat: () => void
}): Gun {
  const { els, sound, fx, flash, onImpact, onState, onDry, onDefeat } = options
  const { gun, gunRecoil, gunArm, gunMuzzle, crosshair, crosshairInner } = els

  let gunActive = false
  let lastShotAt = 0
  let lastDryAt = 0
  let ammo = MAG_SIZE
  let health = MAX_HEALTH
  let reloading = false
  let defeated = false
  let reloadTimer: number | null = null
  let autoReloadTimer: number | null = null

  function faceMood(): FaceMood {
    if (defeated || health <= 0) return 'down'
    if (reloading) return 'reload'
    if (health <= 30) return 'critical'
    if (health <= 65) return 'hurt'
    return 'ok'
  }

  function emit() {
    onState({
      ammo,
      magSize: MAG_SIZE,
      health,
      maxHealth: MAX_HEALTH,
      reloading,
      mood: faceMood(),
    })
  }

  const pointer = { x: window.innerWidth / 2, y: window.innerHeight * 0.4 }
  gsap.set(crosshair, {
    xPercent: -50,
    yPercent: -50,
    x: pointer.x,
    y: pointer.y,
    opacity: 0,
  })
  const setCrossX = gsap.quickSetter(crosshair, 'x', 'px')
  const setCrossY = gsap.quickSetter(crosshair, 'y', 'px')
  const aimRotate = gsap.quickTo(gunArm, 'rotation', {
    duration: 0.36,
    ease: 'power2.out',
  })
  const aimShiftX = gsap.quickTo(gunArm, 'x', {
    duration: 0.46,
    ease: 'power2.out',
  })
  const aimShiftY = gsap.quickTo(gunArm, 'y', {
    duration: 0.46,
    ease: 'power2.out',
  })

  function updateAim(clientX: number, clientY: number) {
    pointer.x = clientX
    pointer.y = clientY
    setCrossX(clientX)
    setCrossY(clientY)
    if (!gunActive) return

    const rect = gun.getBoundingClientRect()
    if (rect.width === 0) return
    const pivotX = rect.left + rect.width * 0.6
    const pivotY = rect.top + rect.height * 0.78

    // The artwork's barrel naturally points up-left, about -130deg.
    const naturalAngle = Math.atan2(-0.55 * rect.height, -0.262 * rect.width)
    const targetAngle = Math.atan2(clientY - pivotY, clientX - pivotX)
    let delta = ((targetAngle - naturalAngle) * 180) / Math.PI
    while (delta > 180) delta -= 360
    while (delta < -180) delta += 360

    aimRotate(gsap.utils.clamp(-18, 4, delta))
    aimShiftX(
      gsap.utils.clamp(
        -17,
        17,
        ((clientX - pivotX) / window.innerWidth) * 34,
      ),
    )
    aimShiftY(
      gsap.utils.clamp(
        -10,
        10,
        ((clientY - pivotY) / window.innerHeight) * 22,
      ),
    )
  }

  function startReload() {
    if (!gunActive || reloading || defeated || ammo >= MAG_SIZE) return
    reloading = true
    emit()
    sound.reload()
    if (reloadTimer !== null) window.clearTimeout(reloadTimer)
    reloadTimer = window.setTimeout(() => {
      reloadTimer = null
      if (!gunActive || defeated) {
        reloading = false
        return
      }
      ammo = MAG_SIZE
      reloading = false
      emit()
    }, RELOAD_MS)
  }

  function dryFire() {
    const now = performance.now()
    sound.dry()
    if (now - lastDryAt > DRY_COOLDOWN) {
      lastDryAt = now
      onDry()
    }
  }

  function collapse() {
    if (defeated) return
    defeated = true
    reloading = false
    if (reloadTimer !== null) {
      window.clearTimeout(reloadTimer)
      reloadTimer = null
    }
    if (autoReloadTimer !== null) {
      window.clearTimeout(autoReloadTimer)
      autoReloadTimer = null
    }
    emit()
    onDefeat()
  }

  function reveal() {
    if (gunActive) return
    gunActive = true
    emit()
    gun.style.visibility = 'visible'
    gsap.set(crosshair, { opacity: 0 })
    document.body.classList.add('gun-mode')

    gsap.fromTo(
      gun,
      { y: 160, x: 24, rotation: 3.5, opacity: 0 },
      { y: 0, x: 0, rotation: 0, opacity: 1, duration: 0.9, ease: 'power3.out' },
    )
    gsap.to(gun, {
      y: 4,
      duration: 2.8,
      delay: 1.2,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    })
    gsap.to(crosshair, { opacity: 1, duration: 0.3, delay: 0.25 })
    sound.glitch(0.35)
    updateAim(pointer.x, pointer.y)

    const coarse = window.matchMedia('(pointer: coarse)').matches
    const hint = document.createElement('div')
    hint.className = 'gun-hint'
    hint.textContent = coarse ? 'TAP // FIRE' : 'LMB // FIRE'
    document.body.appendChild(hint)
    gsap.fromTo(
      hint,
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.45, delay: 1.1 },
    )
    gsap.to(hint, {
      opacity: 0,
      duration: 0.6,
      delay: 5.5,
      onComplete: () => hint.remove(),
    })
  }

  function shoot() {
    if (!gunActive || defeated) return
    const now = performance.now()
    if (now - lastShotAt < 70) return
    lastShotAt = now

    if (reloading) {
      dryFire()
      return
    }

    if (ammo <= 0) {
      dryFire()
      startReload()
      return
    }

    ammo -= 1

    const rect = gunMuzzle.getBoundingClientRect()
    const muzzleX = rect.left + rect.width / 2
    const muzzleY = rect.top + rect.height / 2

    // Where the crosshair is pointing = where the shot lands.
    const impactX = gsap.utils.clamp(6, window.innerWidth - 6, pointer.x)
    const impactY = gsap.utils.clamp(6, window.innerHeight - 6, pointer.y)

    sound.shot((muzzleX / window.innerWidth) * 100)

    // The muzzle blast sits behind the viewmodel; the hit blast sits at the crosshair.
    fx.spawnExplosion(muzzleX, muzzleY, 100, 140)
    fx.spawnExplosion(impactX, impactY, 165, 235)
    fx.spawnMuzzleFlash(muzzleX, muzzleY)
    fx.burst(impactX, impactY)
    fx.burst(muzzleX, muzzleY, 0.35)
    flash(0.06, 0.18)

    const result = onImpact(impactX, impactY)
    if (result.points > 0) {
      health = Math.min(MAX_HEALTH, health + BUG_HEAL)
    } else if (result.destroyed) {
      health = Math.min(MAX_HEALTH, health + CARD_HEAL)
    } else {
      // Missing costs integrity: lives only run out on wasted shots.
      health = Math.max(0, health - MISS_HEALTH_COST)
    }

    if (health <= 0 && gunActive) {
      collapse()
    } else {
      emit()
    }

    if (ammo === 0 && !defeated && gunActive) {
      if (autoReloadTimer !== null) window.clearTimeout(autoReloadTimer)
      autoReloadTimer = window.setTimeout(() => {
        autoReloadTimer = null
        startReload()
      }, AUTO_RELOAD_DELAY)
    }

    gsap.killTweensOf(gunRecoil)
    gsap
      .timeline()
      .to(gunRecoil, {
        y: 15,
        x: -5,
        rotation: -1.6,
        duration: 0.055,
        ease: 'power2.out',
      })
      .to(gunRecoil, {
        y: 0,
        x: 0,
        rotation: 0,
        duration: 0.38,
        ease: 'elastic.out(1, 0.45)',
      })

    gsap.killTweensOf(crosshairInner)
    gsap.fromTo(
      crosshairInner,
      { scale: 1.38 },
      { scale: 1, duration: 0.28, ease: 'power3.out' },
    )
  }

  window.addEventListener(
    'pointermove',
    (event) => {
      updateAim(event.clientX, event.clientY)
    },
    { passive: true },
  )

  window.addEventListener('pointerdown', (event) => {
    if (!gunActive) return
    const target = event.target
    if (target instanceof Element && target.closest('.hud, .combat-hud')) return
    updateAim(event.clientX, event.clientY)
    shoot()
  })

  window.addEventListener('keydown', (event) => {
    if (!gunActive || event.repeat) return
    if (event.key.toLowerCase() !== 'r') return
    event.preventDefault()
    startReload()
  })

  function disarm() {
    if (!gunActive) return
    gunActive = false
    defeated = false
    reloading = false
    if (reloadTimer !== null) {
      window.clearTimeout(reloadTimer)
      reloadTimer = null
    }
    if (autoReloadTimer !== null) {
      window.clearTimeout(autoReloadTimer)
      autoReloadTimer = null
    }
    emit()
    document.body.classList.remove('gun-mode')
    gsap.killTweensOf(gun)
    gsap.killTweensOf(gunRecoil)
    gsap.killTweensOf(crosshair)
    gsap.to(gun, { opacity: 0, y: 40, duration: 0.45, ease: 'power2.in' })
    gsap.to(crosshair, { opacity: 0, duration: 0.25 })
    window.setTimeout(() => {
      gun.style.visibility = 'hidden'
    }, 480)
  }

  emit()

  return { reveal, disarm, reload: startReload }
}
