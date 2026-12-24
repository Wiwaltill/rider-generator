'use strict'
// One star switches italic, two bold, three both. Only paired markers
// within the same paragraph count, so stray stars remain literal text.
function textRuns(text){
  const runs=[]
  for(const [index,line] of text.split('\n').entries()){
    if(index)runs.push({text:'\n',mode:0})
    const markers=[],open={}
    for(const match of line.matchAll(/\*+/g)){
      const length=match[0].length,start=match.index,end=start+length
      if(length>3)continue
      const marker={start,end,mode:0}
      for(const bit of [1,2]){
        if(!(length&bit))continue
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
      const unused=marker.end-marker.start-marker.mode
      const end=marker.start+(mode&marker.mode?0:unused)
      if(end>from)runs.push({text:line.slice(from,end),mode})
      mode^=marker.mode
      from=end+marker.mode
    }
    if(from<line.length)runs.push({text:line.slice(from),mode})
  }
  return runs
}
function formatButtons(hidden=false){
  return `<span data-format-tools ${hidden?'hidden':''}>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-bold aria-label="Fett" title="Fett (Cmd/Strg + B)"><i class="bi bi-type-bold"></i></button>
    <button type="button" class="btn btn-sm btn-outline-secondary mb-1" data-italic aria-label="Kursiv" title="Kursiv (Cmd/Strg + I)"><i class="bi bi-type-italic"></i></button>
  </span>`
}
function toggleFormat(input,bit){
  let {selectionStart:start,selectionEnd:end,value}=input
  const selected=value.slice(start,end)
  if(selected.trim()){
    start+=selected.length-selected.trimStart().length
    end-=selected.length-selected.trimEnd().length
  }
  // Treat a selection including the delimiters just like its inner text.
  const wrapped=value.slice(start,end).match(/^(\*{1,3})([^*\n]+)\1$/)
  if(wrapped){
    start+=wrapped[1].length
    end-=wrapped[1].length
  }
  const left=value.slice(0,start).match(/\*+$/)?.[0].length||0
  const right=value.slice(end).match(/^\*+/)?.[0].length||0
  const marks='*'.repeat(bit)
  const remove=(left&bit) && (right&bit)
  const text=value.slice(start,end)
  let replacement=remove?text:marks+text+marks
  let shift=remove?-bit:bit
  if(text.includes('\n')){
    const lines=text.split('\n')
    const clear=lines.every(line=>{
      const body=line.trim()
      if(!body)return true
      const count=body.match(/^\*+/)?.[0].length||0
      return (count&bit) && body.length>2*count && body.endsWith('*'.repeat(count))
    })
    replacement=lines.map(line=>line.replace(/^(\s*)(\S.*?)(\s*)$/,(all,before,body,after)=>
      before+(clear?body.slice(bit,-bit):marks+body+marks)+after)).join('\n')
    shift=0
  }
  const a=shift<0?start-bit:start,b=shift<0?end+bit:end
  if(input.maxLength>=0 && value.length-(b-a)+replacement.length>input.maxLength){
    PortalToast('Für diese Formatierung ist der Text zu lang.','warning')
    return
  }
  input.setRangeText(replacement,a,b)
  input.focus({preventScroll:true})
  input.setSelectionRange(start+shift,shift?end+shift:start+replacement.length)
  input.dispatchEvent(new Event('input',{bubbles:true}))
}
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented || event.isComposing || event.altKey || !(event.metaKey || event.ctrlKey))return
  const key=event.key.toLowerCase()
  if(!['b','i'].includes(key) || !event.target.matches('#editor textarea[data-index],form[action="?action=template"] textarea'))return
  event.preventDefault()
  if(!event.repeat)toggleFormat(event.target,key==='b'?2:1)
})
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-format-tools] button')
  if(!button)return
  const target=button.closest('[data-format-tools]').nextElementSibling
  toggleFormat(target.matches('textarea')?target:target.querySelector('textarea'),button.hasAttribute('data-bold')?2:1)
})
