import * as T from 'three'

function poster(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, 1024)
  sky.addColorStop(0, '#561c77')
  sky.addColorStop(0.42, '#ff4461')
  sky.addColorStop(0.72, '#ff993a')
  sky.addColorStop(1, '#ffdb76')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 2048, 1024)
  ctx.fillStyle = '#ffe685'
  ctx.beginPath()
  ctx.arc(1500, 624, 487, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#ac3353'
  for (let i = 0; i < 65; i++) {
    const h = 45 + 135 * Math.sin(i * 3.76) ** 2
    ctx.fillRect(i * 32, 840 - h, 33, h)
  }
  ctx.fillStyle = ctx.strokeStyle = '#24183d'
  ctx.fillRect(0, 813, 2048, 42)
  for (let i = 0; i < 34; i++) {
    const y = 805 - Math.max(65, 265 - Math.abs((i % 22) - 11) * 26)
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.moveTo(i * 62, y)
    ctx.lineTo(i * 62, 824)
    ctx.lineTo((i + 1) * 62, y)
    ctx.lineTo(i * 62, y)
    ctx.stroke()
  }
  for (let i = 0; i < 78; i++) ctx.fillRect((i * 521) % 2048, 861 + ((i * 43) % 163), 48 + i * 2, 10)
  ctx.save()
  ctx.transform(1, 0, -0.18, 1, 0, 0)
  ctx.font = '900 430px sans-serif'
  ctx.fillText('KOLKATA', 201, 520, 1750)
  ctx.fillStyle = '#fffcde'
  ctx.fillText('KOLKATA', 185, 493, 1750)
  ctx.restore()
}

async function readImage(file: File) {
  if (file.size > 10 * 1024 ** 2) throw Error('Choose an image under 10 MB.')
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const head = String.fromCharCode(...bytes)
  const type = head.startsWith('\x89PNG\r\n\x1a\n')
    ? 'image/png'
    : head.startsWith('\xff\xd8\xff')
      ? 'image/jpeg'
      : head.startsWith('RIFF') && head.slice(8) === 'WEBP'
        ? 'image/webp'
        : ''
  if (!type || (file.type && file.type !== type)) throw Error('Choose a PNG, JPEG or WebP image.')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(Error('Image could not be read. Try another file.'))
    })
    const { naturalWidth: w, naturalHeight: h } = img
    if (!w || !h || Math.max(w, h) > 8192 || w * h > 32e6)
      throw Error('Maximum 8192 px per side and 32 megapixels.')
    return await createImageBitmap(img)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function artwork(changed: () => void) {
  const banner = document.querySelector<HTMLCanvasElement>('#art')!
  poster(banner.getContext('2d')!)
  function texture() {
    const map = new T.CanvasTexture(banner)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  const material = new T.MeshBasicMaterial({ map: texture(), toneMapped: false })
  const error = document.getElementById('error')!
  const start = document.querySelector<HTMLButtonElement>('#action')!
  let pending = 0
  for (const id of ['art', 'qr']) {
    const canvas = document.querySelector<HTMLCanvasElement>('#' + id)!
    const input = document.querySelector<HTMLInputElement>('#' + id + 'Input')!
    const clear = document.querySelector<HTMLButtonElement>('#' + id + 'Clear')!
    const pick = document.querySelector<HTMLButtonElement>('#' + id + 'Pick')!
    const label = pick.querySelector('span')!
    const original = label.textContent
    const ctx = canvas.getContext('2d')!
    let version = 0
    async function select(file?: File) {
      const request = ++version
      error.textContent = ''
      start.disabled = true
      pending++
      let img: ImageBitmap | undefined
      try {
        if (file) img = await readImage(file)
        if (request !== version) return
        const { width: w, height: h } = canvas
        if (img) {
          const scale = Math.min(w / img.width, h / img.height) * (id === 'qr' ? 0.72 : 1)
          const x = img.width * scale,
            y = img.height * scale
          ctx.fillStyle = id === 'qr' ? 'white' : '#e1e4e7'
          ctx.fillRect(0, 0, w, h)
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(img, (w - x) / 2, (h - y) / 2, x, y)
        } else if (id === 'art') poster(ctx)
        else ctx.clearRect(0, 0, w, h)
        if (id === 'art') {
          material.map!.needsUpdate = true
          changed()
        } else {
          canvas.hidden = !img
          const result = document.querySelector<HTMLCanvasElement>('#resultQR')!
          result.hidden = !img
          result.getContext('2d')!.drawImage(canvas, 0, 0)
        }
        label.textContent = img ? 'Replace ' + (id === 'art' ? 'banner' : 'QR') : original
        clear.hidden = !img
      } catch (e) {
        if (request === version) error.textContent = e instanceof Error ? e.message : 'Invalid image.'
      } finally {
        img?.close()
        if (!--pending) start.disabled = false
      }
    }
    pick.onclick = () => input.click()
    clear.onclick = () => {
      void select()
      pick.focus()
    }
    input.onchange = () => {
      if (input.files?.length) void select(input.files[0])
      input.value = ''
    }
  }
  return material
}
