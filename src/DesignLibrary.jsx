import React from 'react'
import { backgrounds, frames, templates } from './design'

export function DesignLibrary({ panel, setPanel, media, actions }) {
  return <div className="panel-body design-library">
    <nav className="design-tabs" aria-label="Categorias da biblioteca">
      {[['media', 'Mídias'], ['frames', 'Molduras'], ['backgrounds', 'Fundos'], ['templates', 'Modelos']].map(([id, name]) =>
        <button className="quiet" key={id} aria-pressed={panel === id} onClick={() => setPanel(id)}>{name}</button>
      )}
    </nav>
    {panel === 'media' && <>
      <button className="quiet" onClick={actions.importMedia}>Importar fotos</button>
      {!media.length && <p className="muted">As fotos importadas ficam disponíveis neste projeto.</p>}
      {media.map(asset => <div className="media-card" key={asset.id}>
        <img alt="" src={asset.src}/>
        <div>
          <strong title={asset.name}>{asset.name}</strong>
          {asset.width && asset.height && <small className="muted">{asset.width} × {asset.height} px</small>}
          <button className="quiet" onClick={() => actions.useMedia(asset)}>{actions.frameSelected ? 'Preencher moldura' : 'Adicionar à página'}</button>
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
    </>}
    {panel === 'templates' && templates.map(([id, label]) =>
      <button className="quiet design-template" key={id} onClick={() => actions.template(id)}>{label}</button>
    )}
  </div>
}
