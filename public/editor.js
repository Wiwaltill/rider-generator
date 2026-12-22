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
function blockEditor(rows){
  const indices=rows.map((_,i)=>i).filter(i=>visibleBlock(rows[i]))
  const options=[...new Set(library.map(item=>item.category))].map(category=>{
    const entries=library.map((item,i)=>item.category===category?`<option value="${i}">${escapeText(item.title)}</option>`:'').join('')
    return entries?`<optgroup label="${escapeText(category)}">${entries}</optgroup>`:''
  })
  const copies=[]
  projects.forEach((project,n)=>{
    blocks(project).forEach(([kind,label,text],i)=>{
      if(kind==='text' && text.trim())copies.push(`<option value="${n}:${i}">${escapeText(title(n)+' · '+label)}</option>`)
    })
  })
  return `<div class="bg-body-tertiary rounded p-3 mb-3">
    <div class="d-flex flex-wrap justify-content-between gap-2 mb-2"><label for="preset" class="fw-semibold">Textbaustein</label><a href="?page=texts">Bibliothek verwalten</a></div>
    <select class="form-select" id="preset">${options.join('')}${copies.length?'<optgroup label="Aus Ridern">'+copies.join('')+'</optgroup>':''}</select>
    <p id="snippet" class="small text-body-secondary my-2 text-break"></p>
    <div class="d-flex flex-wrap gap-2"><button class="btn btn-primary" data-insert>Einfügen</button><button class="btn btn-outline-secondary" data-empty>Freitext</button></div></div>`+
    indices.map((i,n)=>{
      const [kind,label,text,page]=rows[i]
      return `<div class="border rounded p-2 mb-2">
      <div class="d-flex align-items-center gap-1">
      <input class="form-control fw-semibold" aria-label="Überschrift" data-index="1" data-row="${i}" value="${escapeText(label)}">
      <button class="btn btn-sm btn-outline-secondary" data-up="${i}" data-swap="${indices[n-1]}" aria-label="Nach oben" ${n?'':'disabled'}><i class="bi bi-arrow-up"></i></button>
      <button class="btn btn-sm btn-outline-secondary" data-down="${i}" data-swap="${indices[n+1]}" aria-label="Nach unten" ${n===indices.length-1?'disabled':''}><i class="bi bi-arrow-down"></i></button>
      ${kind==='text'?`<button class="btn btn-sm btn-outline-danger" data-delete="${i}" aria-label="Entfernen"><i class="bi bi-trash-fill"></i></button>`:`<button class="btn btn-sm btn-outline-primary" data-edit="${kind}" aria-label="Bearbeiten"><i class="bi bi-pencil-fill"></i></button>`}
      </div>
      ${kind==='text'?`<textarea class="form-control mt-2" rows="3" aria-label="Inhalt" data-index="2" data-row="${i}">${escapeText(text)}</textarea>`:''}
      <label class="small mt-2"><input class="form-check-input" type="checkbox" data-index="3" data-row="${i}" ${page?'checked':''}> Auf neuer Seite beginnen</label>
    </div>`}).join('')
}
function selectedBlock(){
  const value=$('#preset').value
  if(value.includes(':')){
    const [n,i]=value.split(':')
    return [...blocks(projects[n])[i]]
  }
  const {title,content}=library[value]
  return ['text',title,content,'']
}
function preview(){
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
    if(kind==='1')return '<h3>'+e(label)+'</h3>'+stagePreview(stage,style)
    return '<h3>'+e(label)+'</h3><p>'+e(text)+'</p>'
  }
  const groups=sectionGroups(active())
  const [, , , , , , ,intro,other]=active()[0]
  const header=long?`<div class="rider-cover">
    ${style.logo?'<img alt="Bandlogo" src="'+e(style.logo)+'">':''}
    <strong>Technical Rider</strong>
    ${!style.logo||style.showName?'<h1>'+e(name||'Neue Produktion')+'</h1>':''}
    </div><div class="new-page kicker">${e(name||'Neue Produktion')}<span>${version?'Version '+e(version):''}</span></div>`:paperHeader(style,name,version)
  paper.innerHTML=header+`
    <p>${[event,venue,date.split('-').reverse().join('.')].filter(Boolean).map(e).join(' · ')}</p>
    ${long && intro?'<p>'+e(intro)+'</p>':''}
    <div class="${long && contact && other?'pair':''}">${[contact,long?other:''].filter(Boolean).map(value=>'<p>'+e(value)+'</p>').join('')}</div>
    ${long && groups.length?'<h3>Inhalt</h3><ol>'+groups.map(([[,label]])=>'<li>'+e(label)+'</li>').join('')+'</ol>':''}
    ${groups.map(group=>{
      const classes=[group[0][3]?'new-page':'',group.length===2?'pair':''].join(' ')
      return `<section class="${classes}">${group.map(row=>'<div>'+section(row)+'</div>').join('')}</section>`
    }).join('')}`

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
    return `<label class="w-100 mb-3">${label}${kind==='area'?`<textarea rows="3" ${attr}>${value}</textarea>`:`<input type="${kind}" ${attr} value="${value}">`}</label>`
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
    }).join('')+'</div>'
    if(long)html+=field('Weitere Kontaktperson',8,null,'area')+field('Einleitung auf Seite 2',7,null,'area')
  }
  if(tab===1)html=stageEditor(data)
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
  if(tab===1)setupStage(data,pasted)
  if(tab===5)bindDesign(data)
  if(tab===4){
    if(!$('#preset').options.length){
      $('#preset').disabled=$('[data-insert]').disabled=true
      $('#snippet').textContent='Noch keine Textbausteine vorhanden.'
      return
    }
    $('#preset').onchange=()=>{$('#snippet').textContent=selectedBlock()[2]}
    $('#preset').onchange()
  }
}
function refresh(pasted){save(); render(pasted)}
$('#editor').oninput = ({target:t})=>{
  const {index,row} = t.dataset
  if(index===undefined)return
  const data = active()[tab]
  ;(row===''?data:data[row])[index] = t.type==='checkbox'?(t.checked?'1':''):t.value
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
  if('insert' in d || 'empty' in d){
    data.push('empty' in d?['text','','','']:selectedBlock())
    refresh()
    $('#editor textarea[data-row="'+(data.length-1)+'"]').focus()
    return
  }
  if('delete' in d) return confirmDelete(data[d.delete][1],()=>{data.splice(d.delete,1);refresh()})
  if('swap' in d){
    const i=d.up??d.down
    const j=d.swap
    ;[data[i],data[j]]=[data[j],data[i]]
    refresh()
  }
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
