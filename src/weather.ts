import * as T from 'three'

export const weather = ['Afternoon', 'Sunset', 'Night', 'Rain', 'Monsoon Fury', 'Dust squall']
export const wetness = (light: number) => (light === 4 ? 1 : light === 3 ? 0.74 : 0)
export const wetRoad = (light: number) => wetness(light) > 0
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
  const shine = { value: 0 },
    film = { value: 0 },
    rainTime = { value: 0 }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      roadMirror: { value: target.texture },
      mirrorVP: { value: matrix },
      shine,
      film,
      rainTime,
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
      'uniform sampler2D roadMirror; uniform float shine, film, rainTime; varying vec4 reflected;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      vec2 road=vMapUv;
      float patchTone=texture2D(roughnessMap,road*vec2(.38,1./13.)).g;
      float grit=texture2D(map,road*2.5).r;
      float wander=.026*sin(road.y*6.2831853/29.);
      float rut=abs(abs(fract(road.x+wander)-.5)-.215);
      float worn=(1.-smoothstep(.024,.105,rut))*(1.-smoothstep(32.,95.,vViewPosition.z));
      float edgeWater=smoothstep(2.52,3.14,abs(road.x-3.));
      float pool=smoothstep(.73,.91,patchTone+.095*edgeWater-.105*worn);
      float waterFilm=film*(.43+.57*pool);
      diffuseColor.rgb=(diffuseColor.rgb*vec3(2.12,2.58,2.76)+.008)
        *clamp(.97+1.9*(patchTone-.83)+3.*grit-.16*worn,.61,1.36)*(1.-.49*waterFilm);
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
        roughnessFactor=mix(max(.54,roughnessFactor-.095*worn),.19,waterFilm);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
        vec2 ripple=vec2(0.);
        if(film>0.){
          ripple=texture2D(normalMap,road*vec2(2.,3.)+vec2(0.,rainTime*.18)).xy-.5;
          normal=normalize(mix(normal,nonPerturbedNormal,.74*waterFilm)+vec3(ripple.yx,0.)*.48*waterFilm);
        }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      if(shine>0. && reflected.w>.1 && reflected.w<62.){
        vec2 coord=reflected.xy/reflected.w*.5+.5;
        vec2 jitter=(texture2D(normalMap,road).xy-.5+ripple*.52)*vec2(.073,.21)*(1.-.74*pool);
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
  function reflect(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    cam: T.PerspectiveCamera,
    y: number,
    frame: number,
    amount: number,
    high: boolean,
  ) {
    if (!shine.value) last = -99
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
    const shadows = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    material.visible = false
    renderer.setRenderTarget(target)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(null)
    material.visible = true
    renderer.shadowMap.autoUpdate = shadows
  }
  return {
    reflect,
    surface(amount: number, time: number) {
      if (!amount) shine.value = 0
      film.value = amount
      rainTime.value = time
    },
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
