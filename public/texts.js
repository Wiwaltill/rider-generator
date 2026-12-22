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
filter.onchange=search.oninput=()=>{
  for(const entry of entries)entry.hidden=(filter.value && filter.value!==entry.dataset.category) || !entry.textContent.toLowerCase().includes(search.value.trim().toLowerCase())
}
for(const entry of entries){
  const form=entry.querySelector('form')
  const title=()=>form?.elements.title.value ?? entry.querySelector('summary').firstChild.textContent.trim()
  entry.querySelector('[data-clone]').onclick=()=>{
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
