'use strict'
const frequencyFactors={hz:1e-6,khz:1e-3,mhz:1,ghz:1e3}
function sortedFrequencies(lines){
  // Read the last explicit frequency, ignoring numbers in the channel name.
  // Stable sorting keeps equal frequencies and unparseable edits in their order.
  return lines.map(line=>{
    const values=line.matchAll(/\b(\d+(?:[.,]\d+)?)\s*([kmg]?hz)\b/gi)
    let mhz=Infinity
    for(const [,value,unit] of values)mhz=Number(value.replace(',','.'))*frequencyFactors[unit.toLowerCase()]
    return {line,mhz}
  }).sort((a,b)=>a.mhz-b.mhz).map(entry=>entry.line)
}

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
    if(lines.length)return {lines:sortedFrequencies(lines),skipped}
  }
  throw Error('Keine Frequenzspalte mit Werten gefunden. Bitte den Inventarbericht als CSV exportieren.')
}

function frequencyShow(text){
  if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('Showdateien mit XML-Deklarationen für Dokumenttypen oder Entitäten werden nicht unterstützt.')
  const xml=new DOMParser().parseFromString(text,'application/xml')
  if(xml.querySelector('parsererror') || xml.documentElement.localName!=='show')
    throw Error('Keine lesbare Wireless-Workbench-Showdatei. Bitte eine .shw-Datei auswählen.')

  // WWB stores inventory tuning and coordination values in kHz. Never scan
  // arbitrary frequency tags: they also occur in exclusions and scan ranges.
  function mhz(node){
    const value=node.textContent.trim()
    if(!/^\d{1,10}(?:[.,]\d+)?$/.test(value))return null
    const unit=(node.getAttribute('units')||node.getAttribute('unit')||'kHz').toLowerCase()
    const factor=frequencyFactors[unit]
    const frequency=Number(value.replace(',','.'))*factor
    if(!Number.isFinite(frequency) || frequency<.000001)return null
    return frequency.toLocaleString('de-DE',{minimumFractionDigits:3,maximumFractionDigits:6,useGrouping:false})+' MHz'
  }
  const lines=[],seen=new Set(),extra=[]
  let skipped=0,duplicates=0
  for(const node of xml.querySelectorAll('show > inventory > device > channel > frequency')){
    const value=mhz(node)
    if(!value){skipped++;continue}
    const name=node.parentElement.querySelector(':scope > channel_name')?.textContent.trim().replace(/\s+/g,' ')
    if(seen.has(value))duplicates++
    seen.add(value)
    lines.push((name||'Kanal '+(lines.length+1))+' · '+value)
  }
  for(const node of xml.querySelectorAll('show > coordinated_data_root > mic_channels > freq_entry > value')){
    const value=mhz(node)
    if(!value){skipped++;continue}
    if(seen.has(value))continue
    seen.add(value)
    extra.push('Koordination · '+value)
  }
  if(!lines.length && !extra.length)throw Error('Keine unterstützten Funkfrequenzen in der Show gefunden.')
  return {lines:sortedFrequencies(lines),skipped,extra:sortedFrequencies(extra),duplicates}
}

function frequencyImport(){
  return `<details class="mt-2" data-frequency-import>
    <summary class="small fw-semibold">Shure Wireless Workbench · Show oder CSV importieren</summary>
    <p class="form-text">Showdatei (.shw, bis 20 MB) oder Inventarbericht (.csv, bis 2 MB) auswählen. Die Datei wird nur im Browser gelesen. CSV ohne Einheit wird als MHz gelesen.</p>
    <input class="form-control" type="file" accept=".shw,.csv,text/csv" aria-label="Showdatei oder CSV-Inventarbericht">
    <div class="small mt-2" role="status"></div>
    <div data-radio-selection hidden>
      <div data-radio-groups></div>
      <div class="d-flex align-items-center gap-2 flex-wrap mt-2">
        <button type="button" class="btn btn-sm btn-outline-primary" data-append-report disabled>Auswahl an Freitext anhängen</button>
        <output class="small text-body-secondary"></output>
      </div>
    </div>
  </details>`
}

function bindFrequencyImport(panel){
  const file=panel.querySelector('[type=file]'),status=panel.querySelector('[role=status]')
  const selection=panel.querySelector('[data-radio-selection]'),groups=panel.querySelector('[data-radio-groups]')
  const apply=panel.querySelector('[data-append-report]'),count=panel.querySelector('output')
  const rows=[]
  function selectedLines(){
    return rows.filter(row=>row.check.checked).map(row=>row.input.value.trim()).filter(Boolean)
  }
  function update(){
    const total=selectedLines().length
    count.textContent=total+' von '+rows.length+' ausgewählt'
    apply.disabled=!total
  }
  function addGroup(title,lines,checked){
    if(!lines.length)return
    const group=document.createElement('fieldset')
    group.className='mt-3'
    group.innerHTML=`<legend class="fs-6 fw-semibold mb-1"></legend>
      <label class="form-check small"><input type="checkbox" class="form-check-input" data-select-all> Alle auswählen</label>
      <div class="frequency-list overflow-auto border rounded"></div>`
    group.querySelector('legend').textContent=title
    const all=group.querySelector('[data-select-all]'),list=group.querySelector('.frequency-list')
    const members=lines.map((line,i)=>{
      const row=document.createElement('div')
      row.className='d-flex align-items-center gap-2 p-2'
      row.innerHTML=`<input type="checkbox" class="form-check-input mt-0 flex-shrink-0" data-radio-channel>
        <input type="text" class="form-control form-control-sm">`
      const check=row.querySelector('[type=checkbox]'),input=row.querySelector('[type=text]')
      input.value=line
      input.setAttribute('aria-label',title+' · Eintrag '+(i+1))
      check.checked=checked
      check.setAttribute('aria-label',line)
      input.oninput=()=>{
        check.setAttribute('aria-label',input.value.trim()||'Leerer Eintrag')
        check.disabled=!input.value.trim()
        if(check.disabled)check.checked=false
        sync()
      }
      list.append(row)
      return {check,input}
    })
    rows.push(...members)
    function sync(){
      const available=members.filter(row=>!row.check.disabled)
      const n=available.filter(row=>row.check.checked).length
      all.disabled=!available.length
      all.checked=n>0 && n===available.length
      all.indeterminate=n>0 && n<available.length
      update()
    }
    all.onchange=()=>{
      for(const {check} of members)check.checked=!check.disabled && all.checked
      sync()
    }
    list.onchange=sync
    groups.append(group)
    sync()
  }
  function reset(){
    selection.hidden=true
    groups.replaceChildren()
    rows.length=0
    update()
  }
  file.onchange=async()=>{
    const source=file.files[0]
    reset()
    status.textContent=''
    if(!source)return
    try{
      const show=/\.shw$/i.test(source.name)
      if(!show && !/\.csv$/i.test(source.name))throw Error('Bitte eine .shw- oder .csv-Datei auswählen.')
      const limit=show?20:2
      if(source.size>limit*1024*1024)throw Error('Die Datei darf maximal '+limit+' MB groß sein.')
      const bytes=new Uint8Array(await source.arrayBuffer())
      if(!panel.isConnected || source!==file.files[0])return
      const encoding=bytes[0]===255 && bytes[1]===254?'utf-16le':bytes[0]===254 && bytes[1]===255?'utf-16be':'utf-8'
      const text=new TextDecoder(encoding).decode(bytes)
      const {lines,skipped,extra=[],duplicates=0}=show?frequencyShow(text):frequencyReport(text)
      addGroup('Funkstrecken',lines,true)
      addGroup('Zusätzliche Koordinationswerte',extra,false)
      status.textContent=(lines.length+extra.length)+' erkannt · '+skipped+' übersprungen. '+
        (duplicates?'Mehrere Kanäle haben dieselbe Frequenz. ':'')+
        (extra.length?'Koordinationswerte sind nicht unbedingt in Betrieb. ':'')+
        'Bitte Frequenzen und Einheiten vor der Übernahme prüfen.'
      selection.hidden=false
    }catch(error){status.textContent=error.message}
  }
  apply.onclick=()=>{
    const chosen=sortedFrequencies(selectedLines())
    if(!chosen.length)return
    const input=panel.closest('[data-section]').querySelector('[data-part] textarea')
    if(!input){status.textContent='Bitte zuerst einen Textbaustein hinzufügen.';return}
    if(input.rich.hidden)input.closest('[data-part]').querySelector('[data-edit-part]').click()
    input.value+=(input.value && !input.value.endsWith('\n')?'\n':'')+chosen.join('\n')
    input.dispatchEvent(new Event('input',{bubbles:true}))
    input.rich.reload()
    input.rich.focus()
    file.value=''
    reset()
    status.textContent='Frequenzen übernommen.'
  }
}
