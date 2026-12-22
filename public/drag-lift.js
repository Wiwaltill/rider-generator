'use strict'
// Keep the original in the layout for hit testing, sorting and auto-scroll.
function startDragLift(item,event){
  const rect=item.getBoundingClientRect()
  const offsetX=event.clientX-rect.left,offsetY=event.clientY-rect.top
  const lift=item.cloneNode(true)
  if(lift.querySelector('[data-template]'))lift.querySelector('[data-empty-group]')?.remove()
  for(const text of lift.querySelectorAll('.text-tile[open] [data-text]'))text.hidden=true
  // The visual copy must never participate in editor queries or form submissions.
  for(const node of [lift,...lift.querySelectorAll('*')]){
    node.removeAttribute('id')
    node.removeAttribute('name')
    for(const key of Object.keys(node.dataset))delete node.dataset[key]
  }
  lift.inert=true
  lift.setAttribute('aria-hidden','true')
  lift.classList.add('drag-lift')
  lift.style.width=rect.width+'px'
  lift.style.transformOrigin=offsetX+'px '+offsetY+'px'
  function move(e){
    lift.style.transform='translate3d('+(e.clientX-offsetX)+'px,'+(e.clientY-offsetY)+'px,0) scale(var(--lift-scale))'
  }
  move(event)
  document.body.append(lift)
  item.classList.add('sorting')
  const listeners=new AbortController()
  function end(){
    listeners.abort()
    item.classList.remove('sorting')
    lift.remove()
  }
  // Capture can be lost on the document if a re-render removes the handle.
  for(const type of ['pointermove','pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(type,e=>{
      if(e.pointerId!==event.pointerId)return
      if(type==='pointermove')move(e)
      else end()
    },{capture:true,signal:listeners.signal})
  }
}
