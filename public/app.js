'use strict'
const $ = selector => document.querySelector(selector)
const escapeText = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

// Keep the stored project indices and existing editor links stable.
const tabs = {0:'Projekt',1:'Bühne',4:'Bausteine',5:'PDF-Layout'}
const blank = () => [
  ['','','','','',''],
  [],[],[],[['1','Bühnenplan','',''],['2','Inputliste','',''],['3','Monitorwege','','']],standardLayout()
]
const {projects,ids,rights,versions,owners}=JSON.parse($('#initial').textContent)
let current=0, tab=0
const editorLink=i=>'?page=editor&id='+encodeURIComponent(ids[i])
let dirty=false, sending=false, timer
const active = () => projects[current]
const title = i => projects[i][0][0].trim() || 'Rider '+(i+1)
function save(){
  if($('#pdfPages'))schedulePreview()
  dirty=true
  if($('#copy')) $('#copy').disabled=true
  $('#status').textContent='Speichert …'
  clearTimeout(timer)
  timer=setTimeout(flush,250)
}
async function flush(operation='update',index=current){
  if(sending || !dirty)return
  const id=ids[index]
  const version=versions[id]
  sending=true
  dirty=false
  $('#logout').disabled=true
  if($('#copy')) $('#copy').disabled=true
  let message='Speichern fehlgeschlagen'
  try {
    const response=await fetch('?action=save',{
      method:'POST', headers:{'Content-Type':'application/json','X-CSRF-Token':$('[name=csrf]').value},
      body:JSON.stringify({operation,id,version,project:operation==='delete'?undefined:projects[index]})
    })
    if(response.status===409) message='In anderem Fenster geändert. Änderungen vor dem Neuladen sichern.'
    if(response.status===403) message='Keine Berechtigung. Bitte die Seite neu laden.'
    if(response.status===401)message='Anmeldung erforderlich.'
    if(response.status===413) message='Speicherlimit erreicht'
    const expected=operation==='create'?0:version+1
    if(!response.ok || await response.text()!==String(expected)) throw Error()
    versions[id]=expected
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
    if(message==='Anmeldung erforderlich.')riderLoginRequired()
    else PortalToast(message,'danger')
  }
}
window.addEventListener('sessionrestored',()=>{
  if(!$('#status'))return
  if(!dirty){$('#status').textContent='Wieder angemeldet';return}
  const retry=document.createElement('button')
  retry.className='btn btn-sm btn-primary'
  retry.textContent='Erneut speichern'
  retry.onclick=()=>save()
  $('#status').replaceChildren(retry)
})
window.addEventListener('beforeunload',event=>{
  if(dirty || sending){event.preventDefault();event.returnValue=true}
})
function confirmDelete(label, action, title='Wirklich löschen?', button='Löschen'){
  $('#confirm-title').textContent=title
  $('#confirm [value=yes]').textContent=button
  const dlg = $('#confirm')
  $('#item').textContent = label
  dlg.returnValue = ''
  dlg.onclose = () => { if(dlg.returnValue==='yes') action() }
  dlg.showModal()
}
async function addRider(source){
  if(sending || dirty)return
  const rider=source===undefined?blank():structuredClone(projects[source])
  if(source!==undefined) rider[0][0]=title(source)+' (Kopie)'
  const wasDirty=dirty
  $('main').inert=true
  const index=projects.push(rider)-1
  ids.push(crypto.randomUUID())
  dirty=true
  if(await flush('create',index)){
    location.assign(editorLink(index))
  }else{
    projects.pop()
    ids.pop()
    dirty=wasDirty
    $('main').inert=false
  }
}
window.addEventListener('pageshow',event=>{
  if(event.persisted)location.reload()
})
