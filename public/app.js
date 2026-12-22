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
const ids=saved?.ids ?? projects.map((_,i)=>'legacy-'+i)
const editorLink=i=>'?page=editor&id='+encodeURIComponent(ids[i])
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
  if($('#copy')) $('#copy').disabled=true
  let message='Speichern fehlgeschlagen'
  try {
    const response=await fetch('?action=save',{
      method:'POST', headers:{'Content-Type':'application/json','X-CSRF-Token':$('[name=csrf]').value},
      body:JSON.stringify({projects,ids,current,revision})
    })
    if(response.status===409) message='In anderem Fenster geändert. Änderungen vor dem Neuladen sichern.'
    if([401,403].includes(response.status)) message='Sitzung abgelaufen. Änderungen vor dem Neuladen sichern.'
    if(response.status===413) message='Speicherlimit erreicht'
    if(!response.ok || Number(await response.text())!==revision+1) throw Error()
    revision++
    sending=false
    $('#logout').disabled=false
    if($('#copy')) $('#copy').disabled=false
    if(dirty) return flush()
    $('#status').textContent='Gespeichert'
    return true
  } catch {
    sending=false
    dirty=true
    $('#logout').disabled=false
    if($('#copy')) $('#copy').disabled=false
    $('#status').textContent=message
  }
}
window.addEventListener('beforeunload',event=>{
  if(dirty || sending){event.preventDefault();event.returnValue=true}
})
function confirmDelete(label, action){
  const dlg = $('#confirm')
  $('#item').textContent = label
  dlg.returnValue = ''
  dlg.onclose = () => { if(dlg.returnValue==='yes') action() }
  dlg.showModal()
}
async function addRider(source){
  if(sending)return
  const rider=source===undefined?blank():structuredClone(projects[source])
  if(source!==undefined) rider[0][0]=title(source)+' (Kopie)'
  const previous=current, wasDirty=dirty
  $('main').inert=true
  current=projects.push(rider)-1
  ids.push(crypto.randomUUID())
  dirty=true
  if(await flush()){
    location.assign(editorLink(current))
  }else{
    projects.pop()
    ids.pop()
    current=previous
    dirty=wasDirty
    $('main').inert=false
  }
}
window.addEventListener('pageshow',event=>{
  if(event.persisted)location.reload()
})
