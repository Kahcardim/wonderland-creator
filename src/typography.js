import '@fontsource/archivo-black/latin-400.css'
import '@fontsource/dm-serif-display/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-700.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/cinzel/latin-400.css'
import '@fontsource/cinzel/latin-700.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-700.css'
import './typography.css'

export const fonts = {
  space: { family: 'Space Grotesk', weights: [700] },
  archivo: { family: 'Archivo Black', weights: [400] },
  dmserif: { family: 'DM Serif Display', weights: [400] },
  plexmono: { family: 'IBM Plex Mono', weights: [400, 700] },
  butler: { family: 'Butler', weights: [400, 700], author: 'https://www.fabiandesmet.com' },
  cormorant: { family: 'Cormorant Garamond', weights: [400, 700] },
  cinzel: { family: 'Cinzel', weights: [400, 700] },
  effloresce: { family: 'Effloresce', weights: [400, 700] },
}

export function fontOf(layer) {
  return fonts[layer.fontFamily] || fonts.space
}

export function fontSpec(layer) {
  const font = fontOf(layer)
  const weight = font.weights.includes(layer.weight) ? layer.weight : font.weights.at(-1)
  return `${weight} ${layer.size || 100}px "${font.family}"`
}

export function fontRequests(page) {
  const requests = new Map()
  for (const layer of page.layers) {
    if (layer.kind === 'text' && !layer.hidden) {
      const spec = fontSpec({ ...layer, size: 100 })
      requests.set(spec, (requests.get(spec) || '') + (layer.text || ' Aa'))
    }
  }
  return [...requests]
}

export function loadFonts(requests) {
  return Promise.all(requests.map(([font, text]) => document.fonts.load(font, text)))
}
