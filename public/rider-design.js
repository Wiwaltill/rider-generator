'use strict'
const riderStyles={
  standard:{name:'Standard',header:'standard',accent:'#202020',ink:'#202020',paper:'#f7fafc',columns:false,
    titleFont:'Helvetica',headingFont:'Helvetica',bodyFont:'Helvetica',titleWeight:700,headingWeight:700,bodyWeight:400},
  classic:{name:'Klassisch',header:'classic',accent:'#1059bd',ink:'#152b44',paper:'#f7fafc',columns:false},
  lime:{name:'Limette',header:'inline',accent:'#809615',ink:'#242122',paper:'#f7fafc',columns:true},
  ocean:{name:'Ozean',header:'center',accent:'#0085b5',ink:'#152b44',paper:'#f7fafc',columns:true}
}
function standardLayout(){
  const {name,...preset}=riderStyles.standard
  return {...preset,logo:'',size:20,showName:true}
}
function riderDesign(project){
  if(!project[5]){
    const {name,...defaults}=riderStyles.classic
    project[5]={...defaults,columns:true,logo:'',size:20,showName:true}
  }
  // Older layouts used the title settings for all section headings.
  const style=project[5]
  if(!style.headingFont){
    style.headingFont=style.titleFont||'Sans'
    if(style.titleWeight!=null)style.headingWeight=style.titleWeight
  }
  return style
}
function luminance(color){
  const [r,g,b]=color.slice(1).match(/../g).map(channel=>{
    const value=parseInt(channel,16)/255
    return value<=.04045?value/12.92:((value+.055)/1.055)**2.4
  })
  return .2126*r+.7152*g+.0722*b
}
function legibleText(color){
  return luminance(color)>.18?'#152b44':'#ffffff'
}
const sizeControls={
  titleSize:['Titel',12,44],
  headingSize:['Überschriften',9,24],
  bodySize:['Fließtext',8,16],
  footerSize:['Fußzeile',6,12]
}
function typeSizes(project){
  const style=riderDesign(project),long=longEdition(project),plain=style.header==='standard'
  return {
    titleSize:style.titleSize??(plain?(long?28:18):long?34:style.header==='classic'?16:26),
    headingSize:style.headingSize??(plain?12:11),
    bodySize:style.bodySize??(plain?10.5:long?10:9.5),
    footerSize:style.footerSize??8
  }
}
function sizePanel(){
  return `<fieldset class="border rounded p-3 mb-3">
    <legend class="float-none w-auto h6 px-1">Schriftgrößen</legend>
    ${Object.entries(sizeControls).map(([key,[label,min,max]])=>`
      <label class="d-flex justify-content-between" for="${key}">${label}<output id="${key}Value" for="${key}"></output></label>
      <input class="form-range" type="range" id="${key}" min="${min}" max="${max}" step="0.5">`).join('')}
    <button id="resetSizes" class="btn btn-sm btn-outline-secondary">Schriftgrößen zurücksetzen</button>
  </fieldset>`
}
const layoutColors={accent:'Akzentfarbe',paper:'Bühnenhintergrund'}
const textColors={titleColor:'Titel',headingColor:'Überschriften',bodyColor:'Fließtext',footerColor:'Fußzeile'}
function typeColors(project){
  const style=riderDesign(project)
  return {
    titleColor:style.titleColor??(!longEdition(project) && style.header==='classic'?style.accent:style.ink),
    headingColor:style.headingColor??style.accent,
    bodyColor:style.bodyColor??style.ink,
    footerColor:style.footerColor??'#666666'
  }
}
function colorFields(labels,values){
  return Object.entries(labels).map(([key,label])=>
    `<div class="col-sm-6"><label for="hex-${key}">${label}</label>
    <div class="input-group mt-1">
      <input type="color" class="form-control form-control-color flex-grow-0" aria-label="${label} auswählen" data-swatch="${key}" value="${values[key]}">
      <input class="form-control" id="hex-${key}" value="${values[key].toUpperCase()}" maxlength="7" pattern="#[a-fA-F0-9]{6}" required>
    </div></div>`).join('')
}
function designEditor(style){
  const presets=Object.entries(riderStyles).map(([key,item])=>
    `<button class="btn btn-outline-secondary" data-style="${key}"><span class="style-dot"></span>${item.name}</button>`).join('')
  return `<section class="bg-body-tertiary rounded p-3 mb-3" id="layoutPanel">
    <label class="fw-semibold mb-2" for="layoutChoices">Meine Layoutvorlagen</label>
    <div class="d-flex flex-wrap gap-2">
      <select class="form-select" id="layoutChoices"></select>
      <button class="btn btn-primary" id="applyLayout" disabled>Übernehmen</button>
      <button class="btn btn-outline-danger" id="removeLayout" disabled>Löschen</button>
    </div>
    <div class="form-text">Übernehmen ersetzt das aktuelle Layout inklusive Logo. Alle Texte bleiben erhalten.</div>
    <label class="mt-3 w-100">Aktuelles Layout als Vorlage speichern
      <input id="layoutName" class="form-control mt-1" maxlength="80" placeholder="Kunde oder Vorlagenname"></label>
    <button class="btn btn-outline-primary mt-2" id="saveLayout">Vorlage speichern</button>
    <div class="small mt-1" id="layoutStatus" role="status"></div>
    </section>
    ${fontPanel()}
    ${sizePanel()}
    <fieldset class="border rounded p-3 mb-3">
      <legend class="float-none w-auto h6 px-1">Schriftfarben</legend>
      ${style.logo?'<p class="form-text mt-0 mb-2" id="paletteHint" role="status">Logofarben werden ermittelt …</p>':''}
      <div class="row g-2">${colorFields(textColors,typeColors(active()))}</div>
      <button id="resetColors" class="btn btn-sm btn-outline-secondary mt-3">Schriftfarben zurücksetzen</button>
    </fieldset>
    <h3 class="h6">Grunddesigns</h3>
    <div class="d-flex flex-wrap gap-2 mb-3">${presets}</div>
    <label class="w-100">Kundenlogo<input class="form-control" id="customerLogo" type="file" accept="image/png,image/jpeg,image/webp"></label>
    <div class="form-text">PNG, JPEG oder WebP bis 5 MB. Transparente Logos am besten als PNG hochladen.</div>
    <label class="mt-2"><input class="form-check-input" id="autoLogoColors" type="checkbox" checked> Farben beim Hochladen aus dem Logo übernehmen</label>
    <div class="form-text">Passt Akzent und Grundschrift an. Bühnenhintergrund und eigene Schriftfarben bleiben erhalten.</div>
    <div id="logoMessage" role="status" class="small mt-1"></div>
    ${style.logo?`<div class="d-flex flex-wrap align-items-center gap-2 my-2"><img class="logo-preview bg-white rounded border p-1" src="${escapeText(style.logo)}" alt="Kundenlogo">
       <button class="btn btn-sm btn-outline-primary" id="logoColors">Logofarben übernehmen</button>
       <button class="btn btn-sm btn-outline-danger" id="clearLogo">Entfernen</button></div>
       <label class="w-100">Maximale Logohöhe <output id="heightLabel">${style.size} mm</output>
       <input type="range" class="form-range" min="10" max="36" id="logoHeight" value="${style.size}"></label>
       <label><input id="showName" class="form-check-input" type="checkbox" ${style.showName?'checked':''}> Produktionsname zusätzlich zum Logo</label>`:''}
    <label class="w-100 mt-3">Kopfzeile der Kompaktfassung<select class="form-select" id="headerStyle" aria-describedby="headerHint" ${longEdition(active())?'disabled':''}>
       ${[['standard','Standard ohne Linie'],['classic','Klassisch mit Linie'],['inline','Logo neben dem Titel'],['center','Logo über dem Titel']].map(([key,name])=>`<option value="${key}" ${style.header===key?'selected':''}>${name}</option>`).join('')}
    </select></label>
    <div class="form-text" id="headerHint">${longEdition(active())?'Die Langfassung hat ein eigenes Deckblatt.':'Bestimmt die Anordnung von Logo und Titel auf der ersten Seite.'}</div>
    <div class="row g-3 my-1">${colorFields(layoutColors,style)}</div>
    <button type="button" class="btn btn-sm btn-outline-secondary mt-2" id="neutralStage">Bühnenhintergrund zurücksetzen</button>
    <label class="mt-3"><input type="checkbox" class="form-check-input" id="paired" ${longEdition(active())?'disabled':''} ${style.columns?'checked':''}> Kompakt · Kurze Textbausteine paarweise nebeneinander</label>
    <p class="form-text">Lange Texte und Bausteine mit Unterschriftszeile bleiben über die volle Breite.</p>`
}
// Group similar shades so anti-aliasing and JPEG noise do not split a brand color.
function logoPalette(image){
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,256/Math.max(image.width,image.height))
  canvas.width=Math.max(1,Math.round(image.width*scale))
  canvas.height=Math.max(1,Math.round(image.height*scale))
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0,canvas.width,canvas.height)
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
  const bins=new Map()
  for(let i=0;i<pixels.length;i+=4){
    const alpha=pixels[i+3]/255
    if(alpha<.25)continue
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
    if(Math.min(r,g,b)>240)continue
    const key=(r>>5)*64+(g>>5)*8+(b>>5)
    if(!bins.has(key))bins.set(key,{weight:0,sum:[0,0,0]})
    const bin=bins.get(key)
    bin.weight+=alpha
    for(let n=0;n<3;n++)bin.sum[n]+=pixels[i+n]*alpha
  }
  if(!bins.size)return null
  const colors=[...bins.values()].map(({weight,sum})=>{
    const rgb=sum.map(channel=>Math.round(channel/weight))
    const chroma=Math.max(...rgb)-Math.min(...rgb)
    return {rgb,score:weight*(1+chroma/24)}
  }).sort((a,b)=>b.score-a.score)
  const hex=rgb=>'#'+rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')
  function darken(rgb,limit){
    while(luminance(hex(rgb))>limit)rgb=rgb.map(v=>v*.96)
    return hex(rgb)
  }
  // Keep distinct original tones, including bright ones the automatic layout darkens.
  const tones=[]
  for(const {rgb,score} of colors){
    if(tones.length===6 || score<colors[0].score*.015)break
    if(tones.every(tone=>Math.hypot(...tone.map((v,i)=>v-rgb[i]))>=42))tones.push(rgb)
  }
  const main=colors[0].rgb
  const dark=colors.find(c=>c.score>=colors[0].score*.05 && luminance(hex(c.rgb))<.08)
  return {
    swatches:tones.map(hex),
    accent:darken(main,.18),
    ink:darken(dark?.rgb??main,.055)
  }
}
async function colorsFromLogo(url){
  const image=new Image()
  image.src=url
  await image.decode()
  return logoPalette(image)
}
async function resizeLogo(file){
  if(file.size>5*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type))
    throw Error('Bitte PNG, JPEG oder WebP bis 5 MB auswählen.')
  const bitmap=await createImageBitmap(file)
  try{
    const canvas=document.createElement('canvas')
    for(const max of [1200,900,640]){
      const scale=Math.min(1,max/bitmap.width,max*.6/bitmap.height)
      canvas.width=Math.max(1,Math.round(bitmap.width*scale))
      canvas.height=Math.max(1,Math.round(bitmap.height*scale))
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
      const url=canvas.toDataURL(file.type==='image/jpeg'?'image/jpeg':'image/png',.92)
      if(url.length<=900000)return url
    }
    throw Error('Das Logo ist zu groß. Bitte ein kleineres Bild auswählen.')
  }finally{bitmap.close()}
}
function bindTemplates(kind,content,onLoad){
  const suffix=kind==='stage'?'Stage':'Layout'
  const select=$('#'+kind+'Choices'),name=$('#'+kind+'Name'),status=$('#'+kind+'Status')
  const apply=$('#apply'+suffix),remove=$('#remove'+suffix),create=$('#save'+suffix)
  select.onchange=()=>{apply.disabled=remove.disabled=!select.value}
  async function request(operation){
    const panel=$('#'+kind+'Panel')
    create.disabled=true
    panel.inert=operation!=='list'
    if(operation==='load')$('aside').inert=true
    status.textContent='Bitte warten …'
    try{
      const response=await fetch('?action='+kind+'Template',{
        method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':$('[name=csrf]').value},
        body:JSON.stringify(operation==='create'?{operation,name:name.value,[kind]:kind==='stage' && active()[6]?{size:active()[6],items:content}:content}:{operation,id:Number(select.value)})
      })
      if(response.status===401){status.textContent='Anmeldung erforderlich.';riderLoginRequired();return}
      if(!response.ok)throw Error(response.status===409?'Name bereits vergeben.':'Vorlagen konnten nicht verarbeitet werden.')
      const result=await response.json()
      if(!panel.isConnected)return
      if(operation==='load'){
        onLoad(result)
        return
      }
      select.replaceChildren(new Option(result.items.length?'Vorlage auswählen':'Noch keine eigenen Vorlagen',''))
      for(const item of result.items)select.add(new Option(item.name,item.id))
      select.value=result.selected??''
      select.disabled=!result.items.length
      select.onchange()
      if(operation==='create')name.value=''
      status.textContent=({create:'Vorlage gespeichert.',delete:'Vorlage gelöscht.'})[operation]||''
      if(status.textContent){PortalToast(status.textContent);status.textContent=''}
    }catch(error){status.textContent=error.message;PortalToast(error.message,'danger')}
    finally{create.disabled=kind==='stage' && !content.length;panel.inert=false;if(operation==='load')$('aside').inert=false}
  }
  create.onclick=()=>{
    if(!name.value.trim()){status.textContent='Bitte einen Namen eingeben.';name.focus();return}
    request('create')
  }
  apply.onclick=()=>{
    if(kind==='stage' && content.length){
      confirmDelete('„'+select.selectedOptions[0].textContent+'“ ersetzt alle Elemente auf der Bühne. Andere Rider-Inhalte bleiben erhalten.',
        ()=>request('load'),'Bühnenplan ersetzen?','Ersetzen')
    }else request('load')
  }
  remove.onclick=()=>confirmDelete(select.selectedOptions[0].textContent,()=>request('delete'))
  request('list')
}
function logoShade(base,percent){
  const target=percent<0?0:255
  return '#'+base.slice(1).match(/../g).map(channel=>{
    const value=parseInt(channel,16)
    return Math.round(value+(target-value)*Math.abs(percent)/100).toString(16).padStart(2,'0')
  }).join('')
}
function logoSwatchGroup(palette,label,choose){
  const group=document.createElement('div')
  group.className='logo-palette mt-2'
  group.setAttribute('role','group')
  group.setAttribute('aria-label','Logofarben für '+label)
  const tones=new Map()
  const originals=new Set(palette.swatches)
  for(const [row,base] of palette.swatches.entries()){
    for(const [column,percent] of [-65,-40,-20,0,35,65,90].entries()){
      const color=logoShade(base,percent)
      if(tones.has(color) || (percent && originals.has(color)))continue
      const button=document.createElement('button')
      button.type='button'
      button.className=percent?'logo-tone rounded':'logo-tone rounded-circle'
      button.dataset.tone=color
      button.style.gridArea=(row+1)+' / '+(column+1)
      button.style.backgroundColor=color
      button.style.color=legibleText(color)
      const variant=percent?Math.abs(percent)+' % '+(percent<0?'dunkler':'heller'):'Original'
      button.title=base.toUpperCase()+' · '+variant+(percent?' · '+color.toUpperCase():'')
      button.setAttribute('aria-label',label+' in '+button.title)
      button.onclick=()=>choose(color)
      tones.set(color,button)
      group.append(button)
    }
  }
  return group
}
async function showLogoSwatches(logo){
  const hint=$('#paletteHint')
  let palette
  try{palette=await colorsFromLogo(logo)}
  catch{hint.textContent='Die Logofarben konnten nicht ermittelt werden.';return}
  if(!hint.isConnected)return
  if(!palette){hint.textContent='Keine geeigneten Logofarben erkannt.';return}
  hint.textContent='Jede Reihe zeigt eine Logofarbe in der Mitte, dunklere Töne links und hellere rechts.'
  for(const [key,label] of Object.entries({...textColors,...layoutColors})){
    const input=$('[data-swatch="'+key+'"]')
    const group=logoSwatchGroup(palette,label,color=>{input.value=color;input.oninput()})
    group.dataset.logoPalette=key
    const warning=document.createElement('small')
    warning.className='form-text d-block'
    warning.setAttribute('role','status')
    input.closest('.input-group').after(group,warning)
    function sync(){
      for(const button of group.children)button.setAttribute('aria-pressed',String(button.dataset.tone===input.value))
      warning.textContent=key!=='paper' && luminance(input.value)>.18?'Geringer Kontrast auf Weiß.':''
    }
    input.addEventListener('change',sync)
    sync()
  }
}
function bindDesign(style){
  bindFonts(style)
  bindTemplates('layout',style,result=>{
    clearInlineFonts(style)
    delete style.footerFont
    delete style.footerWeight
    delete style.bodyFont
    delete style.titleFont
    delete style.headingFont
    delete style.headingWeight
    delete style.titleWeight
    delete style.bodyWeight
    for(const key of Object.keys(sizeControls))delete style[key]
    for(const key of Object.keys(textColors))delete style[key]
    Object.assign(style,result)
    refresh()
  })
  const changed=()=>{preview();save()}
  function syncSizes(){
    for(const [key,value] of Object.entries(typeSizes(active()))){
      $('#'+key).value=value
      $('#'+key+'Value').value=value.toLocaleString('de-DE')+' pt'
    }
  }
  syncSizes()
  for(const key of Object.keys(sizeControls)){
    $('#'+key).oninput=e=>{
      style[key]=Number(e.target.value)
      syncSizes()
      changed()
    }
  }
  $('#resetSizes').onclick=()=>{
    for(const key of Object.keys(sizeControls))delete style[key]
    syncSizes()
    changed()
  }
  function resetColors(){
    for(const key of Object.keys(textColors))delete style[key]
  }
  $('#resetColors').onclick=()=>{resetColors();refresh()}
  for(const button of document.querySelectorAll('[data-style]')){
    button.querySelector('.style-dot').style.backgroundColor=riderStyles[button.dataset.style].accent
    button.onclick=()=>{
      const {name,...preset}=riderStyles[button.dataset.style]
      if(style.logo && style.header==='classic' && preset.header!=='classic')style.showName=false
      resetColors()
      if(preset.bodyFont)clearInlineFonts(style)
      Object.assign(style,preset)
      refresh()
    }
  }
  function syncInheritedColors(){
    for(const [key,value] of Object.entries(typeColors(active()))){
      if(style[key])continue
      const input=$('[data-swatch="'+key+'"]')
      input.value=value
      input.dispatchEvent(new Event('change'))
      $('#hex-'+key).value=value.toUpperCase()
    }
  }
  for(const swatch of document.querySelectorAll('[data-swatch]')){
    const key=swatch.dataset.swatch
    const code=$('#hex-'+key)
    swatch.oninput=()=>{
      style[key]=swatch.value
      if(key==='accent')syncInheritedColors()
      code.value=swatch.value.toUpperCase()
      swatch.dispatchEvent(new Event('change'))
      changed()
    }
    code.oninput=()=>{
      code.classList.toggle('is-invalid',!code.validity.valid)
      if(code.validity.valid){
        style[key]=swatch.value=code.value.toLowerCase()
        if(key==='accent')syncInheritedColors()
        swatch.dispatchEvent(new Event('change'))
        changed()
      }
    }
    code.onblur=()=>{code.value=swatch.value.toUpperCase();code.classList.remove('is-invalid')}
  }
  $('#neutralStage').onclick=()=>{
    const input=$('[data-swatch="paper"]')
    input.value=riderStyles.classic.paper
    input.oninput()
  }
  $('#headerStyle').onchange=e=>{style.header=e.target.value;syncInheritedColors();syncSizes();changed()}
  $('#paired').onchange=e=>{style.columns=e.target.checked;changed()}
  if(style.logo){
    showLogoSwatches(style.logo)
    $('#clearLogo').onclick=()=>{style.logo='';style.showName=true;refresh()}
    $('#showName').onchange=e=>{style.showName=e.target.checked;changed()}
    $('#logoHeight').oninput=e=>{
      style.size=Number(e.target.value)
      $('#heightLabel').textContent=style.size+' mm'
      changed()
    }
  }
  if(style.logo)$('#logoColors').onclick=()=>applyLogo()
  $('#customerLogo').onchange=e=>{
    const file=e.target.files[0]
    if(file)applyLogo(file)
  }
  async function applyLogo(file){
    const message=$('#logoMessage')
    message.textContent='Logo wird vorbereitet …'
    $('#pdf').disabled=true
    $('#copy').disabled=true
    $('aside').inert=true
    try{
      const logo=file?await resizeLogo(file):style.logo
      const automatic=!file || $('#autoLogoColors').checked
      const palette=automatic?await colorsFromLogo(logo):null
      style.logo=logo
      if(palette){
        const {accent,ink}=palette
        Object.assign(style,{accent,ink})
      }
      if(file && style.header!=='classic')style.showName=false
      refresh()
      $('#autoLogoColors').checked=automatic
      if(automatic)$('#logoMessage').textContent=palette?'Logofarben übernommen.':'Keine geeignete Logofarbe erkannt. Die Farben bleiben unverändert.'
    }catch(error){
      message.classList.add('text-danger')
      message.textContent=error instanceof DOMException?'Das Bild konnte nicht gelesen werden.':error.message
      $('#customerLogo').value=''
    }finally{
      $('aside').inert=false
      $('#pdf').disabled=false
      $('#copy').disabled=dirty||sending
    }
  }
}
// Keep hidden list blocks in stored riders, including their custom titles.
function longEdition(project){return project[0][6]==='long'}
function visibleBlock([kind]){
  return kind==='1' || kind==='text'
}
function blockText(value){
  return Array.isArray(value)?value.join('\n\n'):value
}
function byMHz(a,b){
  return Number(a.mhz.replace(',','.'))-Number(b.mhz.replace(',','.'))
}
function radioLines(radio){
  if(!radio)return ''
  return radio.channels.filter(channel=>channel.selected).sort(byMHz).map(({name,mhz,kind})=>
    !radio.showNames?mhz+' MHz':
    [kind==='reserve'?'Reserve':kind==='coordination'?'Koordination':'',name,mhz+' MHz']
      .filter(Boolean).join(' · ')).join('\n')
}
function sectionText([,,text,,radio]){
  const notes=blockText(text)
  if(!radio)return notes
  // Imported labels are plain data, never rich text instructions.
  const lines=plainRadioLines(radio)
  return [notes,lines].filter(value=>value.trim()).join('\n\n')
}
function plainRadioLines(radio){
  return radioLines(radio).replaceAll('[','［').replaceAll('*','∗').replaceAll('++','＋＋')
}
function sectionGroups(project){
  const visible=project[4].filter(visibleBlock)
    .map(row=>{
      const result=[row[0],row[1],sectionText(row),row[3]]
      const radio=row[4]
      if(radio?.columns>1 && radio.channels.some(c=>c.selected)){
        result.push({columns:radio.columns,notes:blockText(row[2]),lines:plainRadioLines(radio).split('\n')})
      }
      return result
    })
    .filter(([kind,,text])=>kind==='text'?text.trim():project[Number(kind)].length)
  if(longEdition(project)){
    const ordered=visible.filter(row=>row[0]==='text').concat(visible.filter(row=>row[0]==='1'))
    return ordered.map((row,i)=>{
      if(i===0 || row[0]==='1')row[3]='1'
      return [row]
    })
  }
  const short=([kind,label,text,,grid])=>!grid && kind==='text' && label.length<=34 && text.length<=440 && text.split('\n').length<=10 && !text.includes('___')
  const groups=[]
  for(let i=0;i<visible.length;i++){
    const row=visible[i],next=visible[i+1]
    if(project[5].columns && short(row) && next && !next[3] && short(next)){
      groups.push([row,next])
      i++
    }else groups.push([row])
  }
  return groups
}
function footerDetails(version,date){
  return [version.trim()?'Version '+version.trim():'',date.split('-').reverse().join('.')].filter(Boolean).join(' · ')
}
function paperHeader(style,name){
  const logo=style.logo?`<img alt="Kundenlogo" src="${escapeText(style.logo)}">`:''
  const title='<h1>'+escapeText(name||'Neue Produktion')+'</h1>'
  if(['standard','classic'].includes(style.header))return `<div class="kicker"><strong>Technical Rider</strong></div>${logo}${!logo||style.showName?title:''}`
  return `<div class="customer-heading ${style.header}">${logo}<strong>Technical Rider</strong></div>
    ${!logo||style.showName?title:''}`
}
