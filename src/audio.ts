/**
 * Everything you hear is synthesised at runtime with the Web Audio API.
 * No audio files, no loading, just a very unhappy machine.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private ambient: GainNode | null = null
  private noise: AudioBuffer | null = null
  private muted = false
  private started = false
  private heartbeatTimer: number | null = null
  private bpm = 46

  get isMuted() {
    return this.muted
  }

  async init() {
    if (!this.ctx) {
      const Ctor: typeof AudioContext =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext

      const ctx = new Ctor()
      this.ctx = ctx

      const master = ctx.createGain()
      master.gain.value = this.muted ? 0.0001 : 0.8

      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -16
      compressor.knee.value = 24
      compressor.ratio.value = 8
      compressor.attack.value = 0.003
      compressor.release.value = 0.25

      master.connect(compressor)
      compressor.connect(ctx.destination)
      this.master = master

      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
      this.noise = buffer
    }

    if (this.ctx.state === 'suspended') await this.ctx.resume()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (!this.ctx || !this.master) return
    const now = this.ctx.currentTime
    const gain = this.master.gain
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(Math.max(gain.value, 0.0001), now)
    gain.linearRampToValueAtTime(muted ? 0.0001 : 0.8, now + 0.25)
  }

  /** Riser + impact + the drone bed. Call from a user gesture. */
  ignite() {
    if (!this.ctx) return
    this.riser()
    window.setTimeout(() => this.boom(), 520)
    window.setTimeout(() => this.startAmbience(), 700)
  }

  setTension(level: number) {
    const clamped = Math.min(1, Math.max(0, level))
    this.bpm = 46 + clamped * 66
    if (!this.ctx || !this.ambient) return
    const now = this.ctx.currentTime
    this.ambient.gain.cancelScheduledValues(now)
    this.ambient.gain.setTargetAtTime(1 + clamped * 0.55, now, 0.9)
  }

  /** A short, panicked UI blip for each error that lands on screen. */
  pop(xPercent: number, seed: number) {
    if (!this.ctx || !this.master || !this.noise) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const pan = ctx.createStereoPanner()
    pan.pan.value = Math.max(-1, Math.min(1, (xPercent - 50) / 42))
    pan.connect(this.master)

    const tick = ctx.createBufferSource()
    tick.buffer = this.noise
    const high = ctx.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = 1000 + (seed % 5) * 320
    const tickGain = ctx.createGain()
    tickGain.gain.setValueAtTime(0.1, t)
    tickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
    tick.connect(high)
    high.connect(tickGain)
    tickGain.connect(pan)
    tick.start(t)
    tick.stop(t + 0.12)

    const tone = ctx.createOscillator()
    tone.type = 'square'
    const base = 300 + ((seed * 53) % 9) * 42
    tone.frequency.setValueAtTime(base, t)
    tone.frequency.exponentialRampToValueAtTime(base * 0.52, t + 0.14)
    const toneGain = ctx.createGain()
    toneGain.gain.setValueAtTime(0.0001, t)
    toneGain.gain.exponentialRampToValueAtTime(0.05, t + 0.008)
    toneGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17)
    tone.connect(toneGain)
    toneGain.connect(pan)
    tone.start(t)
    tone.stop(t + 0.2)
  }

  glitch(strength = 0.4) {
    if (!this.ctx || !this.master || !this.noise) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const source = ctx.createBufferSource()
    source.buffer = this.noise
    source.playbackRate.value = 0.7 + Math.random() * 1.6

    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 700 + Math.random() * 3400
    band.Q.value = 1.4

    const gain = ctx.createGain()
    const duration = 0.07 + Math.random() * 0.16
    gain.gain.setValueAtTime(0.14 * strength, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)

    const pan = ctx.createStereoPanner()
    pan.pan.value = Math.random() * 1.6 - 0.8

    source.connect(band)
    band.connect(gain)
    gain.connect(pan)
    pan.connect(this.master)
    source.start(t)
    source.stop(t + duration + 0.02)
  }

  /** A plasticky toy-pistol crack with a low body and a short tail. */
  shot(xPercent = 65) {
    if (!this.ctx || !this.master || !this.noise) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const pan = ctx.createStereoPanner()
    pan.pan.value = Math.max(-1, Math.min(1, (xPercent - 50) / 40))
    pan.connect(this.master)

    const crack = ctx.createBufferSource()
    crack.buffer = this.noise
    crack.playbackRate.value = 1.45
    const highpass = ctx.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 1700
    const crackGain = ctx.createGain()
    crackGain.gain.setValueAtTime(0.26, t)
    crackGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085)
    crack.connect(highpass)
    highpass.connect(crackGain)
    crackGain.connect(pan)
    crack.start(t)
    crack.stop(t + 0.1)

    const body = ctx.createOscillator()
    body.type = 'square'
    body.frequency.setValueAtTime(330, t)
    body.frequency.exponentialRampToValueAtTime(85, t + 0.1)
    const bodyGain = ctx.createGain()
    bodyGain.gain.setValueAtTime(0.075, t)
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.13)
    body.connect(bodyGain)
    bodyGain.connect(pan)
    body.start(t)
    body.stop(t + 0.15)

    const sub = ctx.createOscillator()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(155, t)
    sub.frequency.exponentialRampToValueAtTime(38, t + 0.22)
    const subGain = ctx.createGain()
    subGain.gain.setValueAtTime(0.0001, t)
    subGain.gain.exponentialRampToValueAtTime(0.3, t + 0.012)
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3)
    sub.connect(subGain)
    subGain.connect(this.master)
    sub.start(t)
    sub.stop(t + 0.32)

    const tail = ctx.createBufferSource()
    tail.buffer = this.noise
    tail.playbackRate.value = 0.8
    const lowpass = ctx.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.setValueAtTime(1500, t)
    lowpass.frequency.exponentialRampToValueAtTime(180, t + 0.35)
    const tailGain = ctx.createGain()
    tailGain.gain.setValueAtTime(0.11, t)
    tailGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
    tail.connect(lowpass)
    lowpass.connect(tailGain)
    tailGain.connect(pan)
    tail.start(t)
    tail.stop(t + 0.42)
  }

  /** Magazine out, magazine in, slide home. */
  reload() {
    if (!this.ctx || !this.master || !this.noise) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const pan = ctx.createStereoPanner()
    pan.pan.value = -0.18
    pan.connect(this.master)

    const click = (at: number, strength: number, rate: number) => {
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      src.playbackRate.value = rate
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = 1700 + Math.random() * 900
      band.Q.value = 1.8
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(strength, at)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.055)
      src.connect(band)
      band.connect(gain)
      gain.connect(pan)
      src.start(at)
      src.stop(at + 0.07)
    }

    const clack = (at: number, strength: number) => {
      const osc = ctx.createOscillator()
      osc.type = 'square'
      osc.frequency.setValueAtTime(190, at)
      osc.frequency.exponentialRampToValueAtTime(70, at + 0.06)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(strength, at)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.075)
      osc.connect(gain)
      gain.connect(pan)
      osc.start(at)
      osc.stop(at + 0.09)
    }

    click(t, 0.16, 1.6)
    clack(t + 0.02, 0.07)
    click(t + 0.24, 0.2, 1.15)
    clack(t + 0.27, 0.09)
    click(t + 0.62, 0.14, 2)
    clack(t + 0.65, 0.06)
  }

  /** Hammer falls on an empty chamber. */
  dry() {
    if (!this.ctx || !this.master || !this.noise) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.playbackRate.value = 2.1
    const highpass = ctx.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 2400
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.12, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
    src.connect(highpass)
    highpass.connect(gain)
    gain.connect(this.master)
    src.start(t)
    src.stop(t + 0.05)
  }

  boom() {
    if (!this.ctx || !this.master || !this.noise) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const sub = ctx.createOscillator()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(115, t)
    sub.frequency.exponentialRampToValueAtTime(28, t + 0.9)
    const subGain = ctx.createGain()
    subGain.gain.setValueAtTime(0.0001, t)
    subGain.gain.exponentialRampToValueAtTime(0.5, t + 0.02)
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.15)
    sub.connect(subGain)
    subGain.connect(this.master)
    sub.start(t)
    sub.stop(t + 1.2)

    const wash = ctx.createBufferSource()
    wash.buffer = this.noise
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(1600, t)
    lp.frequency.exponentialRampToValueAtTime(110, t + 1.1)
    const washGain = ctx.createGain()
    washGain.gain.setValueAtTime(0.2, t)
    washGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2)
    wash.connect(lp)
    lp.connect(washGain)
    washGain.connect(this.master)
    wash.start(t)
    wash.stop(t + 1.25)
  }

  /** Dissonant swell for the moment every window has arrived. */
  finale() {
    if (!this.ctx || !this.master) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const bus = ctx.createGain()
    bus.gain.setValueAtTime(0.0001, t)
    bus.gain.exponentialRampToValueAtTime(0.06, t + 1.4)
    bus.gain.exponentialRampToValueAtTime(0.0001, t + 4.5)
    bus.connect(this.master)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 900
    filter.Q.value = 3
    filter.connect(bus)

    ;[110, 116.54, 155.56, 233.08].forEach((freq, index) => {
      const osc = ctx.createOscillator()
      osc.type = index % 2 === 0 ? 'sawtooth' : 'sine'
      osc.frequency.value = freq
      osc.detune.value = index * 7 - 10
      osc.connect(filter)
      osc.start(t + index * 0.04)
      osc.stop(t + 4.6)
    })

    const trem = ctx.createOscillator()
    trem.frequency.value = 5.2
    const tremGain = ctx.createGain()
    tremGain.gain.value = 0.03
    trem.connect(tremGain)
    tremGain.connect(bus.gain)
    trem.start(t)
    trem.stop(t + 4.6)

    this.boom()
  }

  /** Descending game-over sting: the machine gives up. */
  defeat() {
    if (!this.ctx || !this.master || !this.noise) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const bus = ctx.createGain()
    bus.gain.setValueAtTime(0.0001, t)
    bus.gain.exponentialRampToValueAtTime(0.11, t + 0.16)
    bus.gain.exponentialRampToValueAtTime(0.0001, t + 2.7)
    bus.connect(this.master)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(2600, t)
    filter.frequency.exponentialRampToValueAtTime(170, t + 2.3)
    filter.Q.value = 5
    filter.connect(bus)

    ;[246.94, 220, 185, 146.83, 110].forEach((freq, index) => {
      const osc = ctx.createOscillator()
      osc.type = index % 2 === 0 ? 'sawtooth' : 'square'
      const start = t + index * 0.16
      osc.frequency.setValueAtTime(freq, start)
      osc.frequency.exponentialRampToValueAtTime(freq * 0.5, t + 2)
      osc.detune.value = index * 9 - 18
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.045, start + 0.05)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.5)
      osc.connect(gain)
      gain.connect(filter)
      osc.start(start)
      osc.stop(t + 2.6)
    })

    const sub = ctx.createOscillator()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(96, t)
    sub.frequency.exponentialRampToValueAtTime(24, t + 1.9)
    const subGain = ctx.createGain()
    subGain.gain.setValueAtTime(0.0001, t)
    subGain.gain.exponentialRampToValueAtTime(0.32, t + 0.08)
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 2.5)
    sub.connect(subGain)
    subGain.connect(this.master)
    sub.start(t)
    sub.stop(t + 2.6)

    this.boom()
  }

  private riser() {
    if (!this.ctx || !this.master) return
    const ctx = this.ctx
    const t = ctx.currentTime

    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(48, t)
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.9)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(300, t)
    filter.frequency.exponentialRampToValueAtTime(4200, t + 0.9)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.65)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.05)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.master)
    osc.start(t)
    osc.stop(t + 1.1)
  }

  private startAmbience() {
    if (!this.ctx || !this.master || !this.noise || this.started) return
    this.started = true
    const ctx = this.ctx
    const t = ctx.currentTime

    const bus = ctx.createGain()
    bus.gain.setValueAtTime(0.0001, t)
    bus.gain.linearRampToValueAtTime(1, t + 2.4)
    bus.connect(this.master)
    this.ambient = bus

    // Deep sub drone.
    const sub = ctx.createOscillator()
    sub.type = 'sine'
    sub.frequency.value = 41.2
    const subGain = ctx.createGain()
    subGain.gain.value = 0.13
    sub.connect(subGain)
    subGain.connect(bus)
    sub.start()

    // Grinding detuned saw under a slow filter sweep.
    const saw = ctx.createOscillator()
    saw.type = 'sawtooth'
    saw.frequency.value = 55
    saw.detune.value = -7
    const lowpass = ctx.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.value = 150
    lowpass.Q.value = 6
    const sawGain = ctx.createGain()
    sawGain.gain.value = 0.05
    saw.connect(lowpass)
    lowpass.connect(sawGain)
    sawGain.connect(bus)
    saw.start()

    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.07
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 55
    lfo.connect(lfoGain)
    lfoGain.connect(lowpass.frequency)
    lfo.start()

    // Air / interference.
    const wind = ctx.createBufferSource()
    wind.buffer = this.noise
    wind.loop = true
    const windFilter = ctx.createBiquadFilter()
    windFilter.type = 'lowpass'
    windFilter.frequency.value = 360
    windFilter.Q.value = 0.4
    const windGain = ctx.createGain()
    windGain.gain.value = 0.029
    wind.connect(windFilter)
    windFilter.connect(windGain)
    windGain.connect(bus)
    wind.start()

    // A thin, far-away tone that never resolves.
    const tone = ctx.createOscillator()
    tone.type = 'sine'
    tone.frequency.value = 1174.66
    const toneGain = ctx.createGain()
    toneGain.gain.value = 0.0026
    const tremolo = ctx.createOscillator()
    tremolo.frequency.value = 0.13
    const tremoloGain = ctx.createGain()
    tremoloGain.gain.value = 0.0022
    tremolo.connect(tremoloGain)
    tremoloGain.connect(toneGain.gain)
    tremolo.start()
    tone.connect(toneGain)
    toneGain.connect(bus)
    tone.start()

    this.scheduleHeartbeat()
  }

  private scheduleHeartbeat() {
    const beat = () => {
      if (!this.ctx || !this.started) return
      this.thump(0.16)
      window.setTimeout(() => this.thump(0.09), 190)
      const interval = Math.max(300, 60000 / this.bpm)
      this.heartbeatTimer = window.setTimeout(beat, interval)
    }
    this.heartbeatTimer = window.setTimeout(beat, 900)
  }

  private thump(strength: number) {
    if (!this.ctx || !this.master) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(74, t)
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.22)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(strength, t + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3)
    osc.connect(gain)
    gain.connect(this.master)
    osc.start(t)
    osc.stop(t + 0.34)
  }

  dispose() {
    if (this.heartbeatTimer !== null) window.clearTimeout(this.heartbeatTimer)
    this.heartbeatTimer = null
    void this.ctx?.close()
    this.ctx = null
    this.started = false
  }
}
