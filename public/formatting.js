'use strict'
// One star switches italic, two bold, three both. ++ toggles underline. Only paired markers
// within the same paragraph count, so stray stars remain literal text.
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
    let from=0,mode=0
    for(const marker of markers){
      if(!marker.mode)continue
      const width=marker.mode===4?2:marker.mode
      const unused=marker.end-marker.start-width
      const end=marker.start+(mode&marker.mode?0:unused)
      if(end>from)runs.push({text:line.slice(from,end),mode})
      mode^=marker.mode
      from=end+width
    }
    if(from<line.length)runs.push({text:line.slice(from),mode})
  }
  return runs
}
function formatButtons(hidden=false){
  return `<span data-format-tools ${hidden?'hidden':''}>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-bold aria-label="Fett" title="Fett (Cmd/Strg + B)"><i class="bi bi-type-bold"></i></button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-italic aria-label="Kursiv" title="Kursiv (Cmd/Strg + I)"><i class="bi bi-type-italic"></i></button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-underline aria-label="Unterstreichen" title="Unterstreichen (Cmd/Strg + U)"><i class="bi bi-type-underline"></i></button>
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
  toggleFormat(target.matches('textarea')?target:target.querySelector('textarea'),button.hasAttribute('data-underline')?4:button.hasAttribute('data-bold')?2:1)
})
