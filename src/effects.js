const neutral = { brightness: 100, contrast: 100, saturation: 100, hue: 0, warmth: 0, blur: 0, invert: 0 }
export const photoEffects = [
  ['Original', neutral],
  ['Vivo', { saturation: 145, brightness: 108, contrast: 116 }],
  ['P&B', { saturation: 0, brightness: 100, contrast: 115 }],
  ['Vintage', { saturation: 75, warmth: 55, contrast: 88 }],
  ['Cinema', { saturation: 72, brightness: 90, contrast: 126, hue: -12 }],
  ['Suave', { brightness: 112, contrast: 82, saturation: 85 }],
  ['Lavanda', { hue: 40, saturation: 105, brightness: 104 }],
  ['Negativo', { invert: 100 }],
  ['Gelo', { brightness: 107, contrast: 122, saturation: 76, hue: 16 }],
  ['Pôr do sol', { brightness: 102, saturation: 148, warmth: 33, contrast: 112 }],
  ['Papel antigo', { warmth: 82, saturation: 62, contrast: 96 }],
  ['Noir', { saturation: 0, brightness: 83, contrast: 149 }],
  ['Sonho', { brightness: 121, contrast: 74, saturation: 115, blur: 3 }],
  ['Luz baixa', { brightness: 73, contrast: 118, saturation: 84 }],
  ['Pastel', { brightness: 117, contrast: 83, saturation: 68, warmth: 11 }],
  ['Oceano', { saturation: 135, contrast: 114, hue: 23, brightness: 94 }],
].map(([name, values]) => [name, { ...neutral, ...values }])

export function photoFilter(layer, scale = 1) {
  return [
    `brightness(${layer.brightness ?? 100}%)`, `contrast(${layer.contrast ?? 100}%)`,
    `saturate(${layer.saturation ?? 100}%)`, `hue-rotate(${layer.hue || 0}deg)`,
    `sepia(${layer.warmth || 0}%)`, `invert(${layer.invert || 0}%)`,
    `blur(${(layer.blur || 0) * scale}px)`,
  ].join(' ')
}

export const shapes = [
  ['rectangle', 'Retângulo'], ['square', 'Quadrado'], ['oval', 'Círculo'], ['rounded', 'Arredondado'],
  ['triangle', 'Triângulo'], ['diamond', 'Losango'], ['hexagon', 'Hexágono'], ['star', 'Estrela'],
]
export const backgroundEffects = [
  ['', 'Sem efeito'], ['vignette', 'Vinheta'], ['grid', 'Grade'], ['dots', 'Pontos'], ['glow', 'Luz suave'],
]

export function drawBackgroundEffect(ctx, effect, w, h) {
  if (!effect) return
  ctx.save()
  if (effect === 'vignette' || effect === 'glow') {
    const glow = effect === 'glow'
    const x = glow ? w * .28 : w / 2
    const y = glow ? h * .25 : h / 2
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, Math.hypot(w, h) * .58)
    gradient.addColorStop(glow ? 0 : .36, glow ? '#ffdcf5a8' : '#05020a00')
    gradient.addColorStop(1, glow ? '#ffdcf500' : '#05020abb')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)
  } else {
    const step = Math.max(14, Math.min(w, h) / 24)
    ctx.fillStyle = ctx.strokeStyle = '#ffffff3a'
    ctx.beginPath()
    if (effect === 'grid') {
      ctx.lineWidth = step * .045
      for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h) }
      for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y) }
      ctx.stroke()
    } else {
      for (let x = step; x < w; x += step) {
        for (let y = step; y < h; y += step) {
          ctx.moveTo(x + step * .065, y)
          ctx.arc(x, y, step * .065, 0, Math.PI * 2)
        }
      }
      ctx.fill()
    }
  }
  ctx.restore()
}
