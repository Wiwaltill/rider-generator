'use strict'
function addFormatButtons(input){
  const field=input.closest('label')||input
  if(!field.previousElementSibling?.hasAttribute('data-format-tools'))
    field.insertAdjacentHTML('beforebegin',formatButtons())
}
function setupTexts(){
document.querySelectorAll('form[action="?action=template"] textarea').forEach(addFormatButtons)
const creation=document.querySelector('#newText')
const extra=creation.querySelector('#moreTexts')
function countTexts(){
  extra.hidden=!extra.childElementCount
  creation.querySelector('[type=submit]').textContent=extra.hidden?'Baustein speichern':(extra.childElementCount+1)+' Bausteine speichern'
}
function addText(){
  const row=document.createElement('div')
  row.className='vstack gap-3 border-top pt-3'
  const label=creation.elements.content.closest('label').cloneNode(true)
  const input=label.querySelector('textarea')
  input.name='extraContent[]'
  input.value=''
  row.append(label)
  addFormatButtons(input)
  const remove=document.createElement('button')
  remove.type='button'
  remove.className='btn btn-sm btn-outline-danger align-self-start'
  remove.textContent='Baustein entfernen'
  row.append(remove)
  extra.append(row)
  countTexts()
  input.focus()
  return row
}
creation.querySelector('#addText').onclick=addText
extra.onclick=event=>{
  if(event.target.matches('button') && !event.target.closest('[data-format-tools]')){
    event.target.parentElement.remove()
    countTexts()
  }
}
const dialog=document.querySelector('#confirm')
const search=document.querySelector('#textSearch')
const entries=document.querySelectorAll('[data-template]')
const filter=document.querySelector('#categoryFilter')
const groups=document.querySelectorAll('[data-group]')
const creator=document.querySelector('#createTexts')
const categoryDialog=document.querySelector('#categoryDialog')
const categoryForm=document.querySelector('#categoryForm')
document.querySelector('#newCategory').onclick=()=>openCategory(null,true)
function openCategory(group,rename){
  const create=!group
  const source=group?.dataset.group??''
  const rows=group?[...group.querySelectorAll('[data-template]')]:[]
  const fields=categoryForm.elements
  fields.source.value=source
  fields.snapshot.value=JSON.stringify(Object.fromEntries(rows.map(row=>[row.dataset.id,Number(row.querySelector('[name=version]').value)])))
  const input=categoryForm.querySelector('input[name=target]')
  const select=categoryForm.querySelector('select')
  const remove=document.querySelector('#deleteContents')
  const submit=categoryForm.querySelector('[type=submit]')
  document.querySelector('#categoryTitle').textContent=create?'Neue Kategorie':rename?'Kategorie umbenennen':'Kategorie löschen?'
  const team=rows.filter(row=>row.dataset.team==='1').length
  document.querySelector('#categoryInfo').textContent=create?'Leere Kategorien sind nur für dich sichtbar.':'„'+source+'“ · '+rows.length+(rows.length===1?' Baustein':' Bausteine')+
    (team?' · '+team+' davon für das ganze Team. Änderungen betreffen alle Teammitglieder.':'')
  document.querySelector('#renameGroup').hidden=!rename
  document.querySelector('#deleteGroup').hidden=rename || !rows.length
  input.disabled=!rename
  input.value=source
  const targets=[...new Set(['Allgemein',...[...groups].map(g=>g.dataset.group)])].filter(name=>name!==source)
  select.replaceChildren(...targets.map(name=>new Option(name,name)))
  remove.checked=false
  remove.onchange=()=>{
    fields.categoryAction.value=create?'create':rename?'rename':remove.checked || !rows.length?'delete':'move'
    select.disabled=fields.categoryAction.value!=='move'
    submit.className='btn '+(rename?'btn-primary':'btn-danger')
    submit.textContent=create?'Kategorie anlegen':rename?'Umbenennen':remove.checked?'Kategorie und Texte löschen':'Kategorie löschen'
    submit.disabled=!select.disabled && !targets.length
  }
  remove.onchange()
  categoryForm.querySelector('[data-cancel]').onclick=()=>categoryDialog.close()
  categoryDialog.showModal()
  if(rename){input.focus();input.select()}
  else categoryForm.querySelector('[data-cancel]').focus()
}
for(const group of groups){
  group.querySelector('[data-rename-group]').onclick=()=>openCategory(group,true)
  group.querySelector('[data-delete-group]').onclick=()=>openCategory(group,false)
  group.querySelector('[data-new-in-group]').onclick=()=>{
    creator.open=true
    const category=creation.elements.category
    if(category.value!==group.dataset.group && (creation.elements.content.value || extra.childElementCount)){
      category.focus()
      PortalToast('Bitte zuerst die angefangenen Bausteine speichern.','info')
      return
    }
    category.value=group.dataset.group
    creation.elements.content.focus()
  }
}
setupTextOrder(document.querySelector('.text-groups'),creation.elements.csrf.value,()=>filter.onchange())
filter.onchange=search.oninput=()=>{
  const term=search.value.trim().toLocaleLowerCase('de')
  for(const entry of entries){
    const text=entry.dataset.category+' '+(entry.querySelector('textarea')?.value??entry.querySelector('p')?.textContent)
    entry.hidden=!!filter.value && filter.value!==entry.dataset.category || !text.toLocaleLowerCase('de').includes(term)
  }
  for(const group of groups){
    const count=group.querySelectorAll('[data-template]:not([hidden])').length
    const editable=!group.querySelector('[data-template]:not(:has(form))')
    for(const button of group.querySelectorAll('[data-rename-group],[data-delete-group]'))button.hidden=!editable
    group.querySelector('[data-category-grip]').hidden=!!term || !!filter.value || groups.length<2
    group.hidden=!!filter.value && filter.value!==group.dataset.group || (!count && !group.dataset.group.toLocaleLowerCase('de').includes(term))
    group.querySelector('[data-count]').textContent=count
    group.querySelectorAll('[data-grip]').forEach((grip,index)=>{
      const editable=!!grip.closest('[data-template]').querySelector('form')
      grip.hidden=!!term || (count<2 && (!editable || !!filter.value || groups.length<2))
      grip.setAttribute('aria-label','Baustein '+(index+1)+' verschieben')
    })
  }
  document.querySelector('#noTexts').hidden=[...groups].some(group=>!group.hidden)
}
for(const entry of entries){
  const form=entry.querySelector('form')
  const summary=entry.querySelector('[data-text]')
  const raw=summary.dataset.original??summary.textContent
  const content=()=>form?.elements.content.value??raw
  if(raw.includes('[color=#') || raw.includes('[size=') || raw.includes('[font=')){
    summary.dataset.original=raw
    for(const element of [summary,entry.querySelector('p.template-content')]){
      if(!element)continue
      element.replaceChildren(...textRuns(raw).map(({text,mode,color,size,font})=>{
        const span=document.createElement('span')
        span.textContent=text
        if(font)previewPassage(span,font,mode)
        if(size)span.style.fontSize=size+'pt'
        if(color)span.style.color=color
        if(mode&1)span.style.fontStyle='italic'
        if(mode&2)span.style.fontWeight='bold'
        if(mode&4)span.style.textDecoration='underline'
        return span
      }))
    }
  }
  entry.querySelector('[data-clone]').onclick=()=>{
    creator.open=true
    if(creation.elements.content.value || extra.childElementCount){
      const row=addText()
      row.querySelector('textarea').value=content()
      return
    }
    creation.elements.category.value=entry.dataset.category
    creation.elements.content.value=content()
    creation.elements.content.focus()
  }
  if(form)entry.querySelector('[data-delete]').onclick=()=>{
    dialog.querySelector('p').textContent=content().slice(0,200)+(content().length>200?'…':'')
    dialog.returnValue=''
    dialog.onclose=()=>{
      if(dialog.returnValue!=='yes')return
      const input=document.createElement('input')
      input.type='submit'
      input.name='delete'
      input.value='1'
      form.append(input)
      input.hidden=true
      input.formNoValidate=true
      form.requestSubmit(input)
      input.remove()
    }
    dialog.showModal()
  }
}

filter.onchange()
}
setupTexts()

function setupTextOrder(board,csrf,update){
  const rows=group=>[...group.querySelectorAll('[data-template]')]
  let busy=false,drag=null
  async function move(item,group,before){
    const categoryMove=group===board
    const cross=!categoryMove && item.closest('[data-group]')!==group
    const form=item.querySelector('form')
    if(busy || (cross && !form) || before===item || item.nextElementSibling===before && !cross)return
    const order=[...group.children].filter(row=>row!==item && row.matches(categoryMove?'[data-group]':'[data-template]'))
    order.splice(before?order.indexOf(before):order.length,0,item)
    const body=new URLSearchParams({csrf})
    if(categoryMove){
      body.set('scope','categories')
      body.set('order',JSON.stringify(order.map(section=>section.dataset.group)))
    }else{
      body.set('category',group.dataset.group)
      body.set('order',JSON.stringify(order.map(row=>Number(row.dataset.id))))
      if(cross){
        body.set('move',item.dataset.id)
        body.set('version',form.elements.version.value)
      }
    }
    busy=true
    board.inert=true
    try{
      const response=await fetch('?action=template',{method:'POST',body})
      if(response.status===401)riderLoginRequired()
      if(response.status!==204)throw Error()
      group.insertBefore(item,before)
      if(categoryMove){
        const filter=document.querySelector('#categoryFilter')
        const options=new Map([...filter.options].map(option=>[option.value,option]))
        for(const section of order)filter.append(options.get(section.dataset.group))
      }
      if(cross){
        item.dataset.category=group.dataset.group
        form.elements.version.value=Number(form.elements.version.value)+1
        item.querySelector('.tile-icon').className='tile-icon bi bi-'+group.dataset.icon
      }
      update()
      PortalToast(cross?'Baustein verschoben.':'Reihenfolge gespeichert.')
    }catch{
      PortalToast('Verschieben fehlgeschlagen. Bitte die Bibliothek neu laden.','danger')
    }finally{
      busy=false
      board.inert=false
      const grip=item.querySelector(categoryMove?'[data-category-grip]':'[data-grip]')
      grip.focus({preventScroll:true})
      if(categoryMove)grip.scrollIntoView({block:'nearest'})
    }
  }
  for(const grip of board.querySelectorAll('[data-grip],[data-category-grip]')){
    const categoryMove=grip.hasAttribute('data-category-grip')
    const item=grip.closest(categoryMove?'[data-group]':'[data-template]')
    grip.onclick=e=>e.preventDefault()
    grip.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key))return
      e.preventDefault()
      if(busy || drag)return
      const group=categoryMove?board:item.closest('[data-group]')
      const items=categoryMove?[...board.children]:rows(group),index=items.indexOf(item)
      const up=e.key==='ArrowUp'
      if(up && index>0)return move(item,group,items[index-1])
      if(!up && index<items.length-1)return move(item,group,items[index+2]||null)
      if(categoryMove)return
      const groups=[...board.querySelectorAll('[data-group]:not([hidden])')]
      const next=groups[groups.indexOf(group)+(up?-1:1)]
      if(next)move(item,next,up?null:rows(next)[0]||null)
    }
    grip.onpointerdown=e=>{
      if(e.button!==0 || busy || drag)return
      e.preventDefault()
      drag={item,categoryMove,id:e.pointerId,source:item.closest('[data-group]'),editable:!!item.querySelector('form')}
      board.setPointerCapture(e.pointerId)
      startDragLift(item,e)
    }
  }
  function clearMarker(){
    drag.marker?.classList.remove('insert-before','insert-after','empty-target')
  }
  function position(){
    clearMarker()
    const {x,y,item,source,editable}=drag
    const group=document.elementFromPoint(x,y)?.closest('[data-group]')
    drag.group=null
    if(!group || !board.contains(group))return
    if(drag.categoryMove){
      if(group===item)return
      const after=!!(item.compareDocumentPosition(group)&Node.DOCUMENT_POSITION_FOLLOWING)
      drag.group=board
      drag.before=after?group.nextElementSibling:group
      drag.marker=group
      group.classList.add(after?'insert-after':'insert-before')
      return
    }
    if(group!==source && !editable)return
    const others=rows(group).filter(row=>row!==item)
    const before=others.find(row=>{
      const rect=row.getBoundingClientRect()
      return y<(rect.top+rect.bottom)/2
    })||null
    if(group===source && item.nextElementSibling===before)return
    drag.group=group
    drag.before=before
    drag.marker=before||others.at(-1)||group
    drag.marker.classList.add(before?'insert-before':others.length?'insert-after':'empty-target')
  }
  function scroll(){
    if(!drag || !board.isConnected)return
    const speed=drag.y<85?-10:drag.y>innerHeight-60?10:0
    if(!speed)return
    const previous=scrollY
    window.scrollBy({top:speed,behavior:'instant'})
    if(previous===scrollY)return
    position()
    drag.frame=requestAnimationFrame(scroll)
  }
  board.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    drag.x=e.clientX
    drag.y=e.clientY
    position()
    cancelAnimationFrame(drag.frame)
    drag.frame=requestAnimationFrame(scroll)
  }
  board.onpointerup=board.onlostpointercapture=board.onpointercancel=e=>{
    if(drag?.id!==e.pointerId)return
    cancelAnimationFrame(drag.frame)
    clearMarker()
    const {item,group,before}=drag
    drag=null
    if(e.type==='pointerup' && group)move(item,group,before)
  }
}
