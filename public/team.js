// Only replace the directory. Keep the local account form and unsaved access changes intact.
const directory = document.getElementById('portal-directory');
let loading = false;

function editing() {
    if (directory.contains(document.activeElement) || directory.querySelector('details[open]')) return true;
    return [...directory.querySelectorAll('select, input')].some(control => {
        if (control.options) return [...control.options].some(option => option.selected !== option.defaultSelected);
        if (control.type === 'checkbox') return control.checked !== control.defaultChecked;
        return control.value !== control.defaultValue;
    });
}

async function refresh(reason) {
    if(loading || document.hidden || document.querySelector('form[aria-busy]'))return
    if(editing()){
        if(reason==='manual')PortalToast('Bitte zuerst die geänderten Konten speichern.','warning')
        return
    }
    loading = true;
    try {
        const response = await fetch(location.href, {
            headers: { 'X-Directory-Refresh': reason }, cache: 'no-store', redirect: 'error',
        });
        if(response.status===401)return riderLoginRequired()
        if(!response.ok)throw Error()
        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        const next = page.getElementById('portal-directory');
        if(!next || editing() || document.querySelector('form[aria-busy]'))return
        if(!directory.isEqualNode(next))directory.replaceChildren(...next.childNodes)
        if(reason==='manual'){
            const warning=directory.querySelector('.alert-warning')
            PortalToast(warning?.textContent || 'Freigaben abgeglichen.',warning?'warning':'success')
        }
    } catch {
        if(reason==='manual')PortalToast('Abgleich fehlgeschlagen. Bitte erneut versuchen.','danger')
    } finally {
        loading = false;
    }
}

if (directory) {
    document.getElementById('syncDirectory').onclick=event=>{
        event.preventDefault()
        refresh('manual')
    }
    window.addEventListener('focus', () => refresh('focus'));
    document.addEventListener('visibilitychange', () => refresh('focus'));
    setInterval(() => refresh('poll'), 15000);
}
