'use strict'
async function stageImage(items,style,size){
  const image=new Image()
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(stageSvg(items,false,style,size))
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=2200
  canvas.height=canvas.width*stagePrintHeight/1000
  const context=canvas.getContext('2d')
  context.fillStyle='white'
  context.fillRect(0,0,canvas.width,canvas.height)
  context.drawImage(image,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/png')
}
async function riderDocument(project){
  const [[name,event,venue,date,version,contact],stage]=project
  const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true})
  const style=riderDesign(project)
  const plain=style.header==='standard'
  // Use embedded glyphs for text outside the core PDF font's Latin repertoire.
  const latin=!/[^\x00-\xff]/.test(JSON.stringify([project[0],stage,project[4]]))
  const native=field=>latin && effectiveFamily(style,field)==='Helvetica'
  const loadFont=field=>native(field)?null:pdfFont(style,field)
  const sharedHeading=style.headingFont===(style.titleFont||'Sans') &&
    (style.headingWeight??700)===(style.titleWeight??700)
  const groups=sectionGroups(project)
  const inlineNames=['','Emphasis','Strong','StrongItalic']
  const passages=new Map()
  const marked=new Set()
  for(const text of [contact,project[0][7],project[0][8],...groups.flat().map(row=>row[2])]){
    if(!text)continue
    for(const {mode,font} of textRuns(text)){
      if(font){
        const key=font+':'+(mode&3)
        if(!passages.has(key))passages.set(key,{...passageFace(font,mode),name:'Passage'+passages.size})
      }else if(mode&3)marked.add(mode&3)
    }
  }
  async function loadInline(){
    const faces={}
    if(!marked.size || native('bodyFont'))return faces
    const id=effectiveFamily(style,'bodyFont')
    const bundled=bundledFonts.includes(id)
    let weight=style.bodyWeight??400
    let cuts=style
    if(!bundled){
      const current=await familyCut({id,name:(await riderFont(id)).name})
      if(current.min===current.max)weight=current.min
      // Older layouts only reference the body file and possibly its italic.
      if([...marked].some(mode=>!style[['','italicFont','boldFont','boldItalicFont'][mode]])){
        const items=(await fontRequest('list')).items
        if(items.some(item=>item.id===id)){
          const family=(await Promise.all(items.map(familyCut))).filter(c=>c.name===current.name)
          cuts={...inlineFonts(family,current,weight),...style}
        }
      }
    }
    await Promise.all([...marked].map(async mode=>{
      const field=['','italicFont','boldFont','boldItalicFont'][mode]
      const italic=!!(mode&1) && id!=='NotoSansMono'
      let file=bundled?id:cuts[field]
      let strong=!!(mode&2)
      if(!file && mode===3){
        file=cuts.boldFont||cuts.italicFont
        strong=!!cuts.boldFont
      }
      if(!file || (bundled && !strong && !italic))return
      const target=strong?boldWeight(weight):weight
      faces[mode]=await pdfFont({[field]:file,[weightKey(field)]:target},field,bundled && italic)
    }))
    return faces
  }
  const sharedFooter=effectiveFamily(style,'footerFont')===effectiveFamily(style,'bodyFont') &&
    roleWeight(style,'footerFont')===roleWeight(style,'bodyFont')
  const [body,title,headings,inline,footer]=await Promise.all([
    loadFont('bodyFont'),loadFont('titleFont'),sharedHeading?null:loadFont('headingFont'),loadInline(),
    sharedFooter?null:loadFont('footerFont')
  ])
  for(const face of passages.values()){
    const {id,weight,italic,name}=face
    const data=await pdfFont({bodyFont:id,bodyWeight:weight},'bodyFont',italic)
    registerPdfFont(doc,data,false,name)
  }
  for(const [mode,data] of Object.entries(inline))registerPdfFont(doc,data,false,inlineNames[mode])
  if(footer)registerPdfFont(doc,footer,false,'Footer')
  if(body)registerPdfFont(doc,body,false)
  if(title)registerPdfFont(doc,title,true)
  if(headings)registerPdfFont(doc,headings,true,'Heading')
  const left=16,width=178,right=194,bottom=274
  const compact=!longEdition(project)
  const {titleSize,headingSize,bodySize,footerSize}=typeSizes(project)
  const leading=bodySize*(compact?4.25/9.5:0.48)
  const headingStep=headingSize*5/11
  const titleStep=titleSize*0.45
  const {ink:navy,accent:blue,logo}=style
  const {titleColor,headingColor,bodyColor,footerColor}=typeColors(project)
  const muted=plain?'#444444':compact?navy:'#4a6078',line=plain?'#cccccc':'#ccd8e5'
  const wash=!compact && style.paper==='#f7fafc'?'#e8eff7':style.paper
  const picture=logo?doc.getImageProperties(logo):null
  function placeLogo(center,top,maxWidth,maxHeight){
    if(!picture)return 0
    const ratio=Math.min(maxWidth/picture.width,maxHeight/picture.height)
    const w=picture.width*ratio,h=picture.height*ratio
    doc.addImage(logo,picture.fileType,center-w/2,top,w,h,'customer','FAST')
    return h
  }
  let y=0
  const production=name.trim()||'Neue Produktion'
  doc.setProperties({title:production+' · Technical Rider',subject:event})
  function font(size,bold=false,color=navy,family='Rider'){
    const field=family==='Heading'?'headingFont':bold?'titleFont':'bodyFont'
    if(native(field)){
      family='helvetica'
      bold=usesBold(style,field)
    }
    doc.setFont(family,bold?'bold':'normal').setFontSize(size).setTextColor(color)
  }
  function fit(text,max){
    const first=doc.splitTextToSize(text,max-5)[0]||''
    return first===text?text:first+'…'
  }
  function startPage(next=false){
    if(next)doc.addPage()
    if(next){
      if(!plain)doc.setFillColor(blue).rect(left,12,width,1,'F')
      font(12,true)
      doc.text(fit(production,130),left,22)
      if(logo)placeLogo(right-19,15,38,10)
      else{
        font(8,true,blue)
        doc.text(plain?'Technical Rider':'TECHNICAL RIDER',right,22,{align:'right'})
      }
      y=31
      return
    }
    if(plain || style.header==='classic'){
      if(!plain)doc.setFillColor(navy).rect(left,12,width,1.3,'F')
      font(titleSize,true,titleColor)
      y=16+titleSize*.32
      write(plain?'Technical Rider':'TECHNICAL RIDER',titleSize,true,titleColor,titleStep)
      if(logo){
        const w=Math.min(110,picture.width*style.size/picture.height)
        y+=placeLogo(left+w/2,y,w,style.size)+5
      }
      if(!logo || style.showName)y+=titleSize*.28
    }else{
      font(titleSize,true,titleColor)
      const title='Technical Rider'
      const labelWidth=doc.getTextWidth(title)
      if(style.header==='inline' && logo && labelWidth<width-32){
        const w=Math.min(width-labelWidth-6,picture.width*style.size/picture.height)
        const h=picture.height*w/picture.width
        const x=(210-labelWidth-w-6)/2
        const rowHeight=Math.max(titleStep,h)
        placeLogo(x+w/2,14+(rowHeight-h)/2,w,style.size)
        doc.text(title,x+w+6,14+rowHeight/2+titleSize*.12)
        y=14+rowHeight+6
      }else{
        y=14+(logo?placeLogo(105,14,116,style.size)+4:0)+titleSize*.32
        for(const row of doc.splitTextToSize(title,width)){
          doc.text(row,105,y,{align:'center'})
          y+=titleStep
        }
      }
    }
  }
  function room(height){if(y+height>bottom)startPage(true)}
  // Preserve jsPDF's normal wrapping unless a paragraph contains emphasis.
  function bodyFace(mode,color,size=bodySize,token){
    font(size,false,color)
    mode&=3
    if(token){
      doc.setFont(passages.get(token+':'+mode).name,'normal')
      return
    }
    if(!mode)return
    if(native('bodyFont')){
      const bold=(mode&2) || usesBold(style,'bodyFont')
      doc.setFont('helvetica',mode&1?(bold?'bolditalic':'italic'):'bold')
    }else if(inline[mode])doc.setFont(inlineNames[mode],'normal')
  }
  function bodyLines(text,max){
    bodyFace(0,bodyColor)
    if(!/\*|\+\+|\[color=#|\[size=|\[font=/.test(text) || !textRuns(text).some(run=>run.mode || run.color || run.size || run.font))return doc.splitTextToSize(text,max)
    const lines=[]
    for(const paragraph of text.split('\n')){
      let line=[],x=0
      function flush(){lines.push(line);line=[];x=0}
      for(const {mode,text:part,color,size=bodySize,font:token} of textRuns(paragraph)){
        bodyFace(mode,bodyColor,size,token)
        for(const word of part.match(/\s+|\S+/gu)||[]){
          const width=doc.getTextWidth(word)
          if(x && x+width>max){
            flush()
            if(!word.trim())continue
          }
          const chunks=width>max?doc.splitTextToSize(word,max):[word]
          chunks.forEach((value,i)=>{
            if(i)flush()
            const last=line.at(-1)
            if(last?.mode===mode && last.color===color && last.size===size && last.token===token)last.value+=value
            else line.push({value,x,mode,color,size,token})
            x+=doc.getTextWidth(value)
          })
        }
      }
      flush()
    }
    return lines
  }
  function lineHeight(row){
    if(!Array.isArray(row))return leading
    return row.reduce((height,run)=>Math.max(height,leading*run.size/bodySize),leading)
  }
  function bodyHeight(lines){
    return lines.reduce((height,row)=>height+lineHeight(row),0)
  }
  function drawBody(line,x,top,color=bodyColor){
    // Share a baseline and reserve extra room for ascenders and descenders.
    top+=(lineHeight(line)-leading)*.72
    if(typeof line==='string'){
      bodyFace(0,color)
      doc.text(line,x,top)
    }else for(const run of line){
      const ink=run.color||color
      bodyFace(run.mode,ink,run.size,run.token)
      doc.text(run.value,x+run.x,top)
      if(run.mode&4){
        const value=run===line.at(-1)?run.value.trimEnd():run.value
        const start=x+run.x,baseline=top+run.size*.055
        if(value)doc.setDrawColor(ink).setLineWidth(run.size*.018)
          .line(start,baseline,start+doc.getTextWidth(value),baseline)
      }
    }
  }
  function write(text,size=bodySize,bold=false,color=bodyColor,spacing=leading,family='Rider'){
    if(!text)return
    font(size,bold,color,family)
    const clean=text.replace(/\r\n?/g,'\n').replaceAll('\t','    ')
    const lines=bold?doc.splitTextToSize(clean,width-1):bodyLines(clean,width-1)
    for(const row of lines){
      const advance=bold?spacing:lineHeight(row)
      room(advance)
      font(size,bold,color,family)
      if(bold)doc.text(row,left,y)
      else drawBody(row,left,y,color)
      y+=advance
    }
  }
  const headingFamily=sharedHeading?'Rider':'Heading'
  function heading(label,minimum){
    font(headingSize,true,headingColor,headingFamily)
    const title=compact||plain?label:label.toUpperCase()
    const lines=doc.splitTextToSize(title,width)
    room(4+(lines.length+1)*headingStep+leading+minimum)
    if(compact && !plain)doc.setDrawColor(line).setLineWidth(.25).line(left,y,right,y)
    y+=headingStep
    write(title,headingSize,true,headingColor,headingStep,headingFamily)
    y+=Math.max(1,leading-headingStep+1)
  }
  function frequencyRows({columns,lines}){
    const step=(width+5)/columns
    const rows=[]
    for(let i=0;i<lines.length;i+=columns){
      const cells=lines.slice(i,i+columns).map(text=>{
        const max=step-6
        const split=text.lastIndexOf(' · ')
        const wrapped=bodyLines(text,max)
        if(split<0 || wrapped.length===1)return wrapped
        // Give the complete MHz value its own line below a long channel name.
        return bodyLines(text.slice(0,split),max).concat(bodyLines(text.slice(split+3),max))
      })
      rows.push({cells,step,height:Math.max(...cells.map(bodyHeight))})
    }
    return rows
  }
  function drawFrequencies(rows){
    for(const {cells,step,height} of rows){
      // Keep wrapped names with their frequency, even across a page boundary.
      if(height<=bottom-40)room(height)
      const count=Math.max(...cells.map(lines=>lines.length))
      for(let i=0;i<count;i++){
        room(leading)
        cells.forEach((lines,column)=>{
          if(lines[i]!==undefined)drawBody(lines[i],left+column*step,y)
        })
        y+=leading
      }
    }
  }
  function pair(group){
    const columnWidth=(width-9)/2
    const prepared=group.map(([,label,text])=>{
      font(headingSize,true,headingColor,headingFamily)
      const titles=doc.splitTextToSize(compact||plain?label:label.toUpperCase(),columnWidth)
      font(bodySize,false,bodyColor)
      const lines=bodyLines(text,columnWidth)
      return {titles,lines,height:(titles.length+1)*headingStep+bodyHeight(lines)+leading+2}
    })
    const height=Math.max(...prepared.map(col=>col.height))
    if(height>bottom-31)return false
    room(height)
    doc.setDrawColor(line).setLineWidth(.25).line(left,y,right,y)
    prepared.forEach(({titles,lines},index)=>{
      const x=left+(columnWidth+9)*index
      font(headingSize,true,headingColor,headingFamily)
      titles.forEach((value,i)=>doc.text(value,x,y+headingStep*(i+1)))
      font(bodySize,false,bodyColor)
      let top=y+1+titles.length*headingStep+leading
      for(const row of lines){
        drawBody(row,x,top)
        top+=lineHeight(row)
      }
    })
    y+=height
    return true
  }
  // PDF links use physical pages. Printed page numbers exclude the cover.
  const firstFooterPage=compact?1:2
  if(compact){
    startPage()
    const nameSize=style.header==='classic'?titleSize:16
    if(!logo || style.showName)write(production,nameSize,true,style.titleColor??navy,nameSize*.45)
  }else{
    const logoHeight=picture?Math.min(style.size*3,140*picture.height/picture.width):0
    const showName=!logo || style.showName
    font(22,true)
    const names=showName?doc.splitTextToSize(production,width):[]
    font(titleSize,true,titleColor)
    const coverTitle=doc.splitTextToSize('Technical Rider',width)
    const top=144-(logoHeight+(logo?18:0)+coverTitle.length*titleStep+6+Math.min(names.length,6)*10)/2
    y=top
    if(logo)y+=placeLogo(105,top,140,logoHeight)+18
    if(!plain)doc.setDrawColor(blue).setLineWidth(1).line(90,y,120,y)
    y+=5
    for(const row of coverTitle){
      y+=titleStep
      doc.text(row,105,y,{align:'center'})
    }
    font(22,true,style.titleColor??blue)
    if(names.length>6)names.splice(5,Infinity,fit(names.slice(5).join(' '),width))
    names.forEach((value,i)=>doc.text(value,105,y+14+i*10,{align:'center'}))
    startPage(true)
  }
  write([event,venue].filter(Boolean).join('   ·   '),11,true,style.bodyColor??muted,5.5)
  const [, , , , , , ,intro,other]=project[0]
  const contents=[]
  if(!compact && intro){y+=4;write(intro);y+=3}
  if(!compact && contact && other){
    font(bodySize,false,bodyColor)
    const contacts=[contact,other].map(value=>bodyLines(value,84))
    for(let i=0;i<Math.max(...contacts.map(rows=>rows.length));i++){
      const advance=Math.max(...contacts.map(rows=>lineHeight(rows[i])))
      room(advance)
      contacts.forEach((rows,j)=>{if(rows[i])drawBody(rows[i],left+j*92,y)})
      y+=advance
    }
  }else write(contact||(!compact && other))
  if(!compact && groups.length){
    if(contact || other)y+=7
    heading('Inhalt',8)
    for(const [[,label]] of groups){
      room(leading+2)
      font(bodySize,false,bodyColor)
      doc.text(fit(label,width-18),left,y)
      doc.setDrawColor(line).setLineWidth(.2).line(left,y+1.6,right,y+1.6)
      contents.push({page:doc.getNumberOfPages(),y})
      y+=leading+2
    }
  }
  for(const [index,group] of groups.entries()){
    const [kind,label,text,page]=group[0]
    if(page)startPage(true)
    if(group.length===2 && pair(group))continue
    if(kind==='1'){
      const height=width*stagePrintHeight/1000
      heading(label,height+1)
      if(!compact)contents[index].target=doc.getNumberOfPages()
      doc.addImage(await stageImage(stage,style,project[6]),'PNG',left,y,width,height,undefined,'FAST')
      y+=height+1
      for(const position of stageLegend(stage))write('#'+position.number+'  '+position.label)
    }else{
      for(const [,headingText,paragraph,,grid] of group){
        font(bodySize,false,bodyColor)
        const text=grid?grid.notes.trim():paragraph
        const lines=text?bodyLines(text,width-1):[]
        const rows=grid?frequencyRows(grid):[]
        const minimum=lines.length?bodyHeight(lines.length<12?lines:lines.slice(0,2)):Math.min(rows[0]?.height??0,leading*4)
        heading(headingText,minimum)
        if(!compact)contents[index].target=doc.getNumberOfPages()
        write(text)
        if(grid){
          if(text)y+=leading*.5
          drawFrequencies(rows)
        }
      }
    }
  }
  for(const entry of contents){
    doc.setPage(entry.page)
    font(bodySize,true,blue)
    doc.text(String(entry.target),right,entry.y,{align:'right'})
    doc.link(left,entry.y-leading+1,width,leading+2,{pageNumber:entry.target})
  }
  const pages=doc.getNumberOfPages()
  const legacy=style.footerSize==null && !style.footerColor && !style.footerFont && style.footerWeight==null
  function footerFace(size,color){
    if(native('footerFont'))doc.setFont('helvetica',usesBold(style,'footerFont')?'bold':'normal')
    else doc.setFont(sharedFooter?'Rider':'Footer','normal')
    doc.setFontSize(size).setTextColor(color)
  }
  footerFace(footerSize,footerColor)
  const pageLabel=page=>'Seite '+page+' / '+pages
  const numberWidth=doc.getTextWidth(pageLabel(pages))+6
  const maxCenter=Math.min(76,width-2*numberWidth)
  const details=footerDetails(version,date)
  const suffix=date && version.trim()?' · '+footerDetails('',date):''
  const center=doc.getTextWidth(details)>maxCenter?fit(footerDetails(version,''),maxCenter-doc.getTextWidth(suffix))+suffix:details
  const nameWidth=center?(width-doc.getTextWidth(center))/2:width-numberWidth
  const baseline=287+Math.max(0,footerSize-9)*.35
  for(let page=firstFooterPage;page<=pages;page++){
    doc.setPage(page)
    doc.setDrawColor(line).setLineWidth(.3).line(left,281,right,281)
    footerFace(legacy?8.5:footerSize,legacy?muted:footerColor)
    doc.text(fit(production,nameWidth),left,baseline)
    doc.text(pageLabel(page),right,baseline,{align:'right'})
    if(center){
      footerFace(footerSize,footerColor)
      doc.text(center,105,baseline,{align:'center'})
    }
  }
  return doc
}
async function downloadRider(project){
  const button=document.querySelector('#pdf'),error=document.querySelector('#pdfError')
  button.disabled=true
  error.hidden=true
  try{
    const bytes=await riderBytes(project)
    const name=[project[0][0],'Technical Rider',project[0][4]].filter(Boolean).join(' - ')
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
    link.download=name.replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,140)+'.pdf'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  }catch(reason){
    console.error('PDF-Export',reason)
    error.hidden=false
    error.textContent='PDF konnte nicht erstellt werden. Bitte die Verbindung prüfen und erneut versuchen.'
    PortalToast(error.textContent,'danger')
  }finally{button.disabled=false}
}
