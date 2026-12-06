const brandMedia = (id, name, type, width, height) => ({
  id: 'casa-goes-' + id, name, type, width, height,
  get src() { return new URL('./brand/' + id + '.webp', document.baseURI).href },
})

export const houseColors = [
  ['Grafite', '#15110f'], ['Dourado Casa Góes', '#c99f51'], ['Dourado claro', '#f1d18b'],
  ['Marfim', '#f5eee2'], ['Marrom madeira', '#503a2c'],
]

export const houseAssets = [
  brandMedia('logo-transparente', 'Logo transparente', 'logos', 620, 584),
  brandMedia('logo-original', 'Logo original', 'logos', 170, 160),
  brandMedia('arte-lazer', 'Luxo e lazer', 'arts', 1080, 1080),
  brandMedia('arte-privacidade', 'Lazer, conforto e privacidade', 'arts', 864, 1080),
  brandMedia('arte-eventos', 'Eventos com elegância', 'arts', 864, 1080),
  brandMedia('piscina-noturna', 'Piscina à noite', 'photos', 1080, 810),
  brandMedia('piscina-churrasqueira', 'Piscina e churrasqueira', 'photos', 1080, 810),
  brandMedia('salao', 'Salão principal', 'photos', 1080, 810),
  brandMedia('fachada', 'Fachada e área externa', 'photos', 1080, 810),
]

export const houseTemplates = [
  ['venue', 'Apresentação do espaço'], ['offer', 'Promoção de locação'], ['story', 'Reserve sua data'],
]
export const houseVoice = [
  ['Chamada para post', 'Um espaço para reunir quem importa. Conheça a piscina, o salão e as áreas da Casa Góes. Consulte sua data.'],
  ['Chamada para story', 'Já tem uma data em mente? Fale com a Casa Góes e veja a disponibilidade.'],
  ['Convite para visita', 'Quer conhecer o espaço antes de escolher? Fale com a equipe para agendar uma visita.'],
]
