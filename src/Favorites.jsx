import React, { useState } from 'react'
import { FolderHeart, Trash2, Upload } from 'lucide-react'

const categories = [['logo', 'Logos'], ['photo', 'Imagens'], ['part', 'Elementos e páginas'], ['color', 'Cores']]

export function Favorites({ items, actions }) {
  const { category, setCategory } = actions
  const [name, setName] = useState('')
  const visible = items.filter(item => (item.type === 'page' ? 'part' : item.type) === category)
  function save(type) {
    actions.save(type, name.trim())
    setName('')
    setCategory(type === 'page' ? 'part' : type)
  }
  return <div className="favorites">
    <div className="design-tabs" aria-label="Categorias dos favoritos">
      {categories.map(([id, label]) => <button className="quiet" key={id} aria-pressed={category === id} onClick={() => setCategory(id)}>{label}</button>)}
    </div>
    <p className="muted">Disponíveis em todos os projetos deste navegador.</p>
    <label className="stacked">Nome do favorito<input value={name} maxLength={72} onChange={event => setName(event.target.value)} placeholder="Opcional"/></label>
    <div className="favorite-actions">
      {(category === 'logo' || category === 'photo') && <>
        <button className="quiet" onClick={() => actions.upload(category, name.trim())}><Upload size={15}/> Importar {category === 'logo' ? 'logo' : 'imagem'}</button>
        <button className="quiet" disabled={!actions.imageSelected} onClick={() => save(category)}>Guardar foto selecionada</button>
      </>}
      {category === 'part' && <>
        <button className="quiet" disabled={!actions.hasSelection} onClick={() => save('part')}>Guardar seleção</button>
        <button className="quiet" disabled={actions.pageEmpty} onClick={() => save('page')}>Guardar página</button>
      </>}
      {category === 'color' && <>
        <button className="quiet" onClick={() => save('color')}>Guardar cor atual</button>
        <button className="quiet" onClick={actions.pickColor}>Capturar cor da prancheta</button>
      </>}
    </div>
    {!visible.length && <p className="muted">Nenhum favorito nesta categoria.</p>}
    {visible.map(item => <div className="favorite-row" key={item.id}>
      <button className="quiet favorite-item" onClick={() => actions.use(item)} title={item.name}>
        {item.asset ? <img src={item.asset.src} alt=""/> : item.color
          ? <span className="color-chip" style={{ background: item.color }}/> : <FolderHeart size={19}/>}
        <span>{item.name}</span>
      </button>
      <button className="icon-button" onClick={() => actions.remove(item.id)} aria-label={'Excluir favorito ' + item.name}><Trash2 size={15}/></button>
    </div>)}
  </div>
}
