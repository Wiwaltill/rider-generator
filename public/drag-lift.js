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
  lift.classList.remove('w-100')
  lift.style.width=rect.width+'px'
  lift.style.transformOrigin=offsetX+'px '+offsetY+'px'
  function move(e){
    lift.style.transform='translate3d('+(e.clientX-offsetX)+'px,'+(e.clientY-offsetY)+'px,0) scale(var(--lift-scale))'
  }
  move(event)
  document.body.append(lift)
  item.classList.add('sorting')
  return {move,end(){
    item.classList.remove('sorting')
    lift.remove()
  }}
}

// Both the library and rider sort against the unmodified layout. Only commit
// after a valid drop. A clickable source keeps its click until it moves.
let sortActive=false
function startDragSort(event,{item,board,groupSelector,rowSelector,category=false,container=group=>group,allowed=()=>true,drop,clickable=false}){
  if(sortActive || event.button!==0 || !event.isPrimary)return
  event.preventDefault()
  sortActive=true
  const capture=event.currentTarget
  const listeners=new AbortController()
  const options={capture:true,signal:listeners.signal}
  let x=event.clientX,y=event.clientY,marker,target,frame,lift
  function begin(){
    capture.setPointerCapture(event.pointerId)
    lift=startDragLift(item,event)
  }
  function clear(){
    marker?.classList.remove('insert-before','insert-after','empty-target')
    marker=target=null
  }
  function position(){
    clear()
    const group=document.elementFromPoint(x,y)?.closest(groupSelector)
    if(!group || !board.contains(group) || !allowed(group))return
    if(category){
      if(group===item)return
      const after=!!(item.compareDocumentPosition(group)&Node.DOCUMENT_POSITION_FOLLOWING)
      marker=group
      target={list:board,before:after?group.nextElementSibling:group}
      marker.classList.add(after?'insert-after':'insert-before')
      return
    }
    const list=container(group)
    if(!list)return
    const others=[...list.children].filter(row=>row!==item && row.matches(rowSelector))
    const before=others.find(row=>{
      const rect=row.getBoundingClientRect()
      return y<(rect.top+rect.bottom)/2
    })||null
    if(item.parentElement===list && item.nextElementSibling===before)return
    target={list,before}
    marker=before||others.at(-1)||list
    marker.classList.add(before?'insert-before':others.length?'insert-after':'empty-target')
  }
  function scroll(){
    if(!board.isConnected || !item.isConnected)return end()
    const speed=y<85?-10:y>innerHeight-60?10:0
    if(!speed)return
    const previous=scrollY
    window.scrollBy({top:speed,behavior:'instant'})
    if(previous===scrollY)return
    position()
    frame=requestAnimationFrame(scroll)
  }
  function end(e){
    if(e && e.pointerId!==event.pointerId)return
    if(e?.type==='lostpointercapture' && e.target!==capture && capture.isConnected)return
    listeners.abort()
    cancelAnimationFrame(frame)
    sortActive=false
    const result=target
    clear()
    lift?.end()
    if(capture.hasPointerCapture(event.pointerId))capture.releasePointerCapture(event.pointerId)
    if(e?.type==='pointerup' && result?.list.isConnected && item.isConnected)drop(result.list,result.before)
  }
  document.addEventListener('pointermove',e=>{
    if(e.pointerId!==event.pointerId)return
    x=e.clientX
    y=e.clientY
    if(!lift){
      if(Math.hypot(x-event.clientX,y-event.clientY)<5)return
      begin()
    }
    lift.move(e)
    position()
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(scroll)
  },options)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,end,options)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();end()}
  },options)
  window.addEventListener('blur',()=>end(),options)
  if(!clickable)begin()
}
