declare module 'three/addons/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    ready: Promise<void>
    generatePositionRemap(data: Float32Array, stride: number): Uint32Array
  }
}

declare module 'three/addons/libs/ktx-parse.module.js' {
  export const VK_FORMAT_BC1_RGB_SRGB_BLOCK: number
  export function read(data: Uint8Array): {
    vkFormat: number
    pixelWidth: number
    pixelHeight: number
    levels: { levelData: Uint8Array }[]
  }
}
