// Change only the 3D buffer. HUD and controls stay at native CSS resolution.
export class AutoResolution {
  private pixels = 800_000
  private frames = 0
  private elapsed = 0
  private stable = 0

  ratio(width: number, height: number, dpr: number) {
    return Math.min(dpr, 2, Math.sqrt(this.pixels / (width * height)))
  }

  sample(seconds: number) {
    this.frames++
    this.elapsed += seconds
    if (this.elapsed < 1.5) return false
    const fps = this.frames / this.elapsed
    this.frames = this.elapsed = 0
    this.stable = fps > 57 ? this.stable + 1 : 0
    const previous = this.pixels
    if (fps < 48) this.pixels = Math.max(500_000, this.pixels - 150_000)
    if (this.stable >= 3) {
      this.pixels = Math.min(1_100_000, this.pixels + 150_000)
      this.stable = 0
    }
    return previous !== this.pixels
  }
}
