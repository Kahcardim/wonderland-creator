import {
  siInstagram, siWhatsapp, siFacebook, siTiktok, siYoutube, siPinterest, siThreads, siTelegram,
  siDiscord, siTwitch, siSpotify, siGithub, siX,
} from 'simple-icons'

const brands = [siInstagram, siWhatsapp, siFacebook, siTiktok, siYoutube, siPinterest, siThreads, siTelegram,
  siDiscord, siTwitch, siSpotify, siGithub, siX]
export const socialItems = [
  ...brands.map(icon => ({ id: icon.slug, name: icon.title, path: icon.path, color: '#' + icon.hex, source: icon.source })),
  { id: 'linkedin', name: 'LinkedIn', color: '#0a66c2', path: 'M2 2h20v20H2zm4 7v10h3V9zm1.5-4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM11 9v10h3v-5.5c0-2.7 3-2.7 3 0V19h3v-6.3c0-4.2-4-4.7-6-2.7V9z' },
]
const icon = (id, name, path, filled = false) => ({ id, name, path, filled })
export const graphicItems = [
  icon('heart', 'Coração', 'M12 21C9 18 2 13 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 5-7 10-10 13Z', true),
  icon('spark', 'Brilho', 'M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z', true),
  icon('zigzag', 'Zigue-zague', 'M2 16 7 7l5 10 5-10 5 9'),
  icon('wave', 'Onda', 'M2 13c4-8 6-8 10 0s6 8 10 0'),
  icon('quote', 'Aspas decorativas', 'M2 5h8v8l-4 6H2l3-6H2zM14 5h8v8l-4 6h-4l3-6h-3z', true),
  icon('crown', 'Coroa', 'M2 7l5 4 5-7 5 7 5-4-2 12H4Z', true),
  icon('pin', 'Localização', 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z M15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0z'),
  icon('phone', 'Telefone', 'M6 3h4l1 5-3 2c1 3 3 5 6 6l2-3 5 1v4c0 2-2 3-4 3C9 20 4 15 3 7c0-2 1-4 3-4Z'),
  icon('calendar', 'Calendário', 'M3 6h18v15H3zM3 10h18M7 3v5m10-5v5'),
  icon('clock', 'Relógio', 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-10-6v6l4 3'),
  icon('check', 'Selo de confirmação', 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6'),
  icon('mail', 'E-mail', 'M2 5h20v14H2zM2 5l10 8L22 5'),
  icon('arrow', 'Seta para direita', 'M3 12h18m-7-7 7 7-7 7'),
  icon('camera', 'Câmera', 'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'),
  icon('gift', 'Presente', 'M3 10h18v11H3zM2 6h20v4H2zM12 6v15M12 6C6 6 5 1 8 2c2 0 3 2 4 4Zm0 0c6 0 7-5 4-4-2 0-3 2-4 4Z'),
  icon('leaf', 'Folha', 'M20 3C6 3 2 9 5 16c5 7 15 3 15-13zM3 21 16 8'),
  icon('bag', 'Sacola de compras', 'M4 8h16l1 13H3ZM8 10V7a4 4 0 0 1 8 0v3'),
  icon('music', 'Nota musical', 'M9 18V6l12-3v12M9 18a3 2 0 1 1-6 0 3 2 0 0 1 6 0Zm12-3a3 2 0 1 1-6 0 3 2 0 0 1 6 0z'),
]

export const gridItems = [
  { id: 'duo', name: 'Duas colunas', cells: [[0, 0, .48, 1], [.52, 0, .48, 1]] },
  { id: 'triptych', name: 'Três colunas', cells: [[0, 0, .31, 1], [.345, 0, .31, 1], [.69, 0, .31, 1]] },
  { id: 'quad', name: 'Grade 2 × 2', cells: [[0, 0, .48, .48], [.52, 0, .48, .48], [0, .52, .48, .48], [.52, .52, .48, .48]] },
  { id: 'editorial', name: 'Grade editorial', cells: [[0, 0, .56, 1], [.6, 0, .4, .48], [.6, .52, .4, .48]] },
]
