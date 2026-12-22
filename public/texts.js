'use strict'
function setupTexts(){
const creation=document.querySelector('#newText')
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
