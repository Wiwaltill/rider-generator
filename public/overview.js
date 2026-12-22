'use strict'
function renderList(){
  const query=$('#search').value.trim().toLocaleLowerCase('de')
  const sort=$('#sort').value
  const matches=projects.map((_,i)=>i).filter(i=>
    [title(i),...projects[i][0]].join(' ').toLocaleLowerCase('de').includes(query))
  matches.sort((a,b)=>{
    if(sort==='name')return title(a).localeCompare(title(b),'de',{numeric:true})
    if(sort==='date')return projects[b][0][3].localeCompare(projects[a][0][3]) || b-a
    return b-a
  })
  $('#total').textContent=query?matches.length+' von '+projects.length:projects.length
  $('#projects').innerHTML=matches.map(i=>{
    const [[,event,venue,date,version],,inputs,monitors]=projects[i]
    const info=[event,venue,owners[ids[i]],date.split('-').reverse().join('.')].filter(Boolean).join(' · ')
    const access=rights[ids[i]]
    return `<div class="list-group-item rider-row d-flex flex-wrap gap-3 align-items-center p-3">
      <a class="open-rider d-flex align-items-center gap-3 text-decoration-none text-body" href="${editorLink(i)}">
        <i class="bi bi-file-earmark-music-fill fs-3 text-primary"></i>
        <div class="text-break">
          <div class="fw-semibold">${escapeText(title(i))} ${version?'<span class="badge text-bg-secondary ms-1">V'+escapeText(version)+'</span>':''}</div>
          ${info?'<div class="small text-body-secondary">'+escapeText(info)+'</div>':''}
          <div class="small text-body-secondary">${inputs.length} Inputs · ${monitors.length} Monitorwege</div>
        </div>
      </a>
      <div class="d-flex gap-2 flex-wrap">
        <a class="btn btn-sm btn-outline-primary" href="${editorLink(i)}"><i class="bi bi-pencil"></i> ${access==='read'?'Ansehen':'Bearbeiten'}</a>
        ${access==='read'?'':`<button class="btn btn-sm btn-outline-secondary" data-copy="${i}" title="Duplizieren" aria-label="Duplizieren"><i class="bi bi-copy"></i></button>`}
        ${access==='manage'?`<a href="?page=shares&id=${ids[i]}" class="btn btn-sm btn-outline-secondary" aria-label="Freigaben" title="Freigaben"><i class="bi bi-people"></i></a>
        <button class="btn btn-sm btn-outline-danger"  data-remove="${i}" title="Löschen" aria-label="Löschen"><i class="bi bi-trash3"></i></button>`:''}
      </div>
    </div>`
  }).join('') || '<p class="text-center text-body-secondary p-4 mb-0">'+(projects.length?'Keine passenden Rider gefunden.':'Noch keine Rider. Lege deinen ersten Rider an.')+'</p>'
}
$('#search').oninput=renderList
$('#sort').onchange=renderList
$('#create').onclick=()=>addRider()
$('#projects').onclick=({target})=>{
  const button=target.closest('button')
  if(!button || sending)return
  const {copy,remove}=button.dataset
  if(copy!==undefined)return addRider(Number(copy))
  if(remove===undefined)return
  const i=Number(remove)
  confirmDelete(title(i),async()=>{
    $('#projects').inert=true
    dirty=true
    if(await flush('delete',i)){
      projects.splice(i,1)
      ids.splice(i,1)
      renderList()
    }else dirty=false
    $('#projects').inert=false
  })
}
renderList()
