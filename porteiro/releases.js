const $=id=>document.getElementById(id);
let releases=[];
let filter='all';
const formatWhen=at=>new Date(at).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
function cell(text,className) {
  const td=document.createElement('td');td.textContent=text||'—';if(className)td.className=className;return td;
}
function siteCell(item) {
  const td=document.createElement('td');
  const name=document.createElement('strong');
  const detail=document.createElement('small');
  if(item.kind==='permanent'){
    name.textContent=item.summary||'Sites';
    const rules=(item.sites||[]).map(site=>site.rule);
    detail.textContent=rules.length>3?(item.categories||[]).join(', '):rules.join(', ');
    if(rules.length)td.title=rules.join(', ');
  }else{
    name.textContent=item.label||item.domain||'Site';
    detail.textContent=[item.label&&item.label!==item.domain?item.domain:'',item.category].filter(Boolean).join(' · ');
  }
  td.append(name,detail);return td;
}
function typeCell(item) {
  const td=document.createElement('td');
  const tag=document.createElement('span');
  tag.className='release-tag '+(item.kind==='permanent'?'permanent':'temporary');
  tag.textContent=item.kind==='permanent'?'De vez':`${item.minutes||'?'} min`;
  td.append(tag);return td;
}
function render() {
  const visible=releases.filter(item=>filter==='all'||item.kind===filter);
  const rows=$('rows');rows.replaceChildren();
  for(const item of visible){
    const tr=document.createElement('tr');
    tr.append(cell(formatWhen(item.at),'release-when'),siteCell(item),typeCell(item),cell(item.reason),cell(item.kind==='permanent'?'':item.deliverable));
    rows.append(tr);
  }
  $('empty').hidden=visible.length>0;
  $('count-all').textContent=releases.length;
  $('count-permanent').textContent=releases.filter(item=>item.kind==='permanent').length;
  $('count-temporary').textContent=releases.filter(item=>item.kind==='temporary').length;
  for(const button of document.querySelectorAll('[data-filter]')){
    const active=button.dataset.filter===filter;
    button.setAttribute('aria-pressed',String(active));
    button.className='button '+(active?'secondary':'ghost');
  }
}
function notify(message) {const toast=$('toast');toast.textContent=message;toast.className='toast visible';}
for(const button of document.querySelectorAll('[data-filter]'))button.addEventListener('click',()=>{filter=button.dataset.filter;render();});
$('open-settings').addEventListener('click',()=>chrome.runtime.openOptionsPage());
$('export').addEventListener('click',()=>{
  // A plain JSON file, so the log can feed a report or a spreadsheet.
  const payload={app:'porteiro',version:chrome.runtime.getManifest().version,exportedAt:new Date().toISOString(),
    releases:releases.map(item=>({...item,when:new Date(item.at).toISOString()}))};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download=`porteiro-liberacoes-${new Date().toISOString().slice(0,10)}.json`;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  notify(`${releases.length} liberações exportadas para a pasta de downloads.`);
});
(async()=>{
  try {
    const response=await chrome.runtime.sendMessage({type:'GET_RELEASES'});
    if(!response?.ok)throw Error(response?.error||'Extensão não respondeu.');
    releases=response.releases||[];render();
  }catch(error){notify('Erro ao carregar o registro: '+error.message);}
})();
