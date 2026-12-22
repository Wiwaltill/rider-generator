'use strict'
const form = document.querySelector('#design')
const fields = form.elements
const image = document.querySelector('#sampleLogo')
const original = image.getAttribute('src')
function paint(element,hex){
  if(!/^#[a-f0-9]{6}$/i.test(hex)) return
  const [r,g,b] = hex.slice(1).match(/../g).map(pair=>{
    const v=parseInt(pair,16)/255
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
  })
  element.style.backgroundColor=hex
  element.style.color=1.05/(.2126*r+.7152*g+.0722*b+.05)>=4.5?'#ffffff':'#111111'
}
function previewDesign(){
  document.querySelector('#sampleHeader span').textContent=fields.company.value
  paint(document.querySelector('#sampleHeader'),fields.header_color.value)
  paint(document.querySelector('#sampleButton'),fields.primary_color.value)
}
for(const picker of form.querySelectorAll('[data-picker]')){
  const text=fields[picker.dataset.picker]
  picker.oninput=()=>{text.value=picker.value}
  text.oninput=()=>{if(text.validity.valid) picker.value=text.value}
}
form.oninput=previewDesign
previewDesign()
function previewLogo(){
  const file=fields.logo.files[0]
  fields.logo.setCustomValidity(file?.size>5242880?'Maximal 5 MB erlaubt.':'')
  if(file && fields.remove_logo) fields.remove_logo.checked=false
  if(!file || !fields.logo.validity.valid){
    image.hidden=!original || !!fields.remove_logo?.checked
    if(original)image.src=original
    return
  }
  const reader=new FileReader()
  reader.onload=()=>{
    if(fields.logo.files[0]===file){image.src=reader.result;image.hidden=false}
  }
  reader.readAsDataURL(file)
}
fields.logo.onchange=previewLogo
if(fields.remove_logo) fields.remove_logo.onchange=()=>{
  if(fields.remove_logo.checked) fields.logo.value=''
  previewLogo()
}
function syncDesignSource(){
  const central=fields.central.checked && fields.central.dataset.enabled==='1'
  form.querySelector('fieldset').disabled=central
  form.querySelector('#sampleHeader').hidden=central
  const sample=form.querySelector('.brand-sample')
  if(sample)sample.hidden=!central
}
fields.central.onchange=syncDesignSource
syncDesignSource()
