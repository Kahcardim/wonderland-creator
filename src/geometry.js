import { localPoint } from './raster'

function rotate(x, y, angle) {
  const radians = angle * Math.PI / 180
  return { x: x * Math.cos(radians) - y * Math.sin(radians), y: x * Math.sin(radians) + y * Math.cos(radians) }
}

export function transformedLayer(layer, handle, start, point, shift) {
  if (handle === 'rotate') {
    const angleAt = p => Math.atan2(p.y - layer.y - layer.h / 2, p.x - layer.x - layer.w / 2)
    const angle = layer.angle + (angleAt(point) - angleAt(start)) * 180 / Math.PI
    return { angle: Math.round(angle / (shift ? 15 : 1)) * (shift ? 15 : 1) }
  }
  const right = handle.includes('e')
  const bottom = handle.includes('s')
  const xSign = right ? 1 : -1
  const ySign = bottom ? 1 : -1
  const anchorX = right ? 0 : layer.w
  const anchorY = bottom ? 0 : layer.h
  const from = localPoint(layer, start)
  const to = localPoint(layer, point)
  const min = 12
  const limit = value => Math.max(min, Math.min(6000, value))
  let w = limit(layer.w + (to.x - from.x) * xSign)
  let h = limit(layer.h + (to.y - from.y) * ySign)
  const proportional = ['text', 'image', 'frame'].includes(layer.kind) || ['square', 'oval'].includes(layer.shape)
  if (proportional !== shift) {
    const raw = Math.abs(w / layer.w - 1) > Math.abs(h / layer.h - 1) ? w / layer.w : h / layer.h
    const ratio = Math.min(6000 / Math.max(layer.w, layer.h), Math.max(min / Math.min(layer.w, layer.h), raw))
    w = layer.w * ratio
    h = layer.h * ratio
  }
  const center = rotate(anchorX + xSign * w / 2 - layer.w / 2, anchorY + ySign * h / 2 - layer.h / 2, layer.angle)
  const patch = {
    x: Math.round(layer.x + layer.w / 2 + center.x - w / 2),
    y: Math.round(layer.y + layer.h / 2 + center.y - h / 2),
    w: Math.round(w), h: Math.round(h),
  }
  if (layer.kind === 'text') patch.size = Math.max(8, Math.round(layer.size * w / layer.w))
  return patch
}
