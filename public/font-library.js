'use strict'
;(()=>{
  const find=selector=>document.querySelector(selector)
  const list=find('#fontList'),search=find('#fontSearch'),upload=find('#fontUpload')
  const rename=find('#renameFont'),confirm=find('#confirm')
  const input=find('#renameValue'),form=rename.querySelector('form')
  let items=[],editing
  find('#fontFields').innerHTML=fontUploadFields()
  function populate(result){
    items=result.items
    render()
  }
  function render(){
    list.replaceChildren()
    const groups=new Map()
    const query=search.value.trim().toLowerCase()
    for(const item of items){
      if(!item.name.toLowerCase().includes(query))continue
      const [,family,cut]=item.name.match(/^(.+) · ((?:Variabel |\d{1,4}\b).*)$/)||[null,item.name,'']
      if(!groups.has(family)){
        const card=document.createElement('section')
        card.className='card card-body'
        const heading=document.createElement('h3')
        heading.className='h6 text-break mb-2'
        heading.textContent=family
        card.append(heading)
        groups.set(family,card)
        list.append(card)
      }
      const row=document.createElement('div')
      row.className='border-top pt-3 pb-2'
      row.innerHTML=`<div class="d-flex flex-wrap align-items-center gap-2">
        <button class="btn btn-sm btn-outline-secondary me-auto text-break" aria-expanded="false"><i class="bi bi-eye me-1"></i><span></span></button>
        <button class="btn btn-sm btn-outline-secondary" title="Umbenennen"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-outline-danger" title="Löschen"><i class="bi bi-trash"></i></button>
      </div>
      <p class="fs-4 mt-3 mb-0 text-break" hidden>Technical Rider · Bühne &amp; Licht · 0123456789</p>`
      const [show,edit,remove]=row.querySelectorAll('button')
      const sample=row.querySelector('p')
      show.querySelector('span').textContent=cut||'Vorschau'
      show.setAttribute('aria-label','Vorschau für '+item.name)
      show.onclick=async()=>{
        show.disabled=true
        try{
          if(sample.hidden)sample.style.fontFamily=(await riderFont(item.id)).key
          sample.hidden=!sample.hidden
          show.setAttribute('aria-expanded',String(!sample.hidden))
        }catch(error){PortalToast(error.message,'danger')}
        finally{show.disabled=false}
      }
      edit.setAttribute('aria-label',item.name+' umbenennen')
      edit.onclick=()=>{
        editing=item
        input.value=family
        find('#renameCut').textContent=cut
        form.querySelector('[role=alert]').textContent=''
        rename.showModal()
        input.select()
      }
      remove.setAttribute('aria-label',item.name+' löschen')
      remove.onclick=()=>{
        find('#confirm-title').textContent='Schriftschnitt löschen?'
        find('#item').textContent=item.name
        confirm.returnValue=''
        confirm.onclose=async()=>{
          if(confirm.returnValue!=='yes')return
          list.inert=true
          try{
            populate(await fontRequest('delete',{id:item.id,previous:item.name}))
            fontChanges?.postMessage(null)
            PortalToast('Schriftschnitt gelöscht.','success')
          }catch(error){PortalToast(error.message,'danger')}
          finally{list.inert=false}
        }
        confirm.showModal()
      }
      groups.get(family).append(row)
    }
    if(!groups.size)list.textContent=items.length?'Keine passenden Schriften.':'Noch keine eigenen Schriften hochgeladen.'
  }
  form.querySelector('[type=button]').onclick=()=>rename.close()
  form.onsubmit=async event=>{
    event.preventDefault()
    form.inert=true
    try{
      const result=await fontRequest('rename',{id:editing.id,previous:editing.name,name:input.value})
      rename.close()
      search.value=''
      populate(result)
      fontChanges?.postMessage(null)
      PortalToast('Schriftschnitt umbenannt.','success')
    }catch(error){form.querySelector('[role=alert]').textContent=error.message}
    finally{form.inert=false}
  }
  search.oninput=render
  bindFontUpload(upload,result=>{
    search.value=''
    populate(result)
  })
})()
