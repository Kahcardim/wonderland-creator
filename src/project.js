import photo from './assets/dolomitas.jpg'

export const formats = {
  retrato: [1080, 1350, 'Retrato · 4:5'],
  quadrado: [1080, 1080, 'Quadrado · 1:1'],
  story: [1080, 1920, 'Story · 9:16'],
  paisagem: [1920, 1080, 'Paisagem · 16:9'],
  pin: [1000, 1500, 'Pin · 2:3'],
  banner: [2560, 1440, 'Banner · 16:9'],
  a4: [2480, 3508, 'A4 · 210 × 297 mm'],
  cartao: [1050, 600, 'Cartão · 3,5 × 2 pol.'],
}
export const uid = () => crypto.randomUUID()
export const adjustments = { brightness: 100, contrast: 100, saturation: 100 }
export const newLayer = (kind, values = {}) => ({
  id: uid(), kind, x: 100, y: 100, w: 400, h: 240, opacity: 100,
  angle: 0, hidden: false, locked: false, color: '#ffffff', ...values,
})
export const newPage = (name = 'Página sem título') => ({
  id: uid(), name, background: '#19152c', layers: [],
})
export const blankProject = (name = 'Projeto sem título', format = 'retrato') => ({
  id: uid(), name, format, pages: [newPage('Página 1')],
})

export function demoProject() {
  const image = (more = {}) => newLayer('image', {
    name: 'Foto · Dolomitas', src: photo, original: photo,
    x: 0, y: 0, w: 1080, h: 1350, ...adjustments, ...more,
  })
  const text = (name, copy, x, y, size, more = {}) => newLayer('text', {
    name, text: copy, x, y, w: 910, h: size * 2.5, size, weight: 700, ...more,
  })
  const cover = newPage('Capa')
  cover.layers = [
    image({ contrast: 114, brightness: 92, saturation: 115 }),
    newLayer('gradient', { name: 'Sombra da capa', x: 0, y: 0, w: 1080, h: 1350, color: '#100b25', locked: true }),
    text('Série', 'A L I C E   /   D I Á R I O   D E   V I A G E M', 104, 116, 24, { color: '#fff1f7' }),
    text('Título da capa', 'Além do\nHorizonte', 94, 792, 150),
    text('Local', 'DOLOMITAS  /  ITÁLIA', 104, 1202, 27, { color: '#f0c8ff' }),
  ]
  const second = newPage('A rota')
  second.background = '#e8caff'
  second.layers = [
    image({ x: 78, y: 500, w: 924, h: 740 }),
    text('Local', 'D O L O M I T A S   /   I T Á L I A', 78, 95, 25, { color: '#302049' }),
    text('Título', 'O caminho\naté o alto.', 75, 164, 130, { color: '#211334' }),
  ]
  const third = newPage('Encerramento')
  third.background = '#252044'
  third.layers = [
    image({ x: 78, y: 100, w: 924, h: 740 }),
    text('Título', 'O mundo lá fora.', 78, 934, 108, { color: '#f7cefb' }),
    text('Rodapé', 'A L I C E   /   D I Á R I O   D E   V I A G E M', 78, 1192, 24),
  ]
  return { id: uid(), name: 'Além do Horizonte', format: 'retrato', pages: [cover, second, third] }
}

function openDatabase(name, initialize, version) {
  return new Promise((resolve, reject) => {
    const request = version === undefined ? indexedDB.open(name) : indexedDB.open(name, version)
    let abandoned = false
    function fail(message) {
      abandoned = true
      clearTimeout(timer)
      reject(new Error(message))
    }
    const timer = setTimeout(() => fail('O navegador demorou para liberar o armazenamento.'), 2500)
    request.onupgradeneeded = () => {
      if (abandoned) request.transaction.abort()
      else initialize(request.result)
    }
    request.onblocked = () => fail('Outra aba está usando uma versão anterior do armazenamento.')
    request.onsuccess = () => {
      clearTimeout(timer)
      const db = request.result
      if (abandoned) return db.close()
      db.onversionchange = () => db.close()
      resolve(db)
    }
    request.onerror = () => {
      clearTimeout(timer)
      reject(request.error)
    }
  })
}

function initializeProjects(db) {
  if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects')
  if (!db.objectStoreNames.contains('index')) db.createObjectStore('index', { keyPath: 'id' })
}

let dbPromise
function database() {
  dbPromise ??= openDatabase('wonderland-creator', initializeProjects).then(db => {
    if (db.objectStoreNames.contains('index')) return db
    const version = db.version + 1
    db.close()
    return openDatabase('wonderland-creator', initializeProjects, version)
  })
  return dbPromise
}

let favoritesPromise
function favoritesDatabase() {
  favoritesPromise ??= database().catch(() => null).then(db => {
    if (db?.objectStoreNames.contains('favorites')) return db
    return openDatabase('wonderland-creator-favorites', store => store.createObjectStore('favorites', { keyPath: 'id' }))
  })
  return favoritesPromise
}

export async function loadProject(id = 'current') {
  const db = await database()
  return new Promise((resolve, reject) => {
    const store = db.transaction('projects').objectStore('projects')
    const request = store.get(id)
    request.onsuccess = () => {
      if (id === 'current' && typeof request.result === 'string') {
        const record = store.get(request.result)
        record.onsuccess = () => resolve(record.result)
        record.onerror = () => reject(record.error)
      } else resolve(request.result?.pages ? { id: uid(), ...request.result } : request.result)
    }
    request.onerror = () => reject(request.error)
  })
}

export async function listProjects() {
  const db = await database()
  return new Promise((resolve, reject) => {
    const request = db.transaction('index').objectStore('index').getAll()
    request.onsuccess = () => resolve(request.result.sort((a, b) => b.updated - a.updated))
    request.onerror = () => reject(request.error)
  })
}

export async function saveProject(project) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['projects', 'index'], 'readwrite')
    const projects = transaction.objectStore('projects')
    projects.put(project.id, 'current')
    projects.put(project, project.id)
    transaction.objectStore('index').put({ id: project.id, name: project.name, updated: Date.now() })
    transaction.oncomplete = resolve
    transaction.onabort = () => reject(transaction.error)
  })
}

export async function listFavorites() {
  const db = await favoritesDatabase()
  return new Promise((resolve, reject) => {
    const request = db.transaction('favorites').objectStore('favorites').getAll()
    request.onsuccess = () => resolve(request.result.sort((a, b) => b.created - a.created))
    request.onerror = () => reject(request.error)
  })
}

export async function changeFavorite(id, item) {
  const db = await favoritesDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('favorites', 'readwrite')
    const store = transaction.objectStore('favorites')
    if (item) store.put({ ...item, id, created: Date.now() })
    else store.delete(id)
    transaction.oncomplete = resolve
    transaction.onabort = () => reject(transaction.error)
  })
}
