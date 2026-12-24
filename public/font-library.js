'use strict'
;(()=>{
  const find=selector=>document.querySelector(selector)
  const list=find('#fontList'),search=find('#fontSearch'),upload=find('#fontUpload')
  const rename=find('#renameFont'),confirm=find('#confirm')
  const input=find('#renameValue'),form=rename.querySelector('form')
  let items,editing
  find('#fontFields').innerHTML=fontUploadFields()
  function populate(result){
    if(!items && result.items.length && matchMedia('(max-width:700px)').matches)upload.open=false
    items=result.items
    render()
  }
  const samples=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting || !target.isConnected)continue
      samples.unobserve(target)
      riderFont(target.dataset.font).then(({key})=>{
        target.style.fontFamily=key
        target.textContent='Technical Rider · Bühne & Licht · 0123456789'
      }).catch(()=>{target.textContent='Vorschau nicht verfügbar'})
    }
  },{rootMargin:'200px'})
  function askDelete(family,members,item){
    const count=members.length
    find('#confirm-title').textContent=item?'Schriftschnitt löschen?':'Schriftfamilie löschen?'
    find('#item').textContent=item?item.name:family+' – '+(count===1?'1 Schriftschnitt':count+' Schriftschnitte')+' endgültig löschen?'
    confirm.returnValue=''
    confirm.onclose=async()=>{
      if(confirm.returnValue!=='yes')return
      list.inert=true
      try{
        const result=item?await fontRequest('delete',{id:item.id,previous:item.name}):
          await fontRequest('deleteFamily',{family,ids:members.map(font=>font.id)})
        populate(result)
        fontChanges?.postMessage(null)
        PortalToast(item?'Schriftschnitt gelöscht.':'Schriftfamilie gelöscht.','success')
      }catch(error){PortalToast(error.message,'danger')}
      finally{list.inert=false}
    }
    confirm.showModal()
  }
  function render(){
    samples.disconnect()
    list.replaceChildren()
    const groups=new Map()
    const query=search.value.trim().toLowerCase()
    for(const item of items){
      const [,family,cut]=item.name.match(/^(.+) · ((?:Variabel |\d{1,4}\b)[^·]*)$/u)||[null,item.name,'']
      if(!groups.has(family))groups.set(family,[])
      groups.get(family).push({...item,cut})
    }
    for(const [family,members] of groups){
      const visible=members.filter(item=>item.name.toLowerCase().includes(query))
      if(!visible.length)continue
      const card=document.createElement('section')
      card.className='card px-3 py-1'
      card.innerHTML=`<div class="d-flex align-items-center gap-2 py-1">
        <h3 class="h6 text-break mb-0"></h3><span class="badge text-bg-secondary"></span>
        <button class="btn btn-sm btn-outline-danger ms-auto text-nowrap" data-delete-family><i class="bi bi-trash me-1"></i>Familie löschen</button>
      </div>`
      card.querySelector('h3').textContent=family
      card.querySelector('.badge').textContent=members.length
      const removeFamily=card.querySelector('button')
      removeFamily.setAttribute('aria-label','Familie '+family+' löschen')
      removeFamily.onclick=()=>askDelete(family,members)
      list.append(card)
      for(const item of visible){
        const {cut}=item
        const row=document.createElement('div')
        row.className='font-cut border-top py-1'
        row.innerHTML=`<span class="small text-body-secondary text-break"></span>
          <p class="mb-0 text-break">Vorschau lädt …</p>
          <button class="btn btn-sm btn-outline-secondary" title="Umbenennen"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-outline-danger" title="Löschen"><i class="bi bi-trash"></i></button>`
        const [edit,remove]=row.querySelectorAll('button')
        row.querySelector('span').textContent=cut||'Standard'
        const sample=row.querySelector('p')
        sample.dataset.font=item.id
        samples.observe(sample)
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
        remove.onclick=()=>askDelete(family,members,item)
        card.append(row)
      }
    }
    if(!list.children.length)list.textContent=items.length?'Keine passenden Schriften.':'Noch keine eigenen Schriften hochgeladen.'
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
