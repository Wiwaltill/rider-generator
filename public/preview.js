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
    const viewport=page.getViewport({scale:2})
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

function bindFullscreen(){
  const panel=$('#preview'),button=$('#previewFullscreen')
  const home=panel.parentElement
  const dialog=document.createElement('dialog')
  dialog.id='previewDialog'
  dialog.setAttribute('aria-label','PDF-Vorschau')
  let expanded=false,position=0
  // Keep the relative reading position as A4 sheets change width.
  function stride(){
    const first=pagesPanel.firstElementChild
    return first?first.offsetHeight+parseFloat(getComputedStyle(pagesPanel).rowGap):1
  }
  function readingPosition(){
    // On small screens the whole document scrolls instead of the preview.
    if(!expanded && panel.scrollHeight<=panel.clientHeight){
      const toolbar=panel.querySelector('.preview-toolbar')
      return Math.max(0,toolbar.getBoundingClientRect().bottom-pagesPanel.getBoundingClientRect().top)/stride()
    }
    return panel.scrollTop/stride()
  }
  function update(open){
    if(open===expanded)return
    expanded=open
    panel.classList.toggle('expanded',open)
    const label=open?'Vollbild beenden':'Vollbild'
    button.title=label
    button.setAttribute('aria-label',label)
    button.querySelector('span').textContent=label
    button.querySelector('i').className=open?'bi bi-fullscreen-exit':'bi bi-fullscreen'
    const offset=position*stride()
    if(!open && panel.scrollHeight<=panel.clientHeight){
      const toolbar=panel.querySelector('.preview-toolbar')
      const top=panel.getBoundingClientRect().top+window.scrollY
      window.scrollTo({top:top+offset-parseFloat(getComputedStyle(toolbar).top),behavior:'instant'})
    }else panel.scrollTop=offset
    button.focus({preventScroll:true})
  }
  panel.addEventListener('scroll',()=>{
    if(expanded && (dialog.open || document.fullscreenElement===panel))position=readingPosition()
  })
  document.addEventListener('fullscreenchange',()=>update(document.fullscreenElement===panel))
  dialog.oncancel=event=>{event.preventDefault();closeDialog()}
  function closeDialog(){
    dialog.close()
    home.append(panel)
    dialog.remove()
    update(false)
  }
  button.onclick=async()=>{
    if(dialog.open)return closeDialog()
    if(document.fullscreenElement===panel)return document.exitFullscreen()
    position=readingPosition()
    if(document.fullscreenEnabled){
      try{
        await panel.requestFullscreen()
        update(true)
        return
      }catch{ /* Embedded browsers may deny native fullscreen. */ }
    }
    document.body.append(dialog)
    dialog.append(panel)
    dialog.showModal()
    update(true)
  }
}
if(pagesPanel)document.addEventListener('DOMContentLoaded',bindFullscreen)
