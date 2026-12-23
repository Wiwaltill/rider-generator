'use strict'
// Snapshot once per edit. PDF.js transfers its input buffer to a worker, so
// keep the original bytes for downloads and give the worker a copy.
let pdfCache
function riderBytes(project){
  const key=JSON.stringify(project)
  if(pdfCache?.key===key)return pdfCache.bytes
  const bytes=riderDocument(project).then(doc=>doc.output('arraybuffer'))
  pdfCache={key,bytes}
  bytes.catch(()=>{if(pdfCache?.bytes===bytes)pdfCache=null})
  return bytes
}

const pagesPanel=document.querySelector('#pdfPages')
const previewStatus=document.querySelector('#previewStatus')
let previewTimer,revision=0,displayed,worker
function schedulePreview(){
  const id=++revision
  clearTimeout(previewTimer)
  if(pagesPanel.getAttribute('aria-busy')!=='true'){
    pagesPanel.setAttribute('aria-busy','true')
    previewStatus.textContent='Aktualisiere …'
  }
  previewTimer=setTimeout(()=>showPages(id),250)
}
function previewError(id,error){
  if(id!==revision)return
  console.error('PDF-Vorschau',error)
  pagesPanel.hidden=true
  pagesPanel.setAttribute('aria-busy','false')
  $('#previewText').classList.remove('screen-reader-text')
  previewStatus.textContent='PDF-Vorschau fehlgeschlagen · Textansicht'
}
async function showPages(id){
  try{
    const [pdf,bytes]=await Promise.all([import('./pdfjs/pdf.min.js'),riderBytes(structuredClone(active()))])
    if(id!==revision)return
    if(displayed?.bytes===bytes && !pagesPanel.hidden){
      displayed.id=id
      ready(displayed)
      return
    }
    pdf.GlobalWorkerOptions.workerSrc=new URL('pdfjs/pdf.worker.min.js',document.baseURI).href
    worker??=new pdf.PDFWorker()
    await worker.promise
    if(id!==revision)return
    const task=pdf.getDocument({data:bytes.slice(0),worker,isEvalSupported:false,useWasm:false,
      useSystemFonts:false,standardFontDataUrl:new URL('jspdf/',document.baseURI).href})
    let doc
    try{doc=await task.promise}
    catch(error){await task.destroy();throw error}
    if(id!==revision){await task.destroy();return}
    const previous=displayed
    previous?.observer.disconnect()
    const view={id,bytes,task,doc}
    displayed=view
    view.observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const sheet=entry.target
        if(view!==displayed)continue
        if(entry.isIntersecting)drawSheet(view,sheet)
        else{
          sheet.inRange=false
          sheet.renderTask?.cancel()
          sheet.renderTask=null
          sheet.replaceChildren()
        }
      }
    },{rootMargin:'900px 0px'})
    const sheets=Array.from({length:doc.numPages},(_,i)=>{
      const sheet=document.createElement('div')
      sheet.className='pdf-sheet'
      sheet.dataset.page=i+1
      // Retain already painted pages until their replacements are ready.
      const old=pagesPanel.children[i]?.firstElementChild
      if(old)sheet.append(old)
      view.observer.observe(sheet)
      return sheet
    })
    pagesPanel.replaceChildren(...sheets)
    pagesPanel.hidden=false
    $('#previewText').classList.add('screen-reader-text')
    ready(view)
    if(previous)await previous.task.destroy()
  }catch(error){previewError(id,error)}
}
function ready(view){
  const count=view.doc.numPages
  previewStatus.textContent='DIN A4 · '+count+(count===1?' Seite':' Seiten')
  pagesPanel.setAttribute('aria-busy','false')
}
async function drawSheet(view,sheet){
  sheet.inRange=true
  const number=Number(sheet.dataset.page)
  try{
    const page=await view.doc.getPage(number)
    if(view!==displayed || !sheet.inRange || !sheet.isConnected)return
    const canvas=document.createElement('canvas')
    const scale=Math.min(4,Math.max(2,sheet.clientWidth*devicePixelRatio/page.getViewport({scale:1}).width))
    const viewport=page.getViewport({scale})
    sheet.renderTask?.cancel()
    canvas.width=Math.ceil(viewport.width)
    canvas.height=Math.ceil(viewport.height)
    const task=page.render({canvas,viewport})
    sheet.renderTask=task
    await task.promise
    if(view===displayed && sheet.renderTask===task){
      sheet.replaceChildren(canvas)
      sheet.renderTask=null
    }
  }catch(error){
    if(view===displayed && error.name!=='RenderingCancelledException')previewError(view.id,error)
  }
}

function bindPreviewControls(){
  const panel=$('#preview'),button=$('#previewFullscreen'),viewport=$('#pdfViewport')
  const home=panel.parentElement,toolbar=panel.querySelector('.preview-toolbar')
  const dialog=document.createElement('dialog')
  dialog.id='previewDialog'
  dialog.setAttribute('aria-label','PDF-Vorschau')
  let zoom=100,fitHeight=false
  const mobile=()=>!dialog.open && matchMedia('(max-width: 991.98px)').matches
  function heightZoom(){
    const available=mobile()?innerHeight-parseFloat(getComputedStyle(toolbar).top):
      dialog.open?panel.clientHeight:Math.min(parseFloat(getComputedStyle(panel).maxHeight),innerHeight-panel.getBoundingClientRect().top)
    const inset=viewport.getBoundingClientRect().top-panel.getBoundingClientRect().top+panel.scrollTop
    const height=Math.max(1,available-inset-12)
    return height*210/297/viewport.clientWidth*100
  }
  function stride(){
    const first=pagesPanel.firstElementChild
    return first?first.getBoundingClientRect().height+parseFloat(getComputedStyle(pagesPanel).rowGap):1
  }
  // Anchor the current page and horizontal reading position when the page width changes.
  function resize(change){
    const top=mobile()?Math.max(0,toolbar.getBoundingClientRect().bottom-pagesPanel.getBoundingClientRect().top):panel.scrollTop
    const position=top/stride()
    const left=viewport.scrollLeft/Math.max(1,viewport.scrollWidth)
    change()
    applyZoom()
    const offset=(fitHeight?Math.round(position):position)*stride()
    viewport.scrollLeft=left*viewport.scrollWidth
    if(mobile()){
      const y=panel.getBoundingClientRect().top+window.scrollY
      window.scrollTo({top:y+offset-parseFloat(getComputedStyle(toolbar).top),behavior:'instant'})
    }else panel.scrollTop=offset
  }
  function applyZoom(){
    const height=heightZoom()
    if(fitHeight)zoom=height
    pagesPanel.style.width=fitHeight?viewport.clientWidth*zoom/100+'px':zoom+'%'
    viewport.classList.toggle('zoomed',zoom>100)
    $('#zoomFit').textContent=Math.round(zoom)+' %'
    $('#zoomHeight').setAttribute('aria-pressed',String(fitHeight))
    $('#zoomHeight').classList.toggle('active',fitHeight)
    $('#zoomOut').disabled=zoom<=Math.min(50,height)
    $('#zoomIn').disabled=zoom>=250
  }
  function setZoom(value){
    resize(()=>{
      fitHeight=value==='height'
      if(!fitHeight)zoom=value
    })
  }
  $('#zoomOut').onclick=()=>{
    const next=(Math.ceil(zoom/25)-1)*25
    setZoom(next<50 && heightZoom()<50?'height':Math.max(50,next))
  }
  $('#zoomIn').onclick=()=>setZoom(Math.max(50,(Math.floor(zoom/25)+1)*25))
  $('#zoomFit').onclick=()=>setZoom(100)
  $('#zoomHeight').onclick=()=>setZoom('height')
  function adjustLayout(){
    if(!fitHeight || mobile())return applyZoom()
    const page=Math.round(panel.scrollTop/stride())
    applyZoom()
    panel.scrollTop=page*stride()
  }
  const layoutObserver=new ResizeObserver(adjustLayout)
  layoutObserver.observe(toolbar)
  window.addEventListener('resize',adjustLayout)
  viewport.onpointerdown=event=>{
    if(event.pointerType!=='mouse' || event.button!==0 || zoom<=100)return
    const x=event.clientX,left=viewport.scrollLeft
    viewport.setPointerCapture(event.pointerId)
    viewport.onpointermove=e=>{viewport.scrollLeft=left+x-e.clientX}
  }
  viewport.onlostpointercapture=()=>{viewport.onpointermove=null}

  function toggle(){
    resize(()=>{
      if(dialog.open){
        dialog.close()
        home.append(panel)
        dialog.remove()
      }else{
        document.body.append(dialog)
        dialog.append(panel)
        dialog.showModal()
      }
      panel.classList.toggle('expanded',dialog.open)
      const label=dialog.open?'Vorschau schließen':'Vorschau vergrößern'
      button.title=label
      button.setAttribute('aria-label',label)
      button.querySelector('i').className=dialog.open?'bi bi-x-lg':'bi bi-arrows-angle-expand'
      button.focus({preventScroll:true})
    })
  }
  dialog.oncancel=event=>{event.preventDefault();toggle()}
  button.onclick=toggle

  // Repaint visible pages at the new resolution after zooming or resizing.
  let lastWidth=0,timer
  new ResizeObserver(()=>{
    if(lastWidth===pagesPanel.clientWidth)return
    lastWidth=pagesPanel.clientWidth
    clearTimeout(timer)
    timer=setTimeout(()=>{
      for(const sheet of pagesPanel.children){
        if(sheet.inRange)drawSheet(displayed,sheet)
      }
    },150)
  }).observe(pagesPanel)
}
if(pagesPanel)document.addEventListener('DOMContentLoaded',bindPreviewControls)
