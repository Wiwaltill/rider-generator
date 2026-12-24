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
  riser:['Riser','<path fill="#bcd1e6" d="M-45 8H45V20H-45Z"/><path fill="#e1ecf6" d="M-45 8L-28-19H28L45 8Z"/><path d="M-39 20V29M39 20V29M0 20V29"/>'],
  custom:['Eigene Position','<rect x="-34" y="-22" width="68" height="44" rx="6" fill="#dce8f4"/><path d="M-16-9H16M-16 0H16M-16 9H4"/>']
}
function stageItems(project){
  if(typeof project[1][0]==='string'){
    project[1]=project[1].flatMap((label,i)=>{
      if(!label.trim())return []
      const type=Object.keys(instruments).find(k=>k!=='riser' && label.toLowerCase().includes(instruments[k][0].toLowerCase()))
        || (/drum/i.test(label)?'drums':/vocal|mic/i.test(label)?'mic':/keys|piano/i.test(label)?'keys':'custom')
      return [{type,label,x:[170,500,830][i%3],y:[78,250,422][Math.floor(i/3)]}]
    })
  }
  return project[1]
}
const longLabel=label=>label.length>18 || label.includes('\n') || /[MWÄÖÜ]{10}/.test(label)
function stageLegend(items){
  // Only labels abbreviated in the drawing need a legend entry.
  return items.flatMap(({label},i)=>longLabel(label)?[{number:i+1,label}]:[])
}
const symbolSize=item=>(item?.sizePercent??100)/100
const frameX=60,frameY=45
const metres=cm=>(cm/100).toLocaleString('de-DE',{maximumFractionDigits:2})
const stagePrintHeight=580
function audienceY(items,floor){
  let bottom=floor?floor.top+floor.height:538
  items.forEach((item,i)=>{
    const bounds=symbolBounds(item,floor)
    if(Math.abs(item.x-500)<bounds.x+155)bottom=Math.max(bottom,item.y+bounds.y)
    const caption=captionPlacement(item,i,floor)
    if(Math.abs(item.x+caption.x-500)<155+caption.width/2){
      bottom=Math.max(bottom,item.y+caption.y+(item.type==='riser'?19:0))
    }
  })
  return Math.min(563,bottom+24)
}
function audienceLabel(size,y,color){
  return `<text class="audience" x="500" y="${y}" text-anchor="middle" fill="${color}" font-family="Arial,sans-serif" font-weight="bold" font-size="19">Publikum${stageCaption(size)}</text>`
}
function stageCaption(size){
  return size?' · Bühne '+metres(size.widthCm)+' × '+metres(size.depthCm)+' m':''
}
// Fit a physical stage inside the shared drawing, reserving space for labels.
function stageFloor(size){
  if(!size)return null
  const unit=Math.min(960/size.widthCm,450/size.depthCm)
  const width=size.widthCm*unit,height=size.depthCm*unit
  return {unit,width,height,left:500-width/2,top:250-height/2}
}
function riserMeasures(item){
  return metres(item.widthCm)+' × '+metres(item.depthCm)+' m · Höhe '+item.heightCm+' cm'
}
function symbolBounds(item,floor){
  const size=symbolSize(item)
  if(item.type!=='riser')return {x:frameX*size,y:frameY*size}
  // Preserve the footprint ratio while leaving space for the caption at any angle.
  const scale=floor?floor.unit/2:Math.min(.42,82/Math.hypot(item.widthCm,item.depthCm))*size
  const w=item.widthCm*scale,h=item.depthCm*scale
  const angle=(item.angle??0)*Math.PI/180
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
  return {w,h,x:w*c+h*s,y:w*s+h*c}
}
function hitArea(item,floor){
  const {x,y}=symbolBounds(item,floor)
  return `<rect class="handle" x="-${x}" y="-${y}" width="${2*x}" height="${2*y}" rx="7" fill="transparent"/>`
}
function resizeFrame(x,y,angle=0){
  const swap=Math.abs(Math.sin(angle*Math.PI/180))>.7071
  const corners=[[-1,-1],[1,-1],[-1,1],[1,1]]
  return `<rect class="handle" x="${-x}" y="${-y}" width="${2*x}" height="${2*y}" rx="7" fill="transparent"/>`+
    corners.map(([dx,dy])=>`<circle data-resize="${dx},${dy}" class="${(dx===dy)!==swap?'nwse':'nesw'}" cx="${dx*x}" cy="${dy*y}" r="8"/>`).join('')
}
function symbolTransform(item){
  const angle=item.angle??0
  // Leave room for the horizontal label when wide symbols stand upright.
  const wide=['drums','keys','dj','trombone','trumpet','rack'].includes(item.type)
  const scale=wide?1-.22*Math.abs(Math.sin(angle*Math.PI/180)):1
  return `rotate(${angle}) scale(${scale*symbolSize(item)})`
}
const captionMetrics=document.createElement('canvas').getContext('2d')
function captionPlacement(item,i,floor){
  const riser=item.type==='riser'
  const label=longLabel(item.label)?'#'+(i+1)+' '+instruments[item.type][0]:item.label||(riser?'Riser':'')
  const fontSize=riser?17:label.length>13?16:19
  captionMetrics.font='bold '+fontSize+'px Arial,sans-serif'
  let width=captionMetrics.measureText(label).width
  const dimensions=riser?riserMeasures(item):''
  if(riser){
    captionMetrics.font='16px Arial,sans-serif'
    width=Math.max(width,captionMetrics.measureText(dimensions).width)
  }
  // Offsets are relative to the symbol centre, in the unrotated SVG viewBox.
  const margin=Math.ceil(width/2)+6
  const defaultY=riser?symbolBounds(item,floor).y+18:frameY*symbolSize(item)+20
  const x=Math.max(margin-item.x,Math.min(item.labelX??0,1000-margin-item.x))
  const y=Math.max(fontSize+2-item.y,Math.min(item.labelY??defaultY,(riser?514:533)-item.y))
  return {x,y,label,fontSize,dimensions,width}
}
function stageSymbol(item,i,labelColor='#132d46',floor){
  const {x,y,label,fontSize,dimensions}=captionPlacement(item,i,floor)
  if(item.type==='riser'){
    const {w,h}=symbolBounds(item,floor)
    return `<g transform="rotate(${item.angle??0})">
      <rect x="${-w}" y="${-h}" width="${2*w}" height="${2*h}" fill="#b9cddd" fill-opacity=".52" stroke="#486580" stroke-width="3"/>
      <path d="M${-w} ${-h}L${w} ${h}M${w} ${-h}L${-w} ${h}" stroke="#728da5" stroke-dasharray="6 5" fill="none"/>
      </g><g data-caption="" transform="translate(${x} ${y})" text-anchor="middle" fill="${labelColor}" font-family="Arial,sans-serif">
      <text font-size="${fontSize}" font-weight="bold">${escapeText(label)}</text>
      <text y="19" font-size="16">${dimensions}</text></g>`
  }
  return `<g transform="${symbolTransform(item)}" stroke="#20354b" fill="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${instruments[item.type][1]}</g>
    <text data-caption="" x="${x}" y="${y}" text-anchor="middle" fill="${labelColor}" font-family="Arial,sans-serif" font-weight="bold" font-size="${fontSize}">${escapeText(label)}</text>`
}
function stageSvg(items,editable=false,style=null,size){
  const floor=stageFloor(size)
  const area=floor?`x="${floor.left}" y="${floor.top}" width="${floor.width}" height="${floor.height}"`:'x="2" y="2" width="996" height="536" rx="9"'
  const step=floor?floor.unit*100:50
  const background=style?.paper??'#f7fafc'
  const layers=items.map((item,i)=>({item,i})).sort((a,b)=>Number(b.item.type==='riser')-Number(a.item.type==='riser'))
  const grid=!!floor || editable || style?.header==='classic'
  const height=editable?540:stagePrintHeight
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${height}" viewBox="0 0 1000 ${height}" class="plot" aria-label="Bühnenplan aus Sicht des Publikums">
    <defs><pattern id="${editable?'gridEdit':'gridPrint'}" x="${floor?.left??0}" y="${floor?.top??0}" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><path d="M${step} 0H0V${step}" stroke="#dbe4ed" stroke-width="1.5" fill="none"/></pattern></defs>
    <rect ${area} fill="${background}" stroke="${grid?'#96adbf':background}" stroke-width="3"/>
    <rect ${area} opacity="${grid?1:0}" fill="url(#${editable?'gridEdit':'gridPrint'})"/>
    ${layers.map(({item,i})=>`<g data-layer="${i}" transform="translate(${item.x} ${item.y})" ${editable?`data-item="${i}" tabindex="0" role="button" aria-label="${escapeText(item.label)}"`:''}>
      ${editable?hitArea(item,floor):''}
      ${stageSymbol(item,i,legibleText(background),floor)}</g>`).join('')}
    ${audienceLabel(size,audienceY(items,floor),editable?'currentColor':legibleText('#ffffff'))}
  </svg>`
}
function stagePreview(items,style,size){
  return stageSvg(items,false,style,size)+stageLegend(items).map(({number,label})=>'<p><b>#'+number+'</b> '+escapeText(label)+'</p>').join('')
}
let selected=-1
// The clipboard belongs to the authenticated session, including other open tabs.
let clipboardBusy=false
let stageKeys
// Keep history across editor renders without storing it in the rider or PDF.
const stageHistories=new WeakMap()
function stageLimits(group,floor){
  let minX=-Infinity,minY=-Infinity,maxX=Infinity,maxY=Infinity
  for(const item of group){
    const {x,y}=symbolBounds(item,floor)
    const riser=item.type==='riser'
    if(floor){
      const marginX=Math.min(floor.width/2,riser?x:Math.min(x,60))
      const marginY=Math.min(floor.height/2,riser?y:Math.min(y,45))
      const left=Math.ceil(floor.left+marginX-1e-8),top=Math.ceil(floor.top+marginY-1e-8)
      minX=Math.max(minX,left-item.x)
      maxX=Math.min(maxX,1000-left-item.x)
      minY=Math.max(minY,top-item.y)
      maxY=Math.min(maxY,500-top-item.y)
      if(riser)continue
    }
    const side=Math.max(riser?112:95,Math.ceil(x)+10)
    const height=Math.ceil(y)
    minX=Math.max(minX,side-item.x)
    maxX=Math.min(maxX,1000-side-item.x)
    minY=Math.max(minY,Math.max(50,height+10)-item.y)
    maxY=Math.min(maxY,540-Math.max(71,height+(riser?48:29))-item.y)
  }
  return {minX,maxX,minY,maxY}
}
function pasteOffset(group,items,floor){
  const {minX,maxX,minY,maxY}=stageLimits(group,floor)
  // Prefer a free space. On crowded stages keep the group intact and offset it.
  const occupied=new Set(items.map(item=>item.x+','+item.y))
  let fallback
  for(const step of [160,48,20]){
    for(let radius=step;radius<=900;radius+=step){
      for(const [x,y] of [[radius,0],[0,radius],[-radius,0],[0,-radius],[radius,radius],[-radius,radius],[radius,-radius],[-radius,-radius]]){
        if(x<minX || x>maxX || y<minY || y>maxY)continue
        if(group.some(item=>occupied.has((item.x+x)+','+(item.y+y))))continue
        if(step<160)return {x,y}
        fallback??={x,y}
        const clear=group.every(a=>items.every(b=>{
          const scale=symbolSize(a)+symbolSize(b)
          return Math.abs(a.x+x-b.x)>frameX*scale+8 || Math.abs(a.y+y-b.y)>frameY*scale+30
        }))
        if(clear)return {x,y}
      }
    }
  }
  return fallback??{x:0,y:0}
}
function stageEditor(items,size){
  const tools=Object.entries(instruments).map(([type,[name,shape]])=>
    `<button class="stage-tool" draggable="true" data-instrument="${type}"><svg viewBox="-55 -40 110 80" aria-hidden="true" fill="white" stroke="#20354b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>${name}</button>`).join('')
  return `<details class="bg-body-tertiary rounded p-3 mb-3" id="stagePanel">
    <summary class="fw-semibold">Meine Bühnenplanvorlagen</summary>
    <div class="d-flex flex-wrap gap-2 mt-3">
      <select class="form-select" aria-label="Bühnenplanvorlage" id="stageChoices" disabled></select>
      <button class="btn btn-primary" id="applyStage" disabled>Übernehmen</button>
      <button class="btn btn-outline-danger" id="removeStage" disabled>Löschen</button>
    </div>
    <label class="mt-3 w-100">Gesamten Bühnenplan als Vorlage speichern
      <input id="stageName" class="form-control mt-1" maxlength="80" placeholder="Band oder Vorlagenname"></label>
    <button class="btn btn-outline-primary mt-2" id="saveStage" disabled>Vorlage speichern</button>
    <div class="small mt-1" id="stageStatus" role="status"></div>
    ${items.length?'':'<div class="form-text">Zum Speichern zuerst ein Element auf die Bühne ziehen.</div>'}
    </details>
    <p class="small text-body-secondary">Für mehrere Elemente auf der freien Bühne einen Rahmen ziehen oder mit Umschalt-Klick auswählen. Am Symbol verschieben, an den Ecken skalieren und am runden Pfeil drehen. Umschalt rastet beim Drehen in 15°-Schritten ein. ⌘A wählt alle aus, ⌘D dupliziert die Auswahl. ⌘C kopiert, ⌘X schneidet aus, ⌘V fügt ein. Unter Windows und Linux Strg statt ⌘ verwenden.</p>
    <form id="stageSize" class="mb-3">
      <div class="row g-2 align-items-end">
        <label class="col-6 col-md">Bühnenbreite (m)<input id="stageWidth" class="form-control" type="number" min="0.01" max="1000" step="0.01" required placeholder="z. B. 10" value="${size?size.widthCm/100:''}"></label>
        <label class="col-6 col-md">Bühnentiefe (m)<input id="stageDepth" class="form-control" type="number" min="0.01" max="1000" step="0.01" required placeholder="z. B. 6" value="${size?size.depthCm/100:''}"></label>
        <div class="col-auto"><button type="submit" class="btn btn-outline-primary">Maße übernehmen</button></div>
      </div>
      ${size?'<div class="form-text">Raster 1 × 1 m · Riser maßstabsgetreu, Instrumente symbolisch. <button type="button" class="btn btn-link btn-sm p-0" id="clearStageSize">Maße entfernen</button></div><div class="text-danger small" id="stageOverflow" role="status"></div>':''}
    </form>
    <div class="instrument-bar mb-3">${tools}</div>
    <div id="board" class="mb-5">${stageSvg(items,true,null,size)}</div>
    <div class="row g-2 align-items-end">
      <label class="col-sm-4">Position<select class="form-select" id="position">${items.map((item,i)=>`<option value="${i}">${i+1}. ${escapeText(item.label)}</option>`).join('')}</select></label>
      <label class="col">Beschriftung<input class="form-control" id="instrumentLabel" maxlength="160" placeholder="z. B. Bass · M2"></label>
      <div class="col-auto"><button class="btn btn-outline-danger" id="removeItem" aria-label="Position entfernen"><i class="bi bi-trash"></i></button></div>
    </div>
    <div class="form-text">Ziehe den Text im Plan, um nur die Beschriftung zu verschieben.
      <button type="button" class="btn btn-link btn-sm p-0" id="resetCaption">Textposition zurücksetzen</button>
    </div>
    <fieldset id="riserDimensions" class="mt-3" hidden>
      <legend class="fs-6 fw-semibold">Riser-Maße</legend>
      <div class="row g-2">
        ${[['widthCm','Breite'],['depthCm','Tiefe'],['heightCm','Höhe']].map(([key,title])=>
          `<label class="col-sm-4">${title} (cm)<input type="number" class="form-control" data-dimension="${key}" min="1" max="9999" step="1" required></label>`).join('')}
      </div>
      <div class="form-text">${size?'Ziehe an einer Ecke, um Breite und Tiefe zu ändern. Die Höhe bleibt gleich.':'Die Eckgriffe ändern nur die Darstellung im Plan. Die Maße bleiben gleich.'}</div>
    </fieldset>
    <div class="d-flex flex-wrap align-items-center gap-2 mt-2">
      <output class="small text-body-secondary me-auto" id="selectionInfo"></output>
      <button class="btn btn-sm btn-outline-secondary" id="groupStage" title="Gruppieren (⌘G / Strg+G)">Gruppieren</button>
      <button class="btn btn-sm btn-outline-secondary" id="ungroupStage" title="Gruppierung aufheben (⌘⇧G / Strg+Umschalt+G)">Aufheben</button>
      <button class="btn btn-sm btn-outline-secondary" id="undoStage" title="Rückgängig (⌘Z / Strg+Z)" aria-label="Rückgängig"><i class="bi bi-arrow-counterclockwise"></i></button>
      <button class="btn btn-sm btn-outline-secondary" id="redoStage" title="Wiederherstellen (⌘⇧Z / Strg+Umschalt+Z)" aria-label="Wiederherstellen"><i class="bi bi-arrow-clockwise"></i></button>
      <button class="btn btn-sm btn-outline-secondary" id="selectAll">Alle auswählen</button>
    </div>`
}
function setupStage(items,pasted){
  const project=active(),floor=stageFloor(project[6])
  function setSize(size){
    if(size)project[6]=size
    else project.splice(6,1)
  }
  function changeSize(size){
    if(size && size.widthCm===project[6]?.widthCm && size.depthCm===project[6]?.depthCm)return
    remember()
    const next=stageFloor(size)
    for(const item of items){
      item.x=Math.round((next?.left??0)+(item.x-(floor?.left??0))*(next?.width??1000)/(floor?.width??1000))
      item.y=Math.round((next?.top??0)+(item.y-(floor?.top??0))*(next?.height??540)/(floor?.height??540))
      fitItem(item,next)
    }
    setSize(size)
    refresh([...selection])
  }
  $('#stageSize').onsubmit=e=>{
    e.preventDefault()
    changeSize({widthCm:Math.round($('#stageWidth').valueAsNumber*100),depthCm:Math.round($('#stageDepth').valueAsNumber*100)})
  }
  if(floor)$('#clearStageSize').onclick=()=>changeSize(null)
  const board=$('#board svg'), selector=$('#position'), field=$('#instrumentLabel')
  const nodes=items.map((_,i)=>board.querySelector('[data-item="'+i+'"]'))
  const dimensions=$('#riserDimensions')
  const selection=new Set()
  if(!stageHistories.has(items))stageHistories.set(items,{undo:[],redo:[]})
  const {undo,redo}=stageHistories.get(items)
  const captureStage=()=>({size:project[6],items:items.map(item=>({...item})),indices:[...selection]})
  function updateHistoryButtons(){
    $('#undoStage').disabled=!undo.length
    $('#redoStage').disabled=!redo.length
  }
  function remember(before=captureStage()){
    undo.push(before)
    if(undo.length>100)undo.shift()
    redo.length=0
    updateHistoryButtons()
  }
  function restore(from,to){
    if(drag || !from.length)return
    to.push(captureStage())
    const state=from.pop()
    setSize(state.size)
    items.splice(0,items.length,...state.items)
    refresh(state.indices)
  }
  const panel=$('#stagePanel')
  panel.ontoggle=()=>{
    if(!panel.open)return
    panel.ontoggle=null
    bindTemplates('stage',items,plan=>{
      remember()
      setSize(plan.size)
      items.splice(0,items.length,...(plan.items??plan))
      refresh([])
      PortalToast('Bühnenplan übernommen.')
    })
  }
  $('#undoStage').onclick=()=>restore(undo,redo)
  $('#redoStage').onclick=()=>restore(redo,undo)
  updateHistoryButtons()
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
  const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse())
  board.insertAdjacentHTML('beforeend',`<rect class="marquee" visibility="hidden"/>
    <g class="selection-frame"></g><g class="turn-tool">
    <line stroke-width="3" pointer-events="none"/>
    <g data-turn><title>Drehen · Umschalt für 15°-Schritte</title>
      <circle r="16" stroke="white" stroke-width="2"/>
      <path d="M7 -2A7.5 7.5 0 1 0 7 3M7 -8V-2H1" stroke-width="2.5" stroke="white" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </g></g>`)
  const turn=board.querySelector('.turn-tool'),frame=board.querySelector('.selection-frame')
  const marquee=board.querySelector('.marquee')
  let drag
  function bounds(){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    for(const i of selection){
      const item=items[i],extent=symbolBounds(item,floor)
      left=Math.min(left,item.x-extent.x)
      right=Math.max(right,item.x+extent.x)
      top=Math.min(top,item.y-extent.y)
      bottom=Math.max(bottom,item.y+extent.y)
    }
    return {x:(left+right)/2,y:(top+bottom)/2,w:(right-left)/2,h:(bottom-top)/2}
  }
  function drawSelection(pointer){
    frame.style.display=turn.style.display=selection.size?'':'none'
    const item=items[selected]
    $('#selectionInfo').textContent=selection.size>1?selection.size+($('#groupStage').disabled?' Elemente gruppiert':' Elemente ausgewählt'):
      item?(item.sizePercent??100)+' % · '+(item.angle??0)+'°':'Keine Auswahl'
    const measured=floor && [...selection].some(i=>items[i].type==='riser')
    if(floor){
      const overflow=items.some(item=>{
        if(item.type!=='riser')return false
        const {x,y}=symbolBounds(item,floor)
        return x*2>floor.width+.001 || y*2>floor.height+.001
      })
      $('#stageOverflow').textContent=overflow?'Ein Riser ist in dieser Ausrichtung größer als die Bühne. Bitte Maße oder Drehung prüfen.':''
    }
    if(measured && item)$('#selectionInfo').textContent=riserMeasures(item)+' · '+(item.angle??0)+'°'
    if(!selection.size)return
    const box=bounds()
    const center=`translate(${box.x} ${box.y})`
    const singleRiser=measured && item
    const angle=singleRiser?item.angle??0:0
    const {w,h}=singleRiser?symbolBounds(item,floor):box
    frame.setAttribute('transform',angle?center+' rotate('+angle+')':center)
    frame.innerHTML=resizeFrame(w,h,angle)
    if(measured && !item)frame.querySelectorAll('[data-resize]').forEach(handle=>handle.remove())
    let x=0,y=-box.h-38
    if(box.y+y<18){
      if(box.w+56>Math.max(box.x,1000-box.x) && box.y+box.h+64<=520)y=box.h+64
      else{
        x=(box.x<500?1:-1)*box.w
        x=clamp(x+Math.sign(x)*38,19-box.x,981-box.x)
        y=0
      }
    }
    if(pointer){x=pointer.x-box.x;y=pointer.y-box.y}
    const edge=Math.max(1,Math.abs(x)/box.w,Math.abs(y)/box.h)
    turn.setAttribute('transform',center)
    const line=turn.querySelector('line')
    line.setAttribute('x1',x/edge)
    line.setAttribute('y1',y/edge)
    line.setAttribute('x2',x)
    line.setAttribute('y2',y)
    turn.querySelector('[data-turn]').setAttribute('transform',`translate(${x} ${y})`)
  }
  function choose(indices){
    selection.clear()
    const groups=new Set()
    for(const i of indices){
      selection.add(i)
      if(items[i].groupId)groups.add(items[i].groupId)
    }
    if(groups.size)items.forEach((item,i)=>{
      if(groups.has(item.groupId))selection.add(i)
    })
    const units=new Set([...selection].map(i=>items[i].groupId??i))
    $('#groupStage').disabled=units.size<2
    $('#ungroupStage').disabled=!groups.size
    selected=selection.size===1?[...selection][0]:-1
    nodes.forEach((node,i)=>{
      node.classList.toggle('chosen',selection.has(i))
      node.setAttribute('aria-pressed',String(selection.has(i)))
    })
    selector.selectedIndex=selected
    selector.disabled=!items.length
    field.value=items[selected]?.label??''
    dimensions.hidden=items[selected]?.type!=='riser'
    if(!dimensions.hidden)for(const input of dimensions.elements)input.value=items[selected][input.dataset.dimension]
    field.disabled=selected<0
    field.placeholder=selection.size>1?'Mehrfachauswahl':'z. B. Bass · M2'
    $('#removeItem').disabled=!selection.size
    updateCaptionReset()
    drawSelection()
  }
  function updateCaptionReset(){
    $('#resetCaption').disabled=![...selection].some(i=>items[i].labelX!=null)
  }
  $('#resetCaption').onclick=()=>{
    if(drag || !selection.size)return
    remember()
    for(const i of selection){
      delete items[i].labelX
      delete items[i].labelY
      paint(i)
    }
    updateCaptionReset()
    save()
  }
  function focusSelection(){
    if(selection.size)nodes[selection.values().next().value].focus({preventScroll:true})
    else board.focus({preventScroll:true})
  }
  board.setAttribute('tabindex','-1')
  function toggle(i){
    const group=items[i].groupId
    choose(selection.has(i)?[...selection].filter(j=>j!==i && (!group || items[j].groupId!==group)):[...selection,i])
  }
  function changeGroup(remove){
    if(drag || $(remove?'#ungroupStage':'#groupStage').disabled)return
    remember()
    const id=remove?null:crypto.randomUUID()
    for(const i of selection){
      if(remove)delete items[i].groupId
      else items[i].groupId=id
    }
    choose([...selection])
    focusSelection()
    save()
  }
  choose(pasted??(items.length?[items[selected]?selected:items.length-1]:[]))
  if(pasted)focusSelection()
  $('#groupStage').onclick=()=>changeGroup(false)
  $('#ungroupStage').onclick=()=>changeGroup(true)
  function duplicate(source,keepPosition=false){
    const {x,y}=keepPosition?{x:0,y:0}:pasteOffset(source,items,floor)
    remember()
    const copies=new Map()
    const indices=source.map(item=>{
      const copy={...item,x:item.x+x,y:item.y+y}
      fitItem(copy,floor)
      if(item.groupId){
        if(!copies.has(item.groupId))copies.set(item.groupId,crypto.randomUUID())
        copy.groupId=copies.get(item.groupId)
      }
      return items.push(copy)-1
    })
    refresh(indices)
  }
  let pasteAfterCopy=false
  async function clipboard(key){
    if(clipboardBusy)return
    clipboardBusy=true
    const id=ids[current]
    const paste=key==='v'
    const source=paste?undefined:items.filter((_,i)=>selection.has(i))
    const body=JSON.stringify({id,operation:paste?'paste':'copy',items:source})
    const editor=$('#editor')
    if(key!=='c')editor.inert=true
    try{
      const response=await fetch('?action=stageClipboard',{
        method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':$('[name=csrf]').value},
        body,keepalive:new Blob([body]).size<60000
      })
      if(response.status===401)return riderLoginRequired()
      if(!response.ok)throw Error()
      if(paste){
        const data=await response.json()
        if(!board.isConnected)return
        if(!data)return PortalToast('Keine Bühnenelemente kopiert.','info')
        duplicate(data.items,data.source!==id && !items.length)
      }else{
        if(response.status!==204 || !board.isConnected)return
        const label=source.length===1?'Bühnenelement':source.length+' Bühnenelemente'
        if(key==='x'){
          removeSelection()
          // Start saving before the user switches to the destination rider.
          // An in-flight save already flushes pending edits on completion.
          if(!sending){
            clearTimeout(timer)
            if(!await flush())return
          }
        }
        PortalToast(label+(key==='x'?' ausgeschnitten.':' kopiert.'))
      }
    }catch{
      pasteAfterCopy=false
      PortalToast('Zwischenablage nicht verfügbar. Bitte erneut versuchen.','danger')
    }finally{
      clipboardBusy=false
      if(key!=='c')editor.inert=false
      if(paste || key==='x')$('#board .chosen')?.focus({preventScroll:true})
    }
    if(pasteAfterCopy && board.isConnected){
      pasteAfterCopy=false
      await clipboard('v')
    }
  }
  stageKeys=new AbortController()
  document.addEventListener('keydown',e=>{
    if(drag || e.defaultPrevented || e.isComposing || !(e.metaKey || e.ctrlKey) || e.altKey)return
    if(board.closest('[hidden],[inert]') || document.querySelector('dialog[open]'))return
    if(e.target.isContentEditable || e.target.closest('input,textarea,[role=textbox]'))return
    const key=e.key.toLowerCase()
    if(key==='g' && selection.size>1){
      e.preventDefault()
      if(!e.repeat)changeGroup(e.shiftKey)
      return
    }
    if(key==='z'){
      e.preventDefault()
      if(!e.repeat){
        if(e.shiftKey)restore(redo,undo)
        else restore(undo,redo)
      }
      return
    }
    if(e.shiftKey)return
    if(key==='a' || key==='d'){
      e.preventDefault()
      if(e.repeat)return
      if(key==='a')$('#selectAll').click()
      else if(selection.size)duplicate(items.filter((_,i)=>selection.has(i)))
      return
    }
    if(key==='v' || ((key==='c' || key==='x') && selection.size && window.getSelection().isCollapsed)){
      e.preventDefault()
      if(e.repeat)return
      if(clipboardBusy && key==='v')pasteAfterCopy=true
      else clipboard(key)
    }
  },{signal:stageKeys.signal})
  $('#selectAll').disabled=!items.length
  $('#selectAll').onclick=()=>{
    choose(items.map((_,i)=>i))
    nodes[0].focus({preventScroll:true})
  }
  selector.onchange=()=>{
    choose([Number(selector.value)])
    for(const i of selection)if(items[i].type!=='riser')board.insertBefore(nodes[i],marquee)
  }
  for(const input of dimensions.elements){
    const key=input.dataset.dimension
    let before
    input.oninput=()=>{
      if(!input.validity.valid)return
      before??=captureStage()
      const item=items[selected]
      item[key]=input.valueAsNumber
      fitItem(item,floor)
      paint(selected)
      if(floor)preview()
      drawSelection()
      save()
    }
    input.onblur=()=>{
      const item=items[selected]
      input.value=item[key]
      if(before && (stageChanged(before) || before.items[selected][key]!==item[key]))remember(before)
      before=null
    }
  }
  function fitItem(item,floor){
    const {minX,maxX,minY,maxY}=stageLimits([item],floor)
    item.x+=clamp(0,minX,maxX)
    item.y+=clamp(0,minY,maxY)
  }
  // Let the browser handle native text undo. Group a complete label edit.
  let labelStart
  field.oninput=()=>{
    labelStart??=captureStage()
    const changed=field.value!==labelStart.items[selected].label
    $('#undoStage').disabled=!changed && !undo.length
    $('#redoStage').disabled=changed || !redo.length
    items[selected].label=field.value
    nodes[selected].setAttribute('aria-label',field.value)
    selector.options[selected].textContent=(selected+1)+'. '+field.value
    paint(selected)
    preview()
    save()
  }
  field.onblur=()=>{
    if(!labelStart)return
    const index=labelStart.indices[0]
    if(labelStart.items[index].label!==items[index].label)remember(labelStart)
    labelStart=null
  }
  let audienceFrame
  function paint(i,output=$('article svg.plot [data-layer="'+i+'"]')){
    const item=items[i]
    const transform=`translate(${item.x} ${item.y})`
    const symbol=stageSymbol(item,i,legibleText(riderStyles.classic.paper),floor)
    nodes[i].setAttribute('transform',transform)
    nodes[i].innerHTML=hitArea(item,floor)+symbol
    if(!audienceFrame)audienceFrame=requestAnimationFrame(()=>{
      audienceFrame=null
      if(!board.isConnected)return
      const y=audienceY(items,floor)
      for(const caption of document.querySelectorAll('#board .audience,article .audience'))caption.setAttribute('y',y)
    })
    if(output){
      output.setAttribute('transform',transform)
      output.innerHTML=symbol
    }
  }
  function stageChanged(before){
    return before.indices.some(i=>{
      const a=before.items[i],b=items[i]
      return a.labelX!==b.labelX || a.labelY!==b.labelY || a.x!==b.x || a.y!==b.y || a.widthCm!==b.widthCm || a.depthCm!==b.depthCm || (a.angle??0)!==(b.angle??0) || (a.sizePercent??100)!==(b.sizePercent??100)
    })
  }
  function resizeRiser(dx,dy){
    const [start]=drag.original
    const [sx,sy]=drag.corner
    const rad=(start.angle??0)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
    // Project the pointer onto the two edges, in centimetres from the fixed corner.
    const u=floor.unit
    let width=clamp(start.widthCm+Math.round(sx*(dx*c+dy*s)/u),1,9999)
    let depth=clamp(start.depthCm+Math.round(sy*(dy*c-dx*s)/u),1,9999)
    const ax=start.x-u*(sx*c*start.widthCm-sy*s*start.depthCm)/2
    const ay=start.y-u*(sx*s*start.widthCm+sy*c*start.depthCm)/2
    // Each stage edge constrains the sum of the outward projections of both sides.
    // Always permit shrinking, including when a previously entered size is too large.
    function constrain(a,b,space){
      a=Math.max(0,a)
      b=Math.max(0,b)
      const baseW=Math.min(width,start.widthCm),baseD=Math.min(depth,start.depthCm)
      const growth=a*(width-baseW)+b*(depth-baseD)
      if(!growth)return
      const factor=clamp((space/u-a*baseW-b*baseD)/growth,0,1)
      if(a)width=baseW+Math.floor((width-baseW)*factor+1e-8)
      if(b)depth=baseD+Math.floor((depth-baseD)*factor+1e-8)
    }
    constrain(-sx*c,sy*s,ax-floor.left)
    constrain(sx*c,-sy*s,floor.left+floor.width-ax)
    constrain(-sx*s,-sy*c,ay-floor.top)
    constrain(sx*s,sy*c,floor.top+floor.height-ay)
    const item=items[selected]
    if(item.widthCm===width && item.depthCm===depth)return
    item.widthCm=width
    item.depthCm=depth
    item.x=Math.round(ax+u*(sx*c*width-sy*s*depth)/2)
    item.y=Math.round(ay+u*(sx*s*width+sy*c*depth)/2)
    fitItem(item,floor)
    for(const input of dimensions.elements)input.value=item[input.dataset.dimension]
    paint(selected)
    drawSelection()
    preview()
    save()
  }
  function snapshot(){
    return {box:bounds(),original:[...selection].map(i=>({...items[i],i}))}
  }
  // Compute every frame from the initial positions, then constrain the whole
  // group with one translation so individual members never pile up at an edge.
  function transform({box,original},dx,dy,degrees=0,scale=1,pointer){
    const rad=degrees*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
    const result=original.map(item=>{
      const x=(item.x-box.x)*scale,y=(item.y-box.y)*scale
      const next={
        x:Math.round(box.x+x*c-y*s),y:Math.round(box.y+x*s+y*c),
        angle:((item.angle??0)+degrees+720)%360,
        sizePercent:Math.round((item.sizePercent??100)*scale)
      }
      return next
    })
    const {minX,maxX,minY,maxY}=stageLimits(result.map((next,j)=>({...original[j],...next})),floor)
    if(minX>maxX || minY>maxY)return
    const shiftX=clamp(Math.round(dx),minX,maxX),shiftY=clamp(Math.round(dy),minY,maxY)
    result.forEach((next,j)=>{
      const i=original[j].i
      next.x+=shiftX
      next.y+=shiftY
      Object.assign(items[i],next)
      paint(i)
    })
    drawSelection(pointer)
    save()
  }
  function insert(type,position){
    const slots=[250,100,400].flatMap(y=>[500,300,700,110,890].map(x=>({x,y})))
    const spot=position??slots.find(pos=>items.every(a=>Math.abs(a.x-pos.x)>155 || Math.abs(a.y-pos.y)>115))??{x:500,y:250}
    remember()
    const item={type,label:instruments[type][0],...spot}
    if(type==='riser'){
      Object.assign(item,{widthCm:200,depthCm:100,heightCm:40})
    }
    fitItem(item,floor)
    selected=items.push(item)-1
    refresh()
    $('#board [data-item="'+selected+'"]').focus({preventScroll:true})
  }
  const transferKey='application/x-rider-instrument'
  for(const tool of document.querySelectorAll('[data-instrument]')){
    tool.onclick=()=>insert(tool.dataset.instrument)
    tool.ondragend=()=>tool.classList.remove('lifting')
    tool.ondragstart=e=>{
      tool.classList.add('lifting')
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
    insert(type,{x:clamp(Math.round(pos.x),95,905),y:clamp(Math.round(pos.y),55,466)})
  }
  function removeSelection(){
    remember()
    for(const i of [...selection].sort((a,b)=>b-a))items.splice(i,1)
    refresh([])
  }
  $('#removeItem').onclick=()=>{
    confirmDelete(selection.size===1?items[selected].label:selection.size+' Bühnenelemente',removeSelection)
  }
  board.onpointerdown=e=>{
    if(e.button!==0 || drag)return
    e.preventDefault()
    if(dimensions.contains(document.activeElement))document.activeElement.blur()
    field.blur()
    const node=e.target.closest('[data-item]')
    const turning=e.target.closest('[data-turn]')
    const corner=e.target.dataset.resize
    const additive=e.shiftKey||e.ctrlKey||e.metaKey
    const start=point(e)
    if(node){
      const i=Number(node.dataset.item)
      node.focus({preventScroll:true})
      if(additive){toggle(i);focusSelection();return}
      if(!selection.has(i))choose([i])
    }
    board.setPointerCapture(e.pointerId)
    if(!node && !turning && !corner){
      drag={pointer:e.pointerId,start,base:additive?[...selection]:[]}
      choose(drag.base)
      return
    }
    drag={pointer:e.pointerId,start,before:captureStage(),...snapshot()}
    if(node && e.target.closest('[data-caption]')){
      const i=Number(node.dataset.item)
      drag.caption={i,...captionPlacement(items[i],i,floor)}
    }else if(turning){
      const {x,y}=drag.box
      drag.initial=Math.atan2(start.y-y,start.x-x)
      board.classList.add('turning')
    }else if(corner){
      drag.corner=corner.split(',').map(Number)
    }
  }
  board.onpointermove=e=>{
    if(drag?.pointer!==e.pointerId)return
    const p=point(e),{start,box}=drag
    const dx=p.x-start.x,dy=p.y-start.y
    if(drag.caption){
      const {i,x,y}=drag.caption
      if(!drag.moved && Math.hypot(dx,dy)<3)return
      drag.moved=true
      const item=items[i]
      const pos=captionPlacement({...item,labelX:x+dx,labelY:y+dy},i,floor)
      item.labelX=Math.round(pos.x)
      item.labelY=Math.round(pos.y)
      board.classList.add('moving-caption')
      paint(i)
      updateCaptionReset()
      save()
    }else if(drag.base){
      const x=Math.min(start.x,p.x),y=Math.min(start.y,p.y)
      const width=Math.abs(dx),height=Math.abs(dy)
      for(const [key,value] of Object.entries({x,y,width,height}))marquee.setAttribute(key,value)
      marquee.setAttribute('visibility','visible')
      const indices=[...drag.base]
      items.forEach((item,i)=>{
        if(item.x>=x && item.x<=x+width && item.y>=y && item.y<=y+height)indices.push(i)
      })
      choose(indices)
    }else if(drag.initial!==undefined){
      if(Math.hypot(p.y-box.y,p.x-box.x)<8)return
      const delta=(Math.atan2(p.y-box.y,p.x-box.x)-drag.initial)*180/Math.PI
      const base=selection.size===1?(drag.original[0].angle??0):0
      const degrees=e.shiftKey?Math.round((base+delta)/15)*15-base:Math.round(delta)
      transform(drag,0,0,degrees,1,p)
    }else if(drag.corner){
      if(floor && items[selected]?.type==='riser')return resizeRiser(dx,dy)
      const [sx,sy]=drag.corner
      const ratio=1+(dx*sx*box.w+dy*sy*box.h)/(box.w**2+box.h**2)
      const scales=drag.original.map(symbolSize)
      transform(drag,0,0,0,clamp(ratio,.5/Math.min(...scales),2.5/Math.max(...scales)))
    }else{
      board.classList.add('lifting')
      transform(drag,dx,dy)
    }
  }
  board.onlostpointercapture=e=>{
    if(drag?.pointer!==e.pointerId)return
    if(drag.base)focusSelection()
    else if(stageChanged(drag.before))remember(drag.before)
    drag=null
    marquee.setAttribute('visibility','hidden')
    board.classList.remove('turning','lifting','moving-caption')
    drawSelection()
  }
  board.onkeydown=e=>{
    if(drag)return
    const node=e.target.closest('[data-item]')
    if(e.key==='Escape'){choose([]);return}
    if(!node)return
    const i=Number(node.dataset.item)
    if(e.key===' ' || e.key==='Enter'){
      e.preventDefault()
      if(!e.repeat)toggle(i)
      return
    }
    const direction={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
    if(!direction && e.key!=='Backspace' && e.key!=='Delete')return
    e.preventDefault()
    if(!selection.has(i)){
      if(!selection.size && (e.key==='Backspace' || e.key==='Delete'))return
      choose([i])
    }
    if(!direction){
      if(!e.repeat)$('#removeItem').click()
      return
    }
    const step=e.shiftKey?20:4
    const before=captureStage()
    transform(snapshot(),step*direction[0],step*direction[1])
    if(stageChanged(before))remember(before)
  }
}
