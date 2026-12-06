import React, { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, Clock3, ImagePlus, Layers3, Plus, RectangleHorizontal, RectangleVertical, Smartphone, Square, X } from 'lucide-react'
import { filterModels } from './design'
import { TemplateSearch } from './TemplateControls'
import { formats } from './project'

const formatIcons = { retrato: RectangleVertical, quadrado: Square, story: Smartphone, paisagem: RectangleHorizontal, pin: RectangleVertical, banner: RectangleHorizontal, a4: RectangleVertical, cartao: RectangleHorizontal }
const formatActions = { retrato: 'Post para feed', quadrado: 'Arte quadrada', story: 'Story vertical', paisagem: 'Capa horizontal', pin: 'Pin vertical', banner: 'Banner para canal', a4: 'Documento A4', cartao: 'Cartão de visita' }
const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })

export function StudioHome({ templates, recent, onBlank, onTemplate, onRecent, onImport, onCarousel, Artboard }) {
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [preview, setPreview] = useState(null)
  const [visibleCount, setVisibleCount] = useState(24)
  const filtered = filterModels(templates, category, query)
  return <main className="creator-home">
    <section className="creator-hero" aria-labelledby="studio-title">
      <div>
        <h1 id="studio-title">Crie no <em>Wonderland.</em></h1>
        <p>Edite fotos, monte posts e crie carrosséis com modelos que você pode personalizar.</p>
        <div className="hero-actions">
          <button className="primary" onClick={() => onBlank('retrato')}><Plus size={18}/> Criar projeto</button>
          <button className="quiet" onClick={onImport}><ImagePlus size={17}/> Importar foto</button>
          <button className="quiet" onClick={onCarousel}>Carrossel com fotos</button>
        </div>
      </div>
    </section>

    <section aria-labelledby="formats-heading">
      <h2 id="formats-heading">Começar do zero</h2>
      <div className="starter-grid">
        {Object.entries(formats).map(([id, [width, height]]) => {
          const Icon = formatIcons[id]
          return <button className="starter-card" key={id} onClick={() => onBlank(id)}>
            <span className="starter-icon"><Icon size={20}/></span>
            <span><strong>{formatActions[id]}</strong><small>{width} × {height} px</small></span>
          </button>
        })}
      </div>
    </section>

    <section aria-labelledby="templates-heading">
      <h2 id="templates-heading">Modelos</h2>
      <TemplateSearch models={templates} category={category} query={query} onCategory={value => { setCategory(value); setVisibleCount(24) }} onQuery={value => { setQuery(value); setVisibleCount(24) }}/>
      {filtered.length === 0 && <p className="muted" role="status">Nenhum modelo encontrado.</p>}
      <div className="template-grid">
        {filtered.slice(0, visibleCount).map(({ id, title, group, example }) => {
          const [width, height] = formats[example.format]
          return <article className="template-tile" key={id}>
            <button className="template-card" onClick={() => onTemplate(id)}>
              <div className={'template-visual visual-' + id}>
                <Artboard page={example.pages[0]} showSlots width={width} height={height} size={196} aria-hidden="true"/>
                {example.pages.length > 1 && <span className="count-pill"><Layers3 size={13}/> {example.pages.length} páginas</span>}
              </div>
              <div className="template-info"><div><strong>{title}</strong><small>{group} · {formats[example.format][2]}</small></div><ArrowUpRight size={17} aria-hidden="true"/></div>
            </button>
            {example.pages.length > 1 && <button type="button" className="template-preview-button" aria-description={title}
              onClick={() => setPreview({ id, title, example })}>Ver páginas</button>}
          </article>
        })}
      </div>
      {filtered.length > visibleCount && <button className="quiet catalog-more" onClick={() => setVisibleCount(count => count + 24)}>Mostrar mais modelos · {visibleCount} de {filtered.length}</button>}
    </section>

    {preview && <TemplatePreview {...preview} Artboard={Artboard} onClose={() => setPreview(null)} onUse={() => onTemplate(preview.id)}/>}

    <section aria-labelledby="recent-heading">
      <h2 id="recent-heading">Projetos recentes</h2>
      {recent.length ? <div className="starter-grid">
        {recent.map(item => <button className="starter-card recent-card" key={item.id} onClick={() => onRecent(item.id)}>
          <span className="starter-icon"><Clock3 size={18}/></span>
          <span><strong>{item.name}</strong><small>{item.updated ? 'Editado em ' + dateFormat.format(item.updated) : 'Neste dispositivo'}</small></span>
        </button>)}
      </div> : <p className="muted">Seus projetos salvos neste navegador aparecem aqui.</p>}
    </section>
  </main>
}

function TemplatePreview({ title, example, Artboard, onClose, onUse }) {
  const [position, setPosition] = useState(0)
  const dialog = useRef(null)
  useLayoutEffect(() => { dialog.current.showModal() }, [])
  const [width, height] = formats[example.format]
  return <dialog ref={dialog} className="template-preview" aria-label={title} onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="modal-head"><h2>{title}</h2><button type="button" className="icon-button" aria-label="Fechar prévia" onClick={onClose}><X size={18}/></button></div>
    <div className="preview-artboard"><Artboard page={example.pages[position]} showSlots width={width} height={height} size={560}
      aria-label={'Prévia: ' + example.pages[position].name}/></div>
    <div className="preview-pages" role="group" aria-label="Páginas do modelo">{example.pages.map((page, index) =>
      <button className="quiet" key={page.id} aria-pressed={index === position} onClick={() => setPosition(index)}>{page.name}</button>)}</div>
    <button type="button" className="primary" onClick={onUse}>Usar modelo</button>
  </dialog>
}
