import React, { useState } from 'react'
import { Download, ExternalLink } from 'lucide-react'
import catalogue from './stockCatalogue.json'
import { houseAssets } from './brandKit'
import dolomites from './assets/dolomitas.jpg'

export const wallpapers = [
  ['aurora', 'Aurora Alice', ['#16123b','#3763bb','#e879bd','#f8d4ff']],
  ['eclipse', 'Eclipse violeta', ['#0b0920','#39286a','#9f58cc','#ffd9f2']],
  ['jade', 'Luz de jade', ['#082123','#14827a','#69b993','#e0eab0']],
  ['brasa', 'Brasa e cobre', ['#2b1427','#883942','#ed8358','#ffe0b0']],
  ['polar', 'Abismo polar', ['#101639','#294f7e','#78b8e1','#ecf8ff']],
  ['duna', 'Dunas de ouro', ['#1d1021','#5d3445','#c79a6b','#ffe4bd']],
]
const samples = [
  ['floresta', 'Floresta depois da chuva'], ['arquitetura', 'Arco minimalista'],
  ['cafe', 'Café editorial'], ['oceano', 'Oceano no azul e rosa'],
].map(([id, name]) => ({ id, name, src: './stock/' + id + '.webp' }))
const localPhotos = [{ id: 'dolomitas', name: 'Dolomitas', src: dolomites }, ...samples, ...houseAssets.filter(item => item.type === 'photos')]
const categories = Object.keys(catalogue)
const remotes = Array.from({ length: Math.max(...Object.values(catalogue).map(items=>items.length)) }, (_, position) =>
  categories.flatMap(category => {
    const item = catalogue[category][position]
    if (!item) return []
    const [id, name, width, height, src, thumb, source, license, creator] = item
    return [{ id, name, width, height, src, thumb, source, license, creator, category, remote:true }]
  })).flat()

export function makeWallpaper(item, width, height) {
  const ratio = Math.min(1, 1920 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const ctx = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height
  const [ink, middle, light, flare] = item[2]
  const background = ctx.createLinearGradient(0, 0, w, h)
  background.addColorStop(0, ink)
  background.addColorStop(1, middle)
  ctx.fillStyle = background
  ctx.fillRect(0, 0, w, h)
  const orbit = item[0] === 'eclipse'
  for (let i = 0; i < 8; i++) {
    const fx = w * (.15 + (i * .167) % .74)
    const fy = h * (.18 + (i * .137) % .64)
    const r = Math.hypot(w, h) * (.15 + .02 * i)
    const gradient = ctx.createRadialGradient(fx, fy, 0, fx, fy, r)
    gradient.addColorStop(0, (i % 3 === 0 ? flare : light) + (i % 3 === 0 ? '75' : '68'))
    gradient.addColorStop(1, light + '00')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)
  }
  for (let i = 0; i < 34; i++) {
    const y = h * (.24 + i * .021)
    ctx.beginPath()
    ctx.moveTo(-w * .12, y)
    ctx.bezierCurveTo(w * .32, y - h * .62, w * .52, y + h * .62, w * 1.15, y - h * .28)
    ctx.strokeStyle = (i % 4 === 0 ? flare : light) + (i % 4 === 0 ? '55' : '18')
    ctx.lineWidth = w * (i % 4 === 0 ? .0019 : .0009)
    ctx.stroke()
  }
  if (orbit) {
    const r = Math.min(w, h) * .2
    ctx.shadowColor = flare
    ctx.shadowBlur = r / 4
    ctx.fillStyle = ink
    ctx.beginPath()
    ctx.arc(.52 * w, .43 * h, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
  }
  return { id: 'wall-' + item[0] + '-' + w + 'x' + h, name: item[1], src: canvas.toDataURL('image/jpeg', .91), width: w, height: h }
}

export function StockPanel({ wall, actions }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [limit, setLimit] = useState(24)
  const [failed, setFailed] = useState({})
  const [busy, setBusy] = useState('')
  const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const photos = [...localPhotos, ...remotes].filter(item =>
    (!category || item.category === category) && normalize(item.name + ' ' + (item.category || 'seleção Creator')).includes(normalize(query.trim())))
  if (wall) return <section className="catalog-panel"><h2>Wallpapers</h2><div className="asset-grid">
    {wallpapers.map(item => <button className="quiet design-card" key={item[0]} onClick={() => actions.wallpaper(item)}>
      <span className="wallpaper-sample" style={{ background: `radial-gradient(ellipse at 25% 18%,${item[2][3]},transparent 55%),linear-gradient(30deg,${item[2][0]},${item[2][2]},${item[2][1]})` }}/>
      {item[1]}
    </button>)}</div></section>
  return <section className="catalog-panel">
    <h2>Banco de fotos</h2>
    <div className="catalog-filters"><input type="search" value={query} aria-label="Buscar no banco de fotos" placeholder="Ex. montanha, cidade, textura"
      onChange={event => { setQuery(event.target.value); setLimit(24) }}/>
      <select aria-label="Categoria do banco de fotos" value={category} onChange={event => { setCategory(event.target.value); setLimit(24) }}>
        <option value="">Todas as fotos</option>{Object.keys(catalogue).map(name => <option value={name} key={name}>{name}</option>)}
      </select></div>
    <p className="muted">{photos.length} fotos</p>
    <div className="asset-grid">{photos.slice(0, limit).map(item => <article className="stock-card" key={item.id}>
      <button className="quiet design-card" title={item.name} disabled={!!busy} onClick={async () => {
        setBusy(item.id)
        try { await actions.stock(item) } finally { setBusy('') }
      }}>
        <img src={failed[item.id] ? item.src : item.thumb || item.src} loading="lazy" alt="" onError={() => {
          if (!failed[item.id] && item.thumb) setFailed(current => ({ ...current, [item.id]: true }))
        }}/><span>{busy === item.id ? 'Carregando…' : item.name}</span>
      </button>
      {item.source && <a href={item.source} target="_blank" rel="noreferrer" title={item.creator || 'Autor na fonte'}>
        {item.license?.toUpperCase()} · Fonte <ExternalLink size={11}/></a>}
    </article>)}</div>
    {photos.length > limit && <button className="quiet catalog-more" onClick={() => setLimit(value => value + 24)}><Download size={15}/> Ver mais fotos</button>}
  </section>
}
