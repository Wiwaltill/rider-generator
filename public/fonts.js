'use strict'
const systemFonts={Helvetica:['Helvetica','Helvetica-Bold'],Arial:['Arial','Arial Bold']}
const variableFamilies={Roboto:'Roboto',NotoSerif:'Noto Serif',NotoSansMono:'Noto Sans Mono'}
const alternatives={Helvetica:'Roboto',Arial:'Roboto',Sans:'Roboto',Serif:'NotoSerif',Mono:'NotoSansMono'}
const bundledFonts=[...Object.keys(alternatives),...Object.keys(variableFamilies)]
function effectiveFamily(style,field){
  const id=style[field]||'Sans'
  const weight=style[weightKey(field)]
  return alternatives[id] && weight!=null && weight!==400 && weight!==700?alternatives[id]:id
}
const loadedFonts=new Map()
const fontChanges=typeof BroadcastChannel==='function'?new BroadcastChannel('rider-fonts-'+document.body.dataset.account):null
function fontBase64(bytes){
  let binary=''
  for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(binary)
}
async function fontRequest(operation,fields={}){
  const response=await fetch('?action=riderFonts',{
    method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':document.querySelector('[name=csrf]').value},
    body:JSON.stringify({operation,...fields})
  })
  if(response.status===401)riderLoginRequired()
  if(!response.ok)throw Error([404,409,422].includes(response.status)?await response.text():'Schrift nicht verfügbar.')
  return response.json()
}
function registerPdfFont(doc,content,bold,family='Rider'){
  const file=family+(bold?'Bold.ttf':'Regular.ttf')
  const weight=bold?'bold':'normal'
  doc.addFileToVFS(file,content)
  doc.addFont(file,family,weight)
  const metadata=doc.getFont(family,weight).metadata
  if(!metadata?.Unicode || !metadata.characterToGlyph(65))throw Error('Diese Schrift ist für den PDF-Export ungeeignet.')
}
function riderFont(id='Sans',bold=false){
  const bundled=bundledFonts.includes(id)
  const key='Rider'+id+(alternatives[id] && bold?'Bold':'Regular')
  if(!loadedFonts.has(key)){
    const loading=(async()=>{
      let content,name,range
      if(bundled){
        const family=systemFonts[id]?'Sans':id
        if(variableFamilies[id])range=[100,900]
        const response=await fetch(range?'fonts/'+id+'.ttf':'jspdf/Liberation'+family+'-'+(bold?'Bold':'Regular')+'.ttf')
        if(!response.ok)throw Error('Schriftdatei fehlt.')
        content=fontBase64(new Uint8Array(await response.arrayBuffer()))
      }else{
        ;({content,name,range}=await fontRequest('load',{id}))
      }
      const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0))
      const local=systemFonts[id]?.[bold?1:0]
      const face=local?await new FontFace(key,`local("${local}")`).load().catch(()=>new FontFace(key,bytes).load())
                      :await new FontFace(key,bytes).load()
      document.fonts.add(face)
      return {content,key,name,range}
    })()
    loadedFonts.set(key,loading)
    loading.catch(()=>loadedFonts.delete(key))
  }
  return loadedFonts.get(key)
}
function weightKey(field){return field.replace('Font','Weight')}
function usesBold(style,field){
  return (style[weightKey(field)]??(field==='bodyFont'?400:700))>=550
}
function fontWeight(style,field,[min,max]){
  return Math.max(min,Math.min(max,style[weightKey(field)]??(field==='bodyFont'?400:700)))
}
// Retain only the current cut per text role while editing the same document.
const currentCuts=new Map()
async function pdfFont(style,field){
  const font=await riderFont(effectiveFamily(style,field),usesBold(style,field))
  if(!font.range){
    currentCuts.delete(field)
    return font.content
  }
  const weight=fontWeight(style,field,font.range)
  const cached=currentCuts.get(field)
  if(cached?.font===font && cached.weight===weight)return cached.content
  const content=instantiateCut(font,weight)
  currentCuts.set(field,{font,weight,content})
  content.catch(()=>{if(currentCuts.get(field)?.content===content)currentCuts.delete(field)})
  return content
}
async function instantiateCut(font,weight){
  const bytes=Uint8Array.from(atob(font.content),c=>c.charCodeAt(0))
  const worker=new Worker('harfbuzz/instance.js')
  let timer
  try{
    const result=await new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('Zeitüberschreitung beim Erstellen der Schrift.')),30000)
      worker.onmessage=({data})=>data?resolve(data):reject(Error('Schriftschnitt konnte nicht erstellt werden.'))
      worker.onerror=()=>reject(Error('Schriftmodul konnte nicht geladen werden.'))
      worker.postMessage({bytes,weight},[bytes.buffer])
    })
    return fontBase64(result)
  }finally{clearTimeout(timer);worker.terminate()}
}
function previewFonts(paper,style){
  for(const field of ['bodyFont','titleFont','headingFont']){
    const id=effectiveFamily(style,field),bold=usesBold(style,field)
    riderFont(id,bold).then(({key,range})=>{
      if(effectiveFamily(style,field)!==id || bold!==usesBold(style,field) || active()[5]!==style)return
      paper.style.setProperty('--'+field,key)
      paper.style.setProperty('--'+weightKey(field),range?String(fontWeight(style,field,range)):'400')
    }).catch(()=>PortalToast('Schrift konnte nicht geladen werden. Bitte PDF-Layout prüfen.','danger'))
  }
}
function fontControl(field,label){
  const key=weightKey(field)
  return `<div class="col-md-4">
    <label class="w-100">${label}<select class="form-select mt-1" id="${field}" disabled></select></label>
    <div hidden class="mt-2">
      <label for="${key}">Schriftstärke</label> <output for="${key}"></output>
      <input id="${key}" aria-label="Schriftstärke ${label}" type="range" class="form-range" step="1" aria-describedby="${key}Note">
      <div class="form-text mt-0" id="${key}Note"></div>
    </div>
  </div>`
}
function fontUploadFields(){
  return `<p class="form-text">Wähle einen oder mehrere Schnitte derselben Familie aus. Statische oder variable TTF-Dateien mit Gewichtsachse (wght), je bis 2 MB. Nur Schriften mit Lizenz für Webnutzung, PDF-Einbettung und Weitergabe an berechtigte Rider-Nutzer hochladen.</p>
      <label class="w-100">Schriftdateien<input type="file" multiple id="fontFile" class="form-control" accept=".ttf,font/ttf"></label>
      <label class="w-100 mt-2">Familienname<input id="fontName" class="form-control" maxlength="60" placeholder="z. B. Beispiel Sans"></label>
      <button id="uploadFont" class="btn btn-outline-primary mt-2">Schriften hochladen</button>`
}
function fontPanel(){
  return `<section class="border rounded p-3 mb-3" id="fontPanel">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
      <h3 class="h6 mb-0">Schriften</h3>
      <a href="?page=design" target="_blank" rel="noopener" id="manageFonts">Schriften verwalten <i class="bi bi-box-arrow-up-right"></i></a>
    </div>
    <div class="row g-2">
      ${fontControl('titleFont','Titel')}
      ${fontControl('headingFont','Überschriften')}
      ${fontControl('bodyFont','Fließtext')}
    </div>
    <p class="form-text mb-0">Roboto, Noto Serif und Noto Sans Mono unterstützen alle Stärken von 100 bis 900. Helvetica und Liberation bieten 400 und 700. Für Arial nutzt das PDF bei diesen Stärken Liberation Sans.</p>
    <details class="mt-3"><summary>Eigene Schriften hochladen</summary>
      ${fontUploadFields()}
      <button id="applyWeights" class="btn btn-primary mt-2" hidden>Regular für Text und Bold für Titel und Überschriften übernehmen</button>
    </details>
    <div id="fontStatus" class="small mt-2" role="status"></div>
  </section>`
}
function bindFonts(style){
  const panel=$('#fontPanel'),status=$('#fontStatus')
  const controls=[$('#titleFont'),$('#headingFont'),$('#bodyFont')]
  async function updateWeight(select){
    const field=select.id,key=weightKey(field),id=select.value
    const input=panel.querySelector('#'+key)
    const container=input.parentElement,output=container.querySelector('output')
    container.hidden=true
    const bundled=bundledFonts.includes(id)
    const range=bundled?[100,900]:(await riderFont(id)).range
    if(!range || select.value!==id || !panel.isConnected)return
    input.step=alternatives[id]?100:1
    input.min=range[0]
    input.max=range[1]
    input.value=fontWeight(style,field,range)
    function describe(){
      output.value=input.value
      const family=effectiveFamily(style,field)
      container.querySelector('.form-text').textContent=family===id?'':'Für diese Stärke wird '+variableFamilies[family]+' verwendet.'
    }
    describe()
    input.oninput=()=>{
      style[key]=Number(input.value)
      describe()
      previewFonts($('article'),style)
      save()
    }
    container.hidden=false
  }
  async function populate({items}){
    for(const select of controls){
      const id=style[select.id]||'Sans'
      const options=bundledFonts.map(key=>new Option(variableFamilies[key]||(systemFonts[key]?key:'Liberation '+key),key))
      const families=new Map()
      for(const item of items){
        const match=item.name.match(/^(.+) · ((?:Variabel |\d{1,4}\b).*)$/)
        if(!match){options.push(new Option(item.name,item.id));continue}
        const family=match[1]
        if(!families.has(family)){
          const group=document.createElement('optgroup')
          group.label=family
          families.set(family,group)
          options.push(group)
        }
        families.get(family).append(new Option(item.name,item.id))
      }
      if(!bundledFonts.includes(id) && !items.some(item=>item.id===id))options.push(new Option((await riderFont(id)).name,id))
      select.replaceChildren(...options)
      select.value=id
      select.disabled=false
      updateWeight(select).catch(error=>{status.textContent=error.message})
      select.onchange=()=>{
        style[select.id]=select.value
        delete style[weightKey(select.id)]
        updateWeight(select).catch(error=>{status.textContent=error.message})
        preview()
        save()
      }
    }
  }
  const apply=$('#applyWeights')
  bindFontUpload(panel,populate,(result,family)=>{
    const regular=result.items.find(item=>item.name===family+' · 400 Regular')
    const bold=result.items.find(item=>item.name===family+' · 700 Bold')
    if(regular && bold){
      apply.hidden=false
      apply.onclick=()=>{
        delete style.bodyWeight
        delete style.titleWeight
        delete style.headingWeight
        style.bodyFont=regular.id
        style.titleFont=bold.id
        style.headingFont=bold.id
        $('#bodyFont').value=regular.id
        $('#titleFont').value=bold.id
        $('#headingFont').value=bold.id
        for(const select of controls)updateWeight(select).catch(error=>{status.textContent=error.message})
        preview()
        save()
        apply.hidden=true
      }
    }
  })
  async function reloadFonts(){
    if(!panel.isConnected)return
    try{await populate(await fontRequest('list'))}catch(error){status.textContent=error.message}
  }
  if(fontChanges)fontChanges.onmessage=reloadFonts
  else $('#manageFonts').onclick=()=>window.addEventListener('focus',reloadFonts,{once:true})
}
function bindFontUpload(panel,populate,afterUpload){
  const file=panel.querySelector('#fontFile'),name=panel.querySelector('#fontName')
  const status=panel.querySelector('#fontStatus'),apply=panel.querySelector('#applyWeights')
  file.onchange=()=>{
    const first=file.files[0]?.name||''
    const base=first.replace(/\.ttf$/i,'')
    name.value=(base.replace(/[-_ ](?:thin|(?:extra)?light|regular|medium|(?:semi|extra)?bold|black|italic|[1-9]00)(?:italic)?$/i,'')||base).slice(0,60)
    status.textContent=''
    if(apply)apply.hidden=true
  }
  async function uploadFile(selected,family){
    if(!/\.ttf$/i.test(selected.name) || selected.size>2097152)
      throw Error('Bitte eine TTF-Datei bis 2 MB auswählen.')
    const bytes=await selected.arrayBuffer()
    await new FontFace('RiderCheck',bytes).load()
    const content=fontBase64(new Uint8Array(bytes))
    registerPdfFont(new window.jspdf.jsPDF(),content,false)
    return fontRequest('upload',{content,name:family,family:true})
  }
  async function run(upload){
    panel.inert=true
    try{
      if(!upload)return await populate(await fontRequest('list'))
      const family=name.value.trim()
      if(!file.files.length || !family)throw Error('Bitte Dateien auswählen und einen Familiennamen angeben.')
      const errors=[]
      let result
      if(apply)apply.hidden=true
      for(const selected of file.files){
        status.textContent='Prüfe '+selected.name+' …'
        try{
          result=await uploadFile(selected,family)
        }catch(error){
          errors.push(selected.name+' – '+(error instanceof DOMException?'Ungültige Schriftdatei.':error.message))
        }
      }
      if(result){
        await populate(result)
        afterUpload?.(result,family)
        fontChanges?.postMessage(null)
      }
      status.textContent=(file.files.length-errors.length)+' von '+file.files.length+' gespeichert. '+errors.join(' ')
      if(!errors.length)name.value=file.value=''
    }catch(error){
      status.textContent=error instanceof DOMException?'Die Schriftdatei ist ungültig.':error.message
    }finally{panel.inert=false}
  }
  panel.querySelector('#uploadFont').onclick=()=>run(true)
  run(false)
}
