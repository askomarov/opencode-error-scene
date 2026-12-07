const pistolIcon = `<svg viewBox="0 0 64 34" fill="none" aria-hidden="true">
  <path d="M7 9h34l7 4v7H28l-3 5H12l4-9H7V9Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
  <path d="M41 20h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  <path d="M19 25v5M35 25v5" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".55"/>
  <path d="M14 13h18" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".45"/>
</svg>`

export function renderStage(gunSrc: string, cardCount: number) {
  return `
  <div class="stage">
    <div class="bg" aria-hidden="true">
      <div class="bg__glow"></div>
      <div class="bg__grain"></div>
      <div class="bg__scanlines"></div>
      <div class="bg__vignette"></div>
    </div>

    <section class="boot" id="boot">
      <div class="boot__meta">
        <span class="boot__rec"><i></i> RECOVERY CONSOLE // NODE-07</span>
        <span>SESSION 000000</span>
      </div>

      <div class="boot__main">
        <div class="boot__eyebrow" id="bootEyebrow">SYSTEM RECOVERY UTILITY</div>
        <h1 class="boot__title glitch" id="bootTitle" data-text="OPENCODE">OPENCODE</h1>
        <p class="boot__sub" id="bootSub">RECLAIMING YOUR WORKSPACE</p>

        <div class="meter">
          <div class="meter__row">
            <span class="meter__status" id="status">INITIALIZING</span>
            <span class="meter__pct" id="pct">00%</span>
          </div>
          <div class="meter__track">
            <div class="meter__fill" id="meterFill"></div>
            <div class="meter__ticks"></div>
          </div>
        </div>

        <div class="boot__log" id="bootLog" aria-live="polite"></div>

        <div class="boot__start" id="startWrap">
          <button class="start-btn" id="startBtn" type="button">
            <span class="start-btn__label" id="startLabel" data-text="START">START</span>
          </button>
          <p class="start-note">BY CONTINUING YOU ACCEPT WHAT HAPPENS NEXT</p>
        </div>
      </div>

      <div class="boot__foot">
        <span class="boot__warn"><i></i> DO NOT TURN OFF YOUR DEVICE</span>
        <span id="bootClock">03:33:12</span>
      </div>
    </section>

    <section class="world" id="world" aria-live="polite">
      <div class="world__watermark" aria-hidden="true"><span>SYSTEM</span><span>FAILURE</span></div>
      <div class="cards" id="cards"></div>
      <div class="ending" id="ending" aria-hidden="true">
        <span class="ending__dot" id="endingDot"></span>
        <span class="ending__main" id="endingMain">IT IS STILL RUNNING</span>
        <span class="ending__sub" id="endingSub">DO NOT CLOSE THESE WINDOWS</span>
      </div>
    </section>

    <div class="victory" id="victory" aria-hidden="true">
      <div class="victory__card">
        <p class="victory__eyebrow">RECOVERY COMPLETE</p>
        <h2 class="victory__title">ALL CLEAR</h2>
        <p class="victory__body">Every error is gone. The console is quiet again.</p>
        <p class="victory__bugs" id="victoryBugs" hidden></p>
        <button class="victory__btn" id="victoryBtn" type="button">TRY AGAIN</button>
      </div>
    </div>

    <div class="defeat" id="defeat" aria-hidden="true">
      <div class="defeat__card">
        <p class="defeat__eyebrow">RECOVERY FAILED</p>
        <h2 class="defeat__title">SYSTEM BREACHED</h2>
        <p class="defeat__body">You lost the recovery session. The viruses have taken the computer.</p>
        <div class="defeat__stats">
          <div class="defeat__stat"><span>SCORE</span><b id="defeatScore">0000</b></div>
          <div class="defeat__stat"><span>ERRORS LEFT</span><b id="defeatRemaining">15</b></div>
          <div class="defeat__stat"><span>BUGS</span><b id="defeatBugs">0</b></div>
        </div>
        <p class="defeat__note">DO NOT TURN OFF YOUR DEVICE. IT BELONGS TO THEM NOW.</p>
        <button class="defeat__btn" id="defeatBtn" type="button">TRY AGAIN</button>
      </div>
    </div>

    <div class="hud" id="hud">
      <div class="hud__lead">
        <div class="hud__status"><span class="rec-dot"></span> ERRORS <b id="errCount">00</b> / ${cardCount}</div>
        <div class="hud__status hud__status--score">SCORE <b id="score">0000</b></div>
      </div>
      <div class="hud__actions">
        <button class="hud__btn" id="muteBtn" type="button">SOUND ON</button>
        <button class="hud__btn" id="resetBtn" type="button">RESET</button>
      </div>
    </div>

    <div class="bugs" id="bugs" aria-hidden="true"></div>

    <canvas class="fx" id="fx" aria-hidden="true"></canvas>

    <div class="blast-layer" id="blastLayer" aria-hidden="true"></div>
    <div class="blast-layer blast-layer--flash" id="flashLayer" aria-hidden="true"></div>

    <div class="gun" id="gun" aria-hidden="true">
      <div class="gun__recoil" id="gunRecoil">
        <div class="gun__arm" id="gunArm">
          <img class="gun__img" src="${gunSrc}" alt="" draggable="false" />
          <span class="gun__muzzle" id="gunMuzzle"></span>
        </div>
      </div>
    </div>

    <div class="crosshair" id="crosshair" aria-hidden="true">
      <div class="crosshair__inner" id="crosshairInner">
        <span class="crosshair__line crosshair__line--t"></span>
        <span class="crosshair__line crosshair__line--b"></span>
        <span class="crosshair__line crosshair__line--l"></span>
        <span class="crosshair__line crosshair__line--r"></span>
        <span class="crosshair__dot"></span>
      </div>
    </div>

    <div class="combat-hud" id="combatHud">
      <div class="combat-vignette" aria-hidden="true"></div>
      <div class="combat-hud__bar">
        <button class="combat-seg combat-ammo" id="reloadBtn" type="button" aria-label="Reload weapon">
          <span class="combat-seg__label">AMMO</span>
          <span class="combat-ammo__main">
            <span class="combat-ammo__num" id="ammoCount">12</span>
            <span class="combat-ammo__pips" id="ammoPips" aria-hidden="true"></span>
          </span>
          <span class="combat-ammo__hint"><kbd>R</kbd> RELOAD</span>
          <span class="combat-ammo__reload" aria-hidden="true"><i></i></span>
        </button>

        <div class="combat-seg combat-weapon">
          <span class="combat-seg__label">WEAPON</span>
          <span class="combat-weapon__row">
            <span class="combat-weapon__icon">${pistolIcon}</span>
            <span class="combat-weapon__name">TOY-9<span>PLASTIC SIDEARM // MK.IV</span></span>
          </span>
          <span class="combat-weapon__state" id="weaponState" data-state="ready">READY</span>
        </div>

        <div class="combat-seg combat-face-wrap">
          <span class="combat-seg__label">STATUS</span>
          <div class="combat-face" id="combatFace" data-mood="ok">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <rect class="cf-plate" x="2.5" y="2.5" width="27" height="27" rx="3.5"/>
              <path class="cf-brow cf-brow--l" d="M7.5 8.8h6"/>
              <path class="cf-brow cf-brow--r" d="M18.5 8.8h6"/>
              <rect class="cf-eye cf-eye--l" x="8" y="11.6" width="4.6" height="4.6"/>
              <rect class="cf-eye cf-eye--r" x="19.4" y="11.6" width="4.6" height="4.6"/>
              <path class="cf-mouth cf-mouth--ok" d="M10 21.8h12"/>
              <path class="cf-mouth cf-mouth--hurt" d="M10.5 23c2.2-2 10.8-2 11 0"/>
              <path class="cf-mouth cf-mouth--critical" d="M11 24.2 21 21"/>
              <path class="cf-mouth cf-mouth--down" d="M11 21.5l10 3"/>
              <path class="cf-mouth cf-mouth--reload" d="M12.5 22.2h7v3.4h-7z"/>
            </svg>
          </div>
        </div>

        <div class="combat-seg combat-health" id="combatHealthSeg">
          <span class="combat-seg__label">HEALTH</span>
          <span class="combat-health__main">
            <span class="combat-health__num" id="healthCount">100</span>
            <span class="combat-health__cross" aria-hidden="true">+</span>
          </span>
          <span class="combat-health__track"><i id="healthFill"></i></span>
          <span class="combat-health__sub"><b id="healthPct">100</b>% INTEGRITY</span>
        </div>

        <div class="combat-seg combat-score">
          <span class="combat-seg__label">SCORE</span>
          <span class="combat-score__num" id="combatScore">0000</span>
          <span class="combat-score__sub"><b id="combatBugs">0</b> BUGS &middot; <b id="combatErrors">00</b> ERR</span>
        </div>

        <div class="combat-seg combat-tools">
          <button class="combat-tool" id="combatMute" type="button" aria-label="Toggle sound">SND</button>
          <button class="combat-tool" id="combatReset" type="button" aria-label="Reset">RST</button>
        </div>
      </div>
    </div>

    <div class="flash" id="flash" aria-hidden="true"></div>
  </div>
`
}

export interface StageEls {
  boot: HTMLElement
  bootMain: HTMLElement
  bootEyebrow: HTMLElement
  bootSub: HTMLElement
  bootTitle: HTMLElement
  statusEl: HTMLElement
  pctEl: HTMLElement
  meterFill: HTMLElement
  bootLog: HTMLElement
  startWrap: HTMLElement
  startBtn: HTMLButtonElement
  startLabel: HTMLElement
  bootClock: HTMLElement
  world: HTMLElement
  cardsLayer: HTMLElement
  ending: HTMLElement
  endingMain: HTMLElement
  endingSub: HTMLElement
  victory: HTMLElement
  victoryBugs: HTMLElement
  victoryBtn: HTMLButtonElement
  defeat: HTMLElement
  defeatScore: HTMLElement
  defeatRemaining: HTMLElement
  defeatBugs: HTMLElement
  defeatBtn: HTMLButtonElement
  hud: HTMLElement
  bugsLayer: HTMLElement
  errorCountEl: HTMLElement
  scoreEl: HTMLElement
  muteBtn: HTMLButtonElement
  resetBtn: HTMLButtonElement
  gun: HTMLElement
  gunRecoil: HTMLElement
  gunArm: HTMLElement
  gunMuzzle: HTMLElement
  crosshair: HTMLElement
  crosshairInner: HTMLElement
  fxCanvas: HTMLCanvasElement
  fxCtx: CanvasRenderingContext2D
  blastLayer: HTMLElement
  flashLayer: HTMLElement
  combatHud: HTMLElement
  combatErrorsEl: HTMLElement
  combatScoreEl: HTMLElement
  combatBugsEl: HTMLElement
  ammoCountEl: HTMLElement
  ammoPipsEl: HTMLElement
  reloadBtn: HTMLButtonElement
  weaponStateEl: HTMLElement
  healthCountEl: HTMLElement
  healthPctEl: HTMLElement
  healthFillEl: HTMLElement
  combatHealthSeg: HTMLElement
  combatFace: HTMLElement
  combatMuteBtn: HTMLButtonElement
  combatResetBtn: HTMLButtonElement
}

export function queryStage(): StageEls {
  const fxCanvas = document.querySelector<HTMLCanvasElement>('#fx')!
  const fxCtx = fxCanvas.getContext('2d')!
  return {
    boot: document.querySelector<HTMLElement>('#boot')!,
    bootMain: document.querySelector<HTMLElement>('.boot__main')!,
    bootEyebrow: document.querySelector<HTMLElement>('#bootEyebrow')!,
    bootSub: document.querySelector<HTMLElement>('#bootSub')!,
    bootTitle: document.querySelector<HTMLElement>('#bootTitle')!,
    statusEl: document.querySelector<HTMLElement>('#status')!,
    pctEl: document.querySelector<HTMLElement>('#pct')!,
    meterFill: document.querySelector<HTMLElement>('#meterFill')!,
    bootLog: document.querySelector<HTMLElement>('#bootLog')!,
    startWrap: document.querySelector<HTMLElement>('#startWrap')!,
    startBtn: document.querySelector<HTMLButtonElement>('#startBtn')!,
    startLabel: document.querySelector<HTMLElement>('#startLabel')!,
    bootClock: document.querySelector<HTMLElement>('#bootClock')!,
    world: document.querySelector<HTMLElement>('#world')!,
    cardsLayer: document.querySelector<HTMLElement>('#cards')!,
    ending: document.querySelector<HTMLElement>('#ending')!,
    endingMain: document.querySelector<HTMLElement>('#endingMain')!,
    endingSub: document.querySelector<HTMLElement>('#endingSub')!,
    victory: document.querySelector<HTMLElement>('#victory')!,
    victoryBugs: document.querySelector<HTMLElement>('#victoryBugs')!,
    victoryBtn: document.querySelector<HTMLButtonElement>('#victoryBtn')!,
    defeat: document.querySelector<HTMLElement>('#defeat')!,
    defeatScore: document.querySelector<HTMLElement>('#defeatScore')!,
    defeatRemaining: document.querySelector<HTMLElement>('#defeatRemaining')!,
    defeatBugs: document.querySelector<HTMLElement>('#defeatBugs')!,
    defeatBtn: document.querySelector<HTMLButtonElement>('#defeatBtn')!,
    hud: document.querySelector<HTMLElement>('#hud')!,
    bugsLayer: document.querySelector<HTMLElement>('#bugs')!,
    errorCountEl: document.querySelector<HTMLElement>('#errCount')!,
    scoreEl: document.querySelector<HTMLElement>('#score')!,
    muteBtn: document.querySelector<HTMLButtonElement>('#muteBtn')!,
    resetBtn: document.querySelector<HTMLButtonElement>('#resetBtn')!,
    gun: document.querySelector<HTMLElement>('#gun')!,
    gunRecoil: document.querySelector<HTMLElement>('#gunRecoil')!,
    gunArm: document.querySelector<HTMLElement>('#gunArm')!,
    gunMuzzle: document.querySelector<HTMLElement>('#gunMuzzle')!,
    crosshair: document.querySelector<HTMLElement>('#crosshair')!,
    crosshairInner: document.querySelector<HTMLElement>('#crosshairInner')!,
    fxCanvas,
    fxCtx,
    blastLayer: document.querySelector<HTMLElement>('#blastLayer')!,
    flashLayer: document.querySelector<HTMLElement>('#flashLayer')!,
    combatHud: document.querySelector<HTMLElement>('#combatHud')!,
    combatErrorsEl: document.querySelector<HTMLElement>('#combatErrors')!,
    combatScoreEl: document.querySelector<HTMLElement>('#combatScore')!,
    combatBugsEl: document.querySelector<HTMLElement>('#combatBugs')!,
    ammoCountEl: document.querySelector<HTMLElement>('#ammoCount')!,
    ammoPipsEl: document.querySelector<HTMLElement>('#ammoPips')!,
    reloadBtn: document.querySelector<HTMLButtonElement>('#reloadBtn')!,
    weaponStateEl: document.querySelector<HTMLElement>('#weaponState')!,
    healthCountEl: document.querySelector<HTMLElement>('#healthCount')!,
    healthPctEl: document.querySelector<HTMLElement>('#healthPct')!,
    healthFillEl: document.querySelector<HTMLElement>('#healthFill')!,
    combatHealthSeg: document.querySelector<HTMLElement>('#combatHealthSeg')!,
    combatFace: document.querySelector<HTMLElement>('#combatFace')!,
    combatMuteBtn: document.querySelector<HTMLButtonElement>('#combatMute')!,
    combatResetBtn: document.querySelector<HTMLButtonElement>('#combatReset')!,
  }
}
