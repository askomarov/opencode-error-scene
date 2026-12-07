import './style.css'
import { SoundEngine } from './audio'
import gunSrc from './assets/gun.webp'
import bugSrc1 from './assets/bug/fly-bug-frame-1.jpg'
import bugSrc2 from './assets/bug/fly-bug-frame-2.jpg'
import bugSrc3 from './assets/bug/fly-bug-frame-3.jpg'
import explosionSrc1 from './assets/2d-exp-1.webp'
import explosionSrc2 from './assets/2d-exp-2.webp'
import explosionSrc3 from './assets/2d-exp-3.webp'
import { bindStart, startBoot } from './boot'
import { createBugs } from './bugs'
import { CARDS } from './cards'
import { createCombatHud } from './combatHud'
import { createEffects } from './effects'
import { createFx } from './fx'
import { createGun } from './gun'
import { shatterAt } from './shatter'
import { queryStage, renderStage } from './stage'
import { createWorld } from './world'

console.log(
  '%cAskom.dev%c // Recovery Console',
  'background:#d21f2c;color:#fff;font-weight:800;padding:4px 8px;border-radius:4px 0 0 4px;font-family:ui-monospace,monospace;letter-spacing:0.08em;',
  'background:#17161a;color:#f2eee8;font-weight:600;padding:4px 10px;border-radius:0 4px 4px 0;font-family:ui-monospace,monospace;letter-spacing:0.12em;',
)
console.log(
  '%cThis page is fiction and entertainment only.\nNothing here is a real system error, security alert, or support tool.\nRelax, shoot the windows, have fun.',
  'display:block;background:#17161a;color:#f2eee8;font-family:ui-monospace,monospace;font-size:14px;line-height:1.55;padding:12px 14px;border-radius:6px;border-left:4px solid #d21f2c;',
)

const sound = new SoundEngine()
const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = renderStage(gunSrc, CARDS.length)

const els = queryStage()
const effects = createEffects()
const combatHud = createCombatHud(els)
const fx = createFx(els, [explosionSrc1, explosionSrc2, explosionSrc3])
const bugs = createBugs({
  frames: [bugSrc1, bugSrc2, bugSrc3],
  layer: els.bugsLayer,
})
let score = 0
let bugsDowned = 0
let reportDestroyed = () => {}
let showDefeatScreen = () => {}
const gun = createGun({
  els,
  sound,
  fx,
  flash: effects.flash,
  onState: combatHud.update,
  onDry: () => {
    effects.showToast('EMPTY // PRESS R', window.innerWidth / 2, window.innerHeight - 150)
  },
  onDefeat: () => {
    showDefeatScreen()
  },
  onImpact: (x, y) => {
    const pts = bugs.tryHit(x, y)
    if (pts) {
      bugsDowned += 1
      score += pts
      els.scoreEl.textContent = score.toString().padStart(4, '0')
      combatHud.setScore(score)
      combatHud.setBugs(bugsDowned)
      effects.showToast(`+${pts}`, x, y)
    }
    const destroyed = shatterAt(x, y)
    if (destroyed) reportDestroyed()
    return { points: pts, destroyed }
  },
})
combatHud.onReload(() => gun.reload())
const world = createWorld({
  els,
  sound,
  effects,
  revealGun: () => {
    gun.reveal()
    bugs.start()
  },
  disarmGun: () => {
    bugs.stop()
    gun.disarm()
  },
  bugsDowned: () => bugsDowned,
  scoreValue: () => score,
})
reportDestroyed = () => world.onCardDestroyed()
showDefeatScreen = () => world.showDefeat()

startBoot(els, effects)
const session = bindStart(els, sound, effects, () => world.start())

function toggleMute() {
  const next = !sound.isMuted
  sound.setMuted(next)
  els.muteBtn.textContent = next ? 'SOUND OFF' : 'SOUND ON'
  els.muteBtn.classList.toggle('is-muted', next)
  els.combatMuteBtn.classList.toggle('is-muted', next)
  els.combatMuteBtn.setAttribute('aria-pressed', String(next))
}

function resetScene() {
  window.location.reload()
}

els.muteBtn.addEventListener('click', toggleMute)
els.combatMuteBtn.addEventListener('click', toggleMute)
els.resetBtn.addEventListener('click', resetScene)
els.combatResetBtn.addEventListener('click', resetScene)

window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !session.started) return
  sound.glitch(0.9)
  effects.flash(0.2, 0.4)
  effects.shake(els.cardsLayer, 10)
  effects.showToast('NOTHING TO ESCAPE', window.innerWidth / 2, window.innerHeight / 2)
})
