import * as T from 'three'

export const weather = ['Afternoon', 'Sunset', 'Night', 'Rain', 'Monsoon Fury', 'Dust squall']
export const wetRoad = (light: number) => light === 3 || light === 4
export function lightning(time: number) {
  const t = time % 13.7
  return t > 5 && (t < 5.08 || (t > 5.22 && t < 5.34))
}

// A local planar projection follows road height. Fade before a slope change becomes conspicuous.
export function pavement(material: T.MeshStandardMaterial) {
  const target = new T.WebGLRenderTarget(512, 288, { type: T.HalfFloatType })
  const mirror = new T.PerspectiveCamera(),
    look = new T.Vector3(),
    matrix = new T.Matrix4()
  const shine = { value: 0 }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      roadMirror: { value: target.texture },
      mirrorVP: { value: matrix },
      shine,
    })
    shader.vertexShader =
      'uniform mat4 mirrorVP; varying vec4 reflected;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      reflected=mirrorVP*modelMatrix*vec4(transformed,1.);
    `,
      )
    shader.fragmentShader =
      'uniform sampler2D roadMirror; uniform float shine; varying vec4 reflected;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float track=sin(vMapUv.x*4.18+0.12*sin(vMapUv.y*0.65));
      float grit=texture2D(map, vMapUv*2.53).r;
      float roadWear=texture2D(map,vMapUv*.28).r;
      outgoingLight*=clamp(0.73+3.7*grit+3.4*roadWear-0.13*pow(abs(track),8.),0.63,1.54);
      if(shine>0. && reflected.w>.1 && reflected.w<62.){
        vec2 coord=reflected.xy/reflected.w*.5+.5;
        float noise=texture2D(roughnessMap,vMapUv*.18).g;
        float pool=smoothstep(.43,.8,noise+.19*sin(vMapUv.y*3.+sin(vMapUv.x*7.)));
        vec2 jitter=(texture2D(normalMap,vMapUv).xy-.5)*vec2(.062,.17)*(1.-.86*pool);
        vec3 light=texture2D(roadMirror,coord+jitter).rgb;
        light+=texture2D(roadMirror,coord+jitter*.65+vec2(0.,.012)).rgb*.45;
        light+=texture2D(roadMirror,coord+jitter*.4-vec2(0.,.012)).rgb*.45;
        outgoingLight=mix(outgoingLight,light*.53,shine*(.17+.43*pool)*(1.-smoothstep(20.,62.,reflected.w)));
      }
      #include <opaque_fragment>
    `,
      )
  }
  let last = -99
  return (
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    cam: T.PerspectiveCamera,
    y: number,
    frame: number,
    amount: number,
    high: boolean,
  ) => {
    shine.value = amount
    if (!amount || frame - last < (high ? 2 : 4)) return
    last = frame
    mirror.copy(cam, false)
    mirror.position.y = 2 * y - cam.position.y
    cam.getWorldDirection(look)
    look.y *= -1
    mirror.lookAt(look.add(mirror.position))
    mirror.far = 110
    mirror.updateProjectionMatrix()
    mirror.updateMatrixWorld()
    matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    renderer.shadowMap.autoUpdate = false
    material.visible = false
    renderer.setRenderTarget(target)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(null)
    material.visible = true
    renderer.shadowMap.autoUpdate = true
  }
}

export function lens(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  canvas.width = 960
  canvas.height = 540
  const drops = Array.from({ length: 104 }, () => ({ x: 0, y: 0, r: 0 }))
  let last = -1
  return (time: number, light: number, speed: number, high: boolean) => {
    canvas.hidden = !wetRoad(light) && light !== 5
    if (canvas.hidden || time === last) return
    const dt = Math.min(0.1, Math.abs(time - last))
    last = time
    ctx.clearRect(0, 0, 960, 540)
    for (let i = 0; i < (high ? drops.length : 45); i++) {
      const p = drops[i]
      if (!p.r || p.y > 555 || p.x < 0 || p.x > 960) {
        p.x = Math.random() * 960
        p.y = Math.random() * 490
        p.r = 1 + Math.random() * (light === 4 ? 6 : 3)
      }
      const u = p.x - 480,
        v = p.y - 270
      p.x += dt * (light === 5 ? 180 : u * speed * 0.008)
      p.y += dt * (p.r * p.r * 0.94 + v * speed * 0.005)
      if (Math.abs(u) < 263 && Math.abs(v) < 158) continue
      if (light === 5) {
        ctx.fillStyle = '#f5ce89aa'
        ctx.fillRect(p.x, p.y, p.r * 2, 1)
        continue
      }
      for (let j = 0; j < i; j++) {
        const q = drops[j]
        if (q.r && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < p.r + q.r) {
          p.r = Math.min(10, Math.hypot(p.r, q.r))
          q.r = 0
        }
      }
      ctx.beginPath()
      ctx.ellipse(p.x, p.y, p.r * (1 + speed * 0.018), p.r, Math.atan2(v, u), 0, 7)
      ctx.fillStyle = '#18294130'
      ctx.fill()
      ctx.strokeStyle = '#daf6ff57'
      ctx.stroke()
      ctx.fillStyle = '#fff9'
      ctx.fillRect(p.x - 1, p.y + p.r * 0.53, p.r * 0.56, 1)
    }
  }
}
