import { drawMark } from './drawing'
import { drawChart } from './charts'
import { renderLettering } from './textLooks'
import { drawBackgroundEffect, photoFilter } from './effects'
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
  const x = image.width * insetX + Math.max(0, availableW - w) * ((layer.focusX ?? 50) / 100)
  const y = image.height * insetY + Math.max(0, availableH - h) * ((layer.focusY ?? 50) / 100)
  return { x, y, w, h }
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
  } else if (['diamond', 'hexagon', 'triangle', 'star'].includes(frame)) {
    const polygons = {
      diamond: [[.5, 0], [1, .5], [.5, 1], [0, .5]],
      hexagon: [[.25, 0], [.75, 0], [1, .5], [.75, 1], [.25, 1], [0, .5]],
      triangle: [[.5, 0], [1, 1], [0, 1]],
      star: Array.from({ length: 10 }, (_, index) => {
        const angle = index * Math.PI / 5 - Math.PI / 2
        const radius = index % 2 ? .22 : .5
        return [.5 + Math.cos(angle) * radius, .5 + Math.sin(angle) * radius]
      }),
    }
    const points = polygons[frame]
    points.forEach(([px, py], index) => ctx[index ? 'lineTo' : 'moveTo'](x + w * px, y + h * py))
    ctx.closePath()
  } else ctx.rect(x, y, w, h)
}

export function containsFramePoint(layer, point) {
  const position = localPoint(layer, point)
  const ctx = canvasOf(1, 1).getContext('2d')
  framePath(ctx, layer.frame, layer.w, layer.h)
  return ctx.isPointInPath(position.x, position.y)
}

export function pageSources(page) {
  return [...new Set([page.backgroundImage, ...page.layers.filter(layer => !layer.hidden).flatMap(layer => [layer.src, layer.maskBase])].filter(Boolean))]
}

function maskedPhoto(layer, image, base, source, scale) {
  const maxScale = Math.min(1, 4096 / Math.max(layer.w, layer.h))
  const ratio = Math.min(Math.max(scale, .01), maxScale)
  const result = canvasOf(layer.w * ratio, layer.h * ratio)
  const mask = canvasOf(result.width, result.height)
  const ctx = result.getContext('2d')
  const brush = mask.getContext('2d')
  ctx.drawImage(image, source.x, source.y, source.w, source.h, 0, 0, result.width, result.height)
  if (base) {
    const x = base.width / image.width
    const y = base.height / image.height
    brush.drawImage(base, source.x * x, source.y * y, source.w * x, source.h * y, 0, 0, result.width, result.height)
  } else {
    brush.fillStyle = '#ffffff'
    brush.fillRect(0, 0, result.width, result.height)
  }
  const sx = result.width / source.w
  const sy = result.height / source.h
  brush.setTransform(sx, 0, 0, sy, -source.x * sx, -source.y * sy)
  for (const stroke of layer.maskStrokes || []) {
    brush.globalCompositeOperation = stroke.reveal ? 'source-over' : 'destination-out'
    drawStroke(brush, stroke.points, stroke.size)
  }
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(mask, 0, 0)
  return result
}

export function drawPage(canvas, page, w, h, images, showSlots = false) {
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
  drawBackgroundEffect(ctx, page.backgroundEffect, w, h)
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
      if (showSlots && layer.templateSlot && !layer.src) {
        ctx.save()
        ctx.clip()
        const step = Math.max(12, Math.min(layer.w, layer.h) / 10)
        ctx.strokeStyle = layer.color
        ctx.globalAlpha *= .19
        ctx.lineWidth = step * .055
        ctx.beginPath()
        for (let start = -layer.h; start < layer.w; start += step) {
          ctx.moveTo(start, 0)
          ctx.lineTo(start + layer.h, layer.h)
        }
        ctx.stroke()
        ctx.globalAlpha = .9
        ctx.fillStyle = layer.color
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = `600 ${step * .7}px sans-serif`
        ctx.fillText(layer.templateSlot, layer.w / 2, layer.h * (layer.frame === 'arch' ? .67 : .5), layer.w * .66)
        ctx.restore()
      }
    }
    if ((layer.kind === 'image' || layer.kind === 'frame') && images.has(layer.src)) {
      ctx.save()
      if (layer.frame) {
        framePath(ctx, layer.frame, layer.w, layer.h)
        ctx.clip()
      }
      const image = images.get(layer.src)
      const source = sourceRect(layer, image)
      ctx.filter = photoFilter(layer, canvas.width / w)
      ctx.translate(layer.flipX ? layer.w : 0, layer.flipY ? layer.h : 0)
      ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1)
      if (layer.maskBase || layer.maskStrokes?.length) {
        const photo = maskedPhoto(layer, image, images.get(layer.maskBase), source, canvas.width / w)
        ctx.drawImage(photo, 0, 0, layer.w, layer.h)
      } else ctx.drawImage(image, source.x, source.y, source.w, source.h, 0, 0, layer.w, layer.h)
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
    if (layer.kind === 'shape') {
      framePath(ctx, layer.shape, layer.w, layer.h)
      ctx.fill()
    }
    if (layer.kind === 'vector' && layer.path) {
      ctx.save()
      ctx.scale(layer.w / 24, layer.h / 24)
      const path = new Path2D(layer.path)
      if (layer.vectorFill) ctx.fill(path, 'evenodd')
      else {
        ctx.strokeStyle = layer.color
        ctx.lineWidth = 1.7
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.stroke(path)
      }
      ctx.restore()
    }
    if (layer.kind === 'stroke') {
      ctx.strokeStyle = layer.color
      drawMark(ctx, layer.points.map(point => ({ x: point.x * layer.w, y: point.y * layer.h })),
        layer.strokeRatio * Math.min(layer.w, layer.h), layer.arrow)
    }
    if (layer.kind === 'chart') drawChart(ctx, layer)
    if (layer.kind === 'text') {
      if (layer.noteColor) {
        ctx.fillStyle = layer.noteColor
        ctx.fillRect(0, 0, layer.w, layer.h)
      }
      ctx.font = fontSpec(layer) + (layer.fontFamily && layer.fontFamily !== 'space' ? ', serif' : ', sans-serif')
      ctx.textBaseline = 'top'
      ctx.textAlign = layer.align || 'left'
      const x = ctx.textAlign === 'center' ? layer.w / 2 : ctx.textAlign === 'right' ? layer.w : 0
      const inset = layer.noteColor ? layer.size * .35 : 0
      layer.text.split('\n').forEach((line, index) => renderLettering(ctx,
        inset ? { ...layer, w: Math.max(1,layer.w - inset * 2) } : layer,
        line, x + (ctx.textAlign === 'left' ? inset : ctx.textAlign === 'right' ? -inset : 0),
        inset + index * layer.size * (layer.lineSpacing || .97), canvas.width / w))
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

function drawStroke(brush, points, size) {
  brush.lineWidth = size
  brush.lineCap = 'round'
  brush.lineJoin = 'round'
  brush.beginPath()
  brush.moveTo(points[0].x, points[0].y)
  for (const point of points.slice(1)) brush.lineTo(point.x, point.y)
  if (points.length === 1) brush.lineTo(points[0].x + .01, points[0].y)
  brush.stroke()
}

export function applyRetouch(image, points, size, intensity, mode) {
  const feather = Math.ceil(size * .15)
  const strength = Math.max(1, size * intensity / 130)
  const grow = Math.ceil(size / 2 + feather * 2 + strength * 3)
  const left = Math.max(0, Math.floor(Math.min(...points.map(p => p.x))) - grow)
  const top = Math.max(0, Math.floor(Math.min(...points.map(p => p.y))) - grow)
  const right = Math.min(image.width, Math.ceil(Math.max(...points.map(p => p.x))) + grow)
  const bottom = Math.min(image.height, Math.ceil(Math.max(...points.map(p => p.y))) + grow)
  if (right <= left || bottom <= top) return null
  const part = canvasOf(right-left, bottom-top)
  const ctx = part.getContext('2d')
  if (mode === 'pixelate') {
    const factor = Math.max(2, Math.floor(strength * .75))
    const thumb = canvasOf(part.width / factor, part.height / factor)
    thumb.getContext('2d').drawImage(image,left,top,part.width,part.height,0,0,thumb.width,thumb.height)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(thumb,0,0,part.width,part.height)
  } else {
    ctx.filter = `blur(${strength}px)`
    ctx.drawImage(image,-left,-top)
    ctx.filter = 'none'
  }
  const mask = canvasOf(part.width,part.height)
  const maskCtx = mask.getContext('2d')
  if (mode !== 'pixelate') maskCtx.filter = `blur(${Math.max(1,feather / 2)}px)`
  drawStroke(maskCtx,points.map(p=>({ x:p.x-left,y:p.y-top })),size)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(mask,0,0)
  const final = canvasOf(image.width,image.height)
  const output = final.getContext('2d')
  output.drawImage(image,0,0)
  output.globalCompositeOperation = 'source-atop'
  output.drawImage(part,left,top)
  return final.toDataURL()
}

export function applyBrush(image, points, size, offset) {
  const canvas = canvasOf(image.width, image.height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const mask = canvasOf(image.width, image.height)
  const brush = mask.getContext('2d')
  drawStroke(brush, points, size)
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

export async function exportPages(project, pages, dimensions, format, scale = 1, { quality = .94, layout = 'vertical', archive = false } = {}) {
  const [w, h] = dimensions
  const filename = project.name.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'wonderland'
  const files = {}
  const pdf = format === 'pdf' ? await (await import('pdf-lib')).PDFDocument.create() : null
  const stitch = format === 'strip'
  const horizontal = layout === 'horizontal'
  const pageW = Math.round(w * scale)
  const pageH = Math.round(h * scale)
  const fullW = pageW * (horizontal ? pages.length : 1)
  const fullH = pageH * (horizontal ? 1 : pages.length)
  if (stitch && (Math.max(fullW, fullH) > 16384 || fullW * fullH > 24e6)) {
    throw new Error('O PNG contínuo ultrapassa o limite. Reduza a resolução ou selecione menos páginas.')
  }
  const strip = stitch ? canvasOf(fullW, fullH) : null
  const mime = pdf || stitch ? 'image/png' : 'image/' + format
  for (const [position, page] of pages.entries()) {
    const [images] = await Promise.all([preload(page), loadFonts(fontRequests(page))])
    if (pageSources(page).some(source => !images.has(source))) throw new Error('Alguma imagem não pôde ser carregada para exportar.')
    const canvas = canvasOf(w * scale, h * scale)
    drawPage(canvas, page, w, h, images)
    if (format === 'jpeg') {
      const ctx = canvas.getContext('2d')
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = 'destination-over'
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    if (strip) {
      strip.getContext('2d').drawImage(canvas, horizontal ? pageW * position : 0, horizontal ? 0 : pageH * position)
      continue
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, quality))
    if (!blob || blob.type !== mime) throw new Error('Este navegador não oferece o formato escolhido.')
    if (pdf) {
      const picture = await pdf.embedPng(await blob.arrayBuffer())
      const printSizes = { a4: [210 * 72 / 25.4, 297 * 72 / 25.4], cartao: [252, 144] }
      const sheet = pdf.addPage(printSizes[project.format] || [pageW * .75, pageH * .75])
      sheet.drawImage(picture, { x: 0, y: 0, width: sheet.getWidth(), height: sheet.getHeight() })
      continue
    }
    const index = project.pages.indexOf(page) + 1
    const name = `${filename}-${String(index).padStart(2, '0')}.${format === 'jpeg' ? 'jpg' : format}`
    if (pages.length === 1 && !archive) return saveBlob(blob, name)
    files[name] = new Uint8Array(await blob.arrayBuffer())
  }
  if (pdf) return saveBlob(new Blob([await pdf.save()], { type: 'application/pdf' }), filename + '.pdf')
  if (strip) {
    const blob = await new Promise(resolve => strip.toBlob(resolve, mime))
    if (!blob) throw new Error('Não foi possível criar o PNG contínuo.')
    return saveBlob(blob, filename + '-continuo.png')
  }
  const zipped = await new Promise((resolve, reject) => zip(files, { level: 0 }, (error, result) => error ? reject(error) : resolve(result)))
  saveBlob(new Blob([zipped], { type: 'application/zip' }), filename + '.zip')
}
