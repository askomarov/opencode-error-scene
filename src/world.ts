import gsap from 'gsap'
import type { SoundEngine } from './audio'
import { markSkipBoot } from './boot'
import { CARDS, type CardSpec } from './cards'
import type { Effects } from './effects'
import { ICONS } from './icons'
import type { StageEls } from './stage'

export interface World {
  start: () => void
  onCardDestroyed: () => void
  showDefeat: () => void
}

export function createWorld(options: {
  els: Pick<
    StageEls,
    | 'world'
    | 'cardsLayer'
    | 'ending'
    | 'endingMain'
    | 'endingSub'
    | 'victory'
    | 'victoryBugs'
    | 'victoryBtn'
    | 'defeat'
    | 'defeatScore'
    | 'defeatRemaining'
    | 'defeatBugs'
    | 'defeatBtn'
    | 'hud'
    | 'errorCountEl'
    | 'combatErrorsEl'
  >
  sound: SoundEngine
  effects: Effects
  revealGun: () => void
  disarmGun: () => void
  bugsDowned: () => number
  scoreValue: () => number
}): World {
  const { els, sound, effects, revealGun, disarmGun, bugsDowned, scoreValue } =
    options
  const {
    world,
    cardsLayer,
    ending,
    endingMain,
    endingSub,
    victory,
    victoryBugs,
    victoryBtn,
    defeat,
    defeatScore,
    defeatRemaining,
    defeatBugs,
    defeatBtn,
    hud,
    errorCountEl,
    combatErrorsEl,
  } = els
  const { reducedMotion, flash, shake, showToast } = effects

  let alive = 0
  let spawned = 0
  let won = false
  let lost = false
  let glitchInterval: number | null = null

  function paintAlive(pulseColor: string) {
    errorCountEl.textContent = alive.toString().padStart(2, '0')
    combatErrorsEl.textContent = alive.toString().padStart(2, '0')
    gsap.fromTo(
      errorCountEl,
      { scale: 1.35, color: pulseColor },
      { scale: 1, color: '#f3efe8', duration: 0.5, ease: 'power2.out' },
    )
    sound.setTension(alive / CARDS.length)
  }

  function renderCard(spec: CardSpec) {
    return `
    <article class="card card--${spec.variant}">
      <div class="card__inner">
        <header class="card__head">
          <span class="card__icon">${ICONS[spec.icon]}</span>
          <h3 class="card__title">${spec.title}</h3>
          <button class="card__close" type="button" aria-label="Dismiss ${spec.title}">${ICONS.close}</button>
        </header>
        <div class="card__body">${spec.body}</div>
      </div>
    </article>
  `
  }

  function floatCard(card: HTMLElement) {
    const inner = card.querySelector<HTMLElement>('.card__inner')
    if (!inner || reducedMotion) return
    gsap.to(inner, {
      y: gsap.utils.random(-5, 5),
      rotation: gsap.utils.random(-0.4, 0.4),
      duration: gsap.utils.random(3.2, 5.8),
      delay: gsap.utils.random(0, 1.2),
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    })
  }

  function spawnCard(spec: CardSpec, index: number) {
    const narrow = window.innerWidth < 900
    const left = narrow
      ? spec.variant === 'danger'
        ? 50
        : 50 + (spec.x - 50) * 0.6
      : spec.x
    const top = narrow ? 50 + (spec.y - 50) * 0.9 : spec.y
    const width = narrow ? Math.max(230, spec.width * 0.74) : spec.width

    cardsLayer.insertAdjacentHTML('beforeend', renderCard(spec))
    const card = cardsLayer.lastElementChild as HTMLElement
    card.style.left = `${left}%`
    card.style.top = `${top}%`
    card.style.width = `min(${width}px, 88vw)`
    card.style.zIndex = `${
      narrow && spec.variant === 'danger' ? 60 : 10 + index
    }`
    card.dataset.rot = String(spec.rot)
    card.classList.add('is-visible')

    const fromRot = spec.rot + gsap.utils.random(-11, 11)
    gsap.set(card, {
      xPercent: -50,
      yPercent: -50,
      rotation: fromRot,
      scale: 0.68,
      y: 46,
      opacity: 0,
      filter: 'blur(10px)',
    })

    gsap.to(card, {
      opacity: 1,
      scale: 1,
      rotation: spec.rot,
      y: 0,
      filter: 'blur(0px)',
      duration: reducedMotion ? 0.28 : 0.75,
      ease: reducedMotion ? 'power2.out' : 'back.out(1.6)',
      onComplete: () => {
        gsap.set(card, { clearProps: 'filter' })
        floatCard(card)
      },
    })

    sound.pop(left, index)
    if (!reducedMotion) shake(cardsLayer, Math.min(4 + index * 0.9, 14))
    if (index === 4 || index === 9 || index === 13) {
      window.setTimeout(() => {
        sound.glitch(0.7)
        flash(0.18, 0.4)
      }, 120)
    }

    spawned += 1
    alive += 1
    paintAlive('#ff3444')
  }

  function pulseRandomCard() {
    const cards = Array.from(
      cardsLayer.querySelectorAll<HTMLElement>('.card:not([data-shattering="1"])'),
    )
    if (cards.length === 0) return
    const card = cards[Math.floor(Math.random() * cards.length)]
    const rot = Number(card.dataset.rot ?? 0)
    gsap.fromTo(
      card,
      {
        x: gsap.utils.random(-4, 4),
        rotation: rot + gsap.utils.random(-1.1, 1.1),
      },
      { x: 0, rotation: rot, duration: 0.28, ease: 'steps(3)' },
    )
  }

  function showVictory() {
    if (won || lost) return
    won = true

    if (glitchInterval !== null) {
      window.clearInterval(glitchInterval)
      glitchInterval = null
    }

    disarmGun()
    sound.setTension(0)
    flash(0.22, 0.7)

    ending.classList.add('ending--win')
    ending.setAttribute('aria-hidden', 'false')
    endingMain.textContent = 'ALL CLEAR'
    endingSub.textContent = 'EVERY ERROR DEFEATED'
    ending.style.visibility = 'visible'
    gsap.fromTo(
      ending,
      { opacity: 0.4, y: -8 },
      { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out' },
    )
    gsap.to('.world__watermark', { opacity: 0.04, duration: 1.2 })

    const downed = bugsDowned()
    if (downed > 0) {
      const label = downed === 1 ? 'bug' : 'bugs'
      victoryBugs.hidden = false
      victoryBugs.textContent = `Nice shooting. You also destroyed ${downed} ${label}.`
    }

    victory.style.visibility = 'visible'
    victory.setAttribute('aria-hidden', 'false')
    gsap.fromTo(
      victory,
      { opacity: 0 },
      { opacity: 1, duration: 0.45, ease: 'power2.out' },
    )
    gsap.fromTo(
      '.victory__card',
      { opacity: 0, y: 18, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out', delay: 0.08 },
    )
  }

  function showDefeat() {
    if (lost || won) return
    lost = true

    if (glitchInterval !== null) {
      window.clearInterval(glitchInterval)
      glitchInterval = null
    }

    disarmGun()
    sound.setTension(0)
    sound.defeat()
    flash(0.34, 1.1)
    shake(cardsLayer, 16)

    ending.classList.remove('ending--win')
    ending.classList.add('ending--lost')
    ending.setAttribute('aria-hidden', 'false')
    endingMain.textContent = 'SIGNAL LOST'
    endingSub.textContent = 'THE VIRUSES HAVE TAKEN OVER'
    ending.style.visibility = 'visible'
    gsap.fromTo(
      ending,
      { opacity: 0.3, y: -10 },
      { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' },
    )
    gsap.to('.world__watermark', { opacity: 0.16, duration: 1.4 })

    defeatScore.textContent = scoreValue().toString().padStart(4, '0')
    defeatRemaining.textContent = alive.toString().padStart(2, '0')
    defeatBugs.textContent = bugsDowned().toString()

    defeat.style.visibility = 'visible'
    defeat.setAttribute('aria-hidden', 'false')
    gsap.fromTo(
      defeat,
      { opacity: 0 },
      { opacity: 1, duration: 0.5, ease: 'power2.out' },
    )
    gsap.fromTo(
      '.defeat__card',
      { opacity: 0, y: 22, scale: 0.93, rotation: -0.6 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        rotation: 0,
        duration: 0.75,
        ease: 'power3.out',
        delay: 0.1,
      },
    )
  }

  function onCardDestroyed() {
    if (won || lost || alive <= 0) return
    alive -= 1
    paintAlive('#4adf7a')
    if (alive === 0 && spawned === CARDS.length) showVictory()
  }

  function showEnding() {
    sound.finale()
    flash(0.3, 0.9)
    shake(cardsLayer, 15)
    ending.style.visibility = 'visible'
    ending.setAttribute('aria-hidden', 'false')
    gsap.fromTo(
      ending,
      { opacity: 0, y: -16 },
      { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' },
    )
    gsap.to('.world__watermark', { opacity: 0.12, duration: 2.5 })
    window.setTimeout(revealGun, 900)

    glitchInterval = window.setInterval(() => {
      if (won || lost) return
      if (Math.random() > 0.35) {
        sound.glitch(0.5)
        flash(0.08 + Math.random() * 0.12, 0.35)
        pulseRandomCard()
      }
    }, 4200)
  }

  function spawnSequence() {
    const base = 640
    const gap = 420
    CARDS.forEach((spec, index) => {
      window.setTimeout(() => spawnCard(spec, index), base + index * gap)
    })
    window.setTimeout(showEnding, base + (CARDS.length - 1) * gap + 1500)
  }

  function start() {
    world.style.visibility = 'visible'
    document.body.classList.add('is-live')
    gsap.to(world, { opacity: 1, duration: 1.1, ease: 'power2.out' })
    gsap.fromTo(
      '.world__watermark',
      { opacity: 0, scale: 1.08 },
      { opacity: 0.075, scale: 1, duration: 3, ease: 'power2.out' },
    )
    gsap.to(hud, { opacity: 1, duration: 0.8, delay: 0.4 })
    spawnSequence()
  }

  victoryBtn.addEventListener('click', () => {
    markSkipBoot()
    window.location.reload()
  })

  defeatBtn.addEventListener('click', () => {
    markSkipBoot()
    window.location.reload()
  })

  cardsLayer.addEventListener('click', (event) => {
    const target = event.target as HTMLElement
    const card = target.closest<HTMLElement>('.card')
    if (!card || card.dataset.shattering === '1') return

    const close = target.closest<HTMLElement>('.card__close')
    const action = target.closest<HTMLButtonElement>('.card__btn, .card__link')

    if (!close && !action) return
    event.preventDefault()

    sound.glitch(0.7)
    const rot = Number(card.dataset.rot ?? 0)
    gsap.to(card, {
      keyframes: [
        { x: -8, rotation: rot - 1.4, duration: 0.055 },
        { x: 8, rotation: rot + 1.2, duration: 0.055 },
        { x: -5, rotation: rot - 0.8, duration: 0.055 },
        { x: 3, rotation: rot + 0.4, duration: 0.055 },
        { x: 0, rotation: rot, duration: 0.18, ease: 'power2.out' },
      ],
    })

    const rect = card.getBoundingClientRect()
    showToast(
      close ? 'ACTION BLOCKED' : 'PLEASE STOP',
      rect.left + rect.width / 2,
      rect.top - 14,
    )

    if (action) {
      const original = action.textContent ?? ''
      action.textContent = 'DENIED'
      window.setTimeout(() => {
        action.textContent = original
      }, 900)
    }
  })

  return { start, onCardDestroyed, showDefeat }
}
