import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDown, BarChart3, BriefcaseBusiness, ArrowLeft, ArrowRight, ArrowUp, Brush, ChevronDown, Copy, Download, Eraser,
  Eye, EyeOff, ImagePlus, Layers3, Library, Lock, Maximize, Minus, MousePointer2, Plus, Redo2,
  Palette, RotateCcw, ScanLine, SlidersHorizontal, Sparkles, Square, Stamp, Trash2, Type, Undo2,
  Pipette, Star, Unlock, Wrench, X,
} from 'lucide-react'
import '@fontsource-variable/inter'
import { fontOf, fontRequests, fonts, loadFonts } from './typography'
import butlerLicense from './assets/fonts/Butler-EULA.pdf?url'
import { adjustments, blankProject, demoProject, formats, changeFavorite, listFavorites, listProjects, loadProject, newLayer, newPage, saveProject, uid } from './project'
import { applyBrush, applyRetouch, containsFramePoint, drawPage, exportPages, imageOf, importPhoto, localPoint, pageSources, preload, sourceRect } from './raster'
import { designPage, fitPages, frames, homeModels, templateProject } from './design'
import aliceAvatar from './assets/alice-avatar.webp'
import hazeAvatar from './assets/turtle-avatar.webp'
import { applyTemplatePalette } from './templateCatalog'
import { transformedLayer } from './geometry'
import { photoEffects, photoFilter } from './effects'
import { DesignLibrary } from './DesignLibrary'
import { ToolPanel, LayerActions } from './ToolPanel'
import { drawingModes, brushModes, drawMark, strokeBox } from './drawing'
import { makeWallpaper } from './StockPanel'
import { textLooks } from './textLooks'
import { houseAssets, houseColors } from './brandKit'
import { StudioHome } from './StudioHome'
import './style.css'

const tools = [
  ['select', MousePointer2, 'Selecionar'],
  ['import', ImagePlus, 'Importar'],
  ['text', Type, 'Texto'],
  ['shape', Square, 'Forma'],
  ['eyedropper', Pipette, 'Conta-gotas'],
  ['favorites', Star, 'Favoritos do estúdio'],
  ['brand', BriefcaseBusiness, 'Minha marca'],
  ['tools', Wrench, 'Mais ferramentas'],
  ['cutout', Sparkles, 'Tirar fundo'],
  ['erase', Eraser, 'Borracha'],
  ['clone', Stamp, 'Remover objeto'],
]
const imageTypes = 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp'
const readScreen = () => location.hash === '#editor' ? 'editor' : 'home'
const isNarrow = () => window.matchMedia('(max-width:740px)').matches
const clampDock = size => Math.min(174, Math.max(84, size))
const kindIcons = { image: ImagePlus, text: Type, gradient: ScanLine, shape: Square, frame: ScanLine, vector: Sparkles, stroke: Brush, chart: BarChart3 }

function IconButton({ icon: Icon, label, className = '', ...props }) {
  return <button type="button" aria-label={label} title={label} className={'icon-button ' + className} {...props}><Icon size={16}/></button>
}

function Artboard({ page, width, height, size, showSlots = false, ...props }) {
  const canvas = useRef(null)
  const images = useRef(new Map())
  const sources = pageSources(page)
  const stableSources = useRef(sources)
  if (sources.length !== stableSources.current.length || sources.some((src, index) => src !== stableSources.current[index])) {
    stableSources.current = sources
  }
  const fontSignature = JSON.stringify(fontRequests(page))
  const latest = useRef(null)
  latest.current = { page, width, height, showSlots }
  const render = () => {
    if (canvas.current) {
      const { page, width, height, showSlots } = latest.current
      drawPage(canvas.current, page, width, height, images.current, showSlots)
    }
  }
  useEffect(() => {
    let stale = false
    preload(latest.current.page).then(result => {
      if (!stale) { images.current = result; render() }
    }).catch(() => {})
    return () => { stale = true }
  }, [stableSources.current])
  useEffect(() => {
    let stale = false
    loadFonts(JSON.parse(fontSignature)).then(() => { if (!stale) render() }).catch(() => {})
    return () => { stale = true }
  }, [fontSignature])
  useLayoutEffect(render, [page, size, width, height, showSlots])
  return <canvas ref={canvas} width={Math.max(1, Math.ceil(size))} height={Math.max(1, Math.ceil(size * height / width))} {...props}/>
}

function Field({ label, value, onCommit, min, max }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  return <label className="field"><span>{label}</span><input type="number" min={min} max={max} value={draft}
    onChange={event => setDraft(event.target.value)}
    onBlur={() => {
      const next = draft === '' ? value : Math.min(max, Math.max(min, Number(draft)))
      setDraft(next)
      if (next !== value) onCommit(next)
    }}
    onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}
  /></label>
}

function Range({ label, value, onDraft, onCommit, min = 0, max = 200, unit = '%' }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const finish = event => {
    const next = Number(event.currentTarget.value)
    if (next !== value) onCommit(next)
  }
  return <label className="range"><span>{label}<output>{draft}{unit}</output></span>
    <input aria-label={label} type="range" min={min} max={max} value={draft} onChange={event => {
      const next = Number(event.target.value)
      setDraft(next)
      onDraft?.(next)
    }} onPointerUp={finish} onKeyUp={finish} onBlur={finish}/>
  </label>
}

function PhotoResolution({ layer }) {
  const [loaded, setLoaded] = useState(null)
  useEffect(() => {
    let stale = false
    imageOf(layer.src).then(image => { if (!stale) setLoaded({ src: layer.src, image }) }).catch(() => {})
    return () => { stale = true }
  }, [layer.src])
  if (loaded?.src !== layer.src) return null
  const { image } = loaded
  const area = sourceRect(layer, image)
  return <p className="muted">Imagem: {image.width} × {image.height} px.
    {(area.w < layer.w - 1 || area.h < layer.h - 1) && ' O recorte está sendo ampliado e pode perder nitidez.'}
  </p>
}

function App() {
  const [project, setProject] = useState(demoProject)
  const model = useRef(project)
  const [screen, setScreen] = useState(readScreen)
  const [panelOpen, setPanelOpen] = useState(false)
  const [dockSize, setDockSize] = useState(130)
  const [previews] = useState(() => homeModels.map(item => ({ ...item, example: templateProject(item.id) })))
  const [persistable, setPersistable] = useState(() => readScreen() === 'editor')
  const [recentError, setRecentError] = useState(false)
  const dockDrag = useRef(null)
  const strip = useRef(null)
  const homeInput = useRef(null)
  const carouselInput = useRef(null)
  const replaceInput = useRef(null)
  const replacementTarget = useRef(null)
  const favoriteInput = useRef(null)
  const favoriteUpload = useRef(null)
  const colorTarget = useRef('auto')
  const [favorites, setFavorites] = useState([])
  const [favoriteCategory, setFavoriteCategory] = useState('logo')
  const [exportIds, setExportIds] = useState([])
  const [exportQuality, setExportQuality] = useState(94)
  const [exportLayout, setExportLayout] = useState('vertical')
  const [exportZip, setExportZip] = useState(false)
  const [pageId, setPageId] = useState(project.pages[0].id)
  const [selectedId, setSelectedId] = useState(null)
  const [selectionOnly, setSelectionOnly] = useState(false)
  const [penColor, setPenColor] = useState('#ed8fda')
  const [retouchStrength, setRetouchStrength] = useState(65)
  const [extraIds, setExtraIds] = useState([])
  const [groupDraft, setGroupDraft] = useState(null)
  const [guides, setGuides] = useState({})
  const [tab, setTab] = useState('layers')
  const [libraryPanel, setLibraryPanel] = useState('media')
  const [tool, setTool] = useState('select')
  const [brushSize, setBrushSize] = useState(44)
  const [maskReveal, setMaskReveal] = useState(false)
  const [sample, setSample] = useState(null)
  const [sampling, setSampling] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [fit, setFit] = useState(300)
  const [draft, setDraft] = useState(null)
  const [ready, setReady] = useState(false)
  const [saved, setSaved] = useState('Abrindo projeto…')
  const [message, setMessage] = useState('')
  const [exporting, setExporting] = useState(false)
  const [busy, setBusy] = useState('')
  const [dialog, setDialog] = useState('')
  const [format, setFormat] = useState('png')
  const [exportScope, setExportScope] = useState('page')
  const [exportScale, setExportScale] = useState(1)
  const [recent, setRecent] = useState([])
  const [newFormat, setNewFormat] = useState('retrato')
  const history = useRef({ back: [], forward: [] })
  const fileInput = useRef(null)
  const libraryInput = useRef(null)
  const stage = useRef(null)
  const overlay = useRef(null)
  const pointer = useRef(null)
  const worker = useRef(null)
  const workerTimer = useRef(0)
  const modal = useRef(null)
  const homeFocus = useRef(null)
  const messageTimer = useRef(0)

  const page = project.pages.find(item => item.id === pageId) ?? project.pages[0]
  const index = project.pages.indexOf(page)
  const [width, height, formatLabel] = formats[project.format]
  const selected = page.layers.find(layer => layer.id === selectedId)
  const imageSelected = !!selected?.src && !selected.locked && !selected.hidden
  const frameSelected = selected?.kind === 'frame' && !selected.locked && !selected.hidden
  const selectedGroups = new Set(page.layers.filter(layer => layer.groupId && (layer.id === selectedId || extraIds.includes(layer.id))).map(layer => layer.groupId))
  const selectionLayers = selectionOnly ? selected ? [selected] : [] : page.layers.filter(layer => layer.id === selectedId || extraIds.includes(layer.id) || selectedGroups.has(layer.groupId))
  const visiblePage = draft || groupDraft ? { ...page, layers: page.layers.map(layer => {
    const changes = groupDraft?.[layer.id] || (layer.id === selectedId ? draft : null)
    return changes ? { ...layer, ...changes } : layer
  }) } : page
  const size = Math.round(fit * zoom)
  const pagesToExport = exportScope === 'all' ? project.pages : exportScope === 'custom'
    ? project.pages.filter(item => exportIds.includes(item.id)) : [page]
  useEffect(() => { listFavorites().then(setFavorites).catch(() => {}) }, [])

  function notify(copy) {
    setMessage(copy)
    clearTimeout(messageTimer.current)
    messageTimer.current = setTimeout(() => setMessage(''), 4600)
  }

  useEffect(() => {
    loadProject().then(prior => {
      if (prior && formats[prior.format] && prior.pages?.length) {
        setPersistable(true)
        model.current = prior
        setProject(prior)
        setPageId(prior.pages[0].id)
      }
    }).catch(() => setSaved('Armazenamento indisponível')).finally(() => setReady(true))
  }, [])
  useEffect(() => {
    if (!ready || !persistable) return
    let superseded = false
    setSaved('Salvando…')
    saveProject(project).then(() => {
      if (!superseded) setSaved('Salvo no dispositivo')
    }).catch(() => { if (!superseded) setSaved('Falha ao salvar') })
    return () => { superseded = true }
  }, [project, ready, persistable])
  useEffect(() => {
    const navigate = () => {
      setScreen(readScreen())
      setPanelOpen(false)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    if (!ready || screen !== 'home') return
    let stale = false
    listProjects().then(items => { if (!stale) { setRecent(items); setRecentError(false) } })
      .catch(() => { if (!stale) setRecentError(true) })
    return () => { stale = true }
  }, [ready, screen, saved])
  useLayoutEffect(() => {
    if (screen !== 'editor') return
    const node = strip.current
    const current = node?.querySelector('[aria-current="page"]')
    if (!current) return
    const item = current.getBoundingClientRect()
    const viewport = node.getBoundingClientRect()
    if (item.left < viewport.left) node.scrollLeft += item.left - viewport.left - 2
    if (item.right > viewport.right) node.scrollLeft += item.right - viewport.right + 2
  }, [page.id, index, screen])
  useLayoutEffect(() => {
    if (screen !== 'editor') return
    const node = stage.current
    const observer = new ResizeObserver(([entry]) => {
      const { width: availableW, height: availableH } = entry.contentRect
      const gap = isNarrow() ? 26 : 48
      setFit(Math.max(56, Math.min(availableW - gap, (availableH - 48) * width / height)))
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [width, height, screen])
  useEffect(() => {
    if (dialog === 'new') listProjects().then(setRecent).catch(() => setRecent([]))
    if (!modal.current) return
    if (dialog && !modal.current.open) {
      homeFocus.current = document.activeElement
      modal.current.showModal()
    }
    if (!dialog && modal.current.open) {
      modal.current.close()
      homeFocus.current?.focus()
    }
  }, [dialog])
  useEffect(() => () => {
    worker.current?.terminate()
    clearTimeout(workerTimer.current)
    clearTimeout(messageTimer.current)
  }, [])

  function commit(change) {
    const before = model.current
    const after = change(before)
    if (before === after) return
    history.current.back = [...history.current.back.slice(-19), before]
    history.current.forward = []
    model.current = after
    setDraft(null)
    setProject(after)
  }

  function openProject(next) {
    history.current = { back: [], forward: [] }
    setPersistable(true)
    setZoom(1)
    setPanelOpen(false)
    setTab('layers')
    model.current = next
    setProject(next)
    switchTo(next.pages[0].id)
    setDialog('')
    setScreen('editor')
    location.hash = 'editor'
    window.scrollTo(0, 0)
  }

  function goHome() {
    setPanelOpen(false)
    setDialog('')
    setScreen('home')
    location.hash = 'inicio'
    window.scrollTo(0, 0)
  }

  function revealPanel(next) {
    setTab(next)
    setPanelOpen(open => isNarrow() && tab === next ? !open : true)
  }

  function applyLibrary(action) {
    return (...args) => {
      action(...args)
      if (isNarrow()) setPanelOpen(false)
    }
  }

  async function openRecent(id) {
    try {
      const next = model.current.id === id ? model.current : await loadProject(id)
      if (next) openProject(next)
      else notify('O projeto não está disponível neste navegador.')
    } catch { notify('Não foi possível abrir o projeto.') }
  }

  async function importOnHome(file) {
    if (!file) return
    try {
      const photo = await importPhoto(file)
      const format = photo.width > photo.height ? 'paisagem' : photo.width === photo.height ? 'quadrado' : 'retrato'
      const next = blankProject(file.name.replace(/\.[^.]+$/, ''), format)
      const asset = { id: uid(), name: file.name, ...photo }
      next.media = [asset]
      next.pages[0].layers = [photoLayer(asset, ...formats[format])]
      openProject(next)
    } catch (error) { notify(error.message) }
  }

  function travel(direction) {
    const other = direction === 'back' ? 'forward' : 'back'
    const snapshot = history.current[direction].pop()
    if (!snapshot) return
    history.current[other].push(model.current)
    model.current = snapshot
    setProject(snapshot)
    setDraft(null)
    setSample(null)
  }

  function updatePage(edit, target = page.id) {
    commit(current => {
      const old = current.pages.find(item => item.id === target)
      if (!old) return current
      const next = edit(old)
      return old === next ? current : { ...current, pages: current.pages.map(item => item === old ? next : item) }
    })
  }

  function patchLayer(patch, id = selectedId, target = page.id, source) {
    updatePage(current => {
      const layer = current.layers.find(item => item.id === id)
      if (!layer || (source && layer.src !== source)) return current
      return { ...current, layers: current.layers.map(item => item === layer ? { ...item, ...patch } : item) }
    }, target)
  }

  function switchTo(id) {
    setPageId(id)
    setSelectedId(null)
    setSelectionOnly(false)
    setExtraIds([])
    setGroupDraft(null)
    setTool('select')
    setDraft(null)
    setSample(null)
    setSampling(false)
  }

  function selectLayer(id) {
    setSelectionOnly(false)
    setExtraIds([])
    setSelectedId(id)
    setSample(null)
    setSampling(false)
    setDraft(null)
  }

  function insertLayer(layer, target = page.id) {
    updatePage(current => ({ ...current, layers: [...current.layers, layer] }), target)
    selectLayer(layer.id)
    setTool('select')
    return layer
  }

  function moveItem(list, id, step) {
    const items = [...list]
    const from = items.findIndex(item => item.id === id)
    const to = Math.min(items.length - 1, Math.max(0, from + step))
    if (from < 0 || to === from) return list
    const [item] = items.splice(from, 1)
    items.splice(to, 0, item)
    return items
  }

  function changePage(kind, step) {
    if (kind === 'move') {
      commit(current => ({ ...current, pages: moveItem(current.pages, page.id, step) }))
      return
    }
    if (kind === 'delete') {
      if (project.pages.length === 1) return
      const adjacent = project.pages[index + 1] ?? project.pages[index - 1]
      commit(current => ({ ...current, pages: current.pages.filter(item => item.id !== page.id) }))
      switchTo(adjacent.id)
      return
    }
    if (project.pages.length >= 20) return notify('O carrossel comporta até 20 páginas.')
    const newItem = kind === 'copy'
      ? { ...page, id: uid(), name: page.name + ' · cópia', layers: page.layers.map(layer => ({ ...layer, id: uid() })) }
      : newPage('Página ' + (project.pages.length + 1))
    commit(current => ({ ...current, pages: [...current.pages.slice(0, index + 1), newItem, ...current.pages.slice(index + 1)] }))
    switchTo(newItem.id)
  }

  function toggleLayerSelection(layer) {
    setSelectionOnly(false)
    if (layer.locked || layer.hidden) return
    if (!selected) return selectLayer(layer.id)
    const group = layer.groupId ? page.layers.filter(item => item.groupId === layer.groupId) : [layer]
    const ids = group.map(item => item.id)
    const existing = selectionLayers.map(item => item.id)
    const next = existing.includes(layer.id) ? existing.filter(id => !ids.includes(id)) : [...existing, ...ids]
    setSelectedId(next.includes(selectedId) ? selectedId : next.at(-1) ?? null)
    setExtraIds(next)
  }

  function groupSelection() {
    setSelectionOnly(false)
    const ids = selectionLayers.filter(layer => !layer.locked && !layer.hidden).map(layer => layer.id)
    if (ids.length < 2) return
    const groupId = uid()
    updatePage(current => ({ ...current, layers: current.layers.map(layer => ids.includes(layer.id) ? { ...layer, groupId } : layer) }))
    setExtraIds([])
  }

  function ungroupSelection() {
    const ids = selectionLayers.map(layer => layer.id)
    updatePage(current => ({ ...current, layers: current.layers.map(layer => ids.includes(layer.id) ? { ...layer, groupId: null } : layer) }))
    setExtraIds(ids)
  }

  function alignSelection(alignment) {
    const layers = selectionLayers.filter(layer => !layer.locked && !layer.hidden)
    const x = Math.min(...layers.map(layer => layer.x))
    const right = Math.max(...layers.map(layer => layer.x + layer.w))
    const changes = new Map(layers.map(layer => [layer.id, alignment === 'left' ? x : Math.round((x + right - layer.w) / 2)]))
    updatePage(current => ({ ...current, layers: current.layers.map(layer => changes.has(layer.id) ? { ...layer, x: changes.get(layer.id) } : layer) }))
  }

  function duplicateLayer() {
    if (!selected) return
    const groupId = selectionLayers.length > 1 ? uid() : null
    const copies = selectionLayers.map(layer => newLayer(layer.kind, {
      ...layer, id: uid(), groupId, name: layer.name + ' · cópia', x: layer.x + 24, y: layer.y + 24, locked: false,
    }))
    updatePage(current => ({ ...current, layers: [...current.layers, ...copies] }))
    selectLayer(copies.at(-1).id)
  }

  function deleteLayer() {
    if (!selected || selected.locked) return
    const ids = new Set(selectionLayers.filter(layer => !layer.locked).map(layer => layer.id))
    updatePage(current => ({ ...current, layers: current.layers.filter(layer => !ids.has(layer.id)) }))
    selectLayer(null)
  }

  useEffect(() => {
    function shortcut(event) {
      if (screen !== 'editor' || dialog) return
      if (event.key === 'Escape' && panelOpen && isNarrow()) { setPanelOpen(false); return }
      if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return
      if (event.metaKey || event.ctrlKey) {
        if (event.key.toLowerCase() === 'z') {
          event.preventDefault()
          travel(event.shiftKey ? 'forward' : 'back')
        }
        if (event.key.toLowerCase() === 'd' && selected) {
          event.preventDefault()
          duplicateLayer()
        }
      }
      if (event.key === 'Delete') deleteLayer()
      if (event.key.toLowerCase() === 'i' && !event.ctrlKey && !event.metaKey && !event.altKey) pickColor()
      if (event.key === 'Escape') { setTool('select'); selectLayer(null) }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })

  function photoLayer(asset, targetWidth = width, targetHeight = height) {
    const scale = Math.min(targetWidth / asset.width, targetHeight / asset.height, 2)
    const w = Math.round(asset.width * scale)
    const h = Math.round(asset.height * scale)
    return newLayer('image', { name: asset.name, src: asset.src, original: asset.src, w, h,
      x: Math.round((targetWidth - w) / 2), y: Math.round((targetHeight - h) / 2), ...adjustments })
  }

  function setBackground(values) {
    updatePage(current => ({ ...current, background: null, backgroundEnd: null, backgroundImage: null, ...(current.templateTheme ? { transparentTemplate: !values.background && !values.backgroundImage } : {}), ...values }))
  }

  function addFrame(frame) {
    if (imageSelected || frameSelected) {
      patchLayer({ frame, strokeWidth: selected.strokeWidth ?? 4, color: selected.frame ? selected.color : '#d9b777' })
      return
    }
    const w = Math.round(width * .7)
    const h = Math.round(height * .5)
    insertLayer(newLayer('frame', { name: 'Moldura da foto', frame, strokeWidth: 4, color: '#d9b777',
      fill: '#28243a', x: Math.round((width - w) / 2), y: Math.round((height - h) / 2), w, h }))
  }

  function useMedia(asset) {
    if (frameSelected) {
      replaceMedia(asset)
      selectLayer(selected.id)
    } else insertLayer(photoLayer(asset))
  }

  function insertTemplate(template, branded = false) {
    const model = templateProject(template)
    let templatePages = ['venue', 'offer'].includes(template)
      ? [designPage(template, width, height)]
      : fitPages(model.pages, ...formats[model.format].slice(0, 2), width, height)
    if (branded) {
      const photo = houseAssets.find(asset => asset.id === (template==='story' ? 'casa-goes-piscina-noturna' : 'casa-goes-piscina-churrasqueira'))
      templatePages = templatePages.map(item=>({...item,layers:item.layers.map(layer=>layer.kind==='frame'&&!layer.src
        ? {...layer,src:photo.src,original:photo.src} : layer)}))
    }
    if (project.pages.length + templatePages.length > 20) return notify('O modelo completo ultrapassa o limite de 20 páginas.')
    commit(current => ({ ...current, pages: [...current.pages.slice(0, index + 1), ...templatePages, ...current.pages.slice(index + 1)] }))
    switchTo(templatePages[0].id)
    setTab('layers')
  }

  function applyPalette(id, all, includeFonts) {
    commit(current => ({ ...current, pages: current.pages.map(item => item.templateTheme && (all ? item.templateSet === page.templateSet : item.id === page.id)
      ? { ...applyTemplatePalette(item, id, includeFonts), templateTheme: id }
      : item) }))
  }

  function chooseReplacement(id) {
    replacementTarget.current = { pageId: page.id, id, projectId: project.id }
    selectLayer(id)
    replaceInput.current.click()
  }

  async function dropMedia(event) {
    event.preventDefault()
    const files = [...event.dataTransfer.files]
    const mediaId = event.dataTransfer.getData('application/x-wonderland-media')
    const asset = project.media?.find(item => item.id === mediaId)
    const point = pointFrom(event)
    const frame = point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height
      ? page.layers.findLast(layer => layer.kind === 'frame' && !layer.hidden && !layer.locked && containsFramePoint(layer, point))
      : null
    if (!frame || (!asset && files.length !== 1)) {
      if (asset) insertLayer(photoLayer(asset))
      else importFiles(files)
      return
    }
    const target = { pageId: page.id, id: frame.id, projectId: project.id }
    try {
      replaceMedia(asset || { id: uid(), name: files[0].name, ...await importPhoto(files[0]) }, target)
    } catch (error) { notify(error.message) }
  }

  async function importFiles(files, libraryOnly = false) {
    if (!files.length) return
    const target = page.id
    const projectId = project.id
    const assets = []
    const errors = []
    for (const file of files) {
      try {
        const photo = await importPhoto(file)
        assets.push({ id: uid(), name: file.name, ...photo })
      } catch (error) { errors.push(error.message) }
    }
    if (assets.length && model.current.id === projectId) {
      const layers = libraryOnly ? [] : assets.map(asset => photoLayer(asset))
      commit(current => ({ ...current, media: [...(current.media || []), ...assets],
        pages: layers.length ? current.pages.map(item => item.id === target
          ? { ...item, layers: [...item.layers, ...layers] } : item) : current.pages }))
      if (layers.length && model.current.pages.some(item => item.id === target)) {
        selectLayer(layers.at(-1).id)
        setTab('layers')
        setTool('select')
      }
    }
    if (errors.length) notify(errors[0])
  }

  function openLibrary(category) {
    setLibraryPanel(category)
    setTab('library')
    setPanelOpen(true)
  }

  function openAdjust(section) {
    setTab('adjust')
    setPanelOpen(true)
    if (section) requestAnimationFrame(() => document.getElementById(section)?.scrollIntoView({ block: 'nearest' }))
  }

  async function importCarousel(files) {
    if (!files.length) return
    const fromHome = screen === 'home'
    const projectId = project.id
    const target = page.id
    const assets = []
    let skipped = Math.max(0, files.length - 20)
    for (const file of files.slice(0, 20)) {
      try { assets.push({ id: uid(), name: file.name, ...await importPhoto(file) }) }
      catch { skipped++ }
    }
    if (!assets.length) return notify('Nenhuma foto válida para o carrossel.')
    if (fromHome) {
      const next = blankProject('Carrossel de fotos', 'retrato')
      next.pages = []
      next.media = []
      populate(next, 0, false)
      openProject(next)
    } else if (model.current.id === projectId) {
      let inserted
      commit(current => {
        const index = current.pages.findIndex(item => item.id === target)
        if (index < 0) return current
        const first = current.pages[0]
        const empty = current.pages.length === 1 && !first.layers.length && first.background === '#19152c' &&
          !first.backgroundImage && !first.backgroundEffect && !first.backgroundEnd && first.name === 'Página 1'
        const next = { ...current, pages: [...current.pages], media: [...(current.media || [])] }
        inserted = populate(next, empty ? 0 : index + 1, empty)
        return inserted ? next : current
      })
      if (!inserted) return notify('Nenhuma página adicionada. Confira o limite de 20 páginas.')
      switchTo(inserted)
    } else return
    notify(skipped ? `Carrossel importado. ${skipped} arquivo(s) pulado(s) por formato, tamanho ou limite de páginas.` : 'Carrossel importado.')

    function populate(next, position, replaceEmpty) {
      const [w, h] = formats[next.format]
      const available = 20 - next.pages.length + Number(replaceEmpty)
      const included = assets.slice(0, available)
      skipped += assets.length - included.length
      const pages = included.map(asset => ({
        ...newPage(asset.name.replace(/\.[^.]+$/, '').slice(0, 50)),
        layers: [newLayer('image', { ...adjustments, name: asset.name, src: asset.src, original: asset.src, x: 0, y: 0, w, h })],
      }))
      next.pages.splice(position, Number(replaceEmpty), ...pages)
      next.media.push(...included)
      return pages[0]?.id
    }
  }

  function replaceMedia(asset, target = { pageId: page.id, id: selectedId, projectId: project.id }) {
    if (model.current.id !== target.projectId) return
    const layer = model.current.pages.find(item => item.id === target.pageId)?.layers.find(item => item.id === target.id)
    if (!layer || layer.locked || !['image', 'frame', 'shape'].includes(layer.kind)) return
    commit(current => ({
      ...current,
      media: (current.media || []).some(item => item.id === asset.id) ? current.media : [...(current.media || []), asset],
      pages: current.pages.map(item => item.id !== target.pageId ? item : {
        ...item, layers: item.layers.map(entry => entry.id !== target.id ? entry : {
          ...entry, ...(entry.kind==='shape'?{ kind:'frame',frame:entry.shape==='square'?'rectangle':entry.shape||'rectangle',fill:entry.color }:{}),
          name: entry.templateSlot || (entry.kind === 'frame' ? entry.name : asset.name), src: asset.src, original: asset.src, cropX: 0, cropY: 0, focusX: 50, focusY: 50, maskBase: null, maskStrokes: [],
        }),
      }),
    }))
    notify('Foto trocada.')
  }

  async function saveFavorite(type, name, asset) {
    const color = selected && !selected.locked && selected.kind !== 'image' ? selected.color : page.background || '#19152c'
    const data = type === 'color' ? { color, name: name || color }
      : type === 'page' ? { page, width, height, name: name || page.name }
      : type === 'part' && selected ? { layers: selectionLayers, width, height, name: name || selected.name }
      : asset || imageSelected ? {
        asset: asset || { id: uid(), src: selected.src, name: selected.name },
        name: name || asset?.name || selected.name,
      } : null
    if (!data) return
    try {
      await changeFavorite(uid(), { type, ...data })
      setFavorites(await listFavorites())
      notify('Salvo em Favoritos.')
    } catch { notify('Não foi possível salvar o favorito neste navegador.') }
  }

  function pickColor(target = 'auto') {
    colorTarget.current = target
    setPanelOpen(false)
    setTool('eyedropper')
  }

  function applyColor(color, target = 'auto') {
    if (target !== 'background' && selected && !selected.locked && selected.kind !== 'image') patchLayer({ color })
    else setBackground({ background: color })
    notify(`Cor aplicada: ${color.toUpperCase()}`)
  }

  function useFavorite(item) {
    if (item.color) return applyColor(item.color)
    if (item.asset) return useMedia(item.asset)
    const ratio = Math.min(width / item.width, height / item.height)
    const transform = layer => newLayer(layer.kind, {
      ...layer, id: uid(), groupId: null, x: Math.round(layer.x * ratio), y: Math.round(layer.y * ratio),
      w: Math.max(1, Math.round(layer.w * ratio)), h: Math.max(1, Math.round(layer.h * ratio)),
      ...(layer.size ? { size: Math.max(1, Math.round(layer.size * ratio)) } : {}),
    })
    if (item.page) {
      if (project.pages.length >= 20) return notify('O carrossel comporta até 20 páginas.')
      const next = { ...item.page, id: uid(), layers: item.page.layers.map(transform) }
      commit(current => ({ ...current, pages: [...current.pages.slice(0, index + 1), next, ...current.pages.slice(index + 1)] }))
      switchTo(next.id)
    } else {
      const groupId = item.layers.length > 1 ? uid() : null
      const layers = item.layers.map(layer => ({ ...transform(layer), groupId, locked: false, hidden: false }))
      updatePage(current => ({ ...current, layers: [...current.layers, ...layers] }))
      selectLayer(layers.at(-1).id)
    }
  }

  function addShape(shape, name) {
    const side = Math.round(Math.min(width, height) * .36)
    const h = shape === 'rectangle' ? Math.round(side * .72) : side
    insertLayer(newLayer('shape', { name, shape, color: '#f4a6d3', w: side, h,
      x: Math.round((width - side) / 2), y: Math.round((height - h) / 2) }))
    openAdjust()
  }

  function addVector(item) {
    const side = Math.round(Math.min(width,height)*.22)
    insertLayer(newLayer('vector',{
      name:item.name, path:item.path, vectorFill:!!(item.filled || item.color), color:item.color || '#f3a8d8',
      x:Math.round((width-side)/2), y:Math.round((height-side)/2), w:side, h:side,
    }))
  }

  function addGrid(item) {
    const w = Math.round(width*.76)
    const h = Math.round(height*.56)
    const x = Math.round((width-w)/2)
    const y = Math.round((height-h)/2)
    const groupId = uid()
    const backdrop = item.mockup ? [newLayer('shape', {
      name:item.name, groupId, x, y, w, h,
      color:item.mockup === 'polaroid' ? '#fff6ec' : '#11111d', shape:item.mockup === 'phone' ? 'rounded' : 'rectangle',
      ...(item.mockup === 'phone' ? {x:x+w*.19,y:y-h*.025,w:w*.62,h:h*1.05} : {}),
    })] : []
    const slots = item.cells.map(([left,top,wide,high],number)=>newLayer('frame',{
      name:'Foto '+(number+1), templateSlot:'Foto '+(number+1), frame:item.mockup === 'phone' ? 'rounded' : 'rectangle',
      x:x+w*left,y:y+h*top,w:w*wide,h:h*high, color:'#d5b8ed', fill:'#3b3258', strokeWidth:2,
    }))
    updatePage(current=>({...current,layers:[...current.layers,...backdrop,...slots]}))
    selectLayer(slots[0].id)
    setTool('select')
  }

  function addChart(chartKind, name) {
    insertLayer(newLayer('chart',{
      name:'Gráfico · '+name, chartKind, values:[30,55,42,78], color:'#c3b6ee',
      x:Math.round(width*.19),y:Math.round(height*.24),w:Math.round(width*.62),h:Math.round(height*.44),
    }))
    openAdjust()
  }

  function applyHousePalette() {
    const [background, accent,,text] = houseColors.map(([,color])=>color)
    updatePage(current=>({...current,background,backgroundEnd:null,transparentTemplate:false,
      layers: current.layers.map(layer=>layer.locked ? layer
        : layer.kind==='text' ? {...layer,color:layer.typeRole==='title'?accent:text}
        : ['vector','shape','stroke','chart'].includes(layer.kind) ? {...layer,color:accent} : layer),
    }))
    notify('Paleta Casa Góes aplicada.')
  }

  function addHouseText(name,text,fontFamily='space',weight=700) {
    insertLayer(newLayer('text',{name,text,fontFamily,weight,x:Math.round(width*.08),y:Math.round(height*.18),
      w:Math.round(width*.84),h:Math.round(height*.2),size:Math.round(Math.min(width,height)*.065),color:houseColors[3][1]}))
    openAdjust()
  }

  async function saveBrandAsset(type,file) {
    try {
      const asset = { id:uid(),name:file.name,...await importPhoto(file) }
      await changeFavorite(asset.id,{type:'brand',brandType:type,name:asset.name,asset})
      setFavorites(await listFavorites())
      notify('Arquivo guardado em Minha marca.')
    } catch(error) { notify(error.message || 'Não foi possível guardar o arquivo.') }
  }

  async function useStock(item) {
    const target = { projectId:project.id,pageId:page.id,id:selectedId }
    try {
      const fetchPhoto = url => fetch(url,{ credentials:'omit',signal:AbortSignal.timeout(17000) })
      let response
      if (item.remote) {
        const scaled = item.thumb?.replace('/330px-','/1280px-')
        if (scaled) response = await fetchPhoto(scaled).catch(()=>null)
      }
      if (!response?.ok) response = await fetchPhoto(item.src)
      if (!response.ok) throw Error('Esta foto está indisponível na fonte. Selecione outra.')
      const photo = await importPhoto(await response.blob())
      if (model.current.id !== target.projectId) return
      const asset = { id:item.id,name:item.name,...photo,source:item.source,license:item.license,creator:item.creator }
      if (frameSelected || (selected?.kind==='shape'&&!selected.locked&&!selected.hidden)) replaceMedia(asset,target)
      else {
        const layer = photoLayer(asset)
        commit(current=>({...current,media:[...(current.media || []).filter(media=>media.id!==asset.id),asset],
          pages:current.pages.map(item=>item.id===target.pageId?{...item,layers:[...item.layers,layer]}:item)}))
        if (page.id === target.pageId) selectLayer(layer.id)
      }
      if (isNarrow()) setPanelOpen(false)
      notify('Foto do banco adicionada.')
    } catch(error) { notify(error.name==='TimeoutError'?'O arquivo demorou para carregar. Tente outra foto.':error.message) }
  }

  function cutout() {
    if (!imageSelected || busy) return
    const target = page.id
    const { id, src } = selected
    let done = false
    setBusy('Carregando modelo de recorte…')
    function finish(error) {
      if (done) return
      done = true
      clearTimeout(workerTimer.current)
      setBusy('')
      if (error) {
        worker.current?.terminate()
        worker.current = null
        notify(error)
      }
    }
    try {
      worker.current ??= new Worker(new URL('./segment.worker.js', import.meta.url), { type: 'module' })
      worker.current.onerror = () => finish('O recorte automático falhou. Você pode usar a borracha manual.')
      worker.current.onmessage = ({ data }) => {
        if (done) return
        if (data.error) return finish('Modelo indisponível. Confira sua conexão ou use a borracha manual.')
        if (data.status) return setBusy(data.status)
        const reader = new FileReader()
        reader.onload = () => {
          if (done) return
          const layer = model.current.pages.find(item => item.id === target)?.layers.find(item => item.id === id)
          if (layer?.src === src) {
            patchLayer({ maskBase: reader.result, maskStrokes: [] }, id, target, src)
            notify('Fundo removido.')
          } else notify('A imagem mudou durante o processamento.')
          finish()
        }
        reader.onerror = () => finish('O recorte não pôde ser lido.')
        reader.readAsDataURL(data.blob)
      }
      workerTimer.current = setTimeout(() => finish('O processamento excedeu o tempo limite.'), 180000)
      // The worker resolves paths relative to its own bundle, so pass an absolute URL.
      worker.current.postMessage({ src: new URL(src, window.location.href).href })
    } catch { finish('Não foi possível iniciar o recorte automático.') }
  }

  function chooseTool(next) {
    if (next === 'import') return fileInput.current.click()
    if (next === 'cutout') return cutout()
    if (next === 'text') {
      insertLayer(newLayer('text', { name: 'Novo texto', text: 'Seu texto', w: Math.round(width * .82), h: 220, size: 100, weight: 700 }))
      setTab('adjust')
      setPanelOpen(true)
      return
    }
    if (next === 'favorites') return openLibrary('favorites')
    if (next === 'brand') return openLibrary('brand')
    if (next === 'tools') { setTab('tools'); setPanelOpen(true); return }
    if (next === 'note') {
      insertLayer(newLayer('text', { name: 'Nota adesiva', text: 'Sua nota', size: 56, weight: 700,
        x: Math.round(width * .27), y: Math.round(height * .26), w: Math.round(width * .46), h: Math.round(height * .29),
        noteColor:'#ffe391', color:'#362331' }))
      openAdjust()
      return
    }
    if (drawingModes.includes(next) || brushModes.includes(next)) setPanelOpen(false)
    if (next === 'shape') return openLibrary('objects')
    if (next === 'eyedropper') return pickColor()
    setTool(next)
    setMaskReveal(false)
    setSample(null)
    setSampling(next === 'clone')
  }

  function pointFrom(event) {
    const bounds = overlay.current.getBoundingClientRect()
    return { x: (event.clientX - bounds.left) * width / bounds.width, y: (event.clientY - bounds.top) * height / bounds.height }
  }

  function begin(event) {
    if (event.button !== 0) return
    const point = pointFrom(event)
    if (tool === 'eyedropper') {
      const canvas = overlay.current.parentElement.querySelector('canvas')
      const pixel = canvas.getContext('2d').getImageData(
        Math.max(0, Math.min(canvas.width - 1, Math.floor(point.x / width * canvas.width))),
        Math.max(0, Math.min(canvas.height - 1, Math.floor(point.y / height * canvas.height))), 1, 1).data
      if (!pixel?.[3]) return notify('Escolha uma área com cor na prancheta.')
      const color = '#' + [...pixel.slice(0, 3)].map(channel => channel.toString(16).padStart(2, '0')).join('')
      if (colorTarget.current === 'favorite') {
        changeFavorite('color-' + color, { type: 'color', color, name: color.toUpperCase() })
          .then(listFavorites).then(items => { setFavorites(items); notify('Cor salva em Favoritos.'); openLibrary('favorites') })
          .catch(() => notify('Não foi possível salvar a cor.'))
      } else applyColor(color, colorTarget.current)
      setTool('select')
      return
    }
    if (drawingModes.includes(tool)) {
      pointer.current = { points: [point], drawing: tool, pageId: page.id }
      paintTrail(point, point)
    } else if (tool !== 'select') {
      if (!imageSelected) return
      const local = localPoint(selected, point)
      if (local.x < 0 || local.x > selected.w || local.y < 0 || local.y > selected.h) return
      if (tool === 'clone' && (sampling || event.altKey || !sample)) {
        setSample(local)
        setSampling(false)
        return
      }
      pointer.current = { points: [point] }
      paintTrail(point, point)
    } else {
      const layer = page.layers.findLast(candidate => {
        if (candidate.hidden || (candidate.locked && !['image','frame','vector','stroke','chart'].includes(candidate.kind))) return false
        const local = localPoint(candidate, point)
        return local.x >= 0 && local.x <= candidate.w && local.y >= 0 && local.y <= candidate.h
      })
      if (event.shiftKey && layer) return toggleLayerSelection(layer)
      const isSelected = layer && selectionLayers.includes(layer)
      if (!isSelected) selectLayer(layer?.id ?? null)
      if (!layer || layer.locked) return
      const layers = isSelected ? selectionLayers : layer.groupId ? page.layers.filter(item => item.groupId === layer.groupId) : [layer]
      pointer.current = { point, layer, layers: layers.filter(item => !item.locked && !item.hidden) }
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function beginTransform(event, handle) {
    if (event.button !== 0 || !selected || selected.locked) return
    event.preventDefault()
    pointer.current = { layer: selected, handle, point: pointFrom(event) }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function paintTrail(from, to) {
    const ctx = overlay.current.getContext('2d')
    ctx.setTransform(overlay.current.width / width, 0, 0, overlay.current.height / height, 0, 0)
    ctx.strokeStyle = drawingModes.includes(tool) ? penColor : '#f7a8e2'
    ctx.lineWidth = brushSize
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x + .001, to.y)
    ctx.stroke()
  }

  function move(event) {
    const entry = pointer.current
    if (!entry) return
    const point = pointFrom(event)
    if (entry.points) {
      if (entry.drawing && entry.drawing !== 'pen') {
        entry.points = [entry.points[0], point]
        const ctx = overlay.current.getContext('2d')
        ctx.clearRect(0,0,width,height)
        ctx.strokeStyle = penColor
        drawMark(ctx, entry.points, brushSize, entry.drawing === 'arrow')
      } else {
        if (entry.points.length < 2400) entry.points.push(point)
        else entry.points[entry.points.length - 1] = point
        paintTrail(entry.points.at(-2) || entry.points[0], point)
      }
      return
    }
    if (entry.handle) {
      entry.patch = transformedLayer(entry.layer, entry.handle, entry.point, point, event.shiftKey)
      setDraft(entry.patch)
      return
    }
    let dx = point.x - entry.point.x
    let dy = point.y - entry.point.y
    const xs = [0, width / 2, width]
    const ys = [0, height / 2, height]
    const moving = new Set(entry.layers.map(layer => layer.id))
    for (const layer of page.layers) {
      if (!moving.has(layer.id) && !layer.hidden && !layer.angle) {
        xs.push(layer.x, layer.x + layer.w / 2, layer.x + layer.w)
        ys.push(layer.y, layer.y + layer.h / 2, layer.y + layer.h)
      }
    }
    const snap = (values, targets) => {
      let best = { delta: width / size * 6 }
      for (const value of values) for (const target of targets) {
        const delta = target - value
        if (Math.abs(delta) < Math.abs(best.delta)) best = { delta, target }
      }
      return best
    }
    const { x, y, w, h } = entry.layer
    const gx = snap([x + dx, x + dx + w / 2, x + dx + w], xs)
    const gy = snap([y + dy, y + dy + h / 2, y + dy + h], ys)
    if (!event.altKey && gx.target !== undefined) dx += gx.delta
    if (!event.altKey && gy.target !== undefined) dy += gy.delta
    setGuides(event.altKey ? {} : { x: gx.target, y: gy.target })
    entry.changes = Object.fromEntries(entry.layers.map(layer => [layer.id, { x: Math.round(layer.x + dx), y: Math.round(layer.y + dy) }]))
    setGroupDraft(entry.changes)
  }

  async function end(event) {
    const entry = pointer.current
    if (!entry) return
    pointer.current = null
    setDraft(null)
    setGroupDraft(null)
    setGuides({})
    const ctx = overlay.current.getContext('2d')
    ctx.resetTransform()
    ctx.clearRect(0, 0, overlay.current.width, overlay.current.height)
    if (event.type === 'pointercancel') return
    if (entry.drawing) {
      const title = ({pen:'Desenho livre',line:'Linha',arrow:'Seta'})[entry.drawing]
      insertLayer(newLayer('stroke', { ...strokeBox(entry.points,brushSize), name:title, arrow:entry.drawing==='arrow', color:penColor }), entry.pageId)
      setTool(entry.drawing)
      return
    }
    if (entry.layer) {
      if (entry.patch) patchLayer(entry.patch, entry.layer.id)
      if (entry.changes) updatePage(current => ({ ...current, layers: current.layers.map(layer =>
        entry.changes[layer.id] ? { ...layer, ...entry.changes[layer.id] } : layer) }))
      return
    }
    if (!imageSelected) return
    try {
      const image = await imageOf(selected.src)
      const area = sourceRect(selected, image)
      const mapped = point => ({
        x: area.x + (selected.flipX ? selected.w - point.x : point.x) / selected.w * area.w,
        y: area.y + (selected.flipY ? selected.h - point.y : point.y) / selected.h * area.h,
      })
      const points = entry.points.map(point => mapped(localPoint(selected, point)))
      const strokeSize = brushSize * area.w / selected.w
      if (tool === 'erase') {
        updatePage(current => ({ ...current, layers: current.layers.map(layer =>
          layer.id === selected.id && layer.src === selected.src
            ? { ...layer, maskStrokes: [...(layer.maskStrokes || []), { points, size: strokeSize, reveal: maskReveal }] } : layer) }))
        return
      }
      if (['smudge','pixelate'].includes(tool)) {
        const src = applyRetouch(image, points, strokeSize, retouchStrength, tool)
        if (src) patchLayer({ src }, selected.id, page.id, selected.src)
        return
      }
      const origin = tool === 'clone' && sample ? mapped(sample) : null
      const offset = origin && { x: points[0].x - origin.x, y: points[0].y - origin.y }
      const src = applyBrush(image, points, strokeSize, offset)
      patchLayer({ src }, selected.id, page.id, selected.src)
    } catch (error) { notify(error.message) }
  }

  const outlines = visiblePage.layers.filter(layer => !layer.hidden && selectionLayers.some(item => item.id === layer.id))
  const forPosition = (property, max, min = 0) => ({
    value: selected[property], min, max,
    onCommit: value => patchLayer({ [property]: value }),
  })
  const forRange = property => ({
    value: selected[property] ?? (property.startsWith('focus') ? 50 : 0),
    onDraft: value => setDraft({ [property]: value }),
    onCommit: value => patchLayer({ [property]: value }),
  })

  return <div className="app" inert={!ready ? true : undefined}>
    <header className={'topbar ' + (screen === 'home' ? 'home-topbar' : 'editor-topbar')}>
      <button className="brand" onClick={goHome} aria-label="Início do Wonderland Creator">
        <img className="brand-mark brand-alice" src={aliceAvatar} alt="Alice"/>
        <div><strong>Wonderland <em>Creator</em></strong><small>ALICE STUDIO</small></div>
      </button>
      {screen === 'home' && <div className="haze-profile"><img src={hazeAvatar} alt="Tartaruga Haze"/><span>Haze</span></div>}
      {screen === 'editor' && <><div className="document"><input aria-label="Nome do projeto" key={project.name} defaultValue={project.name} maxLength={90}
        onBlur={event => {
          const name = event.target.value.trim()
          if (name && name !== project.name) commit(current => ({ ...current, name }))
          else event.target.value = project.name
        }} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}/><span><i/> {saved}</span></div>
      <div className="top-actions">
        <div className="history"><IconButton icon={Undo2} label="Desfazer" onClick={() => travel('back')} disabled={!history.current.back.length}/>
          <IconButton icon={Redo2} label="Refazer" onClick={() => travel('forward')} disabled={!history.current.forward.length}/></div>
        <button className="quiet new" aria-label="Projetos" title="Projetos" onClick={() => { setNewFormat(project.format); setDialog('new') }}><Plus size={16}/> <span>Projetos</span></button>
        <button className="primary" disabled={exporting} onClick={() => setDialog('export')}><Download size={17}/> Exportar</button>
        <div className="haze-profile"><img src={hazeAvatar} alt="Tartaruga Haze"/></div>
      </div></>}
    </header>

    {screen === 'home' ? <>
      <StudioHome templates={previews} recent={recent} onBlank={id => openProject(blankProject(undefined, id))}
        onTemplate={id => openProject(templateProject(id))} onRecent={openRecent}
        onImport={() => homeInput.current.click()} onCarousel={() => carouselInput.current.click()} Artboard={Artboard}/>
      {recentError && <p className="home-storage-error" role="status">Projetos locais indisponíveis neste navegador.</p>}
      <input type="file" hidden ref={homeInput} accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp" onChange={event => {
        const [file] = event.target.files
        event.target.value = ''
        importOnHome(file)
      }}/>
    </> : <main className="studio" style={{ '--mobile-dock': dockSize + 'px' }}>
      <nav className="rail" aria-label="Ferramentas">
        {tools.map(([id, Icon, label]) => <button key={id} className={tool === id ? 'tool active' : 'tool'} title={label}
          aria-pressed={['select', 'erase', 'clone', 'eyedropper'].includes(id) ? tool === id : undefined}
          onClick={() => chooseTool(id)} disabled={['cutout', 'erase', 'clone'].includes(id) && (!imageSelected || (id === 'cutout' && !!busy))}>
          <Icon size={20}/><span>{label}</span>
        </button>)}
        <div className="mobile-tools">
          {[
            ['layers', Layers3, 'Camadas'], ['library', Library, 'Biblioteca'], ['adjust', SlidersHorizontal, 'Ajustes'],
          ].map(([id, Icon, label]) => <button key={id} className={'tool ' + (panelOpen && tab === id ? 'active' : '')}
            onClick={() => revealPanel(id)} aria-controls="project-inspector" aria-expanded={panelOpen && tab === id}>
            <Icon size={19}/><span>{label}</span>
          </button>)}
        </div>
      </nav>

      <section className="work" aria-label="Área de edição" onDragOver={event => event.preventDefault()} onDrop={dropMedia}>
        <div className="workbar">
          <span className="work-name"><Layers3 size={16}/><strong>Prancheta</strong></span>
          <label className="format"><select aria-label="Formato do projeto" value={project.format} onChange={event => {
            const target = event.target.value
            if (target === project.format) return
            const [nextW, nextH] = formats[target]
            commit(current => ({ ...current, format: target, pages: fitPages(current.pages, width, height, nextW, nextH) }))
          }}>{Object.entries(formats).map(([key, [, , label]]) => <option key={key} value={key}>{label}</option>)}</select><ChevronDown size={13}/></label>
          <span className="resolution">{width} × {height} px</span>
          <div className="zoom"><IconButton icon={Minus} label="Diminuir zoom" disabled={zoom <= .5} onClick={() => setZoom(Math.max(.5, zoom - .25))}/>
            <output>{Math.round(size / width * 100)}%</output><IconButton icon={Plus} label="Aumentar zoom" disabled={zoom >= 2.5} onClick={() => setZoom(Math.min(2.5, zoom + .25))}/>
            <IconButton icon={Maximize} label="Ajustar à tela" onClick={() => setZoom(1)}/></div>
        </div>
        {(brushModes.includes(tool) || drawingModes.includes(tool)) && <div className="brushbar"><Brush size={16}/><label>Pincel <input aria-label="Tamanho do pincel" type="range" min="8" max="180" value={brushSize} onChange={event => setBrushSize(Number(event.target.value))}/></label>
          {drawingModes.includes(tool) && <label>Cor <input type="color" aria-label="Cor do desenho" value={penColor} onChange={event=>setPenColor(event.target.value)}/></label>}
          {['smudge','pixelate'].includes(tool) && <label>Intensidade <input type="range" aria-label="Intensidade do retoque" min="15" max="100" value={retouchStrength} onChange={event=>setRetouchStrength(Number(event.target.value))}/></label>}
          {tool === 'erase' && <button className="quiet" aria-pressed={maskReveal} onClick={() => setMaskReveal(!maskReveal)}>{maskReveal ? 'Modo: restaurar' : 'Modo: ocultar'}</button>}
          {tool === 'clone' && <button className="quiet" onClick={() => setSampling(true)}>{sampling ? 'Toque na área de origem' : 'Escolher origem'}</button>}
          <IconButton icon={X} label="Sair do pincel" onClick={() => setTool('select')}/>
        </div>}
        {tool === 'eyedropper' && <div className="brushbar"><Pipette size={16}/> Toque na prancheta para capturar uma cor
          <IconButton icon={X} label="Sair do conta-gotas" onClick={() => setTool('select')}/></div>}
        {tool === 'select' && selected && <div className="brushbar photo-toolbar" aria-label={imageSelected || frameSelected ? 'Editar foto' : 'Editar camada'}>
          <LayerActions key={selected.id} layer={selected} position={page.layers.indexOf(selected)} total={page.layers.length} actions={{
            lock:()=>patchLayer({locked:!selected.locked}), solo:()=>{setSelectionOnly(true);setExtraIds([]);notify('Somente esta camada selecionada.')},
            order:step=>updatePage(current=>({...current,layers:moveItem(current.layers,selected.id,step)})),
            flip:key=>patchLayer({[key]:!selected[key]}), rotate:step=>patchLayer({angle:((selected.angle+step+540)%360)-180}),
            blur:()=>chooseTool('smudge'), hide:()=>patchLayer({hidden:!selected.hidden}), duplicate:duplicateLayer, delete:deleteLayer,
          }}/>
          {(imageSelected || frameSelected) && <>
            <button className="quiet" onClick={() => chooseReplacement(selectedId)}>Trocar foto</button>
            <button className="quiet" onClick={() => openLibrary('media')}>Escolher mídia</button>
            <button className="quiet" onClick={() => openLibrary('backgrounds')}>Fundo</button>
            <button className="quiet" onClick={() => openLibrary('objects')}>Elementos</button>
          </>}
          {imageSelected && <>
            <button className="quiet" onClick={() => openAdjust('photo-effects')}>Efeitos</button>
            <button className="quiet" onClick={() => openAdjust('photo-adjustments')}>Ajustes da foto</button>
            <button className="quiet" onClick={() => openAdjust('photo-crop')}>Recorte</button>
          </>}
          {['image','frame','shape'].includes(selected.kind) && !selected.locked &&
            <button className="quiet" onClick={()=>openLibrary('stock')}>{selected.kind==='shape'?'Colocar foto na forma':'Banco de fotos'}</button>}
          {selected.kind==='text' && !selected.locked && <button className="quiet" onClick={()=>openAdjust('text-effects')}>Efeitos de texto</button>}
        </div>}
        <div className="stage" ref={stage}>
          <div className="stage-inner">
            <div className="sheet-frame">
              <div className="sheet-caption"><span>{page.name}</span><span>{String(index + 1).padStart(2, '0')} / {String(project.pages.length).padStart(2, '0')}</span></div>
              <div className="sheet" style={{ width: size, height: size * height / width }}>
                <Artboard page={visiblePage} showSlots width={width} height={height} size={Math.min(1800, size * Math.min(window.devicePixelRatio || 1, 2))} aria-label={'Prancheta: ' + page.name}/>
                {tool === 'select' && outlines.map(selection => <div className="selection" key={selection.id} style={{
                  left: selection.x / width * 100 + '%', top: selection.y / height * 100 + '%',
                  width: selection.w / width * 100 + '%', height: selection.h / height * 100 + '%',
                  transform: 'rotate(' + selection.angle + 'deg)',
                }}>
                  {!selection.locked && outlines.length === 1 && [['nw', 'superior esquerdo'], ['ne', 'superior direito'], ['sw', 'inferior esquerdo'], ['se', 'inferior direito'], ['rotate', '']].map(([handle, label]) =>
                    <button key={handle} tabIndex={-1} type="button" className={'transform-handle handle-' + handle}
                      aria-label={handle === 'rotate' ? 'Girar camada' : 'Redimensionar canto ' + label}
                      onPointerDown={event => beginTransform(event, handle)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}/>)}
                </div>)}
                {guides.x !== undefined && <div className="snap-guide vertical" style={{ left: guides.x / width * 100 + '%' }}/>}
                {guides.y !== undefined && <div className="snap-guide horizontal" style={{ top: guides.y / height * 100 + '%' }}/>}
                <canvas className={'pointer ' + tool} ref={overlay} width={size} height={Math.round(size * height / width)}
                  onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end}/>
              </div>
            </div>
          </div>
        </div>

        <section className="pages" aria-label="Páginas do projeto">
          <button className="mobile-dock-handle" type="button" aria-label="Redimensionar a área das páginas"
            onPointerDown={event => {
              if (event.button !== 0) return
              dockDrag.current = { start: event.clientY, dockSize }
              event.currentTarget.setPointerCapture(event.pointerId)
            }}
            onPointerMove={event => {
              if (dockDrag.current) setDockSize(clampDock(dockDrag.current.dockSize + dockDrag.current.start - event.clientY))
            }}
            onLostPointerCapture={() => { dockDrag.current = null }}
            onKeyDown={event => {
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
              event.preventDefault()
              setDockSize(size => clampDock(size + (event.key === 'ArrowUp' ? 12 : -12)))
            }}><span/></button>
          <div className="page-heading"><div><Layers3 size={17}/><strong>Páginas</strong><span>{project.pages.length}</span></div>
            <div><IconButton icon={ImagePlus} label="Carrossel com fotos" onClick={() => carouselInput.current.click()}/>
              <IconButton icon={ArrowLeft} label="Mover página para trás" disabled={index === 0} onClick={() => changePage('move', -1)}/>
              <IconButton icon={ArrowRight} label="Mover página para frente" disabled={index === project.pages.length - 1} onClick={() => changePage('move', 1)}/>
              <IconButton icon={Copy} label="Duplicar página" onClick={() => changePage('copy')}/>
              <IconButton icon={Trash2} label="Remover página" disabled={project.pages.length === 1} onClick={() => changePage('delete')}/></div></div>
          <div className="filmstrip" ref={strip}>
            {project.pages.map((item, pageIndex) => <button key={item.id} className={'thumb ' + (item.id === page.id ? 'active' : '')}
              aria-label={`Página ${pageIndex + 1}: ${item.name}`} aria-current={item.id === page.id ? 'page' : undefined} onClick={() => switchTo(item.id)}>
              <div><Artboard page={item} showSlots width={width} height={height} size={108} aria-hidden="true"/><b>{String(pageIndex + 1).padStart(2, '0')}</b></div><span>{item.name}</span>
            </button>)}
            <button className="add-page" onClick={() => changePage('new')}><Plus size={21}/> Nova página</button>
          </div>
        </section>
      </section>

      <button type="button" className="panel-scrim" hidden={!panelOpen} aria-label="Fechar painel lateral" onClick={() => setPanelOpen(false)}/>
      <aside className="inspector" id="project-inspector" data-open={panelOpen} aria-label="Propriedades">
        <div className="drawer-header"><strong>{({ layers: 'Camadas', library: 'Biblioteca', adjust: 'Ajustes', tools: 'Ferramentas' })[tab]}</strong>
          <IconButton icon={X} label="Fechar propriedades" onClick={() => setPanelOpen(false)}/></div>
        <div className="tabs" aria-label="Painéis">
          <button className={tab === 'layers' ? 'active' : ''} aria-pressed={tab === 'layers'} onClick={() => setTab('layers')}><Layers3 size={16}/> Camadas</button>
          <button className={tab === 'library' ? 'active' : ''} aria-pressed={tab === 'library'} onClick={() => setTab('library')}><Library size={16}/> Biblioteca</button>
          <button className={tab === 'adjust' ? 'active' : ''} aria-pressed={tab === 'adjust'} onClick={() => setTab('adjust')}><SlidersHorizontal size={16}/> Ajustes</button>
          <button className={tab === 'tools' ? 'active' : ''} aria-pressed={tab === 'tools'} onClick={() => setTab('tools')}><Wrench size={16}/> Ferramentas</button>
        </div>
        {tab === 'tools' ? <ToolPanel tool={tool} actions={{ image:imageSelected,choose:chooseTool }}/> : tab === 'library' ? <DesignLibrary panel={libraryPanel} setPanel={setLibraryPanel} media={project.media || []} pages={project.pages} page={page}
          actions={{ palette: applyPalette, replaceSlot: chooseReplacement, imageSelected, frameSelected, frame: applyLibrary(addFrame), background: applyLibrary(setBackground), template: applyLibrary(insertTemplate),
            useMedia: applyLibrary(useMedia), importMedia: () => libraryInput.current.click(), replacing: imageSelected || frameSelected,
            replaceMedia: applyLibrary(replaceMedia), backgroundColor: () => pickColor('background'), shape: addShape,
            favoriteMedia: asset => saveFavorite('photo', '', asset), currentEffect: page.backgroundEffect || '',
            vector:applyLibrary(addVector), grid:applyLibrary(addGrid), chart:addChart, stock:useStock,
            wallpaper:item=>{ setBackground({ backgroundImage:makeWallpaper(item,width,height).src }); if (isNarrow()) setPanelOpen(false) },
            brandTemplate:applyLibrary(id=>insertTemplate(id,true)), housePalette:applyHousePalette, houseColor:applyColor, houseFont:(fontFamily,weight)=> {
              if(selected?.kind==='text' && !selected.locked) { patchLayer({fontFamily,weight}); notify('Fonte aplicada.') }
              else addHouseText('Texto da marca','Seu texto',fontFamily,weight)
            },
            houseCopy:addHouseText, useBrand:applyLibrary(useMedia),
            uploadBrand:brandType=>{ favoriteUpload.current={brandType}; favoriteInput.current.click() },
            brandItems:favorites.filter(item=>item.type==='brand'),
            removeBrand:id=>changeFavorite(id).then(listFavorites).then(setFavorites).catch(()=>notify('Não foi possível remover do kit.')),
            backgroundEffect: effect => updatePage(item => ({ ...item, backgroundEffect: effect })),
            favorites: favorites.filter(item=>item.type!=='brand'), favoriteActions: {
              category: favoriteCategory, setCategory: setFavoriteCategory, imageSelected, hasSelection: !!selected, pageEmpty: !page.layers.length && !page.backgroundImage,
              save: saveFavorite, use: applyLibrary(useFavorite), pickColor: () => pickColor('favorite'),
              upload: (type, name) => { favoriteUpload.current = { type, name }; favoriteInput.current.click() },
              remove: id => changeFavorite(id).then(listFavorites).then(setFavorites).catch(() => notify('Não foi possível excluir o favorito.')),
            } }}/> : tab === 'layers' ? <div className="panel-body">
          <div className="panel-title"><strong>Camadas da página</strong><span>{page.layers.length}</span></div>
          {page.templateTheme && <button type="button" className="quiet customize-template" onClick={() => openLibrary('styles')}><Palette size={16}/> Personalizar modelo</button>}
          {page.layers.length === 0 && <p className="muted">Importe uma foto ou adicione texto para começar.</p>}
          {page.layers.length > 1 && <div className="multi-actions">
            <button className="quiet" disabled={selectionLayers.filter(layer => !layer.locked && !layer.hidden).length < 2} onClick={groupSelection}>Agrupar</button>
            <button className="quiet" disabled={!selectionLayers.some(layer => layer.groupId)} onClick={ungroupSelection}>Desagrupar</button>
            <button className="quiet" disabled={selectionLayers.length < 2} onClick={() => alignSelection('left')}>Alinhar à esquerda</button>
            <button className="quiet" disabled={selectionLayers.length < 2} onClick={() => alignSelection('center')}>Centralizar seleção</button>
          </div>}
          {[...page.layers].reverse().map(layer => {
            const Icon = kindIcons[layer.kind]
            return <div key={layer.id} className={'layer-row ' + (selected?.id === layer.id ? 'active' : '')}>
              {page.layers.length > 1 && <input type="checkbox" className="layer-check" aria-label={'Incluir na seleção: ' + layer.name}
                checked={selectionLayers.includes(layer)} disabled={layer.locked || layer.hidden} onChange={() => toggleLayerSelection(layer)}/>}
              <button title={layer.name} aria-pressed={selected?.id === layer.id} onClick={() => { selectLayer(layer.id); setTool('select'); if (isNarrow()) setPanelOpen(false) }} className="layer-name"><span className={'layer-symbol ' + layer.kind}><Icon size={16}/></span><span>{layer.name}</span></button>
              <IconButton icon={layer.hidden ? EyeOff : Eye} label={(layer.hidden ? 'Mostrar ' : 'Ocultar ') + layer.name} onClick={() => patchLayer({ hidden: !layer.hidden }, layer.id)}/>
              <IconButton icon={layer.locked ? Lock : Unlock} label={(layer.locked ? 'Desbloquear ' : 'Bloquear ') + layer.name} onClick={() => patchLayer({ locked: !layer.locked }, layer.id)}/>
            </div>
          })}
          <div className="layer-actions">
            <IconButton icon={ArrowUp} label="Subir camada" disabled={!selected || page.layers.at(-1) === selected} onClick={() => updatePage(current => ({ ...current, layers: moveItem(current.layers, selected.id, 1) }))}/>
            <IconButton icon={ArrowDown} label="Descer camada" disabled={!selected || page.layers[0] === selected} onClick={() => updatePage(current => ({ ...current, layers: moveItem(current.layers, selected.id, -1) }))}/>
            <IconButton icon={Copy} label="Duplicar camada" disabled={!selected} onClick={duplicateLayer}/>
            <IconButton icon={Trash2} label="Remover camada" disabled={!selected || selected.locked} onClick={deleteLayer}/>
          </div>
          <section className="controls page-settings"><h2>Página</h2>
            <label className="stacked">Nome<input key={page.id + page.name} defaultValue={page.name} maxLength={50} onBlur={event => {
              const name = event.target.value.trim()
              if (name && name !== page.name) updatePage(item => ({ ...item, name }))
              else event.target.value = page.name
            }} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}/></label>
            <label className="color-field">Cor de fundo<input type="color" value={page.background || '#19152c'} onChange={event => {
              const background = event.target.value
              setBackground({ background })
            }}/></label>
            <label className="toggle"><input type="checkbox" checked={!page.background && !page.backgroundImage} onChange={event => {
              const background = event.target.checked ? null : '#19152c'
              setBackground({ background })
            }}/> Fundo transparente</label>
          </section>
        </div> : <div className="panel-body">
          <div className="panel-title"><strong>{selected?.name || 'Ajustes da camada'}</strong></div>
          {!selected && <p className="muted">Selecione uma camada na prancheta ou no painel Camadas.</p>}
          {selected?.locked && <p className="muted">Desbloqueie a camada para editar.</p>}
          {selected && !selected.locked && <div className="controls" key={selected.id}>
            {selected.kind === 'text' && <>
              <label className="stacked">Texto<textarea key={selected.text} defaultValue={selected.text} maxLength={500} onBlur={event => {
                if (selected.text !== event.target.value) patchLayer({ text: event.target.value })
              }}/></label>
              <label className="stacked">Fonte<select value={selected.fontFamily || 'space'} onChange={event => {
                const fontFamily = event.target.value
                const weights = fonts[fontFamily].weights
                patchLayer({ fontFamily, weight: weights.includes(selected.weight) ? selected.weight : weights.at(-1) })
              }}>{Object.entries(fonts).map(([id, font]) => <option key={id} value={id}>{font.family}</option>)}</select></label>
              {fontOf(selected).author && <div className="font-credit"><a href={fontOf(selected).author} target="_blank" rel="noreferrer">Butler por Fabian De Smet</a> · <a href={butlerLicense} target="_blank" rel="noreferrer">Licença</a></div>}
              <label className="stacked">Peso<select value={selected.weight || 700}
                onChange={event => patchLayer({ weight: Number(event.target.value) })}>
                {fontOf(selected).weights.map(weight => <option key={weight} value={weight}>{weight === 400 ? 'Regular' : 'Negrito'}</option>)}
              </select></label>
              <Field label="Tamanho" {...forPosition('size', 450, 8)}/>
              <label className="stacked">Alinhamento do texto<select value={selected.align || 'left'} onChange={event=>patchLayer({align:event.target.value})}>
                <option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option></select></label>
              <Range label="Entrelinhas" min={65} max={185} value={Math.round((selected.lineSpacing || .97) * 100)}
                onDraft={value=>setDraft({lineSpacing:value/100})} onCommit={value=>patchLayer({lineSpacing:value/100})}/>
              <h2 id="text-effects">Efeitos de texto</h2>
              <div className="design-grid text-looks">{textLooks.map(([id,label])=><button key={id} className={'quiet design-card text-look-'+id}
                 aria-pressed={(selected.textLook || '')===id} onClick={()=>patchLayer({textLook:id})}><strong>Aa</strong>{label}</button>)}</div>
              {selected.textLook && <><label className="color-field">Cor do efeito<input type="color" value={selected.textEffectColor||'#f6a8da'}
                onChange={event=>patchLayer({textEffectColor:event.target.value})}/></label>
                <Range label="Intensidade do efeito" max={100} value={selected.textEffectStrength??60}
                  onDraft={value=>setDraft({textEffectStrength:value})} onCommit={value=>patchLayer({textEffectStrength:value})}/></>}
              {selected.noteColor && <label className="color-field">Cor da nota<input type="color" value={selected.noteColor}
                onChange={event=>patchLayer({noteColor:event.target.value})}/></label>}
            </>}
            {selected.kind !== 'image' && <label className="color-field">Cor<input type="color" value={selected.color}
              onChange={event => patchLayer({ color: event.target.value })}/></label>}
            {selected.kind === 'shape' && <button type="button" className="quiet" onClick={() => patchLayer({
              kind: 'frame', frame: selected.shape === 'square' ? 'rectangle' : selected.shape || 'rectangle',
              name: 'Moldura da forma', fill: selected.color, ...(selected.colorRole ? { fillRole: selected.colorRole } : {}),
            })}><ImagePlus size={15}/> Converter em moldura</button>}
            {selected.kind==='chart' && <label className="stacked">Valores do gráfico
              <input key={selected.values.join(';')} defaultValue={selected.values.join('; ')} onBlur={event=>{
                const values=event.target.value.split(';').map(value=>Number(value.trim().replace(',','.'))).filter(value=>Number.isFinite(value)&&value>=0).slice(0,16)
                if(values.length>1 && values.some(Boolean)) patchLayer({values})
                else event.target.value=selected.values.join('; ')
              }}/><small className="muted">Separe os valores com ponto e vírgula.</small></label>}
            <h2>Transformação</h2>
            <div className="fields"><Field label="X" {...forPosition('x', 4000, -4000)}/><Field label="Y" {...forPosition('y', 4000, -4000)}/>
              <Field label="Largura" {...forPosition('w', 6000, 1)}/><Field label="Altura" {...forPosition('h', 6000, 1)}/></div>
            <Field label="Rotação (°)" {...forPosition('angle', 360, -360)}/>
            <Range label="Opacidade" max={100} {...forRange('opacity')}/>
            {(selected.kind === 'image' || selected.kind === 'frame') && <>
              <h2>Moldura</h2>
              <label className="stacked">Formato da moldura<select value={selected.frame || ''} onChange={event => {
                const frame = event.target.value
                patchLayer({ frame, strokeWidth: frame ? selected.strokeWidth || 4 : 0 })
              }}>
                {selected.kind === 'image' && <option value="">Sem moldura</option>}
                {frames.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select></label>
              {selected.frame && <>
                <label className="color-field">Cor da borda<input type="color" value={selected.color}
                  onChange={event => patchLayer({ color: event.target.value })}/></label>
                <Field label="Espessura da borda" {...forPosition('strokeWidth', 80)}/>
              </>}
            </>}
            {selected.src && <>
              <h2 id="photo-effects">Efeitos da foto</h2>
              <PhotoResolution layer={selected}/>
              <div className="design-grid effects-grid">{photoEffects.map(([label, value]) => <button className="quiet design-card" key={label} onClick={() => patchLayer(value)}>
                <img src={selected.src} alt="" style={{ filter: photoFilter(value, .15) }}/>{label}
              </button>)}</div>
              <h2 id="photo-adjustments">Ajustes da foto</h2>
              <Range label="Brilho" {...forRange('brightness')}/><Range label="Contraste" {...forRange('contrast')}/><Range label="Saturação" {...forRange('saturation')}/>
              <Range label="Matiz" unit="°" min={-180} max={180} {...forRange('hue')}/><Range label="Sépia" max={100} {...forRange('warmth')}/>
              <Range label="Desfoque" unit=" px" max={30} {...forRange('blur')}/>
              <div className="presets">
                <button className="quiet" aria-pressed={!!selected.flipX} onClick={() => patchLayer({ flipX: !selected.flipX })}>Espelhar H</button>
                <button className="quiet" aria-pressed={!!selected.flipY} onClick={() => patchLayer({ flipY: !selected.flipY })}>Espelhar V</button>
              </div>
              <h2 id="photo-crop">Recorte e enquadramento</h2>
              <Range label="Horizontal" max={45} {...forRange('cropX')}/><Range label="Vertical" max={45} {...forRange('cropY')}/>
              <Range label="Posição do recorte X" max={100} {...forRange('focusX')}/>
              <Range label="Posição do recorte Y" max={100} {...forRange('focusY')}/>
              {(selected.src !== selected.original || selected.maskBase || selected.maskStrokes?.length > 0) && <button className="quiet restore" onClick={() => patchLayer({ src: selected.original || selected.src, maskBase: null, maskStrokes: [] })}><RotateCcw size={15}/> Restaurar pixels originais</button>}
            </>}
          </div>}
        </div>}
        <footer className="inspector-footer"><span className="signal"/> {busy || 'Processamento local'}</footer>
      </aside>
    </main>}
    <input type="file" ref={carouselInput} data-carousel-upload multiple accept={imageTypes} hidden onChange={event => {
      importCarousel([...event.target.files])
      event.target.value = ''
    }}/>
    <input type="file" ref={replaceInput} data-replace-upload accept={imageTypes} hidden onCancel={() => { replacementTarget.current = null }} onChange={async event => {
      const [file] = event.target.files
      event.target.value = ''
      if (!file) return
      const target = replacementTarget.current || { pageId: page.id, id: selectedId, projectId: project.id }
      replacementTarget.current = null
      try { replaceMedia({ id: uid(), name: file.name, ...await importPhoto(file) }, target) }
      catch (error) { notify(error.message) }
    }}/>
    <input type="file" ref={favoriteInput} data-favorite-upload accept={imageTypes} hidden onChange={async event => {
      const [file] = event.target.files
      event.target.value = ''
      const config = favoriteUpload.current
      if (!file || !config) return
      if (config.brandType) return saveBrandAsset(config.brandType,file)
      try { await saveFavorite(config.type, config.name, { id: uid(), name: file.name, ...await importPhoto(file) }) }
      catch (error) { notify(error.message) }
    }}/>
    <input type="file" ref={fileInput} data-layer-upload multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp" hidden onChange={event => {
      importFiles([...event.target.files])
      event.target.value = ''
    }}/>
    <input type="file" ref={libraryInput} data-library-upload multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp" hidden onChange={event => {
      importFiles([...event.target.files], true)
      event.target.value = ''
    }}/>
    <div role="status" className={message || busy ? 'toast show' : 'toast'}>{message || busy}</div>
    <dialog ref={modal} onCancel={event => { event.preventDefault(); setDialog('') }}>
      <div className="modal-head"><h2>{dialog === 'new' ? 'Novo projeto' : 'Exportar projeto'}</h2><IconButton icon={X} label="Fechar" onClick={() => setDialog('')}/></div>
      {dialog === 'new' ? <>
        <label className="stacked">Formato<select value={newFormat} onChange={event => setNewFormat(event.target.value)}>
          {Object.entries(formats).map(([key, [, , label]]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <button className="primary" onClick={() => {
          const next = blankProject('Projeto sem título', newFormat)
          openProject(next)
        }}><Plus size={17}/> Criar projeto</button>
        {recent.length > 0 && <div className="recent">
          <h3>Projetos no dispositivo</h3>
          {recent.map(item => <button key={item.id} className="quiet" disabled={project.id === item.id} onClick={async () => {
            try {
              const next = await loadProject(item.id)
              if (next) openProject(next)
            } catch { notify('Não foi possível abrir o projeto.') }
          }}>{item.name}</button>)}
        </div>}
      </> : <>
        <label className="stacked">Páginas<select aria-label="Páginas" value={exportScope} onChange={event => setExportScope(event.target.value)}>
          <option value="page">Só a página atual</option><option value="all">Todas as páginas</option><option value="custom">Escolher páginas</option>
        </select></label>
        {exportScope === 'custom' && <fieldset className="export-checklist"><legend>Páginas para baixar</legend>
          {project.pages.map((item, position) => <label key={item.id}><input type="checkbox" checked={exportIds.includes(item.id)}
            onChange={event => setExportIds(ids => event.target.checked ? [...ids, item.id] : ids.filter(id => id !== item.id))}/>
            {position + 1}. {item.name}</label>)}
        </fieldset>}
        <label className="stacked">Arquivo<select aria-label="Arquivo" value={format} onChange={event => setFormat(event.target.value)}>
          <option value="png">PNG</option><option value="jpeg">JPG</option><option value="webp">WebP</option><option value="pdf">PDF multipágina</option><option value="strip">PNG contínuo</option>
        </select></label>
        <label className="stacked">Resolução<select value={exportScale} onChange={event => setExportScale(Number(event.target.value))}>
          <option value={.5}>0,5× · {width / 2} × {height / 2} px</option>
          <option value={1}>Original · {width} × {height} px</option>
          <option value={2}>2× · {width * 2} × {height * 2} px</option>
        </select></label>
        {['jpeg', 'webp'].includes(format) && <label className="stacked">Qualidade ({exportQuality}%)
          <input type="range" min="20" max="100" value={exportQuality} onChange={event => setExportQuality(Number(event.target.value))}/></label>}
        {format === 'strip' && <label className="stacked">Direção<select value={exportLayout} onChange={event => setExportLayout(event.target.value)}>
          <option value="vertical">Vertical</option><option value="horizontal">Horizontal</option>
        </select></label>}
        {['png', 'jpeg', 'webp'].includes(format) && pagesToExport.length === 1 && <label className="toggle"><input type="checkbox"
          checked={exportZip} onChange={event => setExportZip(event.target.checked)}/> Compactar em ZIP</label>}
        <p className="muted">{formatLabel} · {width * exportScale} × {height * exportScale} px{pagesToExport.length > 1 && ['png', 'jpeg', 'webp'].includes(format) ? ' · ZIP numerado' : ''}</p>
        <button className="primary" disabled={exporting || !pagesToExport.length} onClick={async () => {
          setExporting(true)
          setDialog('')
          notify('Exportando…')
          try {
            await exportPages(project, pagesToExport, [width, height], format, exportScale, { quality: exportQuality / 100, layout: exportLayout, archive: exportZip })
            notify('Exportação concluída.')
          } catch (error) { notify(error.message) }
          finally { setExporting(false) }
        }}><Download size={17}/> Baixar</button>
      </>}
    </dialog>
  </div>
}

createRoot(document.getElementById('root')).render(<App/>)
