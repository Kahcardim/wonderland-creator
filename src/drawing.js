export const drawingModes = ['pen', 'line', 'arrow']
export const brushModes = ['erase', 'clone', 'smudge', 'pixelate']

export function drawMark(ctx, points, weight, arrow = false) {
  const first = points[0]
  const last = points.at(-1)
  ctx.lineWidth = weight
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(first.x, first.y)
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y)
  if (points.length === 1) ctx.lineTo(first.x + .01, first.y)
  if (arrow && points.length > 1) {
    const angle = Math.atan2(last.y - first.y, last.x - first.x)
    const length = Math.min(Math.hypot(last.x - first.x, last.y - first.y) * .45, Math.max(weight * 3, 15))
    for (const side of [-1, 1]) {
      ctx.moveTo(last.x, last.y)
      ctx.lineTo(last.x - Math.cos(angle + side * .6) * length, last.y - Math.sin(angle + side * .6) * length)
    }
  }
  ctx.stroke()
}
export function strokeBox(points, weight) {
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  const pad = weight * 2
  const x = Math.min(...xs) - pad
  const y = Math.min(...ys) - pad
  const w = Math.max(1, Math.max(...xs) - x + pad)
  const h = Math.max(1, Math.max(...ys) - y + pad)
  return { x, y, w, h, strokeRatio: weight / Math.min(w,h), points: points.map(p => ({ x:(p.x-x)/w, y:(p.y-y)/h })) }
}
