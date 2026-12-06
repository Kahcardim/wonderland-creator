import { zip } from 'fflate'
import { fontRequests, fontSpec, loadFonts } from './typography'

export function canvasOf(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  return canvas
}

const cache = new Map()
export function imageOf(src) {
  if (!cache.has(src)) {
    if (cache.size >= 12) cache.delete(cache.keys().next().value)
    const loading = new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('Não foi possível carregar a imagem.'))
      image.src = src
    })
    cache.set(src, loading)
    loading.catch(() => { if (cache.get(src) === loading) cache.delete(src) })
  }
  return cache.get(src)
}

export function sourceRect(layer, image) {
  const insetX = (layer.cropX || 0) / 100
  const insetY = (layer.cropY || 0) / 100
  const availableW = image.width * (1 - 2 * insetX)
  const availableH = image.height * (1 - 2 * insetY)
  const scale = Math.max(layer.w / availableW, layer.h / availableH)
  const w = layer.w / scale
  const h = layer.h / scale
  return { x: (image.width - w) / 2, y: (image.height - h) / 2, w, h }
}

export function localPoint(layer, point) {
  const radians = -layer.angle * Math.PI / 180
  const x = point.x - layer.x - layer.w / 2
  const y = point.y - layer.y - layer.h / 2
  return { x: x * Math.cos(radians) - y * Math.sin(radians) + layer.w / 2,
    y: x * Math.sin(radians) + y * Math.cos(radians) + layer.h / 2 }
}

function framePath(ctx, frame, w, h, inset = 0) {
  const x = inset
  const y = inset
  w -= inset * 2
  h -= inset * 2
  ctx.beginPath()
  if (frame === 'oval') ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
  else if (frame === 'rounded') ctx.roundRect(x, y, w, h, Math.min(w, h) * .13)
  else if (frame === 'arch') {
    const radius = Math.min(w / 2, h / 2)
    ctx.roundRect(x, y, w, h, [radius, radius, 0, 0])
  } else if (frame === 'diamond' || frame === 'hexagon') {
    const points = frame === 'diamond'
      ? [[.5, 0], [1, .5], [.5, 1], [0, .5]]
      : [[.25, 0], [.75, 0], [1, .5], [.75, 1], [.25, 1], [0, .5]]
    points.forEach(([px, py], index) => ctx[index ? 'lineTo' : 'moveTo'](x + w * px, y + h * py))
    ctx.closePath()
  } else ctx.rect(x, y, w, h)
}

export function pageSources(page) {
  return [...new Set([page.backgroundImage, ...page.layers.filter(layer => !layer.hidden).map(layer => layer.src)].filter(Boolean))]
}

export function drawPage(canvas, page, w, h, images) {
  const ctx = canvas.getContext('2d')
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.imageSmoothingQuality = 'high'
  if (page.background) {
    ctx.fillStyle = page.background
    if (page.backgroundEnd) {
      const gradient = ctx.createLinearGradient(0, 0, w, h)
      gradient.addColorStop(0, page.background)
      gradient.addColorStop(1, page.backgroundEnd)
      ctx.fillStyle = gradient
    }
    ctx.fillRect(0, 0, w, h)
  }
  const background = images.get(page.backgroundImage)
  if (background) {
    const source = sourceRect({ w, h }, background)
    ctx.drawImage(background, source.x, source.y, source.w, source.h, 0, 0, w, h)
  }
  for (const layer of page.layers) {
    if (layer.hidden) continue
    ctx.save()
    ctx.globalAlpha = layer.opacity / 100
    ctx.translate(layer.x + layer.w / 2, layer.y + layer.h / 2)
    ctx.rotate(layer.angle * Math.PI / 180)
    ctx.translate(-layer.w / 2, -layer.h / 2)
    ctx.fillStyle = layer.color
    if (layer.kind === 'frame' && layer.fill) {
      framePath(ctx, layer.frame, layer.w, layer.h)
      ctx.fillStyle = layer.fill
      ctx.fill()
    }
    if ((layer.kind === 'image' || layer.kind === 'frame') && images.has(layer.src)) {
      ctx.save()
      if (layer.frame) {
        framePath(ctx, layer.frame, layer.w, layer.h)
        ctx.clip()
      }
      const image = images.get(layer.src)
      const source = sourceRect(layer, image)
      ctx.filter = `brightness(${layer.brightness ?? 100}%) contrast(${layer.contrast ?? 100}%) saturate(${layer.saturation ?? 100}%)`
      ctx.drawImage(image, source.x, source.y, source.w, source.h, 0, 0, layer.w, layer.h)
      ctx.restore()
    }
    if (layer.frame && layer.strokeWidth) {
      const strokeWidth = Math.min(layer.strokeWidth, Math.min(layer.w, layer.h) / 2)
      framePath(ctx, layer.frame, layer.w, layer.h, strokeWidth / 2)
      ctx.strokeStyle = layer.color
      ctx.lineWidth = strokeWidth
      ctx.stroke()
    }
    if (layer.kind === 'gradient') {
      const shade = ctx.createLinearGradient(0, 0, 0, layer.h)
      shade.addColorStop(0, layer.color + '66')
      shade.addColorStop(0.42, layer.color + '00')
      shade.addColorStop(1, layer.color + 'ee')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, layer.w, layer.h)
    }
    if (layer.kind === 'shape') ctx.fillRect(0, 0, layer.w, layer.h)
    if (layer.kind === 'text') {
      ctx.font = fontSpec(layer) + (layer.fontFamily && layer.fontFamily !== 'space' ? ', serif' : ', sans-serif')
      ctx.textBaseline = 'top'
      ctx.textAlign = layer.align || 'left'
      const x = ctx.textAlign === 'center' ? layer.w / 2 : ctx.textAlign === 'right' ? layer.w : 0
      layer.text.split('\n').forEach((line, index) => ctx.fillText(line, x, index * layer.size * .97, layer.w))
    }
    ctx.restore()
  }
}

export async function preload(page) {
  const sources = pageSources(page)
  const promises = await Promise.allSettled(sources.map(imageOf))
  return new Map(promises.flatMap((result, index) => result.status === 'fulfilled' ? [[sources[index], result.value]] : []))
}

function originalData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export async function importPhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/bmp'].includes(file.type)) {
    throw new Error('Selecione uma foto JPEG, PNG, WebP, AVIF, GIF ou BMP.')
  }
  if (file.size > 30 * 1024 ** 2) throw new Error('O limite por imagem é de 30 MB.')
  const url = URL.createObjectURL(file)
  try {
    const image = await imageOf(url)
    const ratio = Math.min(1, 4096 / Math.max(image.width, image.height))
    if (ratio === 1 && ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) {
      return { src: await originalData(file), width: image.width, height: image.height }
    }
    const canvas = canvasOf(image.width * ratio, image.height * ratio)
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const mime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png'
    return { src: canvas.toDataURL(mime, .94), width: canvas.width, height: canvas.height }
  } finally {
    cache.delete(url)
    URL.revokeObjectURL(url)
  }
}

export function applyBrush(image, points, size, offset) {
  const canvas = canvasOf(image.width, image.height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const mask = canvasOf(image.width, image.height)
  const brush = mask.getContext('2d')
  brush.lineWidth = size
  brush.lineCap = 'round'
  brush.lineJoin = 'round'
  brush.beginPath()
  brush.moveTo(points[0].x, points[0].y)
  for (const point of points.slice(1)) brush.lineTo(point.x, point.y)
  if (points.length === 1) brush.lineTo(points[0].x + .01, points[0].y)
  brush.stroke()
  if (offset) {
    // Restrict replacement to pixels for which the source has coverage.
    brush.globalCompositeOperation = 'source-in'
    brush.drawImage(image, offset.x, offset.y)
    ctx.drawImage(mask, 0, 0)
  } else {
    ctx.globalCompositeOperation = 'destination-out'
    ctx.drawImage(mask, 0, 0)
  }
  return canvas.toDataURL()
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export async function exportPages(project, pages, dimensions, format, scale = 1) {
  const [w, h] = dimensions
  const filename = project.name.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'wonderland'
  const files = {}
  for (const page of pages) {
    const [images] = await Promise.all([preload(page), loadFonts(fontRequests(page))])
    if (pageSources(page).some(source => !images.has(source))) throw new Error('Alguma imagem não pôde ser carregada para exportar.')
    const canvas = canvasOf(w * scale, h * scale)
    drawPage(canvas, page, w, h, images)
    if (format === 'jpeg' && !page.background) {
      const ctx = canvas.getContext('2d')
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = 'destination-over'
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/' + format, .94))
    if (!blob || blob.type !== 'image/' + format) throw new Error('Este navegador não oferece o formato escolhido.')
    const index = project.pages.indexOf(page) + 1
    const name = `${filename}-${String(index).padStart(2, '0')}.${format === 'jpeg' ? 'jpg' : format}`
    if (pages.length === 1) return saveBlob(blob, name)
    files[name] = new Uint8Array(await blob.arrayBuffer())
  }
  const archive = await new Promise((resolve, reject) => zip(files, { level: 0 }, (error, result) => error ? reject(error) : resolve(result)))
  saveBlob(new Blob([archive], { type: 'application/zip' }), filename + '.zip')
}
