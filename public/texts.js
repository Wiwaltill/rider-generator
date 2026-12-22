'use strict'
function setupTexts(){
const creation=document.querySelector('#newText')
const extra=creation.querySelector('#moreTexts')
function countTexts(){
  extra.hidden=!extra.childElementCount
  creation.querySelector('[type=submit]').textContent=extra.hidden?'Baustein speichern':(extra.childElementCount+1)+' Bausteine speichern'
}
function addText(){
  const row=document.createElement('div')
  row.className='vstack gap-3 border-top pt-3'
  for(const key of ['title','content']){
    const label=creation.elements[key].closest('label').cloneNode(true)
    const input=label.querySelector('input,textarea')
    input.name=key==='title'?'extraTitle[]':'extraContent[]'
    input.value=''
    row.append(label)
  }
  const remove=document.createElement('button')
  remove.type='button'
  remove.className='btn btn-sm btn-outline-danger align-self-start'
  remove.textContent='Baustein entfernen'
  row.append(remove)
  extra.append(row)
  countTexts()
  row.querySelector('input').focus()
  return row
}
creation.querySelector('#addText').onclick=addText
extra.onclick=event=>{
  if(event.target.matches('button')){
    event.target.parentElement.remove()
    countTexts()
  }
}
const dialog=document.querySelector('dialog')
const search=document.querySelector('#textSearch')
const entries=document.querySelectorAll('[data-template]')
const filter=document.querySelector('#categoryFilter')
const groups=document.querySelectorAll('[data-group]')
const creator=document.querySelector('#createTexts')
for(const group of groups){
  group.querySelector('[data-new-in-group]').onclick=()=>{
    creator.open=true
    const category=creation.elements.category
    if(category.value!==group.dataset.group && (creation.elements.title.value || creation.elements.content.value || extra.childElementCount)){
      category.focus()
      PortalToast('Bitte zuerst die angefangenen Bausteine speichern.','info')
      return
    }
    category.value=group.dataset.group
    creation.elements.title.focus()
  }
  setupTextOrder(group,creation.elements.csrf.value)
}
filter.onchange=search.oninput=()=>{
  const term=search.value.trim().toLocaleLowerCase('de')
  for(const entry of entries){
    const text=entry.querySelector('[data-title]').textContent+' '+(entry.querySelector('textarea')?.value??entry.querySelector('p')?.textContent)
    entry.hidden=!!filter.value && filter.value!==entry.dataset.category || !text.toLocaleLowerCase('de').includes(term)
  }
  for(const group of groups){
    const count=group.querySelectorAll('[data-template]:not([hidden])').length
    group.hidden=count===0
    group.querySelector('[data-count]').textContent=count
    for(const grip of group.querySelectorAll('[data-grip]'))grip.hidden=count<2 || !!term
  }
  document.querySelector('#noTexts').hidden=[...entries].some(entry=>!entry.hidden)
}
for(const entry of entries){
  const form=entry.querySelector('form')
  const title=()=>form?.elements.title.value ?? entry.querySelector('[data-title]').textContent
  entry.querySelector('[data-clone]').onclick=()=>{
    creator.open=true
    if(creation.elements.title.value || creation.elements.content.value || extra.childElementCount){
      const row=addText()
      row.querySelector('input').value=title()
      row.querySelector('textarea').value=form?.elements.content.value ?? entry.querySelector('p').textContent
      return
    }
    creation.elements.category.value=form?.elements.category.value ?? entry.dataset.category
    creation.elements.title.value=title()
    creation.elements.content.value=form?.elements.content.value ?? entry.querySelector('p').textContent
    creation.elements.title.focus()
  }
  if(form)entry.querySelector('[data-delete]').onclick=()=>{
    dialog.querySelector('p').textContent=title()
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

function setupTextOrder(group,csrf){
  const rows=()=>[...group.querySelectorAll('[data-template]')]
  let busy=false,drag=null
  async function persist(before,grip){
    const order=rows()
    if(order.every((item,i)=>item===before[i]))return
    busy=true
    try{
      const body=new URLSearchParams({csrf,category:group.dataset.group,order:JSON.stringify(order.map(item=>Number(item.dataset.id)))})
      const response=await fetch('?action=template',{method:'POST',body})
      if(response.status===401)riderLoginRequired()
      if(response.status!==204)throw Error()
      PortalToast('Reihenfolge gespeichert.')
    }catch{
      group.append(...before)
      PortalToast('Reihenfolge konnte nicht gespeichert werden.','danger')
    }finally{
      busy=false
      grip.focus({preventScroll:true})
    }
  }
  for(const grip of group.querySelectorAll('[data-grip]')){
    const item=grip.closest('[data-template]')
    grip.onclick=e=>e.preventDefault()
    grip.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key))return
      e.preventDefault()
      if(busy || drag)return
      const before=rows(),index=before.indexOf(item)
      if(e.key==='ArrowUp' && index>0)before[index-1].before(item)
      if(e.key==='ArrowDown' && index<before.length-1)before[index+1].after(item)
      grip.focus({preventScroll:true})
      persist(before,grip)
    }
    grip.onpointerdown=e=>{
      if(e.button!==0 || busy || drag)return
      e.preventDefault()
      drag={before:rows(),item,grip,id:e.pointerId}
      group.setPointerCapture(e.pointerId)
      item.classList.add('sorting')
    }
  }
  group.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const {item}=drag
    const target=rows().find(row=>{
      if(row===item)return false
      const rect=row.getBoundingClientRect()
      return e.clientY<(rect.top+rect.bottom)/2
    })
    if(target && item.nextElementSibling!==target)target.before(item)
    else if(!target && item.nextElementSibling)group.append(item)
  }
  group.onpointerup=group.onlostpointercapture=group.onpointercancel=e=>{
    if(drag?.id!==e.pointerId)return
    const {item,before,grip}=drag
    drag=null
    item.classList.remove('sorting')
    if(e.type==='pointerup')persist(before,grip)
    else group.append(...before)
  }
}
