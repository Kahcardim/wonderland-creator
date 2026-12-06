import { formats, newLayer, newPage, uid } from './project'
import photo from './assets/dolomitas.jpg'
import { houseAssets } from './brandKit'

export const palettes = {
  alice: { name: 'Alice', colors: ['#f6d1eb', '#17152c', '#4064af', '#fff7fc', '#dfacd8'], font: 'butler' },
  editorial: { name: 'Editorial', colors: ['#f5eddf', '#2e2521', '#92412d', '#fffcf4', '#dfc9b0'], font: 'cormorant' },
  noite: { name: 'Noite', colors: ['#19162d', '#fff5ef', '#ffbf8a', '#393051', '#47345a'], font: 'butler' },
  citrico: { name: 'Cítrico', colors: ['#dfe9ae', '#252d1e', '#245e45', '#f8f5d4', '#b4ce90'], font: 'space' },
  lapis: { name: 'Lápis-lazúli', colors: ['#202d69', '#f5f4ff', '#ffd081', '#34448c', '#46569b'], font: 'space' },
  rosa: { name: 'Sorbet', colors: ['#ffe0d9', '#3e202f', '#8c294a', '#fff6ed', '#e7a1ae'], font: 'butler' },
}

const roles = ['paper', 'ink', 'accent', 'card', 'tint']
const colorOf = (palette, role) => palette.colors[roles.indexOf(role)]

export function applyTemplatePalette(page, id, includeFonts) {
  const palette = palettes[id]
  return {
    ...page,
    background: page.transparentTemplate ? null : colorOf(palette, 'paper'),
    layers: page.layers.map(layer => ({
      ...layer,
      ...(layer.colorRole ? { color: colorOf(palette, layer.colorRole) } : {}),
      ...(layer.fillRole ? { fill: colorOf(palette, layer.fillRole) } : {}),
      ...(includeFonts && layer.typeRole ? { fontFamily: layer.typeRole === 'title' ? palette.font : 'space' } : {}),
    })),
  }
}

const model = (id, title, group, format, theme, keywords, layouts) =>
  ({ id, title, group, format, theme, keywords, layouts })

export const categoryModels = [
  model('product', 'Vitrine de produto', 'Vendas', 'quadrado', 'rosa', 'instagram feed ecommerce anúncio oferta preço mockup', [
    ['product', 'Destaque', 'Seu novo\nfavorito.', 'COLEÇÃO ESSENCIAL', 'Veja os detalhes', 'R$ 00,00'],
  ]),
  model('tutorial', 'Carrossel de dicas', 'Redes sociais', 'retrato', 'alice', 'instagram feed educativo tutorial guia passo a passo', [
    ['cover', 'Capa', 'Três ideias para\nsair do óbvio.', 'GUIA RÁPIDO', 'Deslize para ver'],
    ['tip', 'Dica 1', 'Comece pelo que\nquer comunicar.', '01 / CLAREZA', 'Resuma a ideia principal em uma frase.'],
    ['tip', 'Dica 2', 'Deixe a imagem\ncontar a história.', '02 / COMPOSIÇÃO', 'Escolha uma foto com um ponto de atenção.'],
    ['tip', 'Dica 3', 'Padronize\nas escolhas.', '03 / ESTILO', 'Repita a paleta e a hierarquia entre as páginas.'],
    ['close', 'Fechamento', 'Salve para\nconsultar depois.', 'ATÉ A PRÓXIMA', 'Insira seu @'],
  ]),
  model('invite', 'Convite de aniversário', 'Eventos', 'story', 'editorial', 'festa casamento convite digital aniversário rsvp', [
    ['invitation', 'Convite', 'Você está\nconvidado!', 'VAMOS CELEBRAR', 'DIA · MÊS · HORÁRIO', 'Confirme sua presença'],
  ]),
  model('collage', 'Colagem de memórias', 'Fotografia', 'quadrado', 'editorial', 'colagem grade fotos scrapbook polaroid família festa', [
    ['mosaic', 'Colagem', 'Pequenos\ngrandes dias.', 'ÁLBUM DE MEMÓRIAS', 'Um registro para guardar'],
  ]),
  model('thumb', 'Thumbnail de YouTube', 'Capas', 'paisagem', 'lapis', 'thumbnail miniatura youtube vídeo tutorial gaming educação', [
    ['wide', 'Thumbnail', 'Do zero ao\nprimeiro projeto', 'EPISÓDIO 01', 'GUIA PRÁTICO'],
  ]),
  model('flyer', 'Flyer de evento', 'Eventos', 'a4', 'noite', 'flyer panfleto show ingresso programação poster cartaz a4', [
    ['poster', 'Flyer', 'Uma noite\npara lembrar.', 'ENCONTRO ESPECIAL', 'DIA · HORÁRIO · LOCAL', 'Reserve seu ingresso'],
  ]),
  model('launch', 'Story de lançamento', 'Redes sociais', 'story', 'lapis', 'instagram story lançamento novidades teaser contagem', [
    ['story', 'Teaser', 'Algo novo\nchegou.', 'PRIMEIRA EDIÇÃO', 'Descubra agora'],
  ]),
  model('promo', 'Post de oferta', 'Vendas', 'quadrado', 'citrico', 'promoção marketing desconto preço vendas comércio feed', [
    ['sale', 'Oferta', 'Oferta da\nsemana', 'POR TEMPO LIMITADO', 'Fale com a gente', '−30%'],
  ]),
  model('testimonial', 'Depoimento de cliente', 'Redes sociais', 'quadrado', 'rosa', 'prova social avaliação citação feedback review', [
    ['quote', 'Depoimento', 'Foi fácil do início\nao fim. Adorei\no resultado.', 'QUEM JÁ EXPERIMENTOU', 'Nome da pessoa · Cliente'],
  ]),
  model('compare', 'Antes e depois', 'Fotografia', 'retrato', 'alice', 'comparativo photoshop retoque mudança transformação antes depois', [
    ['compare', 'Comparativo', 'Veja a\ndiferença.', 'ANTES E DEPOIS', 'Edite as duas fotos e as legendas'],
  ]),
  model('travel', 'Capa de ensaio fotográfico', 'Fotografia', 'retrato', 'noite', 'fotografia retrato editorial capa ensaio portfólio viagem', [
    ['photo', 'Capa', 'Entre as\nmontanhas.', 'ENSAIO FOTOGRÁFICO', 'DOLOMITAS · ITÁLIA'],
  ]),
  model('pin', 'Pin de inspiração', 'Redes sociais', 'pin', 'editorial', 'pinterest decoração receita guia pin vertical moodboard', [
    ['story', 'Pin', 'Ideias para\ntransformar.', 'PASTA DE INSPIRAÇÃO', 'Salve esta ideia'],
  ]),
  model('banner', 'Banner de campanha', 'Capas', 'banner', 'citrico', 'banner canal youtube cabeçalho site facebook campanha horizontal', [
    ['wide', 'Banner', 'Ideias que\nganham forma.', 'NOVA CAMPANHA', 'Conheça a coleção'],
  ]),
  model('deck', 'Apresentação de portfólio', 'Apresentações', 'paisagem', 'alice', 'apresentação portfólio slides proposta pitch apresentação powerpoint', [
    ['wide', 'Capa', 'Projetos\nselecionados.', 'PORTFÓLIO CRIATIVO', 'Seu nome'],
    ['split', 'Projeto 1', 'O desafio.', '01 / CONTEXTO', 'Apresente o problema e as pessoas envolvidas.'],
    ['split', 'Projeto 2', 'A solução.', '02 / PROCESSO', 'Mostre o resultado e explique as suas decisões.'],
    ['close', 'Contato', 'Vamos criar\njuntos?', 'CONTATO', 'Seu e-mail · Seu portfólio'],
  ]),
  model('menu', 'Cardápio ou lista de preços', 'Vendas', 'a4', 'editorial', 'cardápio lista serviços salão preços tabela menu restaurante', [
    ['menu', 'Cardápio', 'Menu da casa', 'ESPECIALIDADES DO DIA', 'Consulte os ingredientes', 'Opção da casa'],
  ]),
  model('moodboard', 'Painel de referências', 'Fotografia', 'paisagem', 'citrico', 'moodboard colagem photoshop inspiração identidade visual referências', [
    ['mosaic', 'Referências', 'Ideias em\ncomposição.', 'PAINEL DE REFERÊNCIAS', 'Coleção de fotos, cores e texturas'],
  ]),
  model('brandcard', 'Cartão de visita', 'Identidade', 'cartao', 'noite', 'identidade marca logo cartão negócios business card contato', [
    ['identity', 'Frente', 'Seu estúdio', 'IDENTIDADE VISUAL', 'Criação · Fotografia · Design'],
    ['identity', 'Verso', 'Seu nome', 'CONTATO PROFISSIONAL', 'Seu e-mail · Seu telefone'],
  ]),
  model('logo', 'Marca tipográfica', 'Identidade', 'quadrado', 'alice', 'logo logotipo marca identidade branding monograma transparente', [
    ['logo', 'Marca', 'Sua marca', 'IDENTIDADE VISUAL', 'Seu segmento'],
  ]),
]

export function catalogPages(model) {
  const [width, height] = formats[model.format]
  const templateSet = uid()
  return model.layouts.map(([layout, name, title, tag, copy, detail]) => {
    const page = { ...newPage(name), templateTheme: model.theme, templateSet, ...(layout === 'logo' ? { transparentTemplate: true } : {}) }
    const unit = Math.min(width, height) / 100
    const variant = model.variation ?? 0
    const box = (x, y, w, h) => ({
      x: Math.round(width * x / 100), y: Math.round(height * y / 100),
      w: Math.round(width * w / 100), h: Math.round(height * h / 100),
    })
    const type = (name, text, x, y, w, h, size, role = 'ink', isTitle = false, align = 'left') => {
      page.layers.push(newLayer('text', {
        ...box(x, y, w, h), name, text, size: Math.round(size * unit), weight: 700, align,
        colorRole: role, typeRole: isTitle ? 'title' : 'body',
      }))
    }
    const block = (x, y, w, h, role, shape = 'rectangle', options = {}) =>
      page.layers.push(newLayer('shape', { ...box(x, y, w, h), colorRole: role, shape, name: 'Elemento gráfico', ...options }))
    const frame = (name, x, y, w, h, shape = 'rounded', options = {}) => {
      page.layers.push(newLayer('frame', { ...box(x, y, w, h), frame: shape, name, templateSlot: name,
        colorRole: 'accent', fillRole: 'tint', strokeWidth: Math.round(unit * .28), ...options }))
    }
    const headline = (x, y, w, h, size, align) => type('Título', title, x, y, w, h, size, 'ink', true, align)
    const label = (x, y, w, align) => type('Etiqueta', tag, x, y, w, 9, 2.65, 'accent', false, align)
    const footer = (x, y, w, align) => type('Chamada', copy, x, y, w, 9, 3.4, 'ink', false, align)

    if (layout === 'product') {
      block(53, 0, 47, 100, 'card')
      frame('Foto do produto', 53, 10 + variant * .8, 41, 73 - variant, ['arch', 'rounded', 'rectangle', 'oval'][variant % 4])
      block(6, 78, 37, 14, 'card', 'rounded')
      label(7, 14, 43)
      headline(7, 28, 43, 29, 11)
      type('Preço', detail, 7, 65, 43, 12, 7, 'accent')
      footer(9, 82, 32)
    } else if (layout === 'cover' || layout === 'tip' || layout === 'close') {
      if (layout === 'cover') {
        block(12, 34, 78, 55, 'tint', 'rounded', { angle: -7 })
        block(77, 10, 16, 13, 'accent', 'star')
      } else {
        block(5, 6, 90, 88, 'card', 'rounded')
        block(72, 13, 15, 15, 'tint', 'oval')
      }
      label(12, 14, 69)
      headline(12, 28, 76, 37, layout === 'tip' ? 11 : 14)
      block(12, 73, 20, 1, 'accent')
      footer(12, 78, 75)
    } else if (layout === 'invitation') {
      block(7, 5, 86, 90, 'card', 'rounded')
      frame('Foto da celebração', 18 + variant, 44, 64 - variant * 2, 34, ['arch', 'rounded', 'oval'][variant % 3])
      label(11, 12, 78, 'center')
      headline(13, 20, 74, 21, 14, 'center')
      footer(11, 82, 78, 'center')
      type('Confirmação', detail, 12, 88, 76, 7, 3, 'accent', false, 'center')
    } else if (layout === 'mosaic') {
      frame('Foto 1', 45, 8, 47, 50, ['rounded','rectangle','arch'][variant % 3])
      frame('Foto 2', 8, 50, 36, 42, 'rectangle', { angle: -3 + variant })
      frame('Foto 3', 48, 61, 44, 31, 'rounded')
      label(8, 13, 31)
      headline(8, 24, 35, 22, 9)
    } else if (layout === 'wide' || layout === 'split') {
      block(52, 0, 48, 100, 'card')
      frame(layout === 'split' ? 'Imagem do projeto' : 'Imagem de destaque', 55, 8 + variant, 39, 84 - variant * 2, ['rounded','arch','rectangle'][variant % 3])
      label(7, 14, 43)
      headline(7, 27, 44, 52, 15)
      footer(7, 80, 43)
    } else if (layout === 'poster' || layout === 'story' || layout === 'photo') {
      if (layout === 'photo') {
        const source = model.group === 'Casa Góes' ? houseAssets.find(asset => asset.id === 'casa-goes-' + detail)?.src : photo
        frame('Foto editorial', 0, 0, 100, 100, 'rectangle', { src: source || photo, original: source || photo, strokeWidth: 0 })
        page.layers.push(newLayer('gradient', { ...box(0, 0, 100, 100), name: 'Sombra de leitura', color: '#160f24', locked: true }))
      } else frame('Foto de destaque', 8, 10, 84, 44, layout === 'poster' ? 'rectangle' : 'arch')
      label(8, layout === 'photo' ? 10 : 58, 83)
      headline(8, 65, 84, 20, 13)
      footer(8, 88, 84)
      if (detail && model.group !== 'Casa Góes') type('Ação', detail, 8, 94, 84, 5, 2.8, 'accent')
    } else if (layout === 'sale') {
      block(52, 18, 41, 41, 'accent', ['oval','rounded','diamond'][variant % 3])
      block(6, 73, 87, 20, 'card', 'rounded')
      label(7, 11, 83)
      headline(7, 30, 56, 32, 13)
      type('Desconto', detail, 57, 32, 32, 18, 10, 'card', true, 'center')
      footer(10, 80, 78)
    } else if (layout === 'quote') {
      block(6, 6, 88, 88, 'card', 'rounded')
      frame('Foto do cliente', 72, 70, 15, 15, 'oval')
      type('Aspas', '“', 12, 13, 20, 20, 22, 'accent', true)
      label(36, 15, 51, 'right')
      headline(12, 30, 76, 42, 10)
      footer(12, 79, 52)
    } else if (layout === 'compare') {
      label(7, 9, 85)
      headline(7, 17, 85, 27, 12)
      frame('Foto antes', 7, 44, 41, 40, variant % 2 ? 'rectangle' : 'rounded')
      frame('Foto depois', 52, 44, 41, 40, variant % 2 ? 'rectangle' : 'rounded')
      type('Rótulo antes', 'ANTES', 7, 86, 41, 7, 3, 'accent', false, 'center')
      type('Rótulo depois', 'DEPOIS', 52, 86, 41, 7, 3, 'accent', false, 'center')
    } else if (layout === 'menu') {
      label(8, 8, 70)
      headline(8, 14, 85, 14, 13)
      frame('Foto da especialidade', 8, 29, 84, 28)
      for (let index = 0; index < 3; index++) {
        const y = 62 + index * 9
        type('Item ' + (index + 1), [detail, 'Segunda especialidade', 'Opção do dia'][index], 8, y, 61, 7, 4)
        type('Preço ' + (index + 1), 'R$ 00', 69, y, 23, 7, 4, 'accent', false, 'right')
      }
      footer(8, 91, 84)
    } else {
      if (layout === 'logo') {
        block(13, 13, 74, 74, 'card', 'oval')
        block(44, 23, 12, 12, 'accent', 'diamond')
        headline(15, 43, 70, 24, 15, 'center')
        footer(17, 64, 66, 'center')
        return applyTemplatePalette(page, model.theme, true)
      }
      block(4, 5, 92, 90, 'card', 'rounded')
      block(44, 14, 12, 12, 'accent', 'diamond')
      label(10, 34, 80, 'center')
      headline(10, 47, 80, 28, 16, 'center')
      footer(10, 76, 80, 'center')
    }
    return applyTemplatePalette(page, model.theme, true)
  })
}
