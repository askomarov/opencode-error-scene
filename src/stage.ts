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
  }
}
