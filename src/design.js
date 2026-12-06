import { additionalModels } from './modelCollection'
import { catalogPages, categoryModels } from './templateCatalog'
import { blankProject, demoProject, formats, newLayer, newPage } from './project'

export const frames = [
  ['rectangle', 'Retangular'], ['rounded', 'Arredondada'], ['oval', 'Oval'],
  ['arch', 'Arco'], ['diamond', 'Losango'], ['hexagon', 'Hexágono'],
]
export const backgrounds = [
  ['Grafite', '#11100f'], ['Marfim', '#f5ede0'], ['Rosa Alice', '#f4a6d3'],
  ['Azul Alice', '#a6c8ff'], ['Noite dourada', '#2c2116', '#11100f'],
  ['Amanhecer', '#f4a6d3', '#a6c8ff'], ['Lago profundo', '#075657', '#111d2e'],
  ['Violeta', '#42316b', '#1b122c'],
]

export function filterModels(models, category, query) {
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const tokens = normalize(query).trim().split(/\s+/).filter(Boolean)
  return models.filter(item => {
    const searchText = normalize([item.title, item.group, item.keywords, formats[item.format][2]].join(' '))
    return (!category || item.group === category) && tokens.every(token => searchText.includes(token))
  })
}

export function designPage(template, width, height) {
  const promotion = template === 'offer'
  const page = newPage(promotion ? 'Promoção de locação' : 'Apresentação do espaço')
  const gold = '#d9b777'
  const unit = Math.min(width / 1080, height / 1350)
  const margin = Math.round(width * .08)
  const text = (name, copy, y, size, color = '#fff7e8') => newLayer('text', {
    name, text: copy, x: margin, y: Math.round(height * y), w: width - margin * 2,
    h: Math.round(size * unit * 1.32), size: Math.round(size * unit), color, weight: 700,
  })
  page.background = '#2c2116'
  page.backgroundEnd = '#11100f'
  page.layers = [
    newLayer('frame', {
      name: 'Moldura da foto', frame: promotion ? 'arch' : 'rounded', strokeWidth: 4,
      color: gold, fill: '#342b23', x: margin, y: Math.round(height * .09),
      w: width - margin * 2, h: Math.round(height * .51),
    }),
    text('Título', promotion ? 'Promoção de locação' : 'Conheça o espaço', .65, 64),
    text(promotion ? 'Preço' : 'Destaques', promotion ? 'R$ 0,00' : 'Piscina · Salão · Eventos', .75, promotion ? 120 : 46, gold),
    text('Chamada', 'Consulte sua data', .9, 33),
  ]
  return page
}

export const homeModels = [
  { id: 'venue', title: 'Apresentação do espaço', group: 'Eventos', format: 'retrato', keywords: 'local espaço de festas piscina salão Casa Góes' },
  { id: 'offer', title: 'Promoção de locação', group: 'Eventos', format: 'retrato', keywords: 'vendas oferta espaço de festas preço Casa Góes' },
  { id: 'story', title: 'Reserve sua data', group: 'Eventos', format: 'story', keywords: 'agenda visitas espaço de festas Casa Góes' },
  { id: 'carousel', title: 'Além do Horizonte', group: 'Redes sociais', format: 'retrato', keywords: 'carrossel editorial viagem fotos' },
  ...categoryModels,
  ...additionalModels,
]

export function templateProject(id) {
  if (id === 'carousel') return demoProject()
  const model = homeModels.find(item => item.id === id)
  if (!model) return blankProject()
  if (model.layouts) return { ...blankProject(model.title, model.format), pages: catalogPages(model) }
  const [width, height] = formats[model.format]
  const page = designPage(id === 'story' ? 'venue' : id, width, height)
  if (id === 'story') {
    page.name = model.title
    page.layers[1].text = 'Reserve sua data'
    page.layers[2].text = 'Visitas com hora marcada'
    page.layers[3].text = 'Fale com a equipe'
  }
  return { ...blankProject(model.title, model.format), pages: [page] }
}

export function fitPages(pages, fromWidth, fromHeight, width, height) {
  if (fromWidth === width && fromHeight === height) return pages
  const ratio = Math.min(width / fromWidth, height / fromHeight)
  const dx = (width - fromWidth * ratio) / 2
  const dy = (height - fromHeight * ratio) / 2
  return pages.map(page => ({ ...page, layers: page.layers.map(layer => ({
    ...layer, x: Math.round(layer.x * ratio + dx), y: Math.round(layer.y * ratio + dy),
    w: Math.max(1, Math.round(layer.w * ratio)), h: Math.max(1, Math.round(layer.h * ratio)),
    ...(layer.kind === 'text' ? { size: Math.max(1, Math.round(layer.size * ratio)) } : {}),
    ...(layer.strokeWidth ? { strokeWidth: Math.max(1, Math.round(layer.strokeWidth * ratio)) } : {}),
  })) }))
}
