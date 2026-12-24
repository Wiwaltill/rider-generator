'use strict'
// One star switches italic, two bold, three both. ++ toggles underline. Only paired markers
// within the same paragraph count, so stray stars remain literal text.
// Only complete, same-line style pairs are formatting.
function styleSpans(line,key){
  const pattern=key==='font'?/\[font=((?:Helvetica|Arial|Sans|Serif|Mono|Roboto|NotoSerif|NotoSansMono|[a-f0-9]{32}(?:,(?:[a-f0-9]{32})?){0,3})(?::(?:[1-9]\d{0,2}|1000))?)\]|\[\/font\]/g:
    key==='size'?/\[size=([89]|[12]\d|3[0-5]|(?:[89]|[12]\d|3[0-5])\.5|36)\]|\[\/size\]/g:/\[color=(#[\da-fA-F]{6})\]|\[\/color\]/g
  const spans=[]
  let open
  for(const match of line.matchAll(pattern)){
    if(match[1])open={start:match.index,from:match.index+match[0].length,[key]:key==='size'?Number(match[1]):key==='font'?match[1]:match[1].toLowerCase()}
    else if(open){
      spans.push({...open,to:match.index,end:match.index+match[0].length})
      open=null
    }
  }
  return spans
}
function textRuns(text){
  const runs=[]
  for(const [index,line] of text.split('\n').entries()){
    if(index)runs.push({text:'\n',mode:0})
    const markers=[],open={}
    for(const match of line.matchAll(/\*+|\+{2,}/g)){
      const length=match[0].length,start=match.index,end=start+length
      const underline=match[0][0]==='+'
      if(underline?length!==2:length>3)continue
      const marker={start,end,mode:0}
      for(const bit of underline?[4]:[1,2]){
        if(!underline && !(length&bit))continue
        if(open[bit] && start && !/\s/.test(line[start-1])){
          open[bit].mode|=bit
          marker.mode|=bit
          delete open[bit]
        }else if(end<line.length && !/\s/.test(line[end]))open[bit]=marker
      }
      markers.push(marker)
    }
    for(const key of ['color','size','font']){
      for(const span of styleSpans(line,key)){
        markers.push({start:span.start,end:span.from,key,value:span[key]},{start:span.to,end:span.end,key})
      }
    }
    markers.sort((a,b)=>a.start-b.start)
    let from=0,mode=0
    const style={}
    for(const marker of markers){
      if(marker.key){
        if(marker.start>from)runs.push({text:line.slice(from,marker.start),mode,from,...style})
        style[marker.key]=marker.value
        from=marker.end
        continue
      }
      if(!marker.mode)continue
      const width=marker.mode===4?2:marker.mode
      const unused=marker.end-marker.start-width
      const end=marker.start+(mode&marker.mode?0:unused)
      if(end>from)runs.push({text:line.slice(from,end),mode,from,...style})
      mode^=marker.mode
      from=end+width
    }
    if(from<line.length)runs.push({text:line.slice(from),mode,from,...style})
  }
  return runs
}
function formatButtons(hidden=false){
  return `<span data-format-tools ${hidden?'hidden':''}>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-bold aria-label="Fett" title="Fett (Cmd/Strg + B)"><i class="bi bi-type-bold"></i></button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-italic aria-label="Kursiv" title="Kursiv (Cmd/Strg + I)"><i class="bi bi-type-italic"></i></button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-underline aria-label="Unterstreichen" title="Unterstreichen (Cmd/Strg + U)"><i class="bi bi-type-underline"></i></button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-ink aria-label="Schriftfarbe" aria-haspopup="dialog" title="Schriftfarbe"><i class="bi bi-palette"></i></button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-inline-size aria-label="Schriftgröße" aria-haspopup="dialog" title="Schriftgröße">Aa</button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-inline-font aria-label="Schriftart" aria-haspopup="dialog" title="Schriftart und Schriftstärke">Schriftart</button>
  </span>`
}
function toggleFormat(input,bit){
  let {selectionStart:start,selectionEnd:end,value}=input
  const selected=value.slice(start,end)
  if(selected.trim()){
    start+=selected.length-selected.trimStart().length
    end-=selected.length-selected.trimEnd().length
  }
  // Include matching delimiters around a selection so each style can be
  // toggled independently, regardless of the order it was applied in.
  let a=start,b=end
  while(a>0 && b<value.length && start-a<5){
    const token=value.slice(a-2,a)==='++'?'++':'*'
    if(!value.slice(0,a).endsWith(token) || !value.startsWith(token,b))break
    a-=token.length
    b+=token.length
  }
  const lines=value.slice(a,b).split('\n')
  function unpack(line){
    const [,before,body,after]=line.match(/^(\s*)(.*?)(\s*)$/)
    let inner=body,mode=0
    while(inner.length>=2){
      const token=inner.startsWith('++')?'++':'*'
      if(!inner.startsWith(token) || !inner.endsWith(token) || inner.length<2*token.length)break
      if((token==='++' && (mode&4)) || (token==='*' && (mode&3)===3))return {before,inner:body,after,mode:0}
      const middle=inner.slice(token.length,-token.length)
      if(token==='++' ? middle.includes('++') : /[^*]\*+[^*]/.test(middle))break
      mode+=token==='++'?4:1
      inner=middle
    }
    return {before,inner,after,mode}
  }
  const parts=lines.map(unpack)
  const clear=parts.every(part=>!part.inner && lines.length>1 || (part.mode&bit))
  let padding=0
  const replacement=parts.map(({before,inner,after,mode})=>{
    if(!inner && lines.length>1)return before+after
    const next=clear?mode&~bit:mode|bit
    const stars='*'.repeat(next&3),underline=next&4?'++':''
    padding=stars.length+underline.length
    return before+underline+stars+inner+stars+underline+after
  }).join('\n')
  if(lines.length>1)padding=0
  if(input.maxLength>=0 && value.length-(b-a)+replacement.length>input.maxLength){
    PortalToast('Für diese Formatierung ist der Text zu lang.','warning')
    return
  }
  input.setRangeText(replacement,a,b)
  input.focus({preventScroll:true})
  input.setSelectionRange(a+padding,a+replacement.length-padding)
  input.dispatchEvent(new Event('input',{bubbles:true}))
}
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented || event.isComposing || event.altKey || !(event.metaKey || event.ctrlKey))return
  const key=event.key.toLowerCase()
  if(!['b','i','u'].includes(key) || !event.target.matches('#editor textarea[data-index],form[action="?action=template"] textarea'))return
  event.preventDefault()
  if(!event.repeat)toggleFormat(event.target,{i:1,b:2,u:4}[key])
})
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-format-tools] button')
  if(!button)return
  const target=button.closest('[data-format-tools]').nextElementSibling
  const input=target.matches('textarea')?target:target.querySelector('textarea')
  if(button.hasAttribute('data-inline-font'))return chooseStyle(input,'font')
  if(button.hasAttribute('data-ink'))return chooseStyle(input,'color')
  if(button.hasAttribute('data-inline-size'))return chooseStyle(input,'size')
  toggleFormat(input,button.hasAttribute('data-underline')?4:button.hasAttribute('data-bold')?2:1)
})

// Split existing spans at the selection boundaries instead of nesting tags.
function setStyleRange(text,start,end,key,setting){
  let result='',first,last
  function append(value,ink,selected){
    if(!value)return
    if(ink)result+='['+key+'='+ink+']'
    if(selected)first??=result.length
    result+=value
    if(selected)last=result.length
    if(ink)result+='[/'+key+']'
  }
  let offset=0
  for(const line of text.split('\n')){
    if(offset)result+='\n'
    if(start>=offset+line.length || end<=offset){
      result+=line
    }else{
      const spans=styleSpans(line,key)
      let from=0
      function segment(a,b,ink){
        let left=Math.max(a,Math.min(b,start-offset))
        let right=Math.max(a,Math.min(b,end-offset))
        // Keep matching emphasis markers with their text when formatting it.
        if(left<right){
          const prefix=line.slice(a,left),suffix=line.slice(right,b)
          if(/^[*+]{1,5}$/.test(prefix) && prefix===Array.from(suffix).reverse().join('')){left=a;right=b}
        }
        append(line.slice(a,left),ink,false)
        append(line.slice(left,right),setting,true)
        append(line.slice(right,b),ink,false)
      }
      for(const span of spans){
        segment(from,span.start,null)
        segment(span.from,span.to,span[key])
        from=span.end
      }
      segment(from,line.length,null)
    }
    offset+=line.length+1
  }
  return {result,first,last}
}
function chooseStyle(input,key){
  const {value,selectionStart:start,selectionEnd:end}=input
  if(!value.slice(start,end).trim()){
    input.focus({preventScroll:true})
    return PortalToast('Bitte zuerst eine Textpassage markieren.','info')
  }
  const project=input.closest('#editor')?active():null
  const sizing=key==='size'
  const choosingFont=key==='font'
  const logo=key==='color' && project?.[5]?.logo
  const fallback=project?typeColors(project).bodyColor:'#202020'
  const lineStart=value.lastIndexOf('\n',start-1)+1
  const lineEnd=value.indexOf('\n',start)
  const current=styleSpans(value.slice(lineStart,lineEnd<0?undefined:lineEnd),key)
    .find(span=>lineStart+span.start<=start && lineStart+span.end>=end)
  const dialog=document.createElement('dialog')
  dialog.className='border-0 rounded-3 bg-body text-body shadow p-3'
  dialog.setAttribute('aria-labelledby','inkTitle')
  dialog.innerHTML=`<div class="d-flex align-items-center justify-content-between mb-3">
    <h2 class="h5 mb-0" id="inkTitle">${choosingFont?'Schriftart und Schriftstärke':sizing?'Schriftgröße':'Schriftfarbe'}</h2>
    <button class="btn-close" aria-label="Schließen" type="button"></button>
  </div>
  <div class="mb-3 text-break" id="inkSample"></div>
  <div id="inkPalette" class="mb-3" hidden></div>
  <form>
    ${choosingFont?`<label class="form-label" for="passageFamily">Schriftfamilie</label>
    <select class="form-select" id="passageFamily" required><option value="">Familie auswählen</option></select>
    <div class="mt-3" id="passageWeights" hidden>
      <label for="passageWeight">Schriftstärke <output for="passageWeight"></output></label>
      <input type="range" class="form-range" id="passageWeight" aria-describedby="passageWeightNote">
      <div class="form-text" id="passageWeightNote"></div>
    </div>`:sizing?`<label class="form-label" for="passageSize">Schriftgröße in pt</label>
    <input id="passageSize" type="number" class="form-control" min="8" max="36" step="0.5" required>
    <div class="form-text">8 bis 36 pt in Schritten von 0,5 pt</div>`:`
    <label for="inkHex" class="form-label">Eigene Farbe</label>
    <div class="input-group">
      <input id="inkPicker" class="form-control form-control-color" type="color" aria-label="Farbe wählen">
      <input id="inkHex" class="form-control" required pattern="#?[0-9a-fA-F]{6}" maxlength="7" placeholder="#123456">
    </div>`}
    <div class="form-text" role="status"></div>
    <div class="d-flex flex-wrap justify-content-end gap-2 mt-3">
      <button type="button" class="btn btn-outline-secondary" data-clear-ink>${choosingFont?'Standardschrift':sizing?'Standardgröße':'Standardfarbe'}</button>
      <button class="btn btn-primary" type="submit">Übernehmen</button>
    </div>
  </form>`
  const picker=dialog.querySelector('#inkPicker'),hex=dialog.querySelector('#inkHex')
  const sample=dialog.querySelector('#inkSample'),palette=dialog.querySelector('#inkPalette')
  const message=dialog.querySelector('[role=status]')
  sample.classList.add('bg-white','p-2','rounded','border')
  sample.textContent=textRuns(value.slice(start,end)).map(run=>run.text).join('').slice(0,160)
  function sync(color){
    sample.style.color=color
    picker.value=color
    for(const tone of palette.querySelectorAll('[data-tone]'))tone.setAttribute('aria-pressed',String(tone.dataset.tone===picker.value))
    message.textContent=project && luminance(color)>.18?'Geringer Kontrast auf Weiß.':''
  }
  function apply(setting){
    const {result,first,last}=setStyleRange(value,start,end,key,setting)
    if(first==null){message.textContent='Bitte Text innerhalb der Formatierung markieren.';return}
    if(input.maxLength>=0 && result.length>input.maxLength){message.textContent='Für diese Formatierung ist der Text zu lang.';return}
    dialog.close()
    input.setRangeText(result,0,value.length)
    input.focus({preventScroll:true})
    input.setSelectionRange(first,last)
    input.dispatchEvent(new Event('input',{bubbles:true}))
  }
  const size=dialog.querySelector('#passageSize')
  const family=dialog.querySelector('#passageFamily')
  if(family){
    const panel=dialog.querySelector('#passageWeights'),slider=panel.querySelector('input')
    const submit=dialog.querySelector('[type=submit]')
    const layout=project?riderDesign(project):{}
    const [files,setting]=(current?.font||layout.bodyFont||(project?'Sans':'Helvetica')).split(':')
    const ids=files.split(',').filter(Boolean)
    const line=value.slice(lineStart,lineEnd<0?undefined:lineEnd)
    const mode=textRuns(line).find(run=>run.from+run.text.length>start-lineStart)?.mode||0
    const groups=new Map()
    submit.disabled=true
    family.onchange=()=>{
      const group=groups.get(family.value)
      panel.hidden=submit.disabled=!group
      if(!group)return
      const selected=group.find(c=>c.id===ids[0])
      const italic=!!(mode&1)
      const matching=group.filter(c=>!!c.italic===italic)
      const cuts=matching.length?matching:group
      const target=selected?Number(setting)||(current?400:layout.bodyWeight??400):400
      const read=configureWeight(slider,panel.querySelector('output'),panel.querySelector('.form-text'),cuts,target)
      function update(){
        const weight=read()
        const token=passageToken(group,weight)+(weight===400?'':':'+weight)
        family.dataset.token=token
        previewPassage(sample,token,mode)
      }
      slider.oninput=update
      update()
    }
    const populate=async items=>{
      const choices=await fontFamilies(items)
      // Shared riders can reference cuts outside the current user's own library.
      if(!choices.some(group=>group.some(c=>c.id===ids[0]))){
        if(!current)ids.push(layout.italicFont,layout.boldFont,layout.boldItalicFont)
        const shared=await Promise.all([...new Set(ids.filter(Boolean))].map(async id=>
          familyCut({id,name:(await riderFont(id)).name})))
        choices.push(shared)
      }
      for(const group of choices){
        const token=passageToken(group)
        const selected=group.some(c=>c.id===ids[0])
        groups.set(token,group)
        family.add(new Option(group[0].name,token,false,selected))
      }
      family.onchange()
    }
    fontRequest('list').then(data=>data.items).catch(()=>{
      message.textContent='Eigene Schriften konnten nicht geladen werden.'
      return []
    }).then(populate).catch(error=>{message.textContent=error.message})
  }else if(sizing){
    size.value=current?.size??(project?typeSizes(project).bodySize:10.5)
    size.oninput=()=>{if(size.validity.valid)sample.style.fontSize=size.value+'pt'}
    size.oninput()
  }else{
    picker.oninput=()=>{hex.value=picker.value.toUpperCase();sync(picker.value)}
    hex.oninput=()=>{if(hex.validity.valid)sync('#'+hex.value.replace('#',''))}
    picker.value=current?.color||fallback
    picker.oninput()
  }
  dialog.querySelector('form').onsubmit=event=>{event.preventDefault();apply(family?family.dataset.token:sizing?size.valueAsNumber:picker.value)}
  dialog.querySelector('[data-clear-ink]').onclick=()=>apply(null)
  dialog.querySelector('.btn-close').onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
  if(size){size.focus();size.select()}
  if(logo){
    palette.hidden=false
    palette.textContent='Logofarben werden ermittelt …'
    colorsFromLogo(logo).then(colors=>{
      if(!dialog.open)return
      palette.textContent=colors?'Logofarben':'Keine geeigneten Logofarben erkannt.'
      if(colors){
        const group=logoSwatchGroup(colors,'Schriftfarbe',apply)
        group.dataset.logoPalette='passage'
        palette.append(group)
        sync(picker.value)
      }
    }).catch(()=>{palette.textContent='Logofarben konnten nicht ermittelt werden.'})
  }
}
