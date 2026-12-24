'use strict'
function updateHeading(){
  $('#heading').textContent=title(current)
}
const headings = ['Bühne & Backline','PA & FOH','Licht','Strom','Ablauf & Hinweise']
const library=JSON.parse($('#library').textContent)
const fixed = ['Bühnenplan','Inputliste','Monitorwege']
function blocks(project){
  if(typeof project[4][0]==='string'){
    project[4] = [
      ...fixed.map((name,i)=>[String(i+1),name,'','']),
      ...project[4].map((text,i)=>['text',headings[i],text,''])
    ]
  }
  return project[4]
}
const categories=[...new Set(library.map(item=>item.category))]
// Older riders stored all blocks in a section as one string.
function textParts(value){
  if(Array.isArray(value))return value
  if(!value.includes('\n\n'))return [value]
  const known=library.map(item=>item.content).filter(text=>text.includes('\n\n')).sort((a,b)=>b.length-a.length)
  const parts=[]
  let start=0
  while(start<=value.length){
    const match=known.find(text=>value.startsWith(text,start) &&
      (start+text.length===value.length || value.startsWith('\n\n',start+text.length)))
    const end=match?start+match.length:value.indexOf('\n\n',start)
    if(end<0){parts.push(value.slice(start));break}
    parts.push(value.slice(start,end))
    start=end+2
  }
  return parts
}
function formattedText(text){
  return textRuns(text).map(({text,mode,color,size,font})=>{
    const value=mode&1?'<em>'+escapeText(text)+'</em>':escapeText(text)
    const styled=mode&2?'<strong>'+value+'</strong>':value
    const content=mode&4?'<u>'+styled+'</u>':styled
    const colored=color?'<span data-ink-color="'+color+'">'+content+'</span>':content
    const sized=size?'<span data-inline-pt="'+size+'">'+colored+'</span>':colored
    return font?'<span data-passage-font="'+font+'" data-mode="'+mode+'">'+sized+'</span>':sized
  }).join('')
}
function applyTextColors(root){
  for(const el of root.querySelectorAll('[data-passage-font][data-mode]'))previewPassage(el,el.dataset.passageFont,Number(el.dataset.mode))
  for(const el of root.querySelectorAll('[data-inline-pt]'))el.style.fontSize=el.dataset.inlinePt+'pt'
  for(const el of root.querySelectorAll('[data-ink-color]'))el.style.color=el.dataset.inkColor
}
function partEditor(value,row){
  const parts=textParts(value)
  return `<div data-parts="${row}">${parts.map((text,i)=>`
    <div class="text-tile d-flex align-items-center gap-1 p-2 mt-2" data-part>
      <button type="button" class="btn tile-grip text-body-secondary" data-move-part title="In eine andere Kategorie ziehen oder mit den Pfeiltasten verschieben" aria-label="Baustein ${i+1} verschieben"><i class="bi bi-grip-vertical"></i></button>
      <div class="flex-grow-1 text-break">
        <div class="template-content" data-part-text ${text?'':'hidden'}>${formattedText(text)}</div>
        ${formatButtons(!!text)}
        <textarea ${text?'hidden':''} class="form-control" rows="3" aria-label="Baustein ${i+1}" data-row="${row}" data-index="2" data-piece="${i}">${escapeText(text)}</textarea>
      </div>
      <button type="button" class="btn btn-sm btn-outline-secondary" data-edit-part aria-label="Baustein ${i+1} bearbeiten" aria-pressed="${!text}" title="Text im Rider bearbeiten"><i class="bi ${text?'bi-pencil':'bi-check-lg'}"></i></button>
      <button type="button" class="btn btn-sm btn-outline-danger" data-remove-part="${i}" aria-label="Baustein ${i+1} entfernen" title="Baustein entfernen"><i class="bi bi-trash"></i></button>
    </div>`).join('')}</div>`
}
function bindBlockOrder(list){
  const sections=list.id==='riderSections'
  const handle=sections?'[data-move-section]':'[data-move-part]'
  const itemSelector=sections?'[data-section]':'[data-part]'
  const rows=active()[4]
  const indices=sections?rows.map((_,i)=>i).filter(i=>visibleBlock(rows[i])):null
  let drag
  function move(from,to,destination=list){
    if(to<0 || (destination===list && (from===to || to>=list.children.length)))return
    if(sections){
      const items=indices.map(i=>rows[i])
      items.splice(to,0,items.splice(from,1)[0])
      // Keep hidden legacy sections in their original slots.
      indices.forEach((index,i)=>{rows[index]=items[i]})
    }else{
      const source=rows[list.dataset.parts],target=rows[destination.dataset.parts]
      const parts=textParts(source[2])
      const [text]=parts.splice(from,1)
      const result=source===target?parts:textParts(target[2])
      if(source!==target && result.length===1 && result[0]===''){
        result.length=0
        to=0
      }
      result.splice(to,0,text)
      source[2]=parts.length?parts:['']
      target[2]=result
    }
    const category=$('#blockCategory').value,search=$('#blockSearch').value
    refresh()
    $('#blockCategory').value=category
    $('#blockSearch').value=search
    $('#blockSearch').oninput()
    const next=$(sections?'#riderSections':'[data-parts="'+destination.dataset.parts+'"]').children[to]
    next.querySelector(handle).focus({preventScroll:true})
    next.scrollIntoView({block:'nearest'})
  }
  list.onkeydown=e=>{
    if(!e.target.matches(handle) || !['ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    const from=[...list.children].indexOf(e.target.closest(itemSelector))
    const to=from+(e.key==='ArrowUp'?-1:1)
    if(!sections && (to<0 || to>=list.children.length)){
      const lists=[...document.querySelectorAll('#riderSections [data-parts]')]
      const adjacent=lists[lists.indexOf(list)+(to<0?-1:1)]
      if(adjacent)move(from,to<0?adjacent.children.length:0,adjacent)
    }else move(from,to)
  }
  list.onpointerdown=e=>{
    if(drag || e.button!==0 || !e.target.closest(handle))return
    e.preventDefault()
    const item=e.target.closest(itemSelector)
    drag={item,id:e.pointerId,from:[...list.children].indexOf(item)}
    list.setPointerCapture(e.pointerId)
    startDragLift(item,e)
  }
  function position(y){
    const item=drag.item
    if(!sections){
      drag.marker?.classList.remove('insert-before','insert-after')
      const section=document.elementFromPoint(drag.x,y)?.closest('[data-section]')
      const destination=section?.querySelector('[data-parts]')
      drag.destination=destination
      if(!destination)return
      const children=[...destination.children]
      const next=children.findIndex(child=>{
        const rect=child.getBoundingClientRect()
        return y<(rect.top+rect.bottom)/2
      })
      const gap=next<0?children.length:next
      drag.to=gap-(destination===list && gap>drag.from?1:0)
      if(destination===list && drag.to===drag.from)return
      drag.marker=children[gap]||children.at(-1)
      drag.marker.classList.add(next<0?'insert-after':'insert-before')
      return
    }
    const target=[...list.children].find(other=>{
      const rect=other.getBoundingClientRect()
      return other!==item && y<(rect.top+rect.bottom)/2
    })
    if(target && item.nextElementSibling!==target)target.before(item)
    else if(!target && item.nextElementSibling)list.append(item)
  }
  function autoScroll(){
    if(!drag || !list.isConnected)return
    const y=drag.y
    const speed=y<85?-10:y>innerHeight-60?10:0
    if(!speed)return
    const before=scrollY
    window.scrollBy({top:speed,behavior:'instant'})
    if(before===scrollY)return
    position(y)
    drag.frame=requestAnimationFrame(autoScroll)
  }
  list.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    drag.x=e.clientX
    drag.y=e.clientY
    position(drag.y)
    cancelAnimationFrame(drag.frame)
    drag.frame=requestAnimationFrame(autoScroll)
  }
  list.onpointerup=list.onpointercancel=list.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return
    cancelAnimationFrame(drag.frame)
    const {item,from,destination,marker,to:dropIndex}=drag
    marker?.classList.remove('insert-before','insert-after')
    drag=null
    if(!sections){
      if(e.type==='pointerup' && destination)move(from,dropIndex,destination)
      return
    }
    const to=[...list.children].indexOf(item)
    if(e.type==='pointerup')move(from,to)
    else if(from!==to)list.insertBefore(item,list.children[from+(to<from?1:0)]||null)
  }
}
function blockEditor(rows){
  const copies=[]
  projects.forEach((project,n)=>{
    blocks(project).forEach(([kind,label,text],i)=>{
      if(kind==='text' && blockText(text).trim())copies.push(`<option value="${n}:${i}">${escapeText(title(n)+' · '+label)}</option>`)
    })
  })
  return `<div class="bg-body-tertiary rounded p-3 mb-3">
    <div class="d-flex flex-wrap justify-content-between gap-2 mb-2"><strong>Textbausteine</strong><a href="?page=texts">Bibliothek verwalten</a></div>
    <div class="row g-2 mb-2">
      <div class="col-sm-5"><select class="form-select" id="blockCategory" aria-label="Kategorie"><option value="">Alle Kategorien</option>
      ${categories.map(category=>`<option>${escapeText(category)}</option>`).join('')}</select></div>
      <div class="col-sm-7"><input class="form-control" type="search" id="blockSearch" placeholder="Überschrift oder Inhalt suchen" aria-label="Bausteine suchen"></div>
    </div>
    <div id="blockChoices" class="overflow-auto">
      ${library.map((item,i)=>`<button type="button" class="text-tile w-100 text-start text-body d-flex align-items-center gap-2 p-2" data-choice="${i}">
        <i class="tile-icon bi bi-file-text-fill" aria-hidden="true"></i>
        <span class="text-break flex-grow-1"><strong>${escapeText(item.category)}</strong>
          <span class="d-block small template-content" data-choice-text>${formattedText(item.content)}</span></span>
        <i class="bi bi-plus-lg text-primary" aria-hidden="true"></i><span class="visually-hidden">Zum Rider hinzufügen</span>
      </button>`).join('')}
      <p class="small mb-0" id="noChoices" hidden>Keine passenden Bausteine gefunden.</p>
    </div>
    <div class="d-flex align-items-center flex-wrap gap-2 mt-3">
      <button class="btn btn-outline-secondary" data-empty>Freitext</button>
      <button class="btn btn-outline-primary" data-frequencies><i class="bi bi-broadcast"></i> Funkfrequenzen</button><small role="status" id="blockStatus"></small>
    </div>
    ${copies.length?`<details class="mt-3"><summary>Aus Ridern übernehmen</summary>
      <select class="form-select my-2" id="copyText" aria-label="Text aus einem Rider">${copies.join('')}</select>
      <p id="snippet" class="small text-break"></p><button class="btn btn-outline-primary" data-copy-text>Text einfügen</button></details>`:''}
    </div><div id="riderSections">${sectionCards(rows)}</div>`
}
function sectionCards(rows){
  const indices=rows.map((_,i)=>i).filter(i=>visibleBlock(rows[i]))
  return indices.map(i=>{
      const [kind,label,text,page]=rows[i]
      return `<div class="border rounded p-2 mb-2" data-section>
      <div class="d-flex align-items-center gap-1">
      ${indices.length>1?`<button type="button" class="btn tile-grip text-body-secondary" data-move-section title="Abschnitt verschieben" aria-label="Abschnitt verschieben"><i class="bi bi-grip-vertical"></i></button>`:''}
      <input class="form-control fw-semibold" aria-label="Überschrift" data-index="1" data-row="${i}" value="${escapeText(label)}">
      ${kind==='text'?`<button class="btn btn-sm btn-outline-danger" data-delete="${i}" title="Ganzen Abschnitt entfernen" aria-label="Ganzen Abschnitt entfernen"><i class="bi bi-trash-fill"></i></button>`:`<button class="btn btn-sm btn-outline-primary" data-edit="${kind}" aria-label="Bearbeiten"><i class="bi bi-pencil-fill"></i></button>`}
      </div>
      ${kind==='text'?partEditor(text,i):''}
      ${kind==='text' && label==='Funkfrequenzen'?frequencyImport():''}
      <label class="small mt-2"><input class="form-check-input" type="checkbox" data-index="3" data-row="${i}" ${page?'checked':''}> Auf neuer Seite beginnen</label>
    </div>`}).join('')
}
function insertLibraryText(rows,button){
  const {category,content}=library[button.dataset.choice]
  const row=rows.find(([kind,label])=>kind==='text' && label===category)
  if(row){
    const parts=textParts(row[2])
    if(parts.length===1 && !parts[0].trim())parts.length=0
    parts.push(content)
    row[2]=parts
  }else rows.push(['text',category,[content],''])
  save()
  preview()
  $('#riderSections').innerHTML=sectionCards(rows)
  bindSectionCards()
  $('#blockStatus').textContent=category+' · '+(row?row[2].length:1)+' im Rider'
  const icon=button.querySelector('.bi-plus-lg')
  if(icon){
    icon.classList.replace('bi-plus-lg','bi-check-lg')
    setTimeout(()=>icon.classList.replace('bi-check-lg','bi-plus-lg'),1000)
  }
}
function bindSectionCards(){
  applyTextColors($('#editor'))
  document.querySelectorAll('#riderSections [data-frequency-import]').forEach(bindFrequencyImport)
  document.querySelectorAll('#riderSections,[data-parts]').forEach(bindBlockOrder)
}
function copiedBlock(){
  const [n,i]=$('#copyText').value.split(':')
  return structuredClone(blocks(projects[n])[i])
}
function bindChoices(){
  const choices=$('#blockChoices'),category=$('#blockCategory'),search=$('#blockSearch')
  function filter(){
    const term=search.value.trim().toLocaleLowerCase('de')
    let matches=0
    for(const row of choices.querySelectorAll('[data-choice]')){
      const item=library[row.dataset.choice]
      row.hidden=!!category.value && category.value!==item.category ||
        ![item.title,item.content,item.category].some(value=>value.toLocaleLowerCase('de').includes(term))
      if(!row.hidden)matches++
    }
    $('#noChoices').hidden=matches>0
    choices.scrollTop=0
  }
  category.onchange=search.oninput=filter
  if($('#copyText')){
    $('#copyText').onchange=()=>{$('#snippet').textContent=blockText(copiedBlock()[2])}
    $('#copyText').onchange()
  }
  filter()
}
function preview(){
  const viewport=$('#preview')
  const scrollTop=viewport.scrollTop
  const style=riderDesign(active())
  const paper=$('article')
  previewFonts(paper,style)
  const long=longEdition(active())
  paper.className='border rounded rider-paper'+(long?' extended':' compact')
  paper.style.setProperty('--logo-height',style.size/1.78+'cqw')
  // Preview width corresponds to the 178 mm printable area.
  for(const [key,pt] of Object.entries(typeSizes(active()))){
    paper.style.setProperty('--'+key,(pt*25.4/72/1.78)+'cqw')
  }
  paper.classList.toggle('standard',style.header==='standard')
  paper.classList.toggle('classic-title',!long && style.header==='classic')
  for(const [key,value] of Object.entries(typeColors(active())))paper.style.setProperty('--'+key,value)
  paper.style.setProperty('--productionColor',style.titleColor??(long?style.accent:style.ink))
  paper.style.setProperty('--ink',style.ink)
  paper.style.setProperty('--accent',style.accent)
  paper.style.setProperty('--wash',style.header==='classic' && style.paper==='#f7fafc'?'#e8eff7':style.paper)
  paper.style.setProperty('--contrast',legibleText(style.paper))
  stageItems(active())
  blocks(active())
  const [[name,event,venue,date,version,contact],stage] = active()
  const e = escapeText
  function section([kind,label,text]){
    if(kind==='1')return '<h3>'+e(label)+'</h3>'+stagePreview(stage,style,active()[6])
    return '<h3>'+e(label)+'</h3><p>'+formattedText(text)+'</p>'
  }
  const groups=sectionGroups(active())
  const [, , , , , , ,intro,other]=active()[0]
  const header=long?`<div class="rider-cover">
    ${style.logo?'<img alt="Bandlogo" src="'+e(style.logo)+'">':''}
    <strong>Technical Rider</strong>
    ${!style.logo||style.showName?'<h1>'+e(name||'Neue Produktion')+'</h1>':''}
    </div><div class="new-page kicker">${e(name||'Neue Produktion')}</div>`:paperHeader(style,name)
  const details=footerDetails(version,date)
  paper.innerHTML=header+`
    <p>${[event,venue].filter(Boolean).map(e).join(' · ')}</p>
    ${long && intro?'<p>'+formattedText(intro)+'</p>':''}
    <div class="${long && contact && other?'pair':''}">${[contact,long?other:''].filter(Boolean).map(value=>'<p>'+formattedText(value)+'</p>').join('')}</div>
    ${long && groups.length?'<h3>Inhalt</h3><ol>'+groups.map(([[,label]])=>'<li>'+e(label)+'</li>').join('')+'</ol>':''}
    ${groups.map(group=>{
      const classes=[group[0][3]?'new-page':'',group.length===2?'pair':''].join(' ')
      return `<section class="${classes}">${group.map(row=>'<div>'+section(row)+'</div>').join('')}</section>`
    }).join('')}
    ${details?'<div class="rider-footer text-center mt-3">'+e(details)+'</div>':''}`
  applyTextColors(paper)
  // Replacing the paper can temporarily collapse its scrollable height.
  viewport.scrollTop=scrollTop
  schedulePreview()
}
function render(pasted){
  stageKeys?.abort()
  updateHeading()
  preview()
  const url=new URL(location.href)
  if(tab)url.searchParams.set('tab',tab)
  else url.searchParams.delete('tab')
  history.replaceState(null,'',url)
  $('#tabs').innerHTML = Object.keys(tabs).map(Number).map(i=>`<button class="nav-link ${i===tab?'active':''}" aria-pressed="${i===tab}" data-tab="${i}">${tabs[i]}</button>`).join('')
  const data = active()[tab]
  function field(label,i,row,kind='text'){
    const value = escapeText(row==null?data[i]??'':data[row][i])
    const attr = `class="form-control mt-1" data-index="${i}" data-row="${row??''}"`
    if(kind==='area')return `<div class="mb-3"><label class="me-2" for="area${i}">${label}</label>${formatButtons()}<textarea id="area${i}" rows="3" ${attr}>${value}</textarea></div>`
    return `<label class="w-100 mb-3">${label}<input type="${kind}" ${attr} value="${value}"></label>`
  }
  let html
  if(tab===0){
    const labels=['Künstler / Produktion','Veranstaltung / Kunde','Spielstätte','Datum','Version','Technischer Kontakt']
    const long=longEdition(active())
    html=`<fieldset class="mb-3"><legend class="fs-6 fw-semibold">Rider-Fassung</legend>
      <div class="d-flex flex-wrap gap-2">
      ${[['compact','Kompakt','Bühnenplan und kurze Texte auf möglichst einer Seite.'],['long','Langfassung','Deckblatt, Einleitung und Inhaltsverzeichnis ab dem zweiten Blatt, Technik und separater Bühnenplan.']].map(([value,label,hint])=>
        `<label class="border rounded p-3 flex-fill"><input class="form-check-input me-2" type="radio" name="edition" value="${value}" ${long===(value==='long')?'checked':''}><strong>${label}</strong><span class="d-block form-text">${hint}</span></label>`).join('')}
      </div></fieldset>`
    html+='<div class="row gx-3">'+labels.map((label,i)=>{
      const size=i===3 || i===4?'col-sm-6':'col-12'
      return '<div class="'+size+'">'+field(label,i,null,i===3?'date':i===5?'area':'text')+'</div>'
    }).join('')
    if(long)html+=field('Weitere Kontaktperson',8,null,'area')+field('Einleitung auf Seite 2',7,null,'area')
  }
  if(tab===1)html=stageEditor(data,active()[6])
  if(tab===4) html = blockEditor(data)
  if(tab===5) html = designEditor(data)
  $('#editor').innerHTML = '<h2 class="h5 mb-3">'+['Projektdaten','Bühnenplan',null,null,'Bausteine & Reihenfolge','PDF-Layout'][tab]+'</h2>'+html
  $('aside').className=(tab===1?'col-lg-8':'col-lg-6')+' d-print-none'
  $('#preview').className=tab===1?'col-lg-4':'col-lg-6'
  if(tab===0)for(const radio of document.querySelectorAll('[name=edition]')){
    radio.onchange=()=>{
      data.splice(6,3,radio.value,data[7]??'',data[8]??'')
      refresh()
    }
  }
  if(tab===0 || tab===4)document.querySelectorAll('#editor textarea[data-index]').forEach(richField)
  if(tab===1)setupStage(data,pasted)
  if(tab===5)bindDesign(data)
  if(tab===4){
    bindChoices()
    bindSectionCards()
  }
}
function refresh(pasted){save(); render(pasted)}
$('#editor').oninput = ({target:t})=>{
  const {index,row} = t.dataset
  if(index===undefined)return
  const data = active()[tab]
  const target=row===''?data:data[row]
  if(t.dataset.piece!==undefined){
    const parts=textParts(target[index])
    parts[t.dataset.piece]=t.value
    target[index]=parts
  }else target[index]=t.type==='checkbox'?(t.checked?'1':''):t.value
  if(tab===0) updateHeading()
  preview()
  save()
}
$('#tabs').onclick = ({target})=>{
  if(target.dataset.tab!=null){tab=Number(target.dataset.tab);render()}
}
$('#editor').onclick = ({target})=>{
  const button = target.closest('button')
  if(!button || tab===1 || tab===5) return
  const data = active()[tab], d = button.dataset
  if('edit' in d){tab=Number(d.edit);render();return}
  if('frequencies' in d){
    const index=data.findIndex(([kind,label])=>kind==='text' && label==='Funkfrequenzen')
    const row=index<0?data.push(['text','Funkfrequenzen',[''],''])-1:index
    if(index<0 || !document.querySelector('[data-parts="'+row+'"]').closest('[data-section]').querySelector('[data-frequency-import]'))refresh()
    const input=$('[data-parts="'+row+'"] textarea')
    if(input.rich.hidden)input.closest('[data-part]').querySelector('[data-edit-part]').click()
    input.rich.focus({preventScroll:true})
    input.rich.scrollIntoView({block:'center'})
    return
  }
  if('choice' in d)return insertLibraryText(data,button)
  if('editPart' in d){
    const card=button.closest('[data-part]')
    const input=card.querySelector('textarea'),label=card.querySelector('[data-part-text]')
    const edit=input.rich.hidden
    label.innerHTML=formattedText(input.value || 'Leerer Baustein')
    applyTextColors(label)
    card.querySelector('[data-format-tools]').hidden=!edit
    label.hidden=edit
    input.rich.hidden=!edit
    button.setAttribute('aria-pressed',String(edit))
    button.querySelector('i').className=edit?'bi bi-check-lg':'bi bi-pencil'
    if(edit)input.rich.focus()
    return
  }
  if('empty' in d || 'copyText' in d){
    const first=data.length
    data.push('empty' in d?['text','','','']:copiedBlock())
    refresh()
    const input=$('#editor textarea[data-row="'+first+'"]')
    if(input.rich.hidden)input.closest('[data-part]').querySelector('[data-edit-part]').focus()
    else input.rich.focus()
    return
  }
  if('removePart' in d){
    const index=Number(button.closest('[data-parts]').dataset.parts)
    const parts=textParts(data[index][2])
    const piece=Number(d.removePart)
    const message=parts.length===1?'Der letzte Baustein und die Überschrift werden aus diesem Rider entfernt.':parts[piece].slice(0,200)
    return confirmDelete(message,()=>{
      parts.splice(piece,1)
      if(parts.length)data[index][2]=parts
      else data.splice(index,1)
      refresh()
    },'Baustein entfernen?','Entfernen')
  }
  if('delete' in d) return confirmDelete(data[d.delete][1],()=>{data.splice(d.delete,1);refresh()},'Ganzen Abschnitt entfernen?','Entfernen')

}

const requested=new URLSearchParams(location.search).get('id')
current=ids.indexOf(requested)
if(current<0){
  $('main').innerHTML='<div class="alert alert-warning">Dieser Rider ist nicht mehr verfügbar. <a href="./">Zur Übersicht</a></div>'
}else{
  const requestedTab=new URLSearchParams(location.search).get('tab')
  if(rights[requested]!=='read' && Object.hasOwn(tabs,requestedTab))tab=Number(requestedTab)
  $('#copy').onclick=()=>addRider(current)
  $('#pdf').onclick=()=>downloadRider(structuredClone(active()))
  render()
  if(rights[requested]==='read'){
    $('#status').textContent='Nur Lesen'
    $('#copy').hidden=true
    $('aside').hidden=true
    $('#preview').classList.add('mx-auto')
    $('#preview a').hidden=true
  }else $('#status').textContent='Gespeichert'
}
