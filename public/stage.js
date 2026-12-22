'use strict'
// Coordinates use the same 1000 × 540 drawing surface on screen and in the PDF.
const instruments={
  drums:['Schlagzeug','<circle cx="0" cy="8" r="20"/><circle cx="-13" cy="-13" r="11"/><circle cx="13" cy="-13" r="11"/><circle cx="-35" cy="6" r="12"/><circle cx="35" cy="6" r="12"/><g fill="#f3c35b"><circle cx="-37" cy="-18" r="12"/><circle cx="37" cy="-18" r="12"/></g><path d="M-41 -18h8m66 0h8M-8 9h16"/>'],
  guitar:['Gitarre','<g transform="rotate(35)"><path d="M-5-5Q-17-12-15 2Q-13 9-20 15C-28 37 28 37 20 15Q13 9 15 2Q17-12 5-5Z" fill="#ffcc78"/><path d="M-3 9V-25L-5-32H5L3-25V9ZM-8 20H8"/><circle cy="10" r="5" fill="#20354b"/></g>'],
  bass:['Bass','<g transform="rotate(32)"><path fill="#8fc6ef" d="M-4-7Q-19-14-14 3C-10 12-29 12-18 29Q0 39 15 25C23 14 9 12 14-1Q6 6 4-4Z"/><path d="M-3 12V-28L-5-35H5L3-28V12ZM-9 22H8M-8 14H8"/></g>'],
  keys:['Keyboard','<rect x="-47" y="-19" width="94" height="38" rx="4"/><path d="M-36 19V-18M-26 19V-18M-16 19V-18M-6 19V-18M4 19V-18M14 19V-18M24 19V-18M34 19V-18"/><path stroke-width="6" d="M-36-17V1M-26-17V1M-6-17V1M4-17V1M14-17V1M34-17V1"/>'],
  mic:['Gesang','<path d="M0-12V21L-18 31M0 21L18 31M0 21V32M-17-2L14-24"/><g transform="rotate(-35 14 -24)"><rect x="-9" y="-29" width="30" height="10" rx="4"/><circle cx="24" cy="-24" r="10" fill="#8fc6ef"/></g>'],
  brass:['Bläser','<path fill="#f3c35b" d="M-37-4H11L36-18V18L11 4H-37ZM-37-9V9"/><path d="M-19 4V12Q-19 21 5 15V4M-16-13V4M-6-13V4M4-13V4"/>'],
  sax:['Saxophon','<path fill="#f3c35b" d="M-25-24L-16-30Q-6-35-3-21L4 13Q7 23 14 12L17 2L9-8L33-2L25 6L23 18C18 40-12 37-13 15L-11-20Q-11-26-16-23L-22-19Z"/><path d="M-30-18L-21-24M9-8L33-2M-9-11H-3M-10-2H-2M-10 7H0M-8 16H0"/>'],
  trombone:['Posaune','<g transform="rotate(-16)"><path fill="none" stroke-width="5" d="M-26-4H-35A7 7 0 0 1-35-18H0M-29 5H34A7 7 0 0 1 34 19H-25V-4"/><path fill="#f3c35b" d="M-26-8H6L24-22V14L6 0H-26Z"/><path d="M-34 0V10M-34 5H-28M-14 5V19M14 5V19"/></g>'],
  trumpet:['Trompete','<path fill="#f3c35b" d="M-41-9V1M-41-4H-22V-9H8L35-23V12L8-2H-22V-4Z"/><path fill="none" d="M-16-2H-23A10 10 0 0 0-23 18H6A10 10 0 0 0 6-2M-14-17V19M-5-17V19M4-17V19M-17-17H-11M-8-17H-2M1-17H7"/>'],
  tuba:['Tuba','<path fill="#f3c35b" d="M-35-30H1Q-13-16-11 0V11C-11 22 17 22 17 10V-13H29V10C29 41-24 41-24 10V0Q-22-15-35-30Z"/><path d="M-35-30H1M23-13V-22H13M13-26V-18M-10 0H15V10H-10ZM-6-7V11M2-7V11M10-7V11"/>'],
  clarinet:['Klarinette','<g transform="rotate(35)"><path fill="#526c85" d="M-2-34H2L5-23L6 16L13 30H-13L-6 16L-5-23Z"/><path d="M-5-20H5M-6 15H6M-12 28H12"/><path stroke="white" d="M-1-12H1M-1-4H1M-1 4H1M-1 11H1"/></g>'],
  rack:['Rack','<rect x="-32" y="-28" width="64" height="56" rx="4" fill="#dce8f4"/><path d="M-25-28V28M25-28V28M-25-10H25M-25 8H25M-18-19H-4M-18-1H-4M-18 17H-4M-24 32H-17M17 32H24"/><path stroke="#168364" stroke-width="5" d="M13-19H17M13-1H17M13 17H17"/>'],
  amp:['Amp','<rect x="-28" y="-27" width="56" height="54" rx="4" fill="#dce8f4"/><path d="M-28-15H28M-19-21H-17M-9-21H-7M1-21H3"/><circle cy="6" r="15"/><circle cy="6" r="6"/>'],
  wedge:['Monitor','<path d="M-31-16H31L38 15H-38Z" fill="#c6d9e8"/><path d="M-38 15L-34 21H34L38 15M-21-7H21M-24 0H24M-26 7H26"/>'],
  power:['Strom','<circle r="26" fill="#fff1c8"/><path d="M4-19L-12 3H-2L-5 18L12-4H2Z" fill="#f3c35b"/>'],
  dj:['DJ-Pult','<rect x="-47" y="-22" width="94" height="44" rx="3"/><circle cx="-25" r="15"/><circle cx="25" r="15"/><path d="M-4-14V14M4-14V14M-8-4H0M0 6H8"/>'],
  custom:['Eigene Position','<rect x="-34" y="-22" width="68" height="44" rx="6" fill="#dce8f4"/><path d="M-16-9H16M-16 0H16M-16 9H4"/>']
}
function stageItems(project){
  if(typeof project[1][0]==='string'){
    project[1]=project[1].flatMap((label,i)=>{
      if(!label.trim())return []
      const type=Object.keys(instruments).find(k=>label.toLowerCase().includes(instruments[k][0].toLowerCase()))
        || (/drum/i.test(label)?'drums':/vocal|mic/i.test(label)?'mic':/keys|piano/i.test(label)?'keys':'custom')
      return [{type,label,x:[170,500,830][i%3],y:[78,250,422][Math.floor(i/3)]}]
    })
  }
  return project[1]
}
const longLabel=label=>label.length>18 || label.includes('\n') || /[MWÄÖÜ]{10}/.test(label)
const stageLegend=items=>items.flatMap(({label},i)=>longLabel(label)?[{number:i+1,label}]:[])
const symbolSize=item=>(item?.sizePercent??100)/100
const frameX=60,frameY=45
function resizeFrame(item){
  const x=frameX*symbolSize(item),y=frameY*symbolSize(item)
  const corners=[[-1,-1],[1,-1],[-1,1],[1,1]]
  return `<rect class="handle" x="${-x}" y="${-y}" width="${2*x}" height="${2*y}" rx="7" fill="transparent"/>`+
    corners.map(([dx,dy])=>`<circle data-resize="${dx},${dy}" class="${dx===dy?'nwse':'nesw'}" cx="${dx*x}" cy="${dy*y}" r="8"/>`).join('')
}
function symbolTransform(item){
  const angle=item.angle??0
  // Leave room for the horizontal label when wide symbols stand upright.
  const wide=['drums','keys','dj','trombone','trumpet','rack'].includes(item.type)
  const scale=wide?1-.22*Math.abs(Math.sin(angle*Math.PI/180)):1
  return `rotate(${angle}) scale(${scale*symbolSize(item)})`
}
function stageSymbol(item,i,labelColor='#132d46'){
  const short=!longLabel(item.label)
  const label=short?item.label:'#'+(i+1)+' '+instruments[item.type][0]
  return `<g transform="${symbolTransform(item)}" stroke="#20354b" fill="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${instruments[item.type][1]}</g>
    <text y="${frameY*symbolSize(item)+20}" text-anchor="middle" fill="${labelColor}" font-family="Arial,sans-serif" font-weight="bold" font-size="${label.length>13?16:19}">${escapeText(label)}</text>`
}
function stageSvg(items,editable=false,style=null){
  const background=style?.paper??'#f7fafc'
  const grid=editable || style?.header==='classic'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="540" viewBox="0 0 1000 540" class="plot" aria-label="Bühnenplan aus Sicht des Publikums">
    <defs><pattern id="${editable?'gridEdit':'gridPrint'}" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" stroke="#dbe4ed" stroke-width="1.5" fill="none"/></pattern></defs>
    <rect x="2" y="2" width="996" height="536" rx="9" fill="${background}" stroke="${grid?'#96adbf':background}" stroke-width="3"/>
    <rect width="1000" height="540" opacity="${grid?1:0}" fill="url(#${editable?'gridEdit':'gridPrint'})"/>
    ${items.map((item,i)=>`<g transform="translate(${item.x} ${item.y})" ${editable?`data-item="${i}" tabindex="0" role="button" aria-label="${escapeText(item.label)}"`:''}>
      ${editable?resizeFrame(item):''}
      ${stageSymbol(item,i,legibleText(background))}</g>`).join('')}
  </svg>`
}
function stagePreview(items,style){
  return stageSvg(items,false,style)+'<div class="audience">PUBLIKUM</div>'+stageLegend(items).map(({number,label})=>'<p><b>#'+number+'</b> '+escapeText(label)+'</p>').join('')
}
let selected=-1
function stageEditor(items){
  const tools=Object.entries(instruments).map(([type,[name,shape]])=>
    `<button class="stage-tool" draggable="true" data-instrument="${type}"><svg viewBox="-55 -40 110 80" aria-hidden="true" fill="white" stroke="#20354b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>${name}</button>`).join('')
  return `<p class="small text-body-secondary">Instrument antippen oder auf die Bühne ziehen. Zum Verschieben das Symbol ziehen, zum Vergrößern oder Verkleinern einen Eckpunkt ziehen. Zum Drehen den runden Pfeil um das Symbol ziehen. Umschalt rastet in 15°-Schritten ein. Mit den Pfeiltasten kannst du die Position fein einstellen. Backspace oder Entf löscht die markierte Position nach Bestätigung.</p>
    <div class="instrument-bar mb-3">${tools}</div>
    <div id="board">${stageSvg(items,true)}</div><div class="audience mb-3">PUBLIKUM</div>
    <div class="row g-2 align-items-end">
      <label class="col-sm-4">Position<select class="form-select" id="position">${items.map((item,i)=>`<option value="${i}">${i+1}. ${escapeText(item.label)}</option>`).join('')}</select></label>
      <label class="col">Beschriftung<input class="form-control" id="instrumentLabel" maxlength="160" placeholder="z. B. Bass · M2"></label>
      <div class="col-auto"><button class="btn btn-outline-danger" id="removeItem" aria-label="Position entfernen"><i class="bi bi-trash"></i></button></div>
    </div>
    <fieldset id="sizing" class="d-flex align-items-center gap-2 mt-3">
      <label class="text-nowrap" for="sizePercent">Größe <output id="sizeLabel"></output></label>
      <input id="sizePercent" type="range" min="50" max="250" class="form-range">
      <button id="resetSize" class="btn btn-outline-secondary text-nowrap" aria-label="Größe zurücksetzen">100 %</button>
    </fieldset>
    <fieldset id="rotation" class="d-flex align-items-center gap-2 mt-3">
      <label for="angle" class="text-nowrap">Drehung <output id="degrees"></output></label>
      <button class="btn btn-outline-secondary" data-rotate="-15" aria-label="15 Grad nach links"><i class="bi bi-arrow-counterclockwise"></i></button>
      <input id="angle" type="range" min="0" max="359" step="1" class="form-range flex-fill">
      <button class="btn btn-outline-secondary" data-rotate="15" aria-label="15 Grad nach rechts"><i class="bi bi-arrow-clockwise"></i></button>
      <button class="btn btn-outline-secondary" data-rotate="0" aria-label="Drehung zurücksetzen">0°</button>
    </fieldset>`
}
function setupStage(items){
  const board=$('#board svg'), selector=$('#position'), field=$('#instrumentLabel')
  const nodes=[...board.querySelectorAll('[data-item]')]
  const angle=$('#angle'),size=$('#sizePercent')
  // Keep the grip above overlapping items and outside the printable stage.
  board.insertAdjacentHTML('beforeend',`<g class="turn-tool">
    <line stroke-width="3" pointer-events="none"/>
    <g data-turn><title>Drehen · Umschalt für 15°-Schritte</title>
      <circle r="16" stroke="white" stroke-width="2"/>
      <path d="M7 -2A7.5 7.5 0 1 0 7 3M7 -8V-2H1" stroke-width="2.5" stroke="white" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </g></g>`)
  const turn=board.querySelector('.turn-tool')
  function placeTurnGrip(pointer){
    const item=items[selected]
    turn.style.display=item?'':'none'
    if(!item)return
    const top=frameY*symbolSize(item)
    const side=frameX*symbolSize(item)
    let x=0,y=-top-38
    // At the upper edge use whichever side has more room.
    if(item.y+y<18){
      x=(item.x<500?1:-1)*(side+38)
      y=0
    }
    if(pointer){x=pointer.x-item.x;y=pointer.y-item.y}
    const edge=Math.max(1,Math.abs(x)/side,Math.abs(y)/top)
    turn.setAttribute('transform',`translate(${item.x} ${item.y})`)
    const line=turn.querySelector('line')
    line.setAttribute('x1',x/edge)
    line.setAttribute('y1',y/edge)
    line.setAttribute('x2',x)
    line.setAttribute('y2',y)
    turn.querySelector('[data-turn]').setAttribute('transform',`translate(${x} ${y})`)
  }
  function displaySize(percent){
    size.value=percent
    $('#sizeLabel').value=percent+' %'
    size.setAttribute('aria-valuetext',percent+' Prozent')
  }
  function resize(value,origin=items[selected]){
    const item=items[selected]
    item.sizePercent=Math.max(50,Math.min(250,Math.round(value)))
    displaySize(item.sizePercent)
    const node=nodes[selected]
    const symbol=stageSymbol(item,selected,legibleText(active()[5].paper))
    node.innerHTML=resizeFrame(item)+symbol
    move(selected,origin.x,origin.y)
    const output=$('article svg.plot')
    if(output)output.querySelectorAll(':scope > g')[selected].innerHTML=symbol
  }
  size.oninput=()=>resize(Number(size.value))
  $('#resetSize').onclick=()=>resize(100)
  function displayAngle(value){
    angle.value=value
    $('#degrees').value=value+'°'
    angle.setAttribute('aria-valuetext',value+' Grad')
  }
  function rotate(value){
    const item=items[selected]
    item.angle=(Math.round(value)%360+360)%360
    displayAngle(item.angle)
    const transform=symbolTransform(item)
    nodes[selected].querySelector('g').setAttribute('transform',transform)
    const output=$('article svg.plot')
    if(output)output.querySelectorAll(':scope > g')[selected].querySelector('g').setAttribute('transform',transform)
    save()
  }
  angle.oninput=()=>rotate(Number(angle.value))
  for(const button of document.querySelectorAll('[data-rotate]')){
    const delta=Number(button.dataset.rotate)
    button.onclick=()=>rotate(delta?(items[selected].angle??0)+delta:0)
  }
  function choose(i){
    selected=i
    placeTurnGrip()
    $('#sizing').disabled=$('#rotation').disabled=!items[i]
    displaySize(items[i]?.sizePercent??100)
    displayAngle(items[i]?.angle??0)
    nodes.forEach((node,j)=>node.classList.toggle('chosen',j===i))
    selector.value=i
    field.value=items[i]?.label??''
    field.disabled=selector.disabled=$('#removeItem').disabled=!items[i]
  }
  choose(items[selected]?selected:items.length-1)
  selector.onchange=()=>{
    choose(Number(selector.value))
    board.insertBefore(nodes[selected],turn)
  }
  field.oninput=()=>{
    items[selected].label=field.value
    const node=nodes[selected]
    node.setAttribute('aria-label',field.value)
    node.querySelector('text').remove()
    node.querySelector('g').remove()
    node.insertAdjacentHTML('beforeend',stageSymbol(items[selected],selected,legibleText(active()[5].paper)))
    selector.options[selected].textContent=(selected+1)+'. '+field.value
    preview();save()
  }
  const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse())
  function bounded(x,y,scale=1){
    const side=Math.max(95,Math.ceil(frameX*scale)+10)
    const top=Math.max(50,Math.ceil(frameY*scale)+10)
    const bottom=Math.max(71,Math.ceil(frameY*scale)+29)
    return {x:Math.round(Math.max(side,Math.min(1000-side,x))),y:Math.round(Math.max(top,Math.min(540-bottom,y)))}
  }
  function insert(type,position){
    const slots=[250,100,400].flatMap(y=>[500,300,700,110,890].map(x=>({x,y})))
    const spot=position??slots.find(pos=>items.every(a=>Math.abs(a.x-pos.x)>155 || Math.abs(a.y-pos.y)>115))??{x:500,y:250}
    selected=items.push({type,label:instruments[type][0],...spot})-1
    refresh()
    $('#board [data-item="'+selected+'"]').focus({preventScroll:true})
  }
  const transferKey='application/x-rider-instrument'
  for(const tool of document.querySelectorAll('[data-instrument]')){
    tool.onclick=()=>insert(tool.dataset.instrument)
    tool.ondragstart=e=>{
      e.dataTransfer.effectAllowed='copy'
      e.dataTransfer.setData(transferKey,tool.dataset.instrument)
    }
  }
  board.ondragover=e=>{
    if(e.dataTransfer.types.includes(transferKey))e.preventDefault()
  }
  board.ondrop=e=>{
    e.preventDefault()
    const type=e.dataTransfer.getData(transferKey)
    if(!Object.hasOwn(instruments,type))return
    const pos=point(e)
    insert(type,bounded(pos.x,pos.y))
  }
  $('#removeItem').onclick=()=>confirmDelete(items[selected].label,()=>{
    items.splice(selected,1);selected=-1;refresh()
  })
  function move(i,x,y){
    const item=items[i]
    Object.assign(item,bounded(x,y,symbolSize(item)))
    placeTurnGrip()
    nodes[i].setAttribute('transform',`translate(${item.x} ${item.y})`)
    const output=$('article svg.plot')
    if(output)output.querySelectorAll(':scope > g')[i].setAttribute('transform',nodes[i].getAttribute('transform'))
    save()
  }
  let drag
  board.onpointerdown=e=>{
    const turning=e.target.closest('[data-turn]')
    const node=turning?nodes[selected]:e.target.closest('[data-item]')
    if(!node || e.button!==0 || drag)return
    e.preventDefault()
    const i=Number(node.dataset.item),p=point(e)
    choose(i)
    node.focus({preventScroll:true})
    board.setPointerCapture(e.pointerId)
    drag={i,pointer:e.pointerId,x:p.x-items[i].x,y:p.y-items[i].y}
    if(turning){
      drag.offset=(items[i].angle??0)-Math.atan2(drag.y,drag.x)*180/Math.PI
      board.classList.add('turning')
    }else if(e.target.hasAttribute('data-resize')){
      const [dx,dy]=e.target.dataset.resize.split(',').map(Number)
      drag.corner={dx,dy,start:p,origin:{...items[i]}}
    }
  }
  board.onpointermove=e=>{
    if(drag?.pointer!==e.pointerId)return
    const p=point(e)
    if(drag.offset!==undefined){
      const item=items[drag.i]
      const dx=p.x-item.x,dy=p.y-item.y
      if(Math.hypot(dx,dy)<8)return
      const value=drag.offset+Math.atan2(dy,dx)*180/Math.PI
      rotate(e.shiftKey?Math.round(value/15)*15:value)
      placeTurnGrip(p)
    }else if(drag.corner){
      const {dx,dy,start,origin}=drag.corner
      // Project onto the corner diagonal in stage coordinates, independent of zoom.
      const distance=(p.x-start.x)*dx*frameX+(p.y-start.y)*dy*frameY
      resize((origin.sizePercent??100)+100*distance/(frameX**2+frameY**2),origin)
    }else move(drag.i,p.x-drag.x,p.y-drag.y)
  }
  board.onlostpointercapture=e=>{
    if(drag?.pointer!==e.pointerId)return
    drag=null
    board.classList.remove('turning')
    placeTurnGrip()
  }
  board.onkeydown=e=>{
    if(e.key==='Backspace' || e.key==='Delete'){
      e.preventDefault()
      if(!e.repeat && !drag){
        choose(Number(e.target.closest('[data-item]').dataset.item))
        $('#removeItem').click()
      }
      return
    }
    const direction={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
    if(!direction || drag)return
    e.preventDefault()
    const i=Number(e.target.closest('[data-item]').dataset.item)
    choose(i)
    const step=e.shiftKey?20:4
    move(i,items[i].x+step*direction[0],items[i].y+step*direction[1])
  }
}
