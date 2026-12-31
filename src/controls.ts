const bindings: Record<string, string> = {
  ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', ShiftRight: 'ShiftLeft',
}

export class Controls {
  private sources = new Map<number | string, string>()
  private held = new Set<string>()
  private brakeAt = -Infinity
  private buttons?: NodeListOf<HTMLButtonElement>

  private pedalAssist = false
  get gas() { return this.pedalAssist || this.held.has('KeyW') }
  get brake() { return this.held.has('KeyS') }
  get turn() { return +this.held.has('KeyD') - +this.held.has('KeyA') }
  get drift() { return this.held.has('Space') }
  get nitro() { return this.held.has('ShiftLeft') }

  // Pointer IDs and keyboard codes can hold the same action independently.
  set(source: number | string, code: string, now: number, tap = true) {
    if (!code && !this.sources.has(source)) return false
    const braking = this.brake
    // A finger between buttons is neutral until it slides onto the next button.
    if (code || !tap) this.sources.set(source, bindings[code] ?? code)
    else this.sources.delete(source)
    this.held.clear()
    this.pedalAssist = false
    for (const [id, key] of this.sources) {
      this.held.add(key)
      if (typeof id === 'number' && (key === 'Space' || key === 'ShiftLeft')) this.pedalAssist = true
    }
    if (this.buttons)
      for (const button of this.buttons)
        button.classList.toggle('held', this.held.has(button.dataset.key!))
    if (!tap && braking && !this.brake) this.brakeAt = -Infinity
    if (!this.brake || braking) return false
    const flip = tap && now - this.brakeAt <= 320
    this.brakeAt = tap && !flip ? now : -Infinity
    return flip
  }

  clear(recover = false) {
    this.brakeAt = -Infinity
    for (const [id, key] of this.sources)
      if (!recover || key === 'ShiftLeft' || key === 'Space') this.set(id, '', 0)
  }

  bind(pad: HTMLElement, flip: () => void) {
    this.buttons = pad.querySelectorAll<HTMLButtonElement>('[data-key]')
    const keyAt = (target: Element | null) => target?.closest<HTMLButtonElement>('[data-key]')?.dataset.key
    pad.onpointerdown = (event) => {
      const key = keyAt(event.target as Element)
      if (!key || event.button !== 0) return
      event.preventDefault()
      pad.setPointerCapture(event.pointerId)
      if (this.set(event.pointerId, key, event.timeStamp)) flip()
    }
    pad.onpointermove = (event) => {
      if (!this.sources.has(event.pointerId) || !pad.hasPointerCapture(event.pointerId)) return
      const key = keyAt(document.elementFromPoint(event.clientX, event.clientY)) ?? ''
      if (key !== this.sources.get(event.pointerId)) {
        this.set(event.pointerId, key, event.timeStamp, false)
      }
    }
    pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = (event) => {
      if (!this.sources.has(event.pointerId)) return
      if (event.type !== 'pointerup' && this.sources.get(event.pointerId) === 'KeyS') this.brakeAt = -Infinity
      this.set(event.pointerId, '', event.timeStamp)
    }
  }
}

export function setupFullscreen() {
  const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
  const doc = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void }
  const active = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement)
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-fullscreen]')
  const status = document.getElementById('viewStatus')!
  let timeout = 0
  function sync() {
    status.textContent = ''
    for (const button of buttons) {
      const label = active() ? 'Exit fullscreen' : 'Fullscreen'
      button.title = label
      button.setAttribute('aria-label', label)
      if (!button.querySelector('svg')) button.textContent = label
    }
  }
  function unavailable() {
    status.textContent = 'Fullscreen unavailable here. Try adding the game to your home screen.'
    clearTimeout(timeout)
    timeout = window.setTimeout(() => (status.textContent = ''), 4500)
  }
  for (const button of buttons) button.onclick = async () => {
    try {
      if (doc.fullscreenElement) await doc.exitFullscreen()
      else if (doc.webkitFullscreenElement) doc.webkitExitFullscreen?.()
      else if (root.requestFullscreen) await root.requestFullscreen()
      else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen()
      else unavailable()
    } catch {
      unavailable()
    }
  }
  doc.addEventListener('fullscreenchange', sync)
  doc.addEventListener('webkitfullscreenchange', sync)
  doc.addEventListener('webkitfullscreenerror', unavailable)
  sync()
}
