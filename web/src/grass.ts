export type Pitch = { length: number; width: number }
export type Rgb = [number, number, number]

const STRIPES = 18
const WEAR: Rgb = [128, 112, 62]

/** Ruído repetível entre 0 e 1 para uma célula do chão. */
function noise(x: number, z: number): number {
  const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return v - Math.floor(v)
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** Cor do chão em um ponto (metros, origem no centro do campo). */
export function grassColor(x: number, z: number, pitch: Pitch): Rgb {
  const halfL = pitch.length / 2
  const halfW = pitch.width / 2
  const inside = Math.abs(x) <= halfL && Math.abs(z) <= halfW
  // Faixas do corte: claras e escuras alternadas.
  const light = inside && Math.floor((x + halfL) / (pitch.length / STRIPES)) % 2 === 0
  const base: Rgb = light ? [74, 134, 46] : inside ? [60, 114, 38] : [62, 108, 40]
  // Grão fino das folhas e manchas largas.
  const fine = (noise(Math.floor(x * 11), Math.floor(z * 11)) - 0.5) * 22
  const patch = (noise(Math.floor(x / 2.3), Math.floor(z / 2.3)) - 0.5) * 8
  // Desgaste na boca do gol, na marca do pênalti e no meio-campo.
  const goal = clamp(1 - Math.hypot((Math.abs(x) - (halfL - 2)) / 4.5, z / 5))
  const spot = clamp(1 - Math.hypot(Math.abs(x) - (halfL - 11), z) / 1.6)
  const middle = clamp(1 - Math.hypot(x, z) / 3)
  const worn = Math.min(0.75, goal * 1.2 + spot * 0.7 + middle * 0.35) * (0.6 + noise(Math.floor(x * 3), Math.floor(z * 3)) * 0.6)
  return base.map((value, i) => Math.round(value + (WEAR[i] - value) * worn + fine + patch)) as Rgb
}

/** Imagem do chão para a área x0..x0+width, z0..z0+depth. */
export function grassCanvas(
  pitch: Pitch, x0: number, z0: number, width: number, depth: number, pixels = 2048,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = pixels
  canvas.height = Math.round((pixels * depth) / width)
  const context = canvas.getContext('2d')!
  const image = context.createImageData(canvas.width, canvas.height)
  for (let row = 0; row < canvas.height; row++) {
    const z = z0 + ((row + 0.5) / canvas.height) * depth
    for (let column = 0; column < canvas.width; column++) {
      const x = x0 + ((column + 0.5) / canvas.width) * width
      image.data.set([...grassColor(x, z, pitch), 255], (row * canvas.width + column) * 4)
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}
