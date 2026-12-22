'use strict'
const fontFiles=new Map()
async function fontData(style){
  if(!fontFiles.has(style)){
    const response=await fetch('jspdf/LiberationSans-'+style+'.ttf')
    if(!response.ok)throw Error('Schriftdatei fehlt')
    const bytes=new Uint8Array(await response.arrayBuffer())
    let binary=''
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
    fontFiles.set(style,btoa(binary))
  }
  return fontFiles.get(style)
}
async function stageImage(items,style){
  const image=new Image()
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(stageSvg(items,false,style))
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=2200
  canvas.height=1188
  const context=canvas.getContext('2d')
  context.fillStyle='white'
  context.fillRect(0,0,canvas.width,canvas.height)
  context.drawImage(image,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/png')
}
async function riderDocument(project){
  const [[name,event,venue,date,version,contact],stage]=project
  const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true})
  for(const style of ['Regular','Bold']){
    const file=style+'.ttf'
    doc.addFileToVFS(file,await fontData(style))
    doc.addFont(file,'Rider',style==='Bold'?'bold':'normal')
  }
  const left=16,width=178,right=194,bottom=274
  const style=riderDesign(project)
  const compact=!longEdition(project)
  const {ink:navy,accent:blue,logo}=style
  const muted=compact?navy:'#4a6078',line='#ccd8e5'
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
  function font(size,bold=false,color=navy){
    doc.setFont('Rider',bold?'bold':'normal').setFontSize(size).setTextColor(color)
  }
  function fit(text,max){
    const first=doc.splitTextToSize(text,max-5)[0]||''
    return first===text?text:first+'…'
  }
  function startPage(next=false){
    if(next)doc.addPage()
    if(next){
      doc.setFillColor(blue).rect(left,12,width,1,'F')
      font(12,true)
      doc.text(fit(production,130),left,22)
      if(logo)placeLogo(right-19,15,38,10)
      else{
        font(8,true,blue)
        doc.text('TECHNICAL RIDER',right,22,{align:'right'})
      }
      y=31
      return
    }
    if(style.header==='classic'){
      doc.setFillColor(navy).rect(left,12,width,1.3,'F')
      font(9,true,blue)
      doc.text('TECHNICAL RIDER',left,20)
      if(version)doc.text(fit('Version '+version,90),right,20,{align:'right'})
      y=33
      if(logo){
        const w=Math.min(110,picture.width*style.size/picture.height)
        y=25+placeLogo(left+w/2,25,w,style.size)+(style.showName?11:6)
      }
    }else{
      const inline=style.header==='inline' && logo
      font(26,true)
      const title='Technical Rider'
      if(inline){
        const labelWidth=doc.getTextWidth(title)
        const w=Math.min(width-labelWidth-6,picture.width*style.size/picture.height)
        const h=picture.height*w/picture.width
        const x=(210-labelWidth-w-6)/2
        placeLogo(x+w/2,14,w,style.size)
        doc.text(title,x+w+6,14+h/2+3.1)
        y=14+Math.max(10,h)+6
      }else{
        y=logo?13+placeLogo(105,13,116,style.size)+10:22
        doc.text(title,105,y,{align:'center'})
        y+=8
      }
      if(version){
        font(8.5,true,blue)
        doc.text(fit('Version '+version,width),right,y,{align:'right'})
        y+=5
      }
    }
  }
  function room(height){if(y+height>bottom)startPage(true)}
  function write(text,size=10,bold=false,color=navy,spacing=4.8){
    if(!text)return
    font(size,bold,color)
    const lines=doc.splitTextToSize(text.replace(/\r\n?/g,'\n').replaceAll('\t','    '),width-1)
    for(const row of lines){
      room(spacing)
      font(size,bold,color)
      doc.text(row,left,y)
      y+=spacing
    }
  }
  function heading(label,minimum){
    font(11,true,blue)
    const title=compact?label:label.toUpperCase()
    const lines=doc.splitTextToSize(title,width)
    room(11+Math.min(4,lines.length)*5+minimum)
    if(compact)doc.setDrawColor(line).setLineWidth(.25).line(left,y,right,y)
    y+=5
    write(title,11,true,blue,5)
    y+=1
  }
  function pair(group){
    const columnWidth=(width-9)/2
    const prepared=group.map(([,label,text])=>{
      font(10.5,true)
      const titles=doc.splitTextToSize(compact?label:label.toUpperCase(),columnWidth)
      font(9.5)
      const lines=doc.splitTextToSize(text,columnWidth)
      return {titles,lines,height:titles.length*5+lines.length*4.25+8}
    })
    const height=Math.max(...prepared.map(col=>col.height))
    room(height)
    doc.setDrawColor(line).setLineWidth(.25).line(left,y,right,y)
    prepared.forEach(({titles,lines},index)=>{
      const x=left+(columnWidth+9)*index
      font(10.5,true,blue)
      titles.forEach((value,i)=>doc.text(value,x,y+5+i*5))
      font(9.5)
      lines.forEach((value,i)=>doc.text(value,x,y+6+titles.length*5+i*4.25))
    })
    y+=height
  }
  // PDF links use physical pages. Printed page numbers exclude the cover.
  const coverPages=compact?0:1
  if(compact){
    startPage()
    if(!logo || style.showName)write(production,16,true,navy,7)
  }else{
    const logoHeight=picture?Math.min(style.size*3,140*picture.height/picture.width):0
    const showName=!logo || style.showName
    font(22,true)
    const names=showName?doc.splitTextToSize(production,width):[]
    const top=144-(logoHeight+(logo?18:0)+22+Math.min(names.length,6)*10)/2
    y=top
    if(logo)y+=placeLogo(105,top,140,logoHeight)+18
    doc.setDrawColor(blue).setLineWidth(1).line(90,y,120,y)
    font(34,true)
    doc.text('Technical Rider',105,y+18,{align:'center'})
    font(22,true,blue)
    if(names.length>6)names.splice(5,Infinity,fit(names.slice(5).join(' '),width))
    names.forEach((value,i)=>doc.text(value,105,y+32+i*10,{align:'center'}))
    startPage(true)
    if(version)write('Version '+version,10,true,blue)
  }
  write([event,venue,date.split('-').reverse().join('.')].filter(Boolean).join('   ·   '),11,true,muted,5.5)
  const groups=sectionGroups(project)
  const [, , , , , , ,intro,other]=project[0]
  const contents=[]
  if(!compact && intro){y+=4;write(intro);y+=3}
  if(!compact && contact && other){
    font(10)
    const contacts=[contact,other].map(value=>doc.splitTextToSize(value,84))
    for(let i=0;i<Math.max(...contacts.map(rows=>rows.length));i++){
      room(5)
      font(10,false,muted)
      contacts.forEach((rows,j)=>{if(rows[i])doc.text(rows[i],left+j*92,y)})
      y+=5
    }
  }else write(contact||(!compact && other),10,false,muted)
  if(!compact && groups.length){
    heading('Inhalt',8)
    for(const [[,label]] of groups){
      room(7)
      font(10)
      doc.text(fit(label,width-18),left,y)
      doc.setDrawColor(line).setLineWidth(.2).line(left,y+1.6,right,y+1.6)
      contents.push({page:doc.getNumberOfPages(),y})
      y+=7
    }
  }
  for(const [index,group] of groups.entries()){
    const [kind,label,text,page]=group[0]
    if(page)startPage(true)
    if(group.length===2){pair(group);continue}
    if(kind==='1'){
      const height=width*.54
      heading(label,height+8)
      if(!compact)contents[index].target=doc.getNumberOfPages()
      doc.addImage(await stageImage(stage,style),'PNG',left,y,width,height,undefined,'FAST')
      y+=height+5
      font(8,true,muted)
      doc.text('P U B L I K U M',105,y,{align:'center'})
      y+=3
      for(const position of stageLegend(stage))write('#'+position.number+'  '+position.label)
    }else{
      font(10)
      const lines=doc.splitTextToSize(text,width-1).length
      heading(label,lines<12?lines*4.8:10)
      if(!compact)contents[index].target=doc.getNumberOfPages()
      write(text,compact?9.5:10,false,navy,compact?4.25:4.8)
    }
  }
  for(const entry of contents){
    doc.setPage(entry.page)
    font(10,true,blue)
    doc.text(String(entry.target-coverPages),right,entry.y,{align:'right'})
    doc.link(left,entry.y-4,width,6,{pageNumber:entry.target})
  }
  const pages=doc.getNumberOfPages()
  for(let page=1+coverPages;page<=pages;page++){
    doc.setPage(page)
    doc.setDrawColor(line).setLineWidth(.3).line(left,281,right,281)
    font(8.5,false,muted)
    doc.text(fit(production,135),left,287)
    doc.text('Seite '+(page-coverPages)+' / '+(pages-coverPages),right,287,{align:'right'})
  }
  return doc
}
async function downloadRider(project){
  const button=document.querySelector('#pdf'),error=document.querySelector('#pdfError')
  button.disabled=true
  error.hidden=true
  try{
    const doc=await riderDocument(project)
    const name=[project[0][0],'Technical Rider',project[0][4]].filter(Boolean).join(' - ')
    doc.save(name.replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,140)+'.pdf')
  }catch(reason){
    console.error('PDF-Export',reason)
    error.hidden=false
    error.textContent='PDF konnte nicht erstellt werden. Bitte die Verbindung prüfen und erneut versuchen.'
    PortalToast(error.textContent,'danger')
  }finally{button.disabled=false}
}
