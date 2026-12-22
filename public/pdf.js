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
async function stageImage(items){
  const image=new Image()
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(stageSvg(items))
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
  const [[name,event,venue,date,version,contact],stage,inputs,monitors,sections]=project
  const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true})
  for(const style of ['Regular','Bold']){
    const file=style+'.ttf'
    doc.addFileToVFS(file,await fontData(style))
    doc.addFont(file,'Rider',style==='Bold'?'bold':'normal')
  }
  const left=16,width=178,right=194,bottom=274
  const navy='#152b44',blue='#1059bd',muted='#4a6078',line='#ccd8e5'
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
    doc.setFillColor(navy).rect(left,12,width,1.3,'F')
    font(9,true,blue)
    doc.text('TECHNICAL RIDER',left,20)
    if(version)doc.text(fit('Version '+version,90),right,20,{align:'right'})
    y=next?29:33
    if(next){
      font(13,true)
      doc.text(fit(production,width),left,y)
      y+=4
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
    const lines=doc.splitTextToSize(label.toUpperCase(),width)
    room(11+Math.min(4,lines.length)*5+minimum)
    y+=5
    write(label.toUpperCase(),11,true,blue,5)
    y+=1
  }
  function table(group,rows,label){
    const widths=[15,53,52,58],pad=2.2,step=4.3
    function head(){
      doc.setFillColor('#e8eff7').rect(left,y,width,8,'F')
      font(9,true)
      let x=left
      for(const [j,value] of [group===2?'CH':'Mix',...columns[group]].entries()){
        doc.text(value,x+pad,y+5.4)
        x+=widths[j]
      }
      y+=8
    }
    function continued(){
      startPage(true)
      font(10,true,blue)
      doc.text(fit(label,145)+' (Fortsetzung)',left,y+5)
      y+=8
      head()
    }
    head()
    rows.forEach((row,i)=>{
      font(9.5)
      const cells=[(group===3?'M':'')+(i+1),...row].map((cell,j)=>doc.splitTextToSize(cell,widths[j]-2*pad))
      const total=Math.max(...cells.map(lines=>lines.length))
      if(y+total*step+3>bottom && total*step+3<220)continued()
      for(let offset=0;offset<total;){
        if(y+step+3>bottom)continued()
        const count=Math.min(total-offset,Math.floor((bottom-y-3)/step))
        const height=count*step+3
        if(i%2)doc.setFillColor('#f6f9fc').rect(left,y,width,height,'F')
        let x=left
        cells.forEach((lines,j)=>{
          font(9.5,j===0)
          lines.slice(offset,offset+count).forEach((text,k)=>doc.text(text,x+pad,y+4.9+k*step))
          x+=widths[j]
        })
        y+=height
        doc.setDrawColor(line).setLineWidth(.2).line(left,y,right,y)
        offset+=count
      }
    })
    y+=3
  }
  startPage()
  write(production,24,true,navy,10)
  write([event,venue,date.split('-').reverse().join('.')].filter(Boolean).join('   ·   '),11,true,muted,5.5)
  write(contact,10,false,muted)
  for(const [kind,label,text,page] of sections){
    if(kind==='text'?!text.trim():!project[Number(kind)].length)continue
    if(page)startPage(true)
    if(kind==='1'){
      const height=width*.54
      heading(label,height+8)
      doc.addImage(await stageImage(stage),'PNG',left,y,width,height,undefined,'FAST')
      y+=height+5
      font(8,true,muted)
      doc.text('P U B L I K U M',105,y,{align:'center'})
      y+=3
      for(const position of stageLegend(stage))write('#'+position.number+'  '+position.label)
    }else if(kind==='2'||kind==='3'){
      heading(label,17)
      table(Number(kind),kind==='2'?inputs:monitors,label)
    }else{
      font(10)
      const lines=doc.splitTextToSize(text,width-1).length
      heading(label,lines<12?lines*4.8:10)
      write(text)
    }
  }
  const pages=doc.getNumberOfPages()
  for(let page=1;page<=pages;page++){
    doc.setPage(page)
    doc.setDrawColor(line).setLineWidth(.3).line(left,281,right,281)
    font(8.5,false,muted)
    doc.text(fit(production,135),left,287)
    doc.text('Seite '+page+' / '+pages,right,287,{align:'right'})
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
  }finally{button.disabled=false}
}
