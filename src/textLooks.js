export const textLooks = [
  ['', 'Sem efeito'], ['glow', 'Glow / Neon'], ['shadow', 'Sombra'],
  ['outline', 'Contorno'], ['hollow', 'Vazado'], ['gradient', 'Degradê'],
  ['lift', 'Relevo'], ['highlight', 'Marcador'],
]

export function renderLettering(ctx, layer, line, x, y, scale) {
  const effect = layer.textLook
  const color = layer.textEffectColor || '#f6a8da'
  const intensity = (layer.textEffectStrength ?? 60) / 100
  const size = layer.size
  ctx.save()
  ctx.fillStyle = layer.color
  if (effect === 'glow' || effect === 'shadow') {
    ctx.shadowColor = color
    ctx.shadowBlur = Math.max(.5, size * (effect === 'glow' ? .44 : .16) * intensity * scale)
    if (effect === 'shadow') {
      ctx.shadowOffsetX = size * .12 * intensity * scale
      ctx.shadowOffsetY = size * .14 * intensity * scale
    }
    if (effect === 'glow') ctx.fillText(line, x, y, layer.w)
  }
  if (effect === 'outline' || effect === 'hollow' || effect === 'lift') {
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(.8, size * .15 * intensity)
    ctx.lineJoin = 'round'
    if (effect === 'lift') {
      ctx.fillStyle = color
      ctx.fillText(line, x + size * .09 * intensity, y + size * .15 * intensity, layer.w)
      ctx.fillStyle = layer.color
    } else ctx.strokeText(line, x, y, layer.w)
  }
  if (effect === 'gradient') {
    const gradient = ctx.createLinearGradient(0, y, 0, y + size)
    gradient.addColorStop(0, layer.color)
    gradient.addColorStop(Math.max(.15, 1 - intensity * .72), color)
    ctx.fillStyle = gradient
  }
  if (effect === 'highlight') {
    const measured = Math.min(layer.w, ctx.measureText(line).width)
    const left = ctx.textAlign === 'center' ? x - measured / 2 : ctx.textAlign === 'right' ? x - measured : x
    ctx.fillStyle = color
    ctx.fillRect(left - size * .08, y + size * .26, measured + size * .16, size * (.4 + intensity * .3))
    ctx.fillStyle = layer.color
  }
  if (effect !== 'hollow') ctx.fillText(line, x, y, layer.w)
  ctx.restore()
}
