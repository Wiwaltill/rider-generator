'use strict'
// Read only named frequency columns. A report can contain several RF zones,
// each with its own headers and separate primary and backup tables.
function frequencyReport(text){
  function rows(separator){
    const records=[]
    let row=[],value='',quoted=false
    for(let i=0;i<text.length;i++){
      const ch=text[i]
      if(ch==='"' && (quoted || !value.trim())){
        if(quoted && text[i+1]==='"'){value+='"';i++}
        else quoted=!quoted
      }else if(!quoted && (ch===separator || ch==='\n')){
        row.push(value.trim())
        value=''
        if(ch==='\n'){records.push(row);row=[]}
      }else value+=ch
    }
    if(quoted)return []
    row.push(value.trim())
    records.push(row)
    return records
  }
  text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  const header=/^(?:(?:rf|channel|operating)\s*)?(?:frequency|freq\.?|(?:funk|kanal)?frequenz)\s*(?:[[(]?\s*(?:[kmg]?hz)\s*[\])]?)?$/i
  for(const separator of [';',',','\t']){
    const lines=[]
    let index=-1,name=-1,unit='MHz',skipped=0,backup=false
    for(const row of rows(separator)){
      const freq=row.findIndex(cell=>header.test(cell))
      if(freq>=0){
        index=freq
        name=row.findIndex(cell=>/^(channel\s*name|kanalname|name|channel label)$/i.test(cell))
        unit=row[index].match(/[kmg]?hz/i)?.[0]||'MHz'
        continue
      }
      const fields=row.filter(Boolean)
      if(fields.length===1 && /^(backup|reserve|ersatz|primary|primär|haupt)/i.test(fields[0]) && /frequen/i.test(fields[0])){
        backup=/^(backup|reserve|ersatz)/i.test(fields[0])
        continue
      }
      if(index<0 || !row[index])continue
      const match=row[index].match(/^(\d{1,10}(?:[.,]\d{1,9})?)\s*([kmg]?hz)?$/i)
      if(!match){if(fields.length>1 || /\d.*hz/i.test(row[index]))skipped++;continue}
      const units={hz:'Hz',khz:'kHz',mhz:'MHz',ghz:'GHz'}
      const label=(row[name]||'').replace(/\s+/g,' ')
      const value=match[1].replace('.',',')+' '+units[(match[2]||unit).toLowerCase()]
      lines.push((backup?'Reserve · ':'')+(label?label+' · ':'')+value)
    }
    if(lines.length)return {lines,skipped}
  }
  throw Error('Keine Frequenzspalte mit Werten gefunden. Bitte den Inventarbericht als CSV exportieren.')
}

function frequencyImport(){
  return `<details class="mt-2" data-frequency-import>
    <summary class="small fw-semibold">Shure Wireless Workbench · CSV importieren</summary>
    <p class="form-text">In Wireless Workbench unter Reports → Inventory report als CSV exportieren. Ohne Einheit gilt MHz. Die Datei wird nur im Browser gelesen.</p>
    <input class="form-control" type="file" accept=".csv,text/csv" aria-label="Inventarbericht als CSV">
    <div class="small mt-2" role="status"></div>
    <div hidden>
      <textarea class="form-control my-2" rows="5" aria-label="Importvorschau"></textarea>
      <button type="button" class="btn btn-sm btn-outline-primary">An Freitext anhängen</button>
    </div>
  </details>`
}

function bindFrequencyImport(panel){
  const file=panel.querySelector('input'),status=panel.querySelector('[role=status]')
  const draft=panel.querySelector('textarea'),apply=panel.querySelector('button')
  file.onchange=async()=>{
    const source=file.files[0]
    draft.parentElement.hidden=true
    status.textContent=''
    if(!source)return
    try{
      if(!/\.csv$/i.test(source.name) || source.size>2*1024*1024)
        throw Error('Bitte einen CSV-Inventarbericht bis 2 MB auswählen.')
      const bytes=new Uint8Array(await source.arrayBuffer())
      if(!panel.isConnected || source!==file.files[0])return
      const encoding=bytes[0]===255 && bytes[1]===254?'utf-16le':bytes[0]===254 && bytes[1]===255?'utf-16be':'utf-8'
      const {lines,skipped}=frequencyReport(new TextDecoder(encoding).decode(bytes))
      draft.value=lines.join('\n')
      status.textContent=lines.length+' erkannt · '+skipped+' Zeilen übersprungen. Bitte Frequenzen und Einheiten vor der Übernahme prüfen.'
      draft.parentElement.hidden=false
    }catch(error){status.textContent=error.message}
  }
  apply.onclick=()=>{
    if(!draft.value.trim())return
    const input=panel.closest('[data-section]').querySelector('[data-part] textarea')
    if(!input){status.textContent='Bitte zuerst einen Textbaustein hinzufügen.';return}
    if(input.hidden)input.closest('[data-part]').querySelector('[data-edit-part]').click()
    input.value+=(input.value && !input.value.endsWith('\n')?'\n':'')+draft.value.trim()
    input.dispatchEvent(new Event('input',{bubbles:true}))
    input.focus()
    file.value=draft.value=''
    draft.parentElement.hidden=true
    status.textContent='Frequenzen übernommen.'
  }
}
