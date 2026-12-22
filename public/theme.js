(()=>{
const $ = selector => document.querySelector(selector)
const media = matchMedia('(prefers-color-scheme: dark)')
const modes = {auto:['System','circle-half'],light:['Hell','sun'],dark:['Dunkel','moon-stars']}
let mode = ({dark:'dark',light:'light'})[document.documentElement.dataset.defaultTheme] || 'auto'
try {mode = localStorage.getItem('rider.mode') || mode} catch {}
function theme(){
  document.documentElement.dataset.bsTheme = mode==='auto'?(media.matches?'dark':'light'):mode
  $('#mode').className = 'bi bi-'+modes[mode][1]
  $('#themes').innerHTML = Object.entries(modes).map(([m,[label,icon]])=>`<button class="dropdown-item ${mode===m?'active':''}" data-mode="${m}"><i class="bi bi-${icon}"></i> ${label}</button>`).join('')
}
$('#themes').onclick = e=>{
  const button = e.target.closest('button')
  if(!button)return
  mode = button.dataset.mode
  try {localStorage.setItem('rider.mode',mode)} catch {}
  theme()
}
media.onchange = theme
theme()
})()
