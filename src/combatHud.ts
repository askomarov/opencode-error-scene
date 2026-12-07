import gsap from 'gsap'
import type { GunState } from './gun'
import type { StageEls } from './stage'

export interface CombatHud {
  update: (state: GunState) => void
  setScore: (score: number) => void
  setBugs: (bugs: number) => void
  setErrors: (errors: number) => void
  onReload: (handler: () => void) => void
}

type HudEls = Pick<
  StageEls,
  | 'combatHud'
  | 'combatErrorsEl'
  | 'combatScoreEl'
  | 'combatBugsEl'
  | 'ammoCountEl'
  | 'ammoPipsEl'
  | 'reloadBtn'
  | 'weaponStateEl'
  | 'healthCountEl'
  | 'healthPctEl'
  | 'healthFillEl'
  | 'combatHealthSeg'
  | 'combatFace'
>

const clampPct = (value: number) => Math.max(0, Math.min(100, Math.round(value)))

export function createCombatHud(els: HudEls): CombatHud {
  const {
    combatHud,
    combatErrorsEl,
    combatScoreEl,
    combatBugsEl,
    ammoCountEl,
    ammoPipsEl,
    reloadBtn,
    weaponStateEl,
    healthCountEl,
    healthPctEl,
    healthFillEl,
    combatHealthSeg,
    combatFace,
  } = els

  let pipCount = -1
  let lastAmmo: number | null = null
  let lastHealth: number | null = null
  let lastScore: number | null = null
  let lastBugs: number | null = null
  let lastErrors: number | null = null
  let reloadHandler: (() => void) | null = null

  function pop(el: HTMLElement, color: string, scale = 1.18) {
    gsap.killTweensOf(el)
    gsap.fromTo(
      el,
      { scale, color },
      {
        scale: 1,
        duration: 0.42,
        ease: 'power2.out',
        clearProps: 'scale,color',
      },
    )
  }

  function renderPips(magSize: number, ammo: number) {
    if (pipCount !== magSize) {
      ammoPipsEl.replaceChildren()
      for (let i = 0; i < magSize; i += 1) {
        const pip = document.createElement('i')
        pip.className = 'ammo-pip'
        ammoPipsEl.appendChild(pip)
      }
      pipCount = magSize
    }
    const pips = ammoPipsEl.children
    for (let i = 0; i < pips.length; i += 1) {
      pips[i].classList.toggle('is-spent', i >= ammo)
    }
  }

  function update(state: GunState) {
    const { ammo, magSize, health, maxHealth, reloading, mood } = state
    const pct = clampPct((health / maxHealth) * 100)

    if (lastAmmo !== ammo) {
      ammoCountEl.textContent = String(ammo).padStart(2, '0')
      if (lastAmmo !== null && ammo < lastAmmo) pop(ammoCountEl, '#ffb02e', 1.12)
      if (lastAmmo !== null && ammo > lastAmmo) pop(ammoCountEl, '#8df0ad', 1.12)
      lastAmmo = ammo
    }

    renderPips(magSize, ammo)
    reloadBtn.classList.toggle('is-empty', ammo === 0 && !reloading)
    reloadBtn.classList.toggle('is-reloading', reloading)

    if (reloading) {
      weaponStateEl.textContent = 'RELOADING'
      weaponStateEl.dataset.state = 'reloading'
    } else if (ammo === 0) {
      weaponStateEl.textContent = 'EMPTY'
      weaponStateEl.dataset.state = 'empty'
    } else {
      weaponStateEl.textContent = 'READY'
      weaponStateEl.dataset.state = 'ready'
    }

    if (lastHealth !== health) {
      healthCountEl.textContent = String(pct)
      healthPctEl.textContent = String(pct)
      healthFillEl.style.width = `${pct}%`
      if (lastHealth !== null) {
        pop(healthCountEl, health > lastHealth ? '#8df0ad' : '#ff5a64', 1.2)
      }
      lastHealth = health
    }

    combatHealthSeg.classList.toggle('is-mid', pct > 35 && pct <= 65)
    combatHealthSeg.classList.toggle('is-low', pct <= 35)
    combatHud.classList.toggle('is-critical', pct <= 35)
    combatFace.dataset.mood = mood
  }

  function setScore(score: number) {
    const padded = score.toString().padStart(4, '0')
    if (padded === combatScoreEl.textContent) return
    combatScoreEl.textContent = padded
    if (lastScore !== null) pop(combatScoreEl, '#d8ffe8', 1.16)
    lastScore = score
  }

  function setBugs(bugs: number) {
    if (lastBugs === bugs) return
    combatBugsEl.textContent = String(bugs)
    if (lastBugs !== null) pop(combatBugsEl, '#ffb02e', 1.2)
    lastBugs = bugs
  }

  function setErrors(errors: number) {
    if (lastErrors === errors) return
    combatErrorsEl.textContent = String(errors).padStart(2, '0')
    if (lastErrors !== null) pop(combatErrorsEl, '#ff7a84', 1.15)
    lastErrors = errors
  }

  reloadBtn.addEventListener('click', () => reloadHandler?.())

  setScore(0)
  setBugs(0)
  setErrors(0)

  return {
    update,
    setScore,
    setBugs,
    setErrors,
    onReload: (handler) => {
      reloadHandler = handler
    },
  }
}
