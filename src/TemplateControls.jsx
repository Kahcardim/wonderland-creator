import React, { useState } from 'react'
import { Search } from 'lucide-react'
import { palettes } from './templateCatalog'

export function TemplateSearch({ models, category, query, onCategory, onQuery, compact = false }) {
  const categories = [...new Set(models.map(model => model.group))]
  return <div className={'template-search ' + (compact ? 'compact' : '')}>
    <label><Search size={17} aria-hidden="true"/><input type="search" aria-label="Buscar modelos"
      placeholder="Buscar por formato ou tema" value={query} onChange={event => onQuery(event.target.value)}/></label>
    <div className="template-categories" role="group" aria-label="Categorias de modelos">
      {['', ...categories].map(item => <button className="quiet" key={item} type="button"
        aria-pressed={item === category} onClick={() => onCategory(item)}>{item || 'Todos'}</button>)}
    </div>
  </div>
}

export function TemplateStyles({ pages, page, actions }) {
  const [applyAll, setApplyAll] = useState(false)
  const [includeFonts, setIncludeFonts] = useState(true)
  const siblingCount = pages.filter(item => item.templateSet === page.templateSet && item.templateTheme).length
  const slots = page.layers.filter(layer => layer.templateSlot && !layer.locked)
  return <section className="template-styles">
    {slots.length > 0 && <>
      <h2>Fotos do modelo</h2>
      <div className="slot-list">{slots.map(layer => <button type="button" className="quiet" key={layer.id}
        onClick={() => actions.replaceSlot(layer.id)}>{layer.src ? 'Trocar' : 'Preencher'} {layer.templateSlot.toLowerCase()}</button>)}</div>
    </>}
    <h2>Paletas do modelo</h2>
    {!page.templateTheme && <p className="muted">Selecione uma página de um modelo com estilos.</p>}
    {page.templateTheme && <>
      <label className="toggle"><input type="checkbox" checked={includeFonts} onChange={event => setIncludeFonts(event.target.checked)}/> Combinar fontes</label>
      {siblingCount > 1 && <label className="toggle"><input type="checkbox" checked={applyAll} onChange={event => setApplyAll(event.target.checked)}/> Aplicar a todas as páginas do modelo</label>}
      <div className="theme-list">{Object.entries(palettes).map(([id, item]) =>
        <button type="button" className="quiet theme-option" key={id} aria-pressed={page.templateTheme === id} onClick={() => actions.palette(id, applyAll, includeFonts)}>
          <span className="theme-colors" aria-hidden="true">{item.colors.map(color => <i key={color} style={{ backgroundColor: color }}/>)}</span>
          {item.name}
        </button>)}</div>
    </>}
  </section>
}
