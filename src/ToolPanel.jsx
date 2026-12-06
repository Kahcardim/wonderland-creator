import React, { useState } from 'react'
import { ArrowDown, ArrowDownToLine, ArrowLeftRight, ArrowUp, ArrowUpToLine, Brush, Circle, Copy, Droplets, Eye,
  FlipVertical2, Grid3X3, ImagePlus, Layers3, Lock, Minus, MousePointer2, MoveUpRight, Pencil, Pipette,
  RotateCcw, RotateCw, ScanLine, Square, Stamp, StickyNote, Trash2, Type, Unlock } from 'lucide-react'

const toolOptions = [
  ['select', 'Selecionar', MousePointer2], ['pen', 'Desenho livre', Pencil], ['line', 'Linha', Minus],
  ['arrow', 'Seta', MoveUpRight], ['note', 'Nota adesiva', StickyNote], ['text', 'Texto', Type],
  ['shape', 'Elementos', Square], ['import', 'Importar', ImagePlus], ['eyedropper', 'Conta-gotas', Pipette],
  ['cutout', 'Tirar fundo', ScanLine], ['erase', 'Borracha', Brush], ['clone', 'Carimbo', Stamp],
  ['smudge', 'Pincel de desfoque', Droplets], ['pixelate', 'Pincel de pixelização', Grid3X3],
]
export function ToolPanel({ tool, actions }) {
  return <div className="panel-body"><div className="panel-title"><strong>Ferramentas de edição</strong></div>
    <div className="tool-options">{toolOptions.map(([id, name, Icon]) => <button className="quiet" key={id} type="button"
      disabled={['cutout','erase','clone','smudge','pixelate'].includes(id) && !actions.image}
      aria-pressed={tool === id} onClick={() => actions.choose(id)}><Icon size={17}/>{name}</button>)}</div>
  </div>
}

export function LayerActions({ layer, position, total, actions }) {
  const [open, setOpen] = useState(false)
  const ordered = (label, Icon, step, disabled) => <button className="quiet" type="button"
    disabled={layer.locked || disabled} onClick={() => actions.order(step)}><Icon size={16}/>{label}</button>
  const isPhoto = ['image','frame'].includes(layer.kind)
  return <div className="layer-menu">
    <button className="quiet" type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}><Layers3 size={14}/> Ações da camada</button>
    {open && <div className="layer-popover" aria-label="Ações rápidas da camada" onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); setOpen(false) }
    }}>
      <button className="quiet" type="button" onClick={actions.lock}>{layer.locked ? <Unlock size={16}/> : <Lock size={16}/>}
        {layer.locked ? 'Desbloquear camada' : 'Bloquear camada'}</button>
      <button className="quiet" type="button" onClick={actions.solo}><MousePointer2 size={16}/> Selecionar só ela</button>
      {ordered('Avançar camada', ArrowUp, 1, position === total-1)}
      {ordered('Recuar camada', ArrowDown, -1, position === 0)}
      {ordered('Trazer para frente', ArrowUpToLine, total, position === total-1)}
      {ordered('Enviar para trás', ArrowDownToLine, -total, position === 0)}
      <button className="quiet" type="button" disabled={layer.locked || !isPhoto} onClick={() => actions.flip('flipX')}><ArrowLeftRight size={16}/> Espelhar horizontal</button>
      <button className="quiet" type="button" disabled={layer.locked || !isPhoto} onClick={() => actions.flip('flipY')}><FlipVertical2 size={16}/> Espelhar vertical</button>
      <button className="quiet" type="button" disabled={layer.locked} onClick={() => actions.rotate(-90)}><RotateCcw size={16}/> Girar 90° à esquerda</button>
      <button className="quiet" type="button" disabled={layer.locked} onClick={() => actions.rotate(90)}><RotateCw size={16}/> Girar 90° à direita</button>
      <button className="quiet" type="button" disabled={layer.locked || !layer.src} onClick={() => { actions.blur(); setOpen(false) }}><Droplets size={16}/> Borrar área</button>
      <button className="quiet" type="button" onClick={actions.hide}><Eye size={16}/> {layer.hidden ? 'Mostrar camada' : 'Ocultar camada'}</button>
      <button className="quiet" type="button" onClick={actions.duplicate}><Copy size={16}/> Duplicar seleção</button>
      <button className="quiet" type="button" disabled={layer.locked} onClick={actions.delete}><Trash2 size={16}/> Remover seleção</button>
    </div>}
  </div>
}
