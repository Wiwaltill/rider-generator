'use strict'
const frequencyFactors={hz:1e-6,khz:1e-3,mhz:1,ghz:1e3}
const frequencyFormat=new Intl.NumberFormat('de-DE',{minimumFractionDigits:3,maximumFractionDigits:6,useGrouping:false})
function radioMHz(value,unit){
  const n=Number(value.replace(',','.'))*frequencyFactors[unit.toLowerCase()]
  if(!Number.isFinite(n) || n<.000001 || n>=1e10)return null
  return frequencyFormat.format(n)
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
      const mhz=radioMHz(match[1],match[2]||unit)
      if(!mhz){skipped++;continue}
      lines.push({name:(row[name]||'').replace(/\s+/g,' '),mhz,kind:backup?'reserve':'channel',selected:true})
    }
    if(lines.length)return {lines:lines.sort(byMHz),skipped}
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
    return radioMHz(value,node.getAttribute('units')||node.getAttribute('unit')||node.closest('mic_channels')?.getAttribute('units')||'kHz')
  }
  const lines=[],seen=new Set(),extra=[],inventory=new Map(),byFrequency=new Map()
  const key=name=>name.normalize('NFC').toLowerCase()
  let skipped=0,duplicates=0
  for(const node of xml.querySelectorAll('show > inventory > device > channel > frequency')){
    const value=mhz(node)
    if(!value){skipped++;continue}
    const name=node.parentElement.querySelector(':scope > channel_name')?.textContent.trim().replace(/\s+/g,' ')
    if(seen.has(value))duplicates++
    seen.add(value)
    const channel={name:name||'Kanal '+(lines.length+1),mhz:value,kind:'channel',selected:true}
    lines.push(channel)
    byFrequency.set(value,byFrequency.has(value)?null:channel)
    // Only explicit, unique inventory labels can identify a coordination alternative.
    if(name)inventory.set(key(name),inventory.has(key(name))?null:channel)
  }
  for(const node of xml.querySelectorAll('show > coordinated_data_root > mic_channels > freq_entry > value')){
    const value=mhz(node)
    if(!value){skipped++;continue}
    const name=node.parentElement.querySelector(':scope > source_name')?.textContent.trim().replace(/\s+/g,' ')||''
    const match=inventory.get(key(name))
    if(seen.has(value)){
      // A shared frequency belongs to both sets, but needs only one row.
      const shared=match?.mhz===value?match:byFrequency.get(value)
      if(shared && !shared.tunings)shared.tunings=[value,value]
      continue
    }
    seen.add(value)
    if(match){
      if(!match.tunings || match.tunings[1]===match.mhz)match.tunings=[match.mhz]
      match.tunings.push(value)
      continue
    }
    extra.push({name,mhz:value,kind:'coordination',selected:false})
  }
  if(!lines.length && !extra.length)throw Error('Keine unterstützten Funkfrequenzen in der Show gefunden.')
  return {lines:lines.sort(byMHz),skipped,extra:extra.sort(byMHz),duplicates}
}

function frequencyImport(){
  return `<div class="mt-2" data-frequency-import>
    <strong>Shure Wireless Workbench</strong>
    <div class="form-text mb-2">Show (.shw bis 20 MB) oder Inventarbericht (.csv bis 2 MB). Die Datei wird lokal gelesen.</div>
    <input class="form-control" type="file" accept=".shw,.csv,text/csv" aria-label="Showdatei oder CSV-Inventarbericht">
    <div class="small mt-2 text-danger" role="status"></div>
    <div class="frequency-list overflow-auto small mb-2" data-radio-summary></div>
    <div class="d-flex flex-wrap gap-2 align-items-center">
      <button type="button" class="btn btn-sm btn-outline-primary" data-radio-edit></button>
      <label class="d-flex align-items-center gap-2 small">PDF-Spalten
        <select class="form-select form-select-sm w-auto" data-radio-columns>
          <option value="1">1 Spalte</option>
          ${[2,3,4].map(n=>`<option value="${n}">${n} Spalten</option>`).join('')}
        </select>
      </label>
    </div>
  </div>`
}
function bindFrequencyImport(panel){
  const file=panel.querySelector('[type=file]'),status=panel.querySelector('[role=status]')
  const section=active()[4][panel.closest('[data-section]').querySelector('[data-parts]').dataset.parts]
  const edit=panel.querySelector('[data-radio-edit]')
  const columns=panel.querySelector('[data-radio-columns]')
  columns.value=section[4]?.columns??1
  columns.onchange=()=>{
    section[4]??={channels:[],showNames:true}
    section[4].columns=Number(columns.value)
    preview()
    save()
  }
  function update(){
    panel.querySelector('[data-radio-summary]').textContent=radioLines(section[4])
    edit.textContent=section[4]?.channels.length?'Funkstrecken bearbeiten':'Funkstrecke anlegen'
  }
  update()
  edit.onclick=()=>open()
  function open(lines=[],extra=[],message=''){
    const saved=section[4]?.channels||[]
    if(lines.reduce((n,c)=>n+(c.tunings?.length||1),0)+extra.length>1000)throw Error('Die Datei enthält mehr als 1.000 Frequenzeinträge.')
    const importing=lines.length+extra.length>0
    const dialog=document.createElement('dialog')
    dialog.className='frequency-dialog border-0 rounded-3 bg-body text-body shadow p-3'
    dialog.setAttribute('aria-labelledby','radio-title')
    dialog.innerHTML=`<form>
      <div class="d-flex align-items-center justify-content-between gap-2">
        <h2 class="h5 mb-0" id="radio-title">Funkfrequenzen</h2>
        <button type="button" class="btn-close" aria-label="Schließen" data-cancel></button>
      </div>
      <div class="overflow-auto my-2">
        <fieldset class="mb-2" data-mode>
          <legend class="fs-6 fw-semibold mb-1">Vorhandene Funkstrecken (${saved.length})</legend>
          <label class="me-3"><input class="form-check-input" type="radio" name="mode" checked> Ergänzen</label>
          <label><input class="form-check-input" type="radio" name="mode" data-replace> Ersetzen</label>
        </fieldset>
        <div class="small text-body-secondary mb-2" data-message></div>
        <div class="small fw-semibold mb-2" role="status" data-skipped hidden></div>
        <div data-sources>
          <div class="small mb-1">${importing?'Auswahl für diese Datei':'Auswahl für diesen Abschnitt'}</div>
          <div class="d-flex flex-wrap gap-2">
            <button type="button" class="btn btn-sm btn-outline-primary" data-inventory>Alle Inventarfrequenzen</button>
            <button type="button" class="btn btn-sm btn-outline-primary" data-coordination>Alle Koordinationsfrequenzen</button>
          </div>
        </div>
        <div data-changes hidden class="mt-3">
          <h3 class="fs-6 fw-semibold">Geänderte Frequenzen</h3>
          <div class="small text-body-secondary">Nur angehakte Änderungen werden übernommen. Die bisherige Kanalauswahl bleibt erhalten.</div>
          <button type="button" class="btn btn-sm btn-outline-primary mt-2" data-toggle-updates>Alle Änderungen auswählen</button>
        </div>
        <div data-missing hidden class="mt-3">
          <h3 class="fs-6 fw-semibold">In der neuen Datei nicht gefunden</h3>
          <div class="small text-body-secondary">Prüfe auch manuell angelegte oder umbenannte Kanäle. Nur hier markierte Funkstrecken werden beim Übernehmen entfernt.</div>
          <button type="button" class="btn btn-sm btn-outline-danger mt-2" data-toggle-missing>Alle zum Entfernen auswählen</button>
        </div>
        <div data-groups></div>
      </div>
      <div class="d-flex flex-wrap gap-2 align-items-center justify-content-between">
        <label><input class="form-check-input" type="checkbox" data-names> Kanalnamen im Rider anzeigen</label>
        <button type="button" class="btn btn-sm btn-outline-secondary" data-add>+ Funkstrecke</button>
      </div>
      <p class="form-text">Abgewählte Einträge bleiben zur Bearbeitung gespeichert. Nur markierte erscheinen im PDF.</p>
      <div data-import-summary class="small mb-2 border rounded bg-body-tertiary p-2" role="status" aria-atomic="true" ${importing?'':'hidden'}>
        <div class="fw-semibold mb-1">Zusammenfassung</div>
        <div class="row row-cols-2 row-cols-sm-4 g-1">
          <div><strong>0</strong> neu</div>
          <div><strong>0</strong> aktualisiert</div>
          <div><strong>0</strong> entfernt</div>
          <div><strong>0</strong> unverändert</div>
        </div>
      </div>
      <div class="d-flex flex-wrap align-items-center gap-2">
        <output class="small me-auto"></output>
        <button type="button" class="btn btn-outline-secondary" data-cancel>Abbrechen</button>
        <button class="btn btn-primary" type="submit">Übernehmen</button>
      </div></form>`
    const find=selector=>dialog.querySelector(selector)
    const groups=find('[data-groups]'),names=find('[data-names]'),add=find('[data-add]')
    find('[data-message]').textContent=message
    names.checked=section[4]?.showNames??true
    const replace=find('[data-replace]'),submit=find('[type=submit]')
    find('[data-mode]').hidden=!importing || !saved.length
    find('[data-mode]').onchange=sync
    const entries=new Set()
    const activeEntries=()=>Array.from(entries).filter(entry=>!entry.box.disabled && (!replace.checked || !entry.previous))
    function channelData({box,name,value,kind,tunings,update}){
      const alternatives=update?update.tunings:tunings
      return {selected:box.checked,name:name.value.trim(),kind,
        mhz:update?.mhz??radioMHz(value.value.trim(),'MHz'),
        ...(kind==='channel' && alternatives?{tunings:alternatives}:{})}
    }
    const normalizedName=name=>name.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase()
    function summarize(current){
      const rows=current.map(channelData)
      const same=(a,b)=>a.name===b.name && a.mhz===b.mhz && a.selected===b.selected &&
        a.kind===b.kind && JSON.stringify(a.tunings)===JSON.stringify(b.tunings)
      let unchanged=0,updated=0
      if(replace.checked){
        // Match identical rows first so repeated names cannot consume a later exact match.
        let remaining=saved,unmatched=rows
        function matchBy(key){
          const buckets=new Map()
          for(const row of remaining){
            const id=key(row)
            if(!buckets.has(id))buckets.set(id,[])
            buckets.get(id).push(row)
          }
          unmatched=unmatched.filter(row=>!buckets.get(key(row))?.pop())
          remaining=Array.from(buckets.values()).flat()
        }
        matchBy(row=>JSON.stringify([row.name,row.mhz,row.kind,row.selected,row.tunings]))
        unchanged=rows.length-unmatched.length
        matchBy(row=>JSON.stringify([normalizedName(row.name),row.mhz]))
        updated=rows.length-unmatched.length-unchanged
        function nameCounts(list){
          const counts=new Map()
          for(const row of list){
            const name=normalizedName(row.name)
            if(name)counts.set(name,(counts.get(name)||0)+1)
          }
          return counts
        }
        const oldCounts=nameCounts(remaining)
        for(const [name,count] of nameCounts(unmatched)){
          if(count===1 && oldCounts.get(name)===1)updated++
        }
      }else{
        current.forEach((entry,i)=>{
          if(!entry.previous)return
          if(same(rows[i],entry.original))unchanged++
          else updated++
        })
      }
      const matched=unchanged+updated
      const counts=[rows.length-matched,updated,saved.length-matched,unchanged]
      find('[data-import-summary]').querySelectorAll('strong').forEach((el,i)=>el.textContent=counts[i])
    }
    function chooseSource(coordination){
      for(const {box,value,tunings,kind,previous,manual,change} of entries){
        if(manual || (importing && previous))continue
        if(change && !change.card.hidden){
          const choice=change.card.querySelector('select')
          if(choice){
            choice.value=tunings[coordination?1:0]
            choice.onchange()
          }
          continue
        }
        box.checked=coordination?kind==='coordination' || !!tunings:kind==='channel'
        if(tunings){
          value.value=tunings[coordination?1:0]
          value.oninput()
        }
      }
      sync()
    }
    find('[data-inventory]').onclick=()=>chooseSource(false)
    find('[data-coordination]').onclick=()=>chooseSource(true)
    const toggleUpdates=find('[data-toggle-updates]')
    function visibleUpdates(){
      return Array.from(entries,e=>e.change).filter(change=>change && !change.card.hidden)
    }
    toggleUpdates.onclick=()=>{
      const updates=visibleUpdates()
      const select=updates.some(change=>!change.check.checked)
      for(const change of updates)change.check.checked=select
      sync()
    }
    const missing=find('[data-missing]')
    missing.onchange=sync
    const toggleMissing=find('[data-toggle-missing]')
    const missingChecks=()=>Array.from(missing.querySelectorAll('label:not([hidden]) [data-remove-missing]'))
    toggleMissing.onclick=()=>{
      const checks=missingChecks()
      const select=checks.some(check=>!check.checked)
      for(const check of checks)check.checked=select
      sync()
    }
    function showMissing(entry,absent){
      if(absent && !entry.removal){
        const label=document.createElement('label')
        label.className='d-block border rounded p-2 mt-2'
        label.innerHTML='<input type="checkbox" class="form-check-input" data-remove-missing> <span></span> entfernen'
        missing.append(label)
        entry.removal=label.querySelector('input')
      }
      if(!entry.removal)return
      const label=entry.removal.parentElement
      label.hidden=!absent
      label.classList.toggle('d-block',absent)
      if(!absent)entry.removal.checked=false
      const name=entry.name.value.trim() || 'Ohne Kanalnamen'
      label.querySelector('span').textContent=name+' · '+entry.value.value.trim()+' MHz'
      const remove=entry.removal.checked
      entry.row.hidden=remove
      for(const input of entry.row.querySelectorAll('input'))input.disabled=remove
      if(entry.picker)entry.picker.hidden=entry.picker.disabled=remove
    }
    function matchSaved(){
      const changes=find('[data-changes]')
      const savedByName=new Map(),incoming=new Map()
      const key=entry=>normalizedName(entry.name.value)
      const cache=new Map()
      function frequencies(entry){
        if(!cache.has(entry))cache.set(entry,[radioMHz(entry.value.value.trim(),'MHz'),...(entry.tunings||[])].filter(Boolean))
        return cache.get(entry)
      }
      for(const entry of entries){
        if(entry.manual)continue
        const name=key(entry)
        if(entry.previous){
          entry.update=null
          if(!savedByName.has(name))savedByName.set(name,[])
          savedByName.get(name).push(entry)
        }else incoming.set(name,(incoming.get(name)||0)+1)
      }
      const present=new Set()
      let skipped=0,proposals=0
      for(const entry of entries){
        if(entry.previous || entry.manual)continue
        const name=key(entry)
        const matches=replace.checked?[]:savedByName.get(name)||[]
        const values=matches.length?frequencies(entry):[]
        for(const candidate of matches){
          if((name && matches.length===1) || values.some(value=>frequencies(candidate).includes(value)))present.add(candidate)
        }
        const duplicate=matches.some(old=>{
          const known=frequencies(old)
          return values.length && values.every(value=>known.includes(value))
        })
        // A name alone can identify an update only when unique on both sides.
        const old=!duplicate && name && matches.length===1 && incoming.get(name)===1 && entry.value.validity.valid?matches[0]:null
        if(old){
          proposals++
          const current=old.value.value.trim()
          const proposed=values.find(value=>!frequencies(old).includes(value))||values[0]
          if(!entry.change){
            const card=document.createElement('div')
            card.className='border rounded p-2 mt-2'
            card.innerHTML=`<label class="d-block"><input type="checkbox" class="form-check-input" data-update-frequency>
              <strong></strong> aktualisieren</label><div class="small mt-1"></div>`
            const check=card.querySelector('input')
            check.onchange=sync
            changes.append(card)
            entry.change={card,check}
          }
          const change=entry.change
          const signature=JSON.stringify([name,current,values])
          if(change.old!==old || change.signature!==signature){
            change.old=old
            change.signature=signature
            change.check.checked=false
            change.mhz=proposed
            change.card.querySelector('strong').textContent=old.name.value
            const details=change.card.querySelector('div')
            details.textContent=current+' MHz → '+proposed+' MHz'
            if(entry.tunings && new Set(entry.tunings).size>1){
              const choice=entry.picker.cloneNode(true)
              choice.hidden=choice.disabled=false
              choice.remove(0)
              choice.value=proposed
              choice.onchange=()=>{
                change.mhz=choice.value
                details.textContent=current+' MHz → '+choice.value+' MHz'
              }
              change.card.querySelector('select')?.remove()
              change.card.append(choice)
            }
          }
          if(change.check.checked)old.update={mhz:change.mhz,tunings:entry.tunings}
        }
        if(entry.change){
          entry.change.card.hidden=!old
          if(!old)entry.change.check.checked=false
        }
        const hidden=duplicate || !!old
        entry.row.hidden=hidden
        for(const input of entry.row.querySelectorAll('input'))input.disabled=hidden
        if(entry.picker)entry.picker.hidden=entry.picker.disabled=hidden
        if(duplicate)skipped++
      }
      for(const entry of entries){
        if(!entry.previous)continue
        const absent=!replace.checked && !present.has(entry)
        showMissing(entry,absent)
      }
      const checks=missingChecks()
      missing.hidden=!checks.length
      toggleMissing.textContent=checks.every(check=>check.checked)
        ?'Alle abwählen':'Alle zum Entfernen auswählen'
      changes.hidden=!proposals
      toggleUpdates.textContent=visibleUpdates().every(change=>change.check.checked)
        ?'Alle Änderungen abwählen':'Alle Änderungen auswählen'
      const note=find('[data-skipped]')
      note.hidden=!skipped
      note.textContent=skipped+' bereits vorhanden · unverändert'
    }
    function sync(){
      if(importing && saved.length)matchSaved()
      let total=0
      for(const group of groups.children){
        group.disabled=replace.checked && group.hasAttribute('data-previous')
        if(group.disabled){group.hidden=true;continue}
        const all=group.querySelector('[data-select-all]')
        const count=group.querySelectorAll('[data-radio-channel]:enabled').length
        const n=group.querySelectorAll('[data-radio-channel]:enabled:checked').length
        all.checked=count>0 && n===count
        all.indeterminate=n>0 && n<count
        group.hidden=!count
        total+=n
      }
      const current=activeEntries()
      if(importing)summarize(current)
      const source=Array.from(entries).filter(e=>!e.manual && (!importing || !e.previous) && (!e.box.disabled || (e.change && !e.change.card.hidden)))
      find('[data-sources]').hidden=!source.some(e=>e.tunings || e.kind==='coordination')
      find('[data-inventory]').disabled=!source.some(e=>e.kind==='channel')
      add.disabled=current.length>=1000
      submit.disabled=current.length>1000 || (replace.checked && !current.length)
      const removals=missing.querySelectorAll('input:checked').length
      submit.textContent=replace.checked?'Funkstrecken ersetzen':removals?'Übernehmen · '+removals+' entfernen':'Übernehmen'
      find('output').textContent=current.length>1000?'Maximal 1.000 Funkstrecken. Bitte reduzieren oder ersetzen.':total+' von '+current.length+' ausgewählt'
    }
    function group(title,channels,previous=false,manual=false){
      const field=document.createElement('fieldset')
      if(previous)field.dataset.previous=''
      field.innerHTML=`<legend class="fs-6 fw-semibold my-2">${title}</legend>
        <label class="small"><input type="checkbox" class="form-check-input" data-select-all> Alle auswählen</label>`
      field.querySelector('input').onchange=e=>{
        for(const box of field.querySelectorAll('[data-radio-channel]:enabled'))box.checked=e.target.checked
      }
      groups.append(field)
      function append(channel){
        const row=document.createElement('div')
        row.className='frequency-row align-items-center gap-2 py-2 border-bottom'
        row.innerHTML=`<input type="checkbox" class="form-check-input mt-0 flex-shrink-0" data-radio-channel>
          <input class="form-control form-control-sm" placeholder="Kanalname" maxlength="256" aria-label="Kanalname">
          <input class="form-control form-control-sm" inputmode="decimal" placeholder="MHz" required aria-label="Frequenz in MHz">
          <span class="small">MHz</span>
          <button type="button" class="btn btn-sm btn-outline-danger" aria-label="Funkstrecke löschen"><i class="bi bi-trash"></i></button>`
        const [box,name,value]=row.querySelectorAll('input')
        box.checked=channel.selected
        box.setAttribute('aria-label',(channel.name+' '+channel.mhz+' MHz').trim())
        name.value=channel.name
        value.value=channel.mhz
        const entry={row,box,name,value,kind:channel.kind,previous,manual,original:channel}
        entries.add(entry)
        field.append(row)
        let picker
        if(channel.tunings)entry.tunings=channel.tunings
        if(channel.tunings?.some(mhz=>mhz!==channel.tunings[0])){
          picker=document.createElement('select')
          picker.className='form-select form-select-sm my-1'
          picker.setAttribute('aria-label','Frequenzquelle für '+channel.name)
          picker.add(new Option('Eigene Frequenz',''))
          for(const [i,mhz] of channel.tunings.entries()){
            if(i && mhz===channel.tunings[0])continue
            picker.add(new Option((i?'Koordination':'Geräteinventar')+' · '+mhz+' MHz',mhz))
          }
          picker.onchange=()=>{
            if(picker.value)value.value=picker.value
            else value.select()
            validate()
          }
          entry.picker=picker
          field.append(picker)
        }
        const validate=()=>value.setCustomValidity(/^\d{1,10}([.,]\d{1,6})?$/.test(value.value.trim()) && radioMHz(value.value.trim(),'MHz')?'':'Positive MHz-Zahl mit bis zu sechs Nachkommastellen eingeben.')
        value.oninput=()=>{
          validate()
          if(picker){
            const mhz=radioMHz(value.value.trim(),'MHz')
            picker.value=entry.tunings.includes(mhz)?mhz:''
          }
        }
        value.oninput()
        row.querySelector('button').onclick=()=>{entries.delete(entry);entry.removal?.parentElement.remove();picker?.remove();row.remove();sync()}
        return name
      }
      channels.forEach(append)
      return append
    }
    group('Geräteinventar',lines.filter(c=>c.kind==='channel'))
    group('Reserve',lines.filter(c=>c.kind==='reserve'))
    group('Frequenzkoordination',extra)
    for(const [kind,title] of [['channel','Funkstrecken'],['reserve','Reserve'],['coordination','Koordination']]){
      group('Gespeichert · '+title,saved.filter(c=>c.kind===kind),true)
    }
    const manual=group('Neue Funkstrecken',[],false,true)
    add.onclick=()=>{
      const name=manual({selected:true,name:'',mhz:'',kind:'channel'})
      sync()
      name.focus()
    }
    groups.onchange=sync
    sync()
    dialog.querySelectorAll('[data-cancel]').forEach(button=>button.onclick=()=>dialog.close())
    dialog.onclose=()=>dialog.remove()
    find('form').onsubmit=e=>{
      e.preventDefault()
      sync()
      if(submit.disabled)return
      const channels=activeEntries().map(channelData).sort(byMHz)
      section[4]={channels,showNames:names.checked,columns:Number(columns.value)}
      dialog.close()
      update()
      preview()
      save()
    }
    document.body.append(dialog)
    dialog.showModal()
    if(!entries.size)add.click()
  }
  file.onchange=async()=>{
    const source=file.files[0]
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
      open(lines,extra,(lines.length+extra.length)+' erkannt · '+skipped+' übersprungen. '+
        (lines.some(c=>c.tunings && c.tunings[1]!==c.mhz)?'Gleichnamige Koordinationswerte sind am Kanal auswählbar. ':'')+
        (duplicates?'Mehrere Kanäle haben dieselbe Frequenz. ':'')+
        (extra.length?'Koordinationswerte sind nicht unbedingt in Betrieb. ':'')+
        'Bitte Frequenzen und Einheiten prüfen.')
    }catch(error){status.textContent=error.message}
    finally{if(source===file.files[0])file.value=''}
  }
}
