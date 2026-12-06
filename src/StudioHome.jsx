import React from 'react'
import { ArrowUpRight, Clock3, ImagePlus, Layers3, Plus, RectangleHorizontal, RectangleVertical, Smartphone, Square } from 'lucide-react'
import { formats } from './project'

const formatIcons = { retrato: RectangleVertical, quadrado: Square, story: Smartphone, paisagem: RectangleHorizontal }
const formatActions = { retrato: 'Post para feed', quadrado: 'Arte quadrada', story: 'Story vertical', paisagem: 'Capa horizontal' }
const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })

export function StudioHome({ templates, recent, onBlank, onTemplate, onRecent, onImport, onCarousel, Artboard }) {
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
      <div className="template-grid">
        {templates.map(({ id, title, group, example }) => {
          const [width, height] = formats[example.format]
          return <button className="template-card" key={id} onClick={() => onTemplate(id)}>
            <div className={'template-visual visual-' + id}>
              <Artboard page={example.pages[0]} width={width} height={height} size={196} aria-hidden="true"/>
              {example.pages.length > 1 && <span className="count-pill"><Layers3 size={13}/> {example.pages.length} páginas</span>}
            </div>
            <div className="template-info"><div><strong>{title}</strong><small>{group} · {formats[example.format][2]}</small></div><ArrowUpRight size={17} aria-hidden="true"/></div>
          </button>
        })}
      </div>
    </section>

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
