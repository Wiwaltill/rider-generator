'use strict'
const bundledFonts=['Sans','Serif','Mono']
const loadedFonts=new Map()
function fontBase64(bytes){
  let binary=''
  for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(binary)
}
async function fontRequest(operation,fields={}){
  const response=await fetch('?action=riderFonts',{
    method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':$('[name=csrf]').value},
    body:JSON.stringify({operation,...fields})
  })
  if(response.status===401)riderLoginRequired()
  if(!response.ok)throw Error([409,422].includes(response.status)?await response.text():'Schrift nicht verfügbar.')
  return response.json()
}
function registerPdfFont(doc,content,bold){
  const file=bold?'Bold.ttf':'Regular.ttf'
  const weight=bold?'bold':'normal'
  doc.addFileToVFS(file,content)
  doc.addFont(file,'Rider',weight)
  const metadata=doc.getFont('Rider',weight).metadata
  if(!metadata?.Unicode || !metadata.characterToGlyph(65))throw Error('Diese Schrift ist für den PDF-Export ungeeignet.')
}
function riderFont(id='Sans',bold=false){
  const bundled=bundledFonts.includes(id)
  const key='Rider'+id+(bundled && bold?'Bold':'Regular')
  if(!loadedFonts.has(key)){
    const loading=(async()=>{
      let content,name
      if(bundled){
        const response=await fetch('jspdf/Liberation'+id+'-'+(bold?'Bold':'Regular')+'.ttf')
        if(!response.ok)throw Error('Schriftdatei fehlt.')
        content=fontBase64(new Uint8Array(await response.arrayBuffer()))
      }else{
        ;({content,name}=await fontRequest('load',{id}))
      }
      const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0))
      const face=await new FontFace(key,bytes).load()
      document.fonts.add(face)
      return {content,key,name}
    })()
    loadedFonts.set(key,loading)
    loading.catch(()=>loadedFonts.delete(key))
  }
  return loadedFonts.get(key)
}
function previewFonts(paper,style){
  for(const [field,bold] of [['bodyFont',false],['titleFont',true]]){
    const id=style[field]
    riderFont(id,bold).then(({key})=>{
      if(style[field]===id && active()[5]===style)paper.style.setProperty('--'+field,key)
    }).catch(()=>PortalToast('Schrift konnte nicht geladen werden. Bitte PDF-Layout prüfen.','danger'))
  }
}
function fontPanel(){
  return `<section class="border rounded p-3 mb-3" id="fontPanel">
    <h3 class="h6">Schriften</h3>
    <div class="row g-2">
      <label class="col-sm-6">Titel und Überschriften<select class="form-select mt-1" id="titleFont" disabled></select></label>
      <label class="col-sm-6">Fließtext<select class="form-select mt-1" id="bodyFont" disabled></select></label>
    </div>
    <details class="mt-3"><summary>Eigene Schrift hochladen</summary>
      <p class="form-text">Statische TrueType-Datei (.ttf) bis 2 MB. Nur Schriften mit Lizenz für Webnutzung, PDF-Einbettung und Weitergabe an berechtigte Rider-Nutzer hochladen.</p>
      <label class="w-100">Schriftdatei<input type="file" id="fontFile" class="form-control" accept=".ttf,font/ttf"></label>
      <label class="w-100 mt-2">Schriftname<input id="fontName" class="form-control" maxlength="60" placeholder="Name und Schriftschnitt"></label>
      <button id="uploadFont" class="btn btn-outline-primary mt-2">Schrift hochladen</button>
    </details>
    <div id="fontStatus" class="small mt-2" role="status"></div>
  </section>`
}
function bindFonts(style){
  const panel=$('#fontPanel'),status=$('#fontStatus'),file=$('#fontFile'),name=$('#fontName')
  const controls=[$('#titleFont'),$('#bodyFont')]
  async function populate({items}){
    for(const select of controls){
      const id=style[select.id]||'Sans'
      const options=bundledFonts.map(key=>new Option('Liberation '+key,key))
      for(const item of items)options.push(new Option(item.name,item.id))
      if(!options.some(o=>o.value===id))options.push(new Option((await riderFont(id)).name,id))
      select.replaceChildren(...options)
      select.value=id
      select.disabled=false
      select.onchange=()=>{
        style[select.id]=select.value
        preview()
        save()
      }
    }
  }
  file.onchange=()=>{name.value=(file.files[0]?.name||'').replace(/\.ttf$/i,'').slice(0,60)}
  async function run(upload){
    panel.inert=true
    try{
      if(!upload)return await populate(await fontRequest('list'))
      const selected=file.files[0]
      if(!selected || !/\.ttf$/i.test(selected.name) || selected.size>2097152 || !name.value.trim())
        throw Error('Bitte eine TTF-Datei bis 2 MB und einen Namen angeben.')
      const bytes=await selected.arrayBuffer()
      await new FontFace('RiderCheck',bytes).load()
      const content=fontBase64(new Uint8Array(bytes))
      registerPdfFont(new window.jspdf.jsPDF(),content,false)
      const result=await fontRequest('upload',{content,name:name.value.trim()})
      await populate(result)
      name.value=file.value=''
      status.textContent='Schrift gespeichert. Du kannst sie jetzt oben auswählen.'
    }catch(error){
      status.textContent=error instanceof DOMException?'Die Schriftdatei ist ungültig.':error.message
    }finally{panel.inert=false}
  }
  $('#uploadFont').onclick=()=>run(true)
  run(false)
}
