'use strict'
const systemFonts={Helvetica:['Helvetica','Helvetica-Bold'],Arial:['Arial','Arial Bold']}
const variableFamilies={Roboto:'Roboto',NotoSerif:'Noto Serif',NotoSansMono:'Noto Sans Mono'}
const staticFamilies=['Helvetica','Arial','Sans','Serif','Mono']
const bundledFonts=[...staticFamilies,...Object.keys(variableFamilies)]
function effectiveFamily(style,field){
  return style[field]||(field==='footerFont' && style.bodyFont)||'Sans'
}
function roleWeight(style,field){
  if(field==='footerFont')return style.footerWeight??(style.footerFont?400:style.bodyWeight??400)
  return style[weightKey(field)]??(field==='bodyFont'?400:700)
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
  if(response.status===401 && typeof riderLoginRequired==='function')riderLoginRequired()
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
function riderFont(id='Sans',bold=false,italic=false){
  const bundled=bundledFonts.includes(id)
  const key='Rider'+id+(staticFamilies.includes(id) && bold?'Bold':'Regular')+(italic?'Italic':'')
  if(!loadedFonts.has(key)){
    const loading=(async()=>{
      let content,name,range,cut
      if(bundled){
        const family=systemFonts[id]?'Sans':id
        if(variableFamilies[id])range=[100,900]
        const suffix=italic?(bold?'BoldItalic':'Italic'):(bold?'Bold':'Regular')
        const response=await fetch(range?'fonts/'+id+(italic?'-Italic':'')+'.ttf':'jspdf/Liberation'+family+'-'+suffix+'.ttf')
        if(!response.ok)throw Error('Schriftdatei fehlt.')
        content=fontBase64(new Uint8Array(await response.arrayBuffer()))
      }else{
        ;({content,name,range,cut}=await fontRequest('load',{id}))
      }
      const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0))
      const local=!italic && systemFonts[id]?.[bold?1:0]
      const face=local?await new FontFace(key,`local("${local}")`).load().catch(()=>new FontFace(key,bytes).load())
                      :await new FontFace(key,bytes).load()
      document.fonts.add(face)
      return {content,key,name,range,cut}
    })()
    loadedFonts.set(key,loading)
    loading.catch(()=>loadedFonts.delete(key))
  }
  return loadedFonts.get(key)
}
function weightKey(field){return field.replace('Font','Weight')}
function usesBold(style,field){
  return roleWeight(style,field)>=550
}
function fontWeight(style,field,[min,max]){
  return Math.max(min,Math.min(max,roleWeight(style,field)))
}
// Retain only the current cut per text role while editing the same document.
const currentCuts=new Map()
async function pdfFont(style,field,italic=false){
  const font=await riderFont(effectiveFamily(style,field),usesBold(style,field),italic)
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
  for(const field of ['bodyFont','titleFont','headingFont','footerFont']){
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
  return `<div class="col-sm-6">
    <label class="w-100">${label}<select class="form-select mt-1" id="${field}" disabled></select></label>
    <div hidden class="mt-2">
      <label for="${key}">Schriftstärke</label> <output for="${key}"></output>
      <input id="${key}" aria-label="Schriftstärke ${label}" type="range" class="form-range" step="1" aria-describedby="${key}Note">
      <div class="form-text mt-0" id="${key}Note"></div>
      <label hidden><input type="checkbox" class="form-check-input" id="${field}Italic"> Kursiv</label>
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
      ${fontControl('footerFont','Fußzeile')}
    </div>
    <p class="form-text mb-0">Die Regler zeigen nur verfügbare Stärken der gewählten Familie. Für Arial nutzt das PDF wie bisher Liberation Sans.</p>
    <details class="mt-3"><summary>Eigene Schriften hochladen</summary>
      ${fontUploadFields()}
      <button id="applyWeights" class="btn btn-primary mt-2" hidden>Regular für Text und Bold für Titel und Überschriften übernehmen</button>
    </details>
    <div id="fontStatus" class="small mt-2" role="status"></div>
  </section>`
}
// The stored id always points to the exact file, including for shared riders.
async function familyCut(item){
  const match=item.name.match(/^(.+) · ((?:Variabel |\d{1,4}\b).*)$/)
  let cut=match?.[2]
  // Earlier uploads sometimes omitted the lower bound of a variable axis.
  if(!cut || (cut.startsWith('Variabel') && !cut.includes('–')))cut=(await riderFont(item.id)).cut
  const [min,max=min]=cut.match(/\d+/g)?.map(Number)||[]
  if(!min || max<min || max>1000)throw Error('Ungültiger Gewichtsbereich für '+item.name)
  return {id:item.id,name:match?.[1]||item.name,min,max,italic:cut.endsWith(' Italic')}
}
function closestCut(cuts,weight){
  const distance=cut=>Math.max(0,cut.min-weight,weight-cut.max)
  return cuts.slice().sort((a,b)=>distance(a)-distance(b) || (a.max-a.min)-(b.max-b.min) || a.min-b.min)[0]
}
function clearInlineFonts(style){
  delete style.italicFont
  delete style.boldFont
  delete style.boldItalicFont
}
function boldWeight(weight){return weight<700?700:Math.min(1000,weight+100)}
function inlineFonts(family,current,weight){
  const selected={}
  const slanted=family.filter(c=>c.italic)
  const heavier=cuts=>closestCut(cuts.filter(c=>c.max>weight),boldWeight(weight))
  const bold=heavier(family.filter(c=>c.italic===current.italic))
  const italic=closestCut(slanted,weight)
  const both=heavier(slanted)
  if(italic && !current.italic)selected.italicFont=italic.id
  if(bold)selected.boldFont=bold.id
  if(both && !current.italic)selected.boldItalicFont=both.id
  return selected
}
function weightOptions(cuts){
  const values=new Set()
  for(const {min,max} of cuts)for(let i=min;i<=max;i++)values.add(i)
  return [...values].sort((a,b)=>a-b)
}
function configureWeight(input,output,note,cuts,target){
  const weights=weightOptions(cuts)
  const index=weights.reduce((best,w,i)=>Math.abs(w-target)<Math.abs(weights[best]-target)?i:best,0)
  const step=weights[1]-weights[0]
  const sparse=weights.some((w,i)=>i && w-weights[i-1]!==step)
  input.min=sparse?0:weights[0]
  input.max=sparse?weights.length-1:weights.at(-1)
  input.step=sparse?1:step||1
  input.disabled=weights.length===1
  input.value=sparse?index:weights[index]
  note.textContent=weights.length>12?cuts.map(c=>c.min===c.max?c.min:c.min+'–'+c.max).join(' · '):weights.join(' · ')
  return ()=>{
    const weight=sparse?weights[Number(input.value)]:Number(input.value)
    output.value=weight
    input.setAttribute('aria-valuetext',String(weight))
    return weight
  }
}
async function fontFamilies(items){
  const families=bundledFonts.map(id=>{
    const name=variableFamilies[id]||(systemFonts[id]?id:'Liberation '+id)
    return variableFamilies[id]?[{id,name,min:100,max:900}]:[400,700].map(w=>({id,name,min:w,max:w}))
  })
  const uploaded=new Map()
  for(const cut of await Promise.all(items.map(familyCut))){
    if(!uploaded.has(cut.name))uploaded.set(cut.name,[])
    uploaded.get(cut.name).push(cut)
  }
  families.push(...uploaded.values())
  return families
}
// Store the selected cuts so shared riders do not depend on the viewer's library.
function passageToken(family,weight=400){
  const normal=family.filter(c=>!c.italic)
  const base=closestCut(normal.length?normal:family,weight)
  if(bundledFonts.includes(base.id))return base.id
  const cuts=inlineFonts(family,base,weight)
  return [base.id,cuts.italicFont,cuts.boldFont===base.id?null:cuts.boldFont,cuts.boldItalicFont].join(',').replace(/,+$/,'')
}
function passageFace(token,mode){
  const [files,setting]=token.split(':')
  const [base,italic,bold,both]=files.split(',')
  const weight=Number(setting)||400
  const bundled=bundledFonts.includes(base)
  const id=[base,italic,bold,both||bold||italic][mode&3]||base
  return {id,weight:mode&2?Math.min(variableFamilies[base]?900:1000,boldWeight(weight)):weight,italic:bundled && !!(mode&1) && base!=='NotoSansMono'}
}
async function previewPassage(el,token,mode=0){
  const {id,weight,italic}=passageFace(token,mode)
  el.dataset.passageFont=token
  try{
    const font=await riderFont(id,weight>=550,italic)
    if(el.dataset.passageFont!==token)return
    el.style.fontFamily=font.key
    el.style.fontSynthesis='none'
    el.style.fontVariationSettings=font.range?'"wght" '+weight:''
  }catch{el.title='Schrift nicht verfügbar.'}
}
function bindFonts(style){
  const panel=$('#fontPanel'),status=$('#fontStatus')
  const controls=[$('#titleFont'),$('#headingFont'),$('#bodyFont'),$('#footerFont')]
  function configure(select,family,current,commit){
    const field=select.id,key=weightKey(field),input=$('#'+key)
    const container=input.parentElement,output=container.querySelector('output')
    const italic=$('#'+field+'Italic')
    const normal=family.filter(c=>!c.italic),slanted=family.filter(c=>c.italic)
    italic.checked=current?current.italic:!normal.length
    italic.parentElement.hidden=!normal.length || !slanted.length
    const cuts=italic.checked?slanted:normal
    const target=current && current.min===current.max?current.min:roleWeight(style,field)
    container.hidden=false
    const note=$('#'+key+'Note')
    const readWeight=configureWeight(input,output,note,cuts,target)
    if(!normal.length)note.textContent+=' · Kursiv'
    function choose(update){
      const weight=readWeight()
      if(!update)return
      const cut=closestCut(cuts,weight)
      style[field]=cut.id
      style[key]=weight
      select.selectedOptions[0].value=cut.id
      if(field==='bodyFont'){
        clearInlineFonts(style)
        if(!bundledFonts.includes(cut.id))Object.assign(style,inlineFonts(family,cut,weight))
        if(!style.footerFont){
          const footer=$('#footerFont')
          footer.selectedIndex=select.selectedIndex
          footer.selectedOptions[0].value=cut.id
          configure(footer,family,cut,false)
        }
      }
      previewFonts($('article'),style)
      save()
    }
    input.oninput=()=>choose(true)
    italic.onchange=()=>configure(select,family,closestCut(italic.checked?slanted:normal,Number(output.value)),true)
    choose(commit)
  }
  async function populate({items}){
    const families=await fontFamilies(items)
    for(const select of controls){
      const id=effectiveFamily(style,select.id)
      const choices=families.slice()
      if(!choices.some(group=>group.some(c=>c.id===id))){
        const font=await riderFont(id)
        choices.push([await familyCut({id,name:font.name})])
      }
      const options=choices.map(group=>{
        const current=group.find(c=>c.id===id)
        const option=new Option(group[0].name,current?.id||group[0].id)
        if(!bundledFonts.includes(group[0].id))option.dataset.family=group[0].name
        return option
      })
      select.replaceChildren(...options)
      select.value=id
      select.disabled=false
      const family=choices[select.selectedIndex]
      const current=bundledFonts.includes(id)?null:family.find(c=>c.id===id)
      configure(select,family,current,false)
      select.onchange=()=>{
        style[select.id]=select.value
        delete style[weightKey(select.id)]
        configure(select,choices[select.selectedIndex],null,true)
      }
    }
  }
  const apply=$('#applyWeights')
  bindFontUpload(panel,populate,(result,family)=>{
    const regular=result.items.find(item=>item.name===family+' · 400 Regular')
    const bold=result.items.find(item=>item.name===family+' · 700 Bold')
    if(!regular || !bold)return
    apply.hidden=false
    apply.onclick=()=>{
      for(const select of controls){
        if(select.id==='footerFont')continue
        select.selectedIndex=Array.from(select.options).findIndex(option=>option.dataset.family===family)
        select.onchange()
      }
      apply.hidden=true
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
