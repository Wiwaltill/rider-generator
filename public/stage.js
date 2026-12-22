'use strict'
// Coordinates use the same 1000 × 540 drawing surface on screen and in the PDF.
const instruments={
  drums:['Schlagzeug','<circle cx="0" cy="8" r="20"/><circle cx="-13" cy="-13" r="11"/><circle cx="13" cy="-13" r="11"/><circle cx="-35" cy="6" r="12"/><circle cx="35" cy="6" r="12"/><g fill="#f3c35b"><circle cx="-37" cy="-18" r="12"/><circle cx="37" cy="-18" r="12"/></g><path d="M-41 -18h8m66 0h8M-8 9h16"/>'],
  guitar:['Gitarre','<g transform="rotate(35)"><path d="M-5-5Q-17-12-15 2Q-13 9-20 15C-28 37 28 37 20 15Q13 9 15 2Q17-12 5-5Z" fill="#ffcc78"/><path d="M-3 9V-25L-5-32H5L3-25V9ZM-8 20H8"/><circle cy="10" r="5" fill="#20354b"/></g>'],
  bass:['Bass','<g transform="rotate(32)"><path fill="#8fc6ef" d="M-4-7Q-19-14-14 3C-10 12-29 12-18 29Q0 39 15 25C23 14 9 12 14-1Q6 6 4-4Z"/><path d="M-3 12V-28L-5-35H5L3-28V12ZM-9 22H8M-8 14H8"/></g>'],
  keys:['Keyboard','<rect x="-47" y="-19" width="94" height="38" rx="4"/><path d="M-36 19V-18M-26 19V-18M-16 19V-18M-6 19V-18M4 19V-18M14 19V-18M24 19V-18M34 19V-18"/><path stroke-width="6" d="M-36-17V1M-26-17V1M-6-17V1M4-17V1M14-17V1M34-17V1"/>'],
  mic:['Gesang','<path d="M0-12V21L-18 31M0 21L18 31M0 21V32M-17-2L14-24"/><g transform="rotate(-35 14 -24)"><rect x="-9" y="-29" width="30" height="10" rx="4"/><circle cx="24" cy="-24" r="10" fill="#8fc6ef"/></g>'],
  brass:['Bläser','<path fill="#f3c35b" d="M-37-4H11L36-18V18L11 4H-37ZM-37-9V9"/><path d="M-19 4V12Q-19 21 5 15V4M-16-13V4M-6-13V4M4-13V4"/>'],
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
function stageSymbol(item,i,labelColor='#132d46'){
  const short=!longLabel(item.label)
  const label=short?item.label:'#'+(i+1)+' '+instruments[item.type][0]
  return `<g stroke="#20354b" fill="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${instruments[item.type][1]}</g>
    <text y="58" text-anchor="middle" fill="${labelColor}" font-family="Arial,sans-serif" font-weight="bold" font-size="${label.length>13?16:19}">${escapeText(label)}</text>`
}
function stageSvg(items,editable=false,style=null){
  const background=style?.paper??'#f7fafc'
  const grid=editable || style?.header==='classic'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="540" viewBox="0 0 1000 540" class="plot" aria-label="Bühnenplan aus Sicht des Publikums">
    <defs><pattern id="${editable?'gridEdit':'gridPrint'}" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" stroke="#dbe4ed" stroke-width="1.5" fill="none"/></pattern></defs>
    <rect x="2" y="2" width="996" height="536" rx="9" fill="${background}" stroke="${grid?'#96adbf':background}" stroke-width="3"/>
    <rect width="1000" height="540" opacity="${grid?1:0}" fill="url(#${editable?'gridEdit':'gridPrint'})"/>
    ${items.map((item,i)=>`<g transform="translate(${item.x} ${item.y})" ${editable?`data-item="${i}" tabindex="0" role="button" aria-label="${escapeText(item.label)}"`:''}>
      ${editable?'<rect class="handle" x="-80" y="-47" width="160" height="116" rx="10" fill="transparent"/>':''}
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
  return `<p class="small text-body-secondary">Instrument antippen oder auf die Bühne ziehen. Anschließend frei verschieben. Mit den Pfeiltasten kannst du die Position fein einstellen. Backspace oder Entf löscht die markierte Position nach Bestätigung.</p>
    <div class="instrument-bar mb-3">${tools}</div>
    <div id="board">${stageSvg(items,true)}</div><div class="audience mb-3">PUBLIKUM</div>
    <div class="row g-2 align-items-end">
      <label class="col-sm-4">Position<select class="form-select" id="position">${items.map((item,i)=>`<option value="${i}">${i+1}. ${escapeText(item.label)}</option>`).join('')}</select></label>
      <label class="col">Beschriftung<input class="form-control" id="instrumentLabel" maxlength="160" placeholder="z. B. Bass · M2"></label>
      <div class="col-auto"><button class="btn btn-outline-danger" id="removeItem" aria-label="Position entfernen"><i class="bi bi-trash"></i></button></div>
    </div>`
}
function setupStage(items){
  const board=$('#board svg'), selector=$('#position'), field=$('#instrumentLabel')
  const nodes=[...board.querySelectorAll('[data-item]')]
  function choose(i){
    selected=i
    nodes.forEach((node,j)=>node.classList.toggle('chosen',j===i))
    selector.value=i
    field.value=items[i]?.label??''
    field.disabled=selector.disabled=$('#removeItem').disabled=!items[i]
  }
  choose(items[selected]?selected:items.length-1)
  selector.onchange=()=>{
    choose(Number(selector.value))
    board.append(nodes[selected])
  }
  field.oninput=()=>{
    items[selected].label=field.value
    const node=nodes[selected]
    node.setAttribute('aria-label',field.value)
    node.querySelector('text').remove()
    node.querySelector('g').remove()
    node.insertAdjacentHTML('beforeend',stageSymbol(items[selected],selected))
    selector.options[selected].textContent=(selected+1)+'. '+field.value
    preview();save()
  }
  const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse())
  function bounded(x,y){
    return {x:Math.round(Math.max(95,Math.min(905,x))),y:Math.round(Math.max(50,Math.min(469,y)))}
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
    Object.assign(item,bounded(x,y))
    nodes[i].setAttribute('transform',`translate(${item.x} ${item.y})`)
    const output=$('article svg.plot')
    if(output)output.querySelectorAll(':scope > g')[i].setAttribute('transform',nodes[i].getAttribute('transform'))
    save()
  }
  let drag
  board.onpointerdown=e=>{
    const node=e.target.closest('[data-item]')
    if(!node || e.button!==0 || drag)return
    e.preventDefault()
    const i=Number(node.dataset.item),p=point(e)
    choose(i)
    node.focus({preventScroll:true})
    board.setPointerCapture(e.pointerId)
    drag={i,pointer:e.pointerId,x:p.x-items[i].x,y:p.y-items[i].y}
  }
  board.onpointermove=e=>{
    if(drag?.pointer!==e.pointerId)return
    const p=point(e)
    move(drag.i,p.x-drag.x,p.y-drag.y)
  }
  board.onlostpointercapture=()=>{drag=null}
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
    if(!direction)return
    e.preventDefault()
    const i=Number(e.target.closest('[data-item]').dataset.item)
    choose(i)
    const step=e.shiftKey?20:4
    move(i,items[i].x+step*direction[0],items[i].y+step*direction[1])
  }
}
