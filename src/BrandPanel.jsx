import React, { useState } from 'react'
import { Palette, Plus, Trash2 } from 'lucide-react'
import { houseAssets, houseColors, houseTemplates, houseVoice } from './brandKit'
import { socialItems } from './elements'

const tabs = [
  ['all', 'Visão geral'], ['guide', 'Diretrizes'], ['templates', 'Modelos da marca'], ['logos', 'Logotipos'],
  ['colors', 'Cores'], ['fonts', 'Fontes'], ['voice', 'Voz da marca'], ['photos', 'Fotos'],
  ['arts', 'Artes digitais'], ['icons', 'Ícones'],
]

export function BrandPanel({ actions }) {
  const [section, setSection] = useState('all')
  const show = id => section === 'all' || section === id
  return <section className="house-kit">
    <div className="kit-heading"><Palette size={17}/><strong>Casa Góes</strong><small>Kit de marca</small></div>
    <nav className="kit-navigation" aria-label="Seções da Minha marca">{tabs.map(([id, label]) =>
      <button className="quiet" key={id} aria-pressed={id === section} onClick={() => setSection(id)}>{label}</button>)}</nav>
    {show('guide') && <div className="kit-block"><h2>Diretrizes</h2><p className="muted">Use a logo dourada sobre grafite ou a versão original sobre fundos claros. Valorize fotos do espaço e use uma chamada direta para consultar a data.</p></div>}
    {show('colors') && <div className="kit-block"><h2>Paleta Casa Góes</h2>
      <button className="quiet" onClick={actions.housePalette}>Aplicar paleta à página</button>
      <div className="kit-swatches">{houseColors.map(([name, color]) =>
        <button className="quiet" key={color} onClick={() => actions.houseColor(color)} aria-label={name + ' ' + color}>
          <i style={{ background: color }}/><span>{name}<small>{color}</small></span>
        </button>)}</div>
    </div>}
    {show('templates') && <div className="kit-block"><h2>Modelos da marca</h2>{houseTemplates.map(([id, name]) =>
      <button className="quiet" key={id} onClick={() => actions.brandTemplate(id)}><Plus size={14}/>{name}</button>)}</div>}
    {show('fonts') && <div className="kit-block"><h2>Fontes</h2>
      <button className="quiet" onClick={() => actions.houseFont('cinzel', 700)}>Cinzel · títulos</button>
      <button className="quiet" onClick={() => actions.houseFont('cormorant', 700)}>Cormorant Garamond · destaque</button>
      <button className="quiet" onClick={() => actions.houseFont('space', 700)}>Space Grotesk · chamadas</button>
    </div>}
    {show('voice') && <div className="kit-block"><h2>Voz da marca</h2>{houseVoice.map(([name, copy]) =>
      <div key={name} className="kit-copy"><p>{copy}</p><button className="quiet" onClick={() => actions.houseCopy(name, copy)}>{'Inserir ' + name.toLowerCase()}</button></div>)}</div>}
    {['logos', 'photos', 'arts'].filter(show).map(type => <div className="kit-block" key={type}>
      <h2>{tabs.find(([id]) => id === type)[1]}</h2>
      <button className="quiet" onClick={() => actions.uploadBrand(type)}><Plus size={15}/> Guardar arquivo no kit</button>
      <div className="asset-grid">{[...houseAssets.filter(item => item.type === type), ...actions.brandItems.filter(item => item.brandType === type).map(item => ({ ...item.asset, id: item.id, custom: true }))].map(asset =>
        <div key={asset.id} className="kit-asset">
          <button className="quiet design-card" onClick={() => actions.useBrand(asset)}>
            <img src={asset.src} alt="" loading="lazy"/><span>{asset.name}</span>
          </button>
          {asset.custom && <button className="icon-button" aria-label={'Remover ' + asset.name + ' do kit'} onClick={() => actions.removeBrand(asset.id)}><Trash2 size={14}/></button>}
        </div>)}</div>
    </div>)}
    {show('icons') && <div className="kit-block"><h2>Ícones da marca</h2>
      {socialItems.filter(icon => ['instagram','whatsapp','facebook'].includes(icon.id)).map(icon =>
        <button className="quiet" key={icon.id} onClick={() => actions.vector(icon)}>{icon.name}</button>)}
    </div>}
  </section>
}
