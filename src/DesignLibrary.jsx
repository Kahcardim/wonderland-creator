import React, { useState } from 'react'
import { BrandPanel } from './BrandPanel'
import { ElementPanel } from './ElementPanel'
import { Favorites } from './Favorites'
import { backgroundEffects } from './effects'
import { backgrounds, filterModels, frames, homeModels } from './design'
import { TemplateSearch, TemplateStyles } from './TemplateControls'

export function DesignLibrary({ panel, setPanel, media, pages, page, actions }) {
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const models = filterModels(homeModels, category, query)
  return <div className="panel-body design-library">
    <nav className="design-tabs" aria-label="Categorias da biblioteca">
      {[['media', 'Mídias'], ['frames', 'Molduras'], ['backgrounds', 'Fundos'], ['templates', 'Modelos'], ['objects', 'Elementos'], ['favorites', 'Favoritos'], ['styles', 'Estilos'], ['brand', 'Minha marca']].map(([id, name]) =>
        <button className="quiet" key={id} aria-pressed={panel === id} onClick={() => setPanel(id)}>{name}</button>
      )}
    </nav>
    {panel === 'media' && <>
      <button className="quiet" onClick={actions.importMedia}>Importar fotos</button>
      {!media.length && <p className="muted">As fotos importadas ficam disponíveis neste projeto.</p>}
      {media.map(asset => <div className="media-card" key={asset.id}>
        <img alt="" src={asset.src} draggable onDragStart={event => {
          event.dataTransfer.setData('application/x-wonderland-media', asset.id)
          event.dataTransfer.effectAllowed = 'copy'
        }}/>
        <div>
          <strong title={asset.name}>{asset.name}</strong>
          {asset.width && asset.height && <small className="muted">{asset.width} × {asset.height} px</small>}
          <button className="quiet" onClick={() => actions.useMedia(asset)}>{actions.frameSelected ? 'Preencher moldura' : 'Adicionar à página'}</button>
          {actions.replacing && <button className="quiet" onClick={() => actions.replaceMedia(asset)}>Trocar por esta foto</button>}
          <button className="quiet" onClick={() => actions.favoriteMedia(asset)}>Guardar em Favoritos</button>
          <button className="quiet" onClick={() => actions.background({ background: null, backgroundImage: asset.src })}>Usar como fundo</button>
        </div>
      </div>)}
    </>}
    {panel === 'frames' && <>
      <p className="muted">{actions.imageSelected ? 'Aplique uma moldura à foto selecionada.' : 'Adicione uma moldura e preencha pela aba Mídias.'}</p>
      <div className="design-grid">{frames.map(([id, name]) =>
        <button className="quiet design-card" key={id} onClick={() => actions.frame(id)}>
          <span className={'frame-sample frame-' + id}/>{name}
        </button>
      )}</div>
    </>}
    {panel === 'backgrounds' && <>
      <div className="design-grid">{backgrounds.map(([name, background, backgroundEnd]) =>
        <button className="quiet design-card" key={name} onClick={() => actions.background({ background, backgroundEnd })}>
          <span className="background-sample" style={{ background: backgroundEnd ? `linear-gradient(135deg, ${background}, ${backgroundEnd})` : background }}/>{name}
        </button>
      )}</div>
      <button className="quiet" onClick={() => actions.background({ background: null })}>Fundo transparente</button>
      <button className="quiet" onClick={actions.backgroundColor}>Capturar cor para o fundo</button>
      {media.length > 0 && <label className="stacked">Foto de fundo<select value="" onChange={event => {
        const asset = media.find(item => item.id === event.target.value)
        if (asset) actions.background({ background: null, backgroundImage: asset.src })
      }}><option value="">Escolher da biblioteca…</option>{media.map(asset => <option value={asset.id} key={asset.id}>{asset.name}</option>)}</select></label>}
      <h2>Efeitos de fundo</h2>
      <div className="design-grid">{backgroundEffects.map(([id, label]) => <button type="button" className="quiet design-card" key={id}
        aria-pressed={actions.currentEffect === id} onClick={() => actions.backgroundEffect(id)}>
        <span className={'background-sample effect-' + id}/>{label}
      </button>)}</div>
    </>}
    {['objects','stock'].includes(panel) && <ElementPanel key={panel} initial={panel === 'stock' ? 'stock' : 'all'} actions={{ ...actions, showFrames: () => setPanel('frames') }}/>}
    {panel === 'brand' && <BrandPanel actions={actions}/>}
    {panel === 'favorites' && <Favorites items={actions.favorites} actions={actions.favoriteActions}/>}
    {panel === 'templates' && <>
      <TemplateSearch models={homeModels} category={category} query={query} onCategory={setCategory} onQuery={setQuery} compact/>
      {!models.length && <p className="muted">Nenhum modelo encontrado.</p>}
      {models.map(({ id, title, layouts }) => <button className="quiet design-template" key={id} onClick={() => actions.template(id)}>
        <span>{title}</span>{(layouts?.length || (id === 'carousel' ? 3 : 1)) > 1 && <small>{layouts?.length || 3} páginas</small>}
      </button>)}
    </>}
    {panel === 'styles' && <TemplateStyles pages={pages} page={page} actions={actions}/>}
  </div>
}
