export class Nitro {
  stage = 0
  private held = 0
  private window = 0
  perfect = false
  get pulse() {
    return this.held >= 18 && this.held <= 40 && !this.perfect
  }
  get primed() {
    return this.window > 0
  }
  step(active: boolean, released = false) {
    if (!active) {
      this.window = !released ? 0 : this.pulse ? 16 : Math.max(0, this.window - 1)
      this.held = this.stage = 0
      this.perfect = false
      return
    }
    if (!this.held) this.perfect = this.primed
    this.window = 0
    this.held++
    this.stage = this.perfect || this.held >= 48 ? 3 : this.held >= 18 ? 2 : 1
  }
  get power() {
    return this.stage === 3 ? 1.16 : this.stage === 2 ? 1 : 0.87
  }
  get drain() {
    return this.perfect && this.held <= 48 ? 0.65 : 1
  }
}
