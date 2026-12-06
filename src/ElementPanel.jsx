import React, { useState } from 'react'
import { BarChart3, Box, Frame, Grid2X2, Image, Search, Shapes, Share2, Sparkles, Wallpaper } from 'lucide-react'
import { shapes } from './effects'
import { graphicItems, gridItems, socialItems } from './elements'
import { StockPanel } from './StockPanel'

const categories = [
  ['shapes','Formas',Shapes], ['graphics','Elementos gráficos',Sparkles], ['social','Redes sociais',Share2],
  ['stock','Banco de fotos',Image], ['wallpapers','Wallpapers',Wallpaper], ['frames','Molduras',Frame],
  ['grids','Grades',Grid2X2], ['charts','Gráficos',BarChart3], ['mockups','Mockups',Box],
]
const mockups = [
  { id: 'phone-grid', name: 'Tela de celular', cells: [[.22,0,.56,1]], mockup:'phone' },
  { id: 'polaroid-grid', name: 'Foto instantânea', cells: [[.07,.06,.86,.75]], mockup:'polaroid' },
  { id: 'poster-grid', name: 'Quadro de parede', cells: [[.055,.05,.89,.9]], mockup:'poster' },
]

export function ElementPanel({ actions, initial = 'all' }) {
  const [category, setCategory] = useState(initial)
  const [query, setQuery] = useState('')
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const includes = item => normalize(item.name).includes(normalize(query.trim()))
  const vectors = group => <div className="design-grid">{group.filter(includes).map(item =>
    <button type="button" key={item.id} className="quiet design-card" onClick={() => actions.vector(item)}>
      <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true">
        <path d={item.path} fill={item.filled || item.source || item.id === 'linkedin' ? item.color || 'currentColor' : 'none'}
          fillRule="evenodd" stroke={item.filled || item.color ? 'none' : 'currentColor'} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>{item.name}
    </button>)}</div>
  const grids = group => <div className="design-grid">{group.filter(includes).map(item =>
    <button type="button" key={item.id} className="quiet design-card" onClick={() => actions.grid(item)}>
      <span className="grid-sample">{item.cells.map(([x,y,w,h],index) => <i key={index}
        style={{ left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%' }}/>)}</span>{item.name}
    </button>)}</div>
  return <section className="element-panel">
    <label className="element-search"><Search size={16}/><input type="search" aria-label="Buscar elementos" placeholder="Buscar ícones e formas" value={query} onChange={event => setQuery(event.target.value)}/></label>
    <div className="element-categories" role="group" aria-label="Categorias de elementos">
      <button type="button" className="quiet" onClick={() => setCategory('all')} aria-pressed={category === 'all'}>Todos</button>
      {categories.map(([id, name, Icon]) => <button type="button" key={id} className="quiet" aria-pressed={category === id}
        onClick={() => { if (id === 'frames') actions.showFrames(); else setCategory(id) }}><Icon size={15}/>{name}</button>)}
    </div>
    {(category === 'all' || category === 'shapes') && <><h2>Formas</h2><div className="design-grid">{shapes.filter(([,name]) => includes({ name })).map(([id,name]) =>
      <button type="button" className="quiet design-card" key={id} onClick={() => actions.shape(id,name)}><span className={'object-sample object-' + id}/>{name}</button>)}</div></>}
    {(category === 'all' || category === 'graphics') && <><h2>Elementos gráficos</h2>{vectors(graphicItems)}</>}
    {(category === 'all' || category === 'social') && <><h2>Redes sociais</h2>{vectors(socialItems)}</>}
    {(category === 'all' || category === 'grids') && <><h2>Grades de fotos</h2>{grids(gridItems)}</>}
    {(category === 'all' || category === 'mockups') && <><h2>Mockups</h2>{grids(mockups)}</>}
    {['stock','wallpapers'].includes(category) && <StockPanel wall={category === 'wallpapers'} actions={actions}/>}
    {(category === 'all' || category === 'charts') && <><h2>Gráficos editáveis</h2>
      <div className="design-grid">{[['bars','Barras'],['line','Linha'],['donut','Rosca']].filter(([,name])=>includes({ name })).map(([id,name]) =>
        <button type="button" className="quiet design-card" key={id} onClick={() => actions.chart(id,name)}><BarChart3 size={22}/>{name}</button>)}</div></>}
  </section>
}
