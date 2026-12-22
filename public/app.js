'use strict'
const $ = selector => document.querySelector(selector)
const escapeText = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

const tabs = ['Projekt','Bühne','Inputs','Monitore','Bausteine']
const columns = {2:['Quelle','Mikrofon / DI','Hinweis'],3:['Position','System','Mix / Hinweis']}
const blank = () => [
  ['','','','','',''],
  Array(9).fill(''),[],[],Array(5).fill('')
]
const demo = [
  ['Nordlicht · Beispiel','Sommerkonzert','Club West','','1.0','Alex · Technik · alex@example.org'],
  ['','Drums · M1','','Bass · M2','','Gitarre · M3','','Gesang · M4',''],
  [['Kick','Beta 52A','Kurzstativ'],['Snare','SM57','Klemme'],['Overhead L','KM 184','+48 V'],['Overhead R','KM 184','+48 V'],['Bass','DI','Aktiv'],['Gitarre','e906','Amp'],['Gesang','SM58','Galgenstativ']],
  [['Drums','In-Ear','Klick separat'],['Bass','Wedge','Kick, Gesang'],['Gitarre','Wedge','Gesang'],['Gesang','Wedge','Gesang vorn']],
  ['6 × 4 m freie Spielfläche. Drumriser 2 × 2 m.','FOH mittig im Publikumsbereich. Vier unabhängige Monitorwege.','Frontlicht warmweiß, Gegenlicht in Blau.','Stromanschlüsse an den drei Instrumentenpositionen.','Aufbau 45 min, Soundcheck 30 min. Änderungen bitte vorab abstimmen.']
]
const saved = JSON.parse($('#initial').textContent)
let projects = saved?.projects ?? [demo], current = saved?.current ?? 0, tab = 0
let revision = Number($('#initial').dataset.revision), dirty=false, sending=false, timer
const active = () => projects[current]
const title = i => projects[i][0][0].trim() || 'Rider '+(i+1)
function save(){
  dirty=true
  $('#status').textContent='Speichert …'
  clearTimeout(timer)
  timer=setTimeout(flush,250)
}
async function flush(){
  if(sending || !dirty)return
  sending=true
  dirty=false
  $('#logout').disabled=true
  let message='Speichern fehlgeschlagen'
  try {
    const response=await fetch('?action=save',{
      method:'POST', headers:{'Content-Type':'application/json','X-CSRF-Token':$('[name=csrf]').value},
      body:JSON.stringify({projects,current,revision})
    })
    if(response.status===409) message='In anderem Fenster geändert. Änderungen vor dem Neuladen sichern.'
    if([401,403].includes(response.status)) message='Sitzung abgelaufen. Änderungen vor dem Neuladen sichern.'
    if(response.status===413) message='Speicherlimit erreicht'
    if(!response.ok || Number(await response.text())!==revision+1) throw Error()
    revision++
    sending=false
    $('#logout').disabled=false
    if(dirty) return flush()
    $('#status').textContent='Gespeichert'
  } catch {
    sending=false
    dirty=true
    $('#logout').disabled=false
    $('#status').textContent=message
  }
}
window.addEventListener('beforeunload',event=>{
  if(dirty || sending){event.preventDefault();event.returnValue=true}
})
function selectProject(){
  $('#projects').innerHTML = projects.map((_,i)=>`<option value="${i}">${escapeText(title(i))}</option>`).join('')
  $('#projects').value = current
}
const headings = ['Bühne & Backline','PA & FOH','Licht','Strom','Ablauf & Hinweise']
const presets = [...headings,'Zufahrt & Parken','Anschlüsse','Kontakt Management','Personal','Auf- und Abbau','Sicherheit','Spezialeffekte','Bestätigung','Eigener Abschnitt']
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
  const options=presets.map((name,i)=>`<option value="${i}">${name}</option>`)
  projects.forEach((project,n)=>{
    blocks(project).forEach(([kind,label,text],i)=>{
      if(kind==='text' && text.trim())options.push(`<option value="${n}:${i}">${escapeText(title(n)+' · '+label)}</option>`)
    })
  })
  return `<p class="small text-body-secondary">Leere Abschnitte entfallen im Druck. Übernimm auch ausgefüllte Texte aus deinen Ridern als unabhängige Kopien.</p>
    <div class="input-group mb-3"><select class="form-select" id="preset" aria-label="Baustein auswählen">${options.join('')}</select><button class="btn btn-primary" data-insert>Einfügen</button></div>`+
    rows.map(([kind,label,text,page],i)=>`<div class="border rounded p-2 mb-2">
      <div class="d-flex align-items-center gap-1">
      <input class="form-control fw-semibold" aria-label="Überschrift" data-index="1" data-row="${i}" value="${escapeText(label)}">
      <button class="btn btn-sm btn-outline-secondary" data-up="${i}" aria-label="Nach oben" ${i?'':'disabled'}><i class="bi bi-arrow-up"></i></button>
      <button class="btn btn-sm btn-outline-secondary" data-down="${i}" aria-label="Nach unten" ${i===rows.length-1?'disabled':''}><i class="bi bi-arrow-down"></i></button>
      ${kind==='text'?`<button class="btn btn-sm btn-outline-danger" data-delete="${i}" aria-label="Entfernen"><i class="bi bi-trash-fill"></i></button>`:`<button class="btn btn-sm btn-outline-primary" data-edit="${kind}" aria-label="Bearbeiten"><i class="bi bi-pencil-fill"></i></button>`}
      </div>
      ${kind==='text'?`<textarea class="form-control mt-2" rows="3" aria-label="Inhalt" data-index="2" data-row="${i}">${escapeText(text)}</textarea>`:''}
      <label class="small mt-2"><input class="form-check-input" type="checkbox" data-index="3" data-row="${i}" ${page?'checked':''}> Auf neuer Seite beginnen</label>
    </div>`).join('')
}
function preview(){
  blocks(active())
  const [[name,event,venue,date,version,contact],stage,inputs,monitors,notes] = active()
  const e = escapeText
  function table(group,rows,label){
    if (!rows.length) return ''
    return `<h3>${e(label)}</h3><table><thead><tr><th>${group===2?'CH':'Mix'}</th>${columns[group].map(c=>'<th>'+c+'</th>').join('')}</tr></thead>
    <tbody>${rows.map((row,i)=>`<tr><td>${group===3?'M':''}${i+1}</td>${row.map(c=>'<td>'+e(c)+'</td>').join('')}</tr>`).join('')}</tbody></table>`
  }
  $('article').innerHTML = `<div class="kicker">Technical Rider <span>${version?'Version '+e(version):''}</span></div>
    <h1>${e(name||'Neue Produktion')}</h1>
    <p>${[event,venue,date.split('-').reverse().join('.')].filter(Boolean).map(e).join(' · ')}</p>
    ${contact?'<p>'+e(contact)+'</p>':''}
    ${notes.map(([kind,label,text,page])=>{
      let body=''
      if(kind==='1' && stage.some(Boolean))body='<h3>'+e(label)+'</h3><div class="stage">'+stage.map(s=>'<div>'+e(s)+'</div>').join('')+'</div><div class="audience">PUBLIKUM</div>'
      if(kind==='2')body=table(2,inputs,label)
      if(kind==='3')body=table(3,monitors,label)
      if(kind==='text' && text.trim())body='<h3>'+e(label)+'</h3><p>'+e(text)+'</p>'
      return body?`<section class="${page?'new-page':''}">${body}</section>`:''
    }).join('')}`

}
function confirmDelete(label, action){
  const dlg = $('#confirm')
  $('#item').textContent = label
  dlg.returnValue = ''
  dlg.onclose = () => { if(dlg.returnValue==='yes') action() }
  dlg.showModal()
}
function render(){
  selectProject()
  preview()
  $('#tabs').innerHTML = tabs.map((t,i)=>`<button class="nav-link ${i===tab?'active':''}" aria-pressed="${i===tab}" data-tab="${i}">${t}</button>`).join('')
  const data = active()[tab]
  function field(label,i,row,kind='text'){
    const value = escapeText(row==null?data[i]:data[row][i])
    const attr = `class="form-control mt-1" data-index="${i}" data-row="${row??''}"`
    return `<label class="form-label w-100 small fw-semibold mb-3">${label}${kind==='area'?`<textarea rows="3" ${attr}>${value}</textarea>`:`<input type="${kind}" ${attr} value="${value}">`}</label>`
  }
  let html
  if(tab===0) html = ['Künstler / Produktion','Veranstaltung / Kunde','Spielstätte','Datum','Version','Technischer Kontakt'].map((l,i)=>field(l,i,null,i===3?'date':i===5?'area':'text')).join('')
  if(tab===1) html = '<p class="small text-body-secondary">Blick vom Publikum auf die Bühne. Pro Feld lassen sich mehrere Zeilen eintragen.</p><div class="row gx-2">'+data.map((_,i)=>'<div class="col-4">'+field(['Hinten','Mitte','Vorne'][Math.floor(i/3)]+' '+['links','mittig','rechts'][i%3],i,null,'area')+'</div>').join('')+'</div><div class="audience">PUBLIKUM</div>'
  if(columns[tab]) html = data.map((_,i)=>`
    <div class="d-flex align-items-center gap-2 mb-2"><b class="me-auto">${tab===2?'Kanal ':'Mix M'}${i+1}</b>
    <button class="btn btn-sm btn-outline-secondary" data-up="${i}" aria-label="Nach oben" ${i?'':'disabled'}><i class="bi bi-arrow-up"></i></button>
    <button class="btn btn-sm btn-outline-danger" data-delete="${i}" aria-label="Entfernen"><i class="bi bi-trash-fill"></i></button></div>
    <div class="row gx-2">${columns[tab].map((l,j)=>'<div class="col-sm-4">'+field(l,j,i)+'</div>').join('')}</div>`).join('')+'<button class="btn btn-outline-primary" data-add><i class="bi bi-plus-lg"></i> '+(tab===2?'Kanal':'Mix')+' hinzufügen</button>'
  if(tab===4) html = blockEditor(data)
  $('#editor').innerHTML = '<h2 class="h5 mb-3">'+['Projektdaten','Bühnenplan','Inputliste','Monitorwege','Bausteine & Reihenfolge'][tab]+'</h2>'+html
}
function refresh(){save(); render()}
$('#editor').oninput = ({target:t})=>{
  const {index,row} = t.dataset
  const data = active()[tab]
  ;(row===''?data:data[row])[index] = t.type==='checkbox'?(t.checked?'1':''):t.value
  if(tab===0) selectProject()
  preview()
  save()
}
$('#tabs').onclick = ({target})=>{
  if(target.dataset.tab!=null){tab=Number(target.dataset.tab);render()}
}
$('#editor').onclick = ({target})=>{
  const button = target.closest('button')
  if(!button) return
  const data = active()[tab], d = button.dataset
  if('edit' in d){tab=Number(d.edit);render();return}
  if('insert' in d){
    const value=$('#preset').value
    if(value.includes(':')){
      const [n,i]=value.split(':')
      data.push([...blocks(projects[n])[i]])
    }else{
      const label=presets[value]
      data.push(['text',label,label==='Bestätigung'?'Gelesen und bestätigt.\n\n_________________________     _________________________\nOrt, Datum                                     Unterschrift':'',''])
    }
    refresh()
    $('#editor textarea[data-row="'+(data.length-1)+'"]').focus()
    return
  }
  if('down' in d)data.splice(Number(d.down)+1,0,...data.splice(d.down,1))
  if('delete' in d) return confirmDelete(tab===4?data[d.delete][1]:(tab===2?'Kanal ':'Mix ')+(Number(d.delete)+1)+' · '+data[d.delete][0],()=>{data.splice(d.delete,1);refresh()})
  if('up' in d) data.splice(d.up-1,0,...data.splice(d.up,1))
  if('add' in d) data.push(['','',''])
  refresh()
  if('add' in d) $('#editor input[data-row="'+(data.length-1)+'"]').focus()
}
function openProject(i){current=i;tab=0;refresh()}
$('#projects').onchange = e=>openProject(Number(e.target.value))
$('#create').onclick = ()=>{openProject(projects.push(blank())-1);$('#editor input').focus()}
$('#copy').onclick = ()=>{
  const copy = structuredClone(active())
  copy[0][0] = title(current)+' (Kopie)'
  openProject(projects.push(copy)-1)
}
$('#remove').onclick = ()=>confirmDelete(title(current),()=>{
  projects.splice(current,1)
  if(!projects.length) projects.push(blank())
  openProject(0)
})
$('#pdf').onclick = ()=>window.print()

render()
$('#status').textContent = saved?'Gespeichert':'Beispielprojekt'
