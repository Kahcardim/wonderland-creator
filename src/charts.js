const chartColors = ['#ee9bd0', '#a3bdff', '#e6cb8f', '#b6cfac', '#c8acfa', '#faac8c']

export function drawChart(ctx, layer) {
  const values = layer.values
  const { w,h } = layer
  const total = values.reduce((sum,v)=>sum+v,0)
  const max = Math.max(...values,1)
  if (layer.chartKind === 'donut') {
    let start = -Math.PI / 2
    const size = Math.min(w,h)
    ctx.lineWidth = Math.max(1,size*.20)
    for (let i=0;i<values.length && total>0;i++) {
      if (!values[i]) continue
      const end = start + Math.PI * 2 * values[i] / total
      ctx.strokeStyle = chartColors[i % chartColors.length]
      ctx.beginPath()
      ctx.arc(w/2,h/2,size*.36,start,end)
      ctx.stroke()
      start = end
    }
    return
  }
  const step = w / (values.length + 1)
  ctx.strokeStyle = layer.color
  ctx.lineWidth = Math.max(1,h*.012)
  ctx.beginPath()
  ctx.moveTo(step*.4,h*.91)
  ctx.lineTo(w-step*.4,h*.91)
  ctx.stroke()
  const y = value => h*.88-h*.74*value/max
  if (layer.chartKind === 'line') {
    ctx.beginPath()
    ctx.lineWidth = Math.max(1,h*.03)
    values.forEach((value,index)=>ctx[index ? 'lineTo' : 'moveTo'](step*(index+1),y(value)))
    ctx.stroke()
  }
  values.forEach((value,index)=>{
    ctx.fillStyle = chartColors[index % chartColors.length]
    const x = step*(index+1)
    if (layer.chartKind === 'line') {
      ctx.beginPath()
      ctx.arc(x,y(value),h*.034,0,Math.PI*2)
      ctx.fill()
    } else ctx.fillRect(x-step*.27,y(value),step*.54,h*.88-y(value))
  })
}
