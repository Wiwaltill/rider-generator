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
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-format-brush aria-pressed="false" aria-label="Formatierung übertragen" title="Formatierung übertragen"><i class="bi bi-brush"></i></button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-clear-format aria-label="Formatierung entfernen" title="Formatierung entfernen"><i class="bi bi-eraser"></i></button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-inline-size aria-label="Schriftgröße" aria-haspopup="dialog" title="Schriftgröße">Aa</button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-inline-font aria-label="Schriftart" aria-haspopup="dialog" title="Schriftart und Schriftstärke">Schriftart</button>
  </span>`
}
// The form field holds the portable rider text. Only text nodes and styles
// produced by this editor are used when converting the editable view back.
function encodeRuns(runs){
  let result='',active=0
  // At a shared boundary toggle only the changed emphasis bits. Closing and
  // reopening all stars there would produce ambiguous runs of four or more.
  function change(mode){
    const changed=active^mode
    if(active&changed&4)result+='++'
    result+='*'.repeat(changed&3)
    if(mode&changed&4)result+='++'
    active=mode
  }
  for(const {text,mode,color,size,font} of runs){
    for(const [index,part] of text.split('\n').entries()){
      if(index){change(0);result+='\n'}
      if(!part)continue
      const [,before,body,after]=part.match(/^(\s*)(.*?)(\s*)$/)
      if(before){change(0);result+=before}
      if(!body)continue
      const tags=Object.entries({color,size,font}).filter(([,v])=>v)
      if(tags.length){
        change(0)
        for(const [key,value] of tags.slice().reverse())result+='['+key+'='+value+']'
      }
      change(mode)
      result+=body
      if(tags.length || after)change(0)
      for(const [key] of tags)result+='[/'+key+']'
      result+=after
    }
  }
  change(0)
  return result
}
function passageSpan({text,mode,color,size,font}){
  const span=document.createElement('span')
  span.textContent=text
  if(mode&1)span.style.fontStyle='italic'
  if(mode&2)span.style.fontWeight='bold'
  if(mode&4)span.style.textDecoration='underline'
  if(color)span.style.color=color
  if(size)span.style.fontSize=size+'pt'
  if(font)previewPassage(span,font,mode)
  return span
}
// One listener for all fields, including dynamically added and reordered blocks.
document.addEventListener('selectionchange',()=>{
  document.activeElement?.rememberCaret?.()
  document.activeElement?.updateFormatTools?.()
})
function toolbarState(tools,box,styles,caretStyle){
  const buttons=[...tools.querySelectorAll('button')]
  const [bold,italic,underline,ink,size,font]=['bold','italic','underline','ink','inline-size','inline-font'].map(key=>tools.querySelector('[data-'+key+']'))
  const titles=new Map(buttons.map(button=>[button,button.title]))
  const swatch=document.createElement('span')
  swatch.className='format-swatch'
  ink.append(swatch)
  let last='',revision=0
  function state(button,value,detail=''){
    const mixed=value==='mixed'
    button.classList.toggle('active',value===true)
    button.classList.toggle('format-mixed',mixed)
    if(!button.hasAttribute('aria-haspopup'))button.setAttribute('aria-pressed',String(value))
    const suffix=mixed?'Gemischt':detail
    button.title=titles.get(button)+(suffix?' · '+suffix:'')
    button.setAttribute('aria-description',suffix)
  }
  function common(values){
    return values.every(v=>v===values[0])?values[0]:'mixed'
  }
  function update(){
    const sel=getSelection()
    if(!sel.rangeCount || !box.contains(sel.anchorNode) || !box.contains(sel.focusNode))return
    const range=sel.getRangeAt(0)
    let selected=[]
    if(range.collapsed){
      selected=[caretStyle(range)]
    }else{
      const walker=document.createTreeWalker(box,NodeFilter.SHOW_TEXT)
      let node
      while((node=walker.nextNode())){
        if(!range.intersectsNode(node))continue
        const start=node===range.startContainer?range.startOffset:0
        const end=node===range.endContainer?range.endOffset:node.length
        if(node.data.slice(start,end).trim())selected.push(styles.get(node.parentNode)||{})
      }
    }
    display(selected.length?selected:[{}])
  }
  function display(selected){
    const flag=bit=>common(selected.map(run=>!!(run.mode&bit)))
    const values=[flag(2),flag(1),flag(4),...['color','size','font'].map(key=>common(selected.map(run=>run[key])))]
    const signature=JSON.stringify(values)
    if(signature===last)return
    last=signature
    const version=++revision
    const [b,i,u,color,pt,token]=values
    state(bold,b)
    state(italic,i)
    state(underline,u)
    const project=box.closest('#editor')?active():null
    const layout=project?riderDesign(project):null
    const tone=color||(project?typeColors(project).bodyColor:null)
    swatch.style.backgroundColor=tone && tone!=='mixed'?tone:''
    state(ink,color==='mixed'?'mixed':!!color,tone||'Standardfarbe')
    const points=pt||(project?typeSizes(project).bodySize:null)
    size.textContent=pt==='mixed'?'—':points?String(points).replace('.',',')+' pt':'Aa'
    state(size,pt==='mixed'?'mixed':!!pt,points?size.textContent:'Standardgröße')
    const showFont=label=>{
      if(version!==revision)return
      font.textContent=label
      state(font,token==='mixed'?'mixed':!!token,label)
    }
    if(token==='mixed')return showFont('Gemischt')
    if(!token && !layout)return showFont('Schriftart')
    const [files,weight]=(token||layout.bodyFont||'Sans').split(':')
    const id=files.split(',')[0]
    const strength=Number(weight)||(token?400:layout.bodyWeight??400)
    if(bundledFonts.includes(id)){
      const name=variableFamilies[id]||(systemFonts[id]?id:'Liberation '+id)
      return showFont(name+' · '+strength)
    }
    showFont('Schriftart')
    riderFont(id).then(({name})=>familyCut({id,name})).then(cut=>{
      showFont(cut.name+' · '+Math.max(cut.min,Math.min(strength,cut.max)))
    }).catch(()=>showFont('Schrift nicht verfügbar'))
  }
  box.updateFormatTools=update
  box.addEventListener('focus',update)
  box.addEventListener('blur',()=>queueMicrotask(()=>{
    if(!document.activeElement?.closest('dialog,[data-format-tools]'))display([{}])
  }))
  display([{}])
}
// Keep only style properties, never the source text or a reference to its field.
let formatBrush=null
function setFormatBrush(style){
  formatBrush=style
  document.body.classList.toggle('painting-format',!!style)
  for(const button of document.querySelectorAll('[data-format-brush]')){
    button.classList.toggle('active',!!style)
    button.setAttribute('aria-pressed',String(!!style))
    button.title=style?'Ziel markieren · Esc zum Abbrechen':'Formatierung übertragen'
  }
}
document.addEventListener('keydown',event=>{
  if(formatBrush && event.key==='Escape'){
    event.preventDefault()
    setFormatBrush(null)
  }
})
function richField(input){
  if(input.rich)return
  const box=document.createElement('div')
  box.className=input.className+' rich-text'
  box.setAttribute('contenteditable','plaintext-only')
  if(box.contentEditable!=='plaintext-only')box.contentEditable='true'
  box.setAttribute('role','textbox')
  box.setAttribute('aria-multiline','true')
  box.setAttribute('aria-label',input.getAttribute('aria-label')||input.labels?.[0]?.firstChild?.textContent?.trim()||'Text')
  box.hidden=input.hidden
  input.hidden=true
  input.rich=box
  input.after(box)
  const tools=(input.closest('label')||input).previousElementSibling
  const styles=new WeakMap()
  let selection=[0,0],pending=null,caret={mode:0},compositionStart=null
  // A pending style lives only at this caret. No placeholder enters the text.
  function caretStyle(range){
    let node=range.startContainer
    if(node===box)node=box.childNodes[Math.max(0,range.startOffset-1)]
    caret=styles.get(node?.parentNode===box?node:node?.parentNode)||{mode:0}
    return pending||caret
  }
  toolbarState(tools,box,styles,caretStyle)
  if(formatBrush)setFormatBrush(formatBrush)
  const undo=[],redo=[]
  function render(runs=textRuns(input.value)){
    box.replaceChildren()
    for(const {text,mode,color,size,font} of runs){
      const span=passageSpan({text,mode,color,size,font})
      styles.set(span,{mode,color,size,font})
      box.append(span)
    }
  }
  function read(){
    const runs=[]
    function walk(node,style){
      if(node.nodeType===3 || node.nodeName==='BR'){
        const text=node.nodeType===3?node.data:'\n'
        const last=runs.at(-1)
        if(last && ['mode','color','size','font'].every(key=>last[key]===style[key]))last.text+=text
        else runs.push({...style,text})
      }else for(const child of node.childNodes)walk(child,styles.get(child)||style)
    }
    walk(box,{mode:0})
    return runs
  }
  function remember(typing=false){
    const sel=getSelection()
    if(!sel.rangeCount || !box.contains(sel.anchorNode) || !box.contains(sel.focusNode))return
    const range=sel.getRangeAt(0),prefix=document.createRange()
    prefix.selectNodeContents(box)
    prefix.setEnd(range.startContainer,range.startOffset)
    const start=prefix.toString().length
    if(!typing && compositionStart===null && (!range.collapsed || start!==selection[0]))pending=null
    if(range.collapsed)caretStyle(range)
    selection=[start,start+range.toString().length]
  }
  function select([start,end]){
    box.focus({preventScroll:true})
    const nodes=document.createTreeWalker(box,NodeFilter.SHOW_TEXT)
    let offset=0,node
    const range=document.createRange()
    range.selectNodeContents(box)
    let found=false
    while((node=nodes.nextNode())){
      const next=offset+node.length
      if(!found && start<=next){range.setStart(node,start-offset);found=true}
      if(end<=next){range.setEnd(node,end-offset);break}
      offset=next
    }
    const sel=getSelection()
    sel.removeAllRanges()
    sel.addRange(range)
    selection=[start,end]
    box.updateFormatTools()
  }
  function snapshot(){return {value:input.value,selection,pending}}
  function commit(value,range,redraw=true){
    if(input.maxLength>=0 && value.length>input.maxLength){
      render()
      select(selection)
      return PortalToast('Für diesen Baustein ist der Text zu lang.','warning')
    }
    if(value===input.value && !redraw)return
    input.value=value
    if(redraw){render();select(range)}
    input.dispatchEvent(new Event('input',{bubbles:true}))
  }
  function checkpoint(){
    undo.push(snapshot())
    if(undo.length>80)undo.shift()
    redo.length=0
  }
  function historyStep(back){
    const source=back?undo:redo,target=back?redo:undo
    if(!source.length)return
    target.push(snapshot())
    const state=source.pop()
    pending=state.pending
    commit(state.value,state.selection)
  }
  function partition(runs,start,end){
    const before=[],inside=[],after=[]
    let pos=0
    for(const run of runs){
      const a=Math.max(0,start-pos),b=Math.max(0,end-pos)
      const split=(dest,text)=>{if(text)dest.push({...run,text})}
      split(before,run.text.slice(0,a))
      split(inside,run.text.slice(a,b))
      split(after,run.text.slice(b))
      pos+=run.text.length
    }
    return {before,inside,after}
  }
  function format(key,bit){
    if(formatBrush && key!=='brush')setFormatBrush(null)
    remember()
    const runs=read()
    const value=runs.map(run=>run.text).join('')
    let [start,end]=selection
    if(key==='brush'){
      if(!formatBrush){
        const source=start===end?pending||caret:partition(runs,start,end).inside.find(run=>run.text.trim())
        if(!source)return PortalToast('Bitte zuerst eine Textpassage markieren.','info')
        const {mode,color,size,font}=source
        setFormatBrush({mode,color,size,font})
        select([end,end])
        PortalToast('Jetzt Zieltext markieren. Esc bricht ab.','info')
        return
      }
      const style=formatBrush
      setFormatBrush(null)
      if(start===end)return
      const {before,after}=partition(runs,start,end)
      const result=encodeRuns([...before,{...style,text:value.slice(start,end)},...after])
      if(result===input.value)return
      checkpoint()
      commit(result,[start,end])
      return
    }
    if(key==='clear'){
      if(start===end){
        pending={mode:0}
        select([start,start])
        return
      }
      const {before,inside,after}=partition(runs,start,end)
      if(!inside.some(run=>run.mode || run.color || run.size || run.font))return
      checkpoint()
      const plain={mode:0,text:value.slice(start,end)}
      commit(encodeRuns([...before,plain,...after]),[start,end])
      return
    }
    if(start===end){
      const current=pending||caret
      function prepare(setting){
        pending=bit?{...current,mode:current.mode^bit}:{...current,[key]:setting||undefined}
        select([start,start])
      }
      if(bit)prepare()
      else chooseStyle(input,key,current,'Beispieltext',prepare,()=>select([start,start]))
      return
    }
    const text=value.slice(start,end)
    if(!text.trim())return PortalToast('Bitte zuerst eine Textpassage markieren.','info')
    start+=text.length-text.trimStart().length
    end-=text.length-text.trimEnd().length
    const {before,inside,after}=partition(runs,start,end)
    function apply(setting){
      const clear=bit && inside.every(run=>!run.text.trim() || run.mode&bit)
      for(const run of inside){
        if(bit)run.mode=clear?run.mode&~bit:run.mode|bit
        else run[key]=setting||undefined
      }
      checkpoint()
      commit(encodeRuns([...before,...inside,...after]),[start,end])
    }
    if(bit)apply()
    else chooseStyle(input,key,inside[0],value.slice(start,end),apply,()=>select([start,end]))
  }
  // Wait for the end of a mouse selection. Touch and keyboard users confirm
  // with the brush after adjusting the selection handles.
  box.addEventListener('pointerup',event=>{
    if(!formatBrush || event.pointerType!=='mouse' || event.button!==0)return
    const sel=getSelection()
    if(!sel.isCollapsed && box.contains(sel.anchorNode) && box.contains(sel.focusNode))format('brush')
  })
  box.onblur=()=>remember()
  box.rememberCaret=remember
  tools.onmousedown=e=>{remember();e.preventDefault()}
  tools.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    const d=button.dataset
    if('formatBrush' in d)return format('brush')
    if('clearFormat' in d)return format('clear')
    if('bold' in d || 'italic' in d || 'underline' in d)format(null,'bold' in d?2:'italic' in d?1:4)
    else format('ink' in d?'color':'inlineSize' in d?'size':'font')
  }
  box.onkeydown=e=>{
    if(e.isComposing || e.altKey || !(e.ctrlKey || e.metaKey))return
    const key=e.key.toLowerCase(),bit={i:1,b:2,u:4}[key]
    if(!bit && key!=='z')return
    e.preventDefault()
    if(bit)format(null,bit)
    else historyStep(!e.shiftKey)
  }
  box.onbeforeinput=e=>{
    if(formatBrush)setFormatBrush(null)
    if(e.inputType.startsWith('history')){
      e.preventDefault()
      historyStep(e.inputType==='historyUndo')
    }else{
      remember()
      checkpoint()
      // Chromium may clone styled spans on replacement, triggering style-src-attr.
      // Let the browser insert into an empty field for a full-text replacement.
      if(e.inputType==='insertText' && !e.isComposing && e.data && selection[0]===0 &&
          selection[1]>0 && selection[1]===box.textContent.length){
        box.replaceChildren()
        select([0,0])
      }
    }
  }
  // Let the browser finish composing accented characters before styling them.
  box.oncompositionstart=()=>{
    remember()
    compositionStart=selection[0]
  }
  box.oncompositionend=()=>{
    const start=compositionStart
    compositionStart=null
    if(start!==null && pending)syncInput(start,true)
  }
  box.oninput=e=>{
    const start=selection[0]
    // Browsers may insert block elements for pasted lines and empty paragraphs.
    if(box.querySelector('div,p,br')){
      for(const block of box.querySelectorAll('div,p')){
        if(block.childNodes.length===1 && block.firstChild.nodeName==='BR')block.replaceChildren()
        block.replaceWith(block.previousSibling?'\n':'',...block.childNodes)
      }
      for(const br of box.querySelectorAll('br'))br.replaceWith(br.nextSibling?'\n':'')
      select([box.textContent.length,box.textContent.length])
    }
    syncInput(start,e.inputType?.startsWith('insert') && !e.isComposing && compositionStart===null)
  }
  function syncInput(start,insertedText){
    remember(true)
    let runs=read()
    const end=selection[0]
    if(pending && insertedText && end>start){
      const {before,inside,after}=partition(runs,start,end)
      if(inside.some(run=>['mode','color','size','font'].some(key=>run[key]!==pending[key]))){
        const inserted={...pending,text:inside.map(run=>run.text).join('')}
        render([...before,inserted,...after])
        select([end,end])
        runs=read()
      }
    }
    commit(encodeRuns(runs),null,false)
    box.updateFormatTools()
  }
  box.ondrop=e=>e.preventDefault()
  box.onpaste=e=>{
    e.preventDefault()
    document.execCommand('insertText',false,e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n'))
  }
  input.oninvalid=e=>{e.preventDefault();box.focus();PortalToast('Bitte Text eingeben.','info')}
  box.reload=render
  render()
}
function chooseStyle(input,key,current,text,applyStyle,cancel){
  const project=input.closest('#editor')?active():null
  const sizing=key==='size'
  const choosingFont=key==='font'
  const logo=key==='color' && project?.[5]?.logo
  const fallback=project?typeColors(project).bodyColor:'#202020'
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
  sample.textContent=text.slice(0,160)
  function sync(color){
    sample.style.color=color
    picker.value=color
    for(const tone of palette.querySelectorAll('[data-tone]'))tone.setAttribute('aria-pressed',String(tone.dataset.tone===picker.value))
    message.textContent=project && luminance(color)>.18?'Geringer Kontrast auf Weiß.':''
  }
  function apply(setting){
    dialog.close()
    applyStyle(setting)
  }
  const size=dialog.querySelector('#passageSize')
  const family=dialog.querySelector('#passageFamily')
  if(family){
    const panel=dialog.querySelector('#passageWeights'),slider=panel.querySelector('input')
    const submit=dialog.querySelector('[type=submit]')
    const layout=project?riderDesign(project):{}
    const [files,setting]=(current?.font||layout.bodyFont||(project?'Sans':'Helvetica')).split(':')
    const ids=files.split(',').filter(Boolean)
    const mode=current.mode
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
  // Restore the caret synchronously, before the next keystroke can arrive.
  function dismiss(){
    dialog.close()
    cancel()
  }
  dialog.querySelector('.btn-close').onclick=dismiss
  dialog.oncancel=event=>{event.preventDefault();dismiss()}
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
