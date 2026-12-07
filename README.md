# OPENCODE // Recovery Console

Live: https://askomarov.github.io/opencode-error-scene/

A horror-flavoured error page: a fake recovery loader, a corrupted **START** button, 15 error windows that pile up across the screen, and — once they are all out — a toy-pistol viewmodel with a Counter-Strike-style crosshair, muzzle blasts and synthesized sound. Shoot the windows to clear them.

## Run

```bash
pnpm install
pnpm dev
```

Production build:

```bash
pnpm build
pnpm preview
```

## How it plays

1. Wait for the recovery loader to hit 100% (the timeline is intentionally broken along the way).
2. Press **START**. Sound is unlocked on this click.
3. Fifteen error cards spawn at different positions, rotations and z-layers.
4. After the last card, the hand + pistol rises from the bottom of the screen.
5. Move the mouse to aim the pistol (it rotates within a limited arc and drifts in place). Click **LMB** to fire at the end of the barrel — blast artwork, sparks, shockwave, recoil and a synthesized pistol crack all fire together.
6. The Doom-style status bar appears along the bottom once the pistol is out. It tracks **ammo** (12-round magazine, pips), **health/integrity**, **score**, downed bugs and the remaining error count. Press **R** or click the ammo block to reload. Empty magazines reload automatically after a beat.
7. Bugs occasionally fly across the scene; shoot one for bonus score and a small integrity refill. Shattering error windows also restores a little integrity. Wasted shots that hit neither a bug nor a window drain integrity — miss enough and the run ends.
8. If integrity hits zero, the screen corrupts and a **SYSTEM BREACHED** defeat modal appears: the viruses have taken the computer. **TRY AGAIN** restarts the scene.
9. Clear all fifteen windows to reach **ALL CLEAR**. The status bar slides away when the run ends.

**SOUND ON/OFF** and **RESET** live in the bottom-right HUD. `Esc` does nothing, which is the point.

## Notes

- Animations use GSAP (`gsap.to` / `quickTo` / `quickSetter`, no ScrollTrigger needed).
- All audio is generated live with the Web Audio API — no audio files.
- The explosion artwork is chroma-keyed from its white background at runtime with a canvas, then reused as a sprite.
- `not-real-gun.webp` and `2d-exp-1.webp` were copied into `src/assets/` as `gun.webp` and `explosion.webp`.
