'use strict'
;(()=>{
  const find=(selector,root=document)=>root.querySelector(selector)
  const noticeSelector='main .alert-dismissible'
  const showMessage=window.PortalToast
  function requireLogin(){
    if(find('#resume'))return
    const box=document.createElement('div')
    box.id='resume'
    box.className='alert alert-warning shadow'
    box.setAttribute('role','alert')
    box.textContent='Sitzung abgelaufen. Eingaben bleiben in diesem Fenster erhalten. '
    ;(find('dialog[open]')||document.body).append(box)
    const link=document.createElement('a')
    const url=new URL(location.href)
    if(document.body.dataset.local==='1')url.searchParams.set('local','1')
    link.href=url.href
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.textContent='Erneut anmelden'
    box.append(link)
    async function checkSession(){
      try{
        const response=await fetch('?action=session',{redirect:'error',headers:{'X-Rider-Session':'1'}})
        if(!response.ok)return
        const {account,csrf}=await response.json()
        if(String(account)!==document.body.dataset.account)return
        for(const field of document.querySelectorAll('input[name=csrf]'))field.value=csrf
        window.removeEventListener('focus',checkSession)
        box.remove()
        showMessage('Wieder angemeldet. Bitte Änderungen erneut speichern.','info')
        window.dispatchEvent(new Event('sessionrestored'))
      }catch{ /* Keep the login link available. */ }
    }
    const modal=box.closest('dialog')
    if(modal)modal.addEventListener('close',()=>{if(box.isConnected)document.body.append(box)},{once:true})
    window.addEventListener('focus',checkSession)
    checkSession()
  }
  window.riderLoginRequired=requireLogin
  const notice=find(noticeSelector)
  if(notice){
    showMessage(notice.textContent.trim(),notice.classList.contains('alert-danger')?'danger':'success')
    notice.remove()
  }
  function updateHeader(page){
    document.title=page.title
    for(const selector of ['.navbar-brand','#profile']){
      find(selector).replaceWith(find(selector,page))
    }
    // Only copy the validated server-side branding into the existing nonce-bearing style.
    find('style[nonce]').textContent=find('style[nonce]',page).textContent
    document.documentElement.dataset.defaultTheme=page.documentElement.dataset.defaultTheme
    window.dispatchEvent(new Event('brandingchange'))
  }
  function updateSystem(page,action,test){
    if(test)return
    updateHeader(page)
    if(action==='portal')find('#portal').replaceWith(find('#portal',page))
    const form=find('#design')
    if(action==='portal' && (form.dataset.edited || form.elements.logo.files.length)){
      const sample=find('.brand-sample',page)
      find('.brand-sample',form)?.remove()
      find('p',form).replaceWith(find('p',page.querySelector('#design')))
      if(sample)find('p',form).after(sample)
      form.elements.central.dataset.enabled=find('#design [name=central]',page).dataset.enabled
      form.elements.central.dispatchEvent(new Event('change'))
      return
    }
    find('#settings-brand').replaceWith(find('#settings-brand',page))
    setupBrandForm()
  }
  function updateTexts(page,form){
    let search=find('#textSearch').value
    let category=find('#categoryFilter').value
    const action=form.elements.categoryAction?.value
    const source=action && form.elements.source.value
    if(action){
      const target=(new FormData(form).get('target')||'').trim()
      if(action==='create'){category='';search=''}
      else if(category===source)category=target
      const draft=find('#newText').elements.category
      if(source && draft.value===source)draft.value=target
      form.closest('dialog').close()
    }
    for(const row of document.querySelectorAll('[data-template]')){
      if(row.contains(form))continue
      const next=find('[data-template][data-id="'+row.dataset.id+'"]',page)
      if(action && row.dataset.category===source){
        if(!next)continue
        row.dataset.category=next.dataset.category
        find('.tile-icon',row).className=find('.tile-icon',next).className
        find('[name=version]',row).value=find('[name=version]',next).value
      }
      if(next && (row.open || find('form[data-edited]',row)))next.replaceWith(row)
      if(!next && find('form[data-edited]',row))find('.text-groups',page).append(row)
    }
    if(form.id!=='newText')find('#createTexts',page).replaceWith(find('#createTexts'))
    else find('#newText',page).elements.category.value=form.elements.category.value.trim()||'Allgemein'
    find('main').replaceWith(find('main',page))
    find('#textSearch').value=search
    const filter=find('#categoryFilter')
    filter.value=category
    if(filter.selectedIndex<0)filter.selectedIndex=0
    setupTexts()
    if(action==='create'){
      const name=form.querySelector('input[name=target]').value.trim()
      const group=[...document.querySelectorAll('[data-group]')].find(row=>row.dataset.group===name)
      group?.querySelector('[data-new-in-group]').focus()
    }
  }
  function updateTeam(page,form){
    const current=find('#portal-directory'),next=find('#portal-directory',page)
    for(const row of current.querySelectorAll('[data-member]')){
      if(row===form || (!row.dataset.edited && !find('details[open]',row)))continue
      find('[data-member="'+row.dataset.member+'"]',next)?.replaceWith(row)
    }
    current.replaceChildren(...next.childNodes)
    if(!form.dataset.member){
      form.reset()
      form.closest('dialog').close()
    }
  }
  document.addEventListener('input',event=>{
    if(event.target.form)event.target.form.dataset.edited='1'
  })
  let busy=false
  document.addEventListener('submit',async event=>{
    const form=event.target
    const action=new URL(form.action).searchParams.get('action')
    if(!['portal','design','add_user','update_user','profile','template','share'].includes(action))return
    if(action==='portal' && event.submitter?.value!=='test' && (document.body.dataset.local!=='1' || form.elements.portal_enabled?.checked))return
    event.preventDefault()
    if(busy)return showMessage('Eine Änderung wird noch gespeichert. Bitte kurz warten.','warning')
    const data=new FormData(form,event.submitter||undefined)
    busy=true
    form.inert=true
    form.setAttribute('aria-busy','true')
    find('[data-toast-container]')?.remove()
    try{
      const response=await fetch(form.action,{method:'POST',body:data})
      if(response.status===401)return requireLogin()
      if(!response.ok)throw Error(response.status===413?'Datei zu groß. Bitte Uploadlimit prüfen.':'Speichern fehlgeschlagen. Bitte Berechtigung und Sitzung prüfen.')
      const page=new DOMParser().parseFromString(await response.text(),'text/html')
      const alert=find(noticeSelector,page)
      if(!alert)return requireLogin()
      if(page.body.dataset.account!==document.body.dataset.account)return requireLogin()
      const message=alert.textContent.trim()
      if(alert.classList.contains('alert-danger'))return showMessage(message,'danger')
      alert.remove()
      switch(action){
        case 'portal':case 'design':updateSystem(page,action,data.get('operation')==='test');break
        case 'template':updateTexts(page,form);break
        case 'profile':updateHeader(page);find('main').replaceWith(find('main',page));break
        case 'update_user':case 'add_user':updateTeam(page,form);break
        case 'share':for(const option of form.elements.access.options)option.defaultSelected=option.selected;break
      }
      showMessage(message)
    }catch(error){
      showMessage(error.message||'Keine Verbindung. Bitte erneut versuchen.','danger')
    }finally{
      busy=false
      form.inert=false
      form.removeAttribute('aria-busy')
    }
  })
  const account=find('#accountDialog')
  if(account){
    find('#newAccount').onclick=()=>account.showModal()
    find('.btn-close',account).onclick=()=>account.close()
  }
  const menu=find('#menu')
  const toggle=find('.navbar-toggler')
  menu.addEventListener('keydown',event=>{
    if(event.key!=='Escape' || event.defaultPrevented || !menu.classList.contains('show') || find('.dropdown-menu.show',menu))return
    if(!toggle.getClientRects().length)return
    bootstrap.Collapse.getOrCreateInstance(menu,{toggle:false}).hide()
    toggle.focus()
  })
  menu.addEventListener('shown.bs.collapse',()=>toggle.setAttribute('aria-label','Navigation schließen'))
  menu.addEventListener('hidden.bs.collapse',()=>toggle.setAttribute('aria-label','Navigation öffnen'))
  if(find('#system')){
    const section=()=>{
      if(!['#settings-brand','#portal'].includes(location.hash))return
      const url=new URL(location.href)
      url.searchParams.set('section',location.hash.slice(1))
      history.replaceState(null,'',url)
    }
    window.addEventListener('hashchange',section)
    section()
  }
})()

;(() => {
    function accountDialogs() {
        document.querySelectorAll('form[data-suite-account-form]').forEach(form => {
            if(form.dataset.suiteEnhanced && form.closest('dialog'))return;
            form.dataset.suiteEnhanced = '1';
            const heading = form.querySelector('strong');
            const name = heading?.textContent.trim() || form.dataset.suiteName || 'Konto';
            const identity = heading?.nextElementSibling?.textContent.trim() || '';
            const shell = document.createElement('div'); shell.className = 'suite-account-row d-flex flex-wrap align-items-center gap-2 border-top';
            const text = document.createElement('div'); text.className = 'me-auto text-break';
            const title = document.createElement('strong'); title.textContent = name;
            const subtitle = document.createElement('div'); subtitle.className = 'small text-body-secondary';
            const role = form.querySelector('select[name=role]'); subtitle.textContent = [identity, role?.selectedOptions[0]?.textContent.trim()].filter(Boolean).join(' · ');
            text.append(title, subtitle);
            const dialog = document.createElement('dialog'); dialog.className = 'suite-account-dialog shadow'; dialog.setAttribute('aria-label', 'Konto bearbeiten: ' + name);
            const top = document.createElement('div'); top.className = 'd-flex justify-content-between align-items-center border-bottom pb-3 mb-3 gap-3';
            const label = document.createElement('h2'); label.className = 'h5 mb-0'; label.textContent = 'Konto bearbeiten';
            const close = document.createElement('button'); close.type = 'button'; close.className = 'btn-close'; close.setAttribute('aria-label', 'Schließen'); close.addEventListener('click', () => dialog.close());
            top.append(label, close);
            const button = document.createElement('button'); button.type = 'button'; button.className = 'btn btn-sm btn-outline-primary'; button.textContent = 'Bearbeiten';
            button.setAttribute('aria-haspopup', 'dialog'); button.addEventListener('click', () => { dialog.showModal(); (dialog.querySelector('select:not(:disabled),input:not([type=hidden]):not(:disabled)') || close).focus(); });
            dialog.addEventListener('close', () => { if(button.isConnected)button.focus({preventScroll:true}); });
            form.before(shell); shell.append(text, button, dialog); dialog.append(top,form);
            form.classList.remove('border-top');form.classList.add('vstack','gap-3');
        });
    }
    function ready() {
        accountDialogs();
        let scheduled=false;
        new MutationObserver(() => { if(scheduled)return; scheduled=true;queueMicrotask(() => {scheduled=false;accountDialogs();}); }).observe(document.body,{childList:true,subtree:true});
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
