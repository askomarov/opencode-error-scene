import gsap from 'gsap'
import type { SoundEngine } from './audio'
import type { Effects } from './effects'
import type { StageEls } from './stage'

const SKIP_BOOT_KEY = 'opencode-skip-boot'

export function markSkipBoot() {
  try {
    sessionStorage.setItem(SKIP_BOOT_KEY, '1')
  } catch {
    /* private mode / blocked storage — full boot is fine */
  }
}

function consumeSkipBoot() {
  try {
    if (sessionStorage.getItem(SKIP_BOOT_KEY) !== '1') return false
    sessionStorage.removeItem(SKIP_BOOT_KEY)
    return true
  } catch {
    return false
  }
}

export function startBoot(
  els: Pick<
    StageEls,
    | 'boot'
    | 'bootMain'
    | 'bootEyebrow'
    | 'bootSub'
    | 'bootTitle'
    | 'statusEl'
    | 'pctEl'
    | 'meterFill'
    | 'bootLog'
    | 'startWrap'
    | 'startBtn'
    | 'bootClock'
  >,
  effects: Effects,
) {
  const {
    boot,
    bootMain,
    bootEyebrow,
    bootSub,
    bootTitle,
    statusEl,
    pctEl,
    meterFill,
    bootLog,
    startWrap,
    startBtn,
    bootClock,
  } = els
  const { reducedMotion, flash, shake } = effects
  const skipProgress = consumeSkipBoot()

  gsap.from('.boot__main', {
    opacity: 0,
    y: 26,
    duration: skipProgress ? 0.45 : 1.1,
    delay: skipProgress ? 0 : 0.15,
    ease: 'power3.out',
  })
  gsap.from(['.boot__meta', '.boot__foot'], {
    opacity: 0,
    duration: skipProgress ? 0.4 : 0.9,
    delay: skipProgress ? 0.05 : 0.4,
    ease: 'power2.out',
  })

  const progress = { value: skipProgress ? 100 : 0 }

  function paintProgress() {
    const value = Math.max(0, Math.min(100, progress.value))
    pctEl.textContent = `${Math.floor(value).toString().padStart(2, '0')}%`
    meterFill.style.width = `${value}%`
  }
  paintProgress()

  function setStatus(text: string) {
    statusEl.textContent = text
    gsap.fromTo(statusEl, { opacity: 0.25 }, { opacity: 1, duration: 0.4 })
  }

  function addLog(text: string, bad = false) {
    const line = document.createElement('div')
    line.className = `log-line${bad ? ' is-bad' : ''}`
    line.textContent = text
    bootLog.appendChild(line)
    while (bootLog.children.length > 4) bootLog.firstElementChild?.remove()
    gsap.from(line, { opacity: 0, x: -10, duration: 0.3, ease: 'power2.out' })
  }

  function bootGlitch(intensity = 1) {
    if (reducedMotion) return
    flash(0.1 * intensity, 0.24)
    gsap.fromTo(
      bootMain,
      { x: -5 * intensity, skewX: 1.5 * intensity },
      { x: 0, skewX: 0, duration: 0.26, ease: 'steps(4)' },
    )
    gsap.fromTo(
      bootTitle,
      { opacity: 0.35 },
      { opacity: 1, duration: 0.2, ease: 'steps(3)' },
    )
  }

  function bootFailed() {
    meterFill.classList.add('is-danger')
    statusEl.classList.add('is-danger')
    bootTitle.classList.add('is-corrupted')
    boot.classList.add('is-failed')
    document.body.classList.add('is-armed')
    bootEyebrow.textContent = 'CRITICAL FAILURE DETECTED'
    bootSub.textContent = 'RECOVERY FAILED // MANUAL OVERRIDE REQUIRED'
    statusEl.textContent = 'INTEGRITY COMPROMISED'
    addLog('this was not your machine', true)
    flash(0.4, 0.8)
    shake(bootMain, 10)

    startWrap.style.visibility = 'visible'
    gsap.fromTo(
      startWrap,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out', delay: 0.25 },
    )
    gsap.fromTo(
      startBtn,
      { scale: 0.94 },
      { scale: 1, duration: 1.1, ease: 'elastic.out(1, 0.42)', delay: 0.4 },
    )
  }

  if (skipProgress) {
    addLog('cold boot: node 07 online')
    addLog('verify /system/integrity ... FAILED', true)
    addLog('recover user profile ... 0 found', true)
    addLog('open listening socket ... :666', true)
    window.setTimeout(bootFailed, 180)
  } else {
    const progressTl = gsap.timeline({
      delay: 0.9,
      defaults: { ease: 'power2.inOut' },
      onUpdate: paintProgress,
    })

    progressTl
      .call(() => {
        setStatus('MOUNTING /DEV/VOID')
        addLog('cold boot: node 07 online')
      })
      .to(progress, { value: 19, duration: 1.15, ease: 'sine.inOut' })
      .call(() => addLog('mount /dev/void ... ok'))
      .to(progress, { value: 43, duration: 1.05, ease: 'power1.inOut' })
      .call(() => {
        setStatus('VERIFYING INTEGRITY')
        addLog('verify /system/integrity ... FAILED', true)
        bootGlitch(0.55)
      })
      .to(progress, { value: 40, duration: 0.16, ease: 'none' })
      .to(progress, { value: 64, duration: 0.95 })
      .call(() => {
        setStatus('SCANNING MEMORY')
        addLog('recover user profile ... 0 found', true)
      })
      .to(progress, { value: 61, duration: 0.22, ease: 'none' })
      .to(progress, { value: 87, duration: 1.05, ease: 'power2.in' })
      .call(() => {
        setStatus('APPLYING OVERRIDE')
        addLog('open listening socket ... :666', true)
        bootGlitch(0.8)
      })
      .to(progress, { value: 100, duration: 1.35, ease: 'power2.out' })
      .call(bootFailed)

    progressTl.timeScale(1.12)
  }

  /* Frozen-feeling clock. It does not quite tick like a real one. */
  let clockSeconds = 12
  window.setInterval(() => {
    clockSeconds = (clockSeconds + 1) % 60
    bootClock.textContent = `03:33:${clockSeconds.toString().padStart(2, '0')}`
  }, 1400)
}

export function bindStart(
  els: Pick<StageEls, 'boot' | 'bootMain' | 'startBtn' | 'startLabel'>,
  sound: SoundEngine,
  effects: Effects,
  onEnter: () => void,
) {
  const { boot, bootMain, startBtn, startLabel } = els
  const { flash, shake } = effects
  let started = false

  startBtn.addEventListener('click', async () => {
    if (started) return
    started = true
    startBtn.disabled = true
    startLabel.textContent = 'ENTERING'
    try {
      await sound.init()
    } catch {
      /* the visuals work even if the browser refuses to make a sound */
    }
    sound.ignite()
    flash(0.55, 1)
    shake(bootMain, 16)

    gsap
      .timeline()
      .to(
        bootMain,
        { filter: 'blur(6px)', opacity: 0, scale: 0.98, duration: 0.55, ease: 'power2.in' },
        0.12,
      )
      .to(['.boot__meta', '.boot__foot'], { opacity: 0, duration: 0.4 }, 0.24)
      .to(boot, {
        opacity: 0,
        duration: 0.4,
        delay: 0.18,
        onComplete: () => {
          boot.style.display = 'none'
        },
      })

    window.setTimeout(onEnter, 780)
  })

  return {
    get started() {
      return started
    },
  }
}
