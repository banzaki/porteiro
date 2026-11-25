const $=id=>document.getElementById(id);
let draft=PORTEIRO.sanitizeSettings(PORTEIRO.DEFAULTS);
let saved=PORTEIRO.sanitizeSettings(PORTEIRO.DEFAULTS);
let history=[];
let counters={blocked:0,approved:0,rejected:0};
let saving=false;
const send=message=>chrome.runtime.sendMessage(message);
function notify(message,isError=false) {
  const toast=$('toast');toast.textContent=message;toast.className='toast visible'+(isError?' error':'');
}
function dirty(){return JSON.stringify(draft)!==JSON.stringify(saved);}
function renderSave() {
  const changed=dirty();
  $('save').disabled=!changed||saving;
  $('save').textContent=saving?'Salvando...':'Salvar alterações';
  $('save-state').textContent=changed?'Alterações não salvas':'Configurações em dia';
  $('save-state').className=changed?'changed':'subtle';
}
function updateMetrics() {
  $('active-count').textContent=PORTEIRO.allActiveRules(draft).length;
  $('catalogue-count').textContent=PORTEIRO.siteCatalogueFor(draft).length;
  $('blocked-count').textContent=counters.blocked||0;
}
function setCategory(key,enabled) {
  draft.categories[key]=enabled;
  for(const site of PORTEIRO.siteCatalogueFor(draft).filter(s=>s.categoryKey===key))delete draft.siteOverrides[site.rule];
  renderAll();
}
function setSite(site,enabled) {
  if(enabled===draft.categories[site.categoryKey])delete draft.siteOverrides[site.rule];
  else draft.siteOverrides[site.rule]=enabled;
  renderAll();
}
function addSite(key,raw,labelText) {
  const rule=PORTEIRO.cleanDomain(raw);
  if(!rule){notify('Domínio inválido. Exemplos: uol.com.br, globo.com, exemplo.com',true);return false;}
  if(PORTEIRO.siteCatalogueFor(draft).some(site=>site.rule===rule)){
    notify('Esse domínio já está cadastrado. Procure-o na busca e use o interruptor.',true);return false;
  }
  if(draft.customSites.length>=500){notify('Limite de 500 sites adicionais atingido.',true);return false;}
  draft.customSites.push({rule,label:String(labelText||'').trim().slice(0,70)||rule,categoryKey:key});
  renderAll();notify(`${rule} adicionado a ${PORTEIRO.CATEGORIES[key].label}. Clique em Salvar alterações.`);
  return true;
}
function deleteSite(site) {
  draft.customSites=draft.customSites.filter(s=>s.rule!==site.rule);
  delete draft.siteOverrides[site.rule];
  renderAll();notify('Site removido da categoria. Clique em Salvar alterações.');
}
function checkbox(label,checked,onChange) {
  const wrap=document.createElement('label');wrap.className='toggle';
  const input=document.createElement('input');input.type='checkbox';input.checked=checked;
  input.addEventListener('change',()=>onChange(input.checked));
  const handle=document.createElement('span');handle.className='toggle-track';handle.setAttribute('aria-hidden','true');
  const sr=document.createElement('span');sr.className='sr-only';sr.textContent=label;
  wrap.append(input,handle,sr);return {wrap,input};
}
function renderCategories() {
  const query=$('search').value.trim().toLowerCase();
  const target=$('categories');target.replaceChildren();
  const decisions=PORTEIRO.allDecisions(draft);
  let visible=0;
  for(const [key,cat] of Object.entries(PORTEIRO.CATEGORIES)) {
    const sites=decisions.filter(site=>site.categoryKey===key);
    const fullMatch=(cat.label+' '+cat.description).toLowerCase().includes(query);
    const filtered=sites.filter(site=>!query||fullMatch||(site.label+' '+site.rule).toLowerCase().includes(query));
    if(query&&!fullMatch&&!filtered.length)continue;
    visible++;
    const count=sites.filter(site=>site.blocked).length;
    const group=document.createElement('article');group.className='category-card';
    const head=document.createElement('div');head.className='category-head';
    const icon=document.createElement('div');icon.className='category-icon';icon.textContent=cat.icon;
    const details=document.createElement('div');details.className='category-details';
    const title=document.createElement('h3');title.textContent=cat.label;
    const description=document.createElement('p');description.textContent=cat.description;
    details.append(title,description);
    const controls=document.createElement('div');controls.className='category-controls';
    const countLabel=document.createElement('span');countLabel.className='count-label';countLabel.textContent=`${count}/${sites.length} bloqueados`;
    const master=checkbox('Bloquear categoria '+cat.label,sites.length?count===sites.length:draft.categories[key],enabled=>setCategory(key,enabled));
    master.input.indeterminate=count>0&&count<sites.length;
    controls.append(countLabel,master.wrap);head.append(icon,details,controls);
    const grid=document.createElement('div');grid.className='site-grid';
    if(!filtered.length) {
      const empty=document.createElement('p');empty.className='empty';
      empty.textContent='Nenhum site ainda. Adicione o primeiro logo abaixo.';
      grid.append(empty);
    }
    for(const site of filtered) {
      const cell=document.createElement('div');cell.className='site-cell';
      const label=document.createElement('div');label.className='site-label';
      const name=document.createElement('strong');name.textContent=site.label;
      const domain=document.createElement('small');domain.textContent=site.rule;
      label.append(name,domain);
      const actions=document.createElement('div');actions.className='site-actions';
      if(site.custom) {
        const remove=document.createElement('button');remove.className='remove-site';remove.type='button';
        remove.textContent='×';remove.title='Remover '+site.label;remove.setAttribute('aria-label','Remover '+site.label);
        remove.addEventListener('click',()=>deleteSite(site));actions.append(remove);
      }
      const toggle=checkbox('Bloquear '+site.label,site.blocked,enabled=>setSite(site,enabled));
      if(site.quickGate){
        // A quick-question site is always behind the door; its switch is managed in "Sites de trabalho".
        const tag=document.createElement('span');tag.className='quick-tag';tag.textContent='PERGUNTA RÁPIDA';
        toggle.input.disabled=true;actions.append(tag);
      }
      actions.append(toggle.wrap);cell.append(label,actions);grid.append(cell);
    }
    const add=document.createElement('form');add.className='category-add-form';
    const labelInput=document.createElement('input');labelInput.type='text';labelInput.maxLength=70;
    labelInput.placeholder='Nome (opcional)';labelInput.setAttribute('aria-label','Nome do site em '+cat.label);
    const domainInput=document.createElement('input');domainInput.type='text';domainInput.required=true;
    domainInput.placeholder='exemplo.com';domainInput.setAttribute('aria-label','Domínio do site em '+cat.label);
    const submit=document.createElement('button');submit.className='button secondary';submit.type='submit';submit.textContent='+ Adicionar site';
    add.append(labelInput,domainInput,submit);
    add.addEventListener('submit',event=>{
      event.preventDefault();
      const ok=addSite(key,domainInput.value,labelInput.value);
      if(ok){domainInput.value='';labelInput.value='';}
    });
    group.append(head,grid,add);target.append(group);
  }
  $('no-results').hidden=visible>0;
}
function renderHistory() {
  const target=$('history');target.replaceChildren();
  if(!history.length){const p=document.createElement('p');p.className='empty';p.textContent='Nenhuma pausa registrada ainda.';target.append(p);return;}
  for(const item of history.slice(0,25)) {
    const row=document.createElement('div');row.className='history-row';
    const summary=document.createElement('div');
    const name=document.createElement('strong');name.textContent=(item.type==='approved'?'✓ Liberação':'× Negado')+' · '+(item.domain||'Site');
    const desc=document.createElement('p');desc.textContent=item.type==='approved'?`${item.minutes} min · ${item.activity||'Justificativa registrada'}`:(item.reason||'Motivo insuficiente');
    summary.append(name,desc);
    const date=document.createElement('time');date.textContent=new Date(item.at).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
    row.append(summary,date);target.append(row);
  }
}
function renderQuick() {
  const target=$('quick-list');target.replaceChildren();
  if(!draft.quickGateSites.length){const p=document.createElement('p');p.className='empty';p.textContent='Nenhum site com pergunta rápida.';target.append(p);return;}
  for(const rule of draft.quickGateSites){
    const row=document.createElement('div');row.className='custom-row';
    const name=document.createElement('span');name.textContent=rule;
    const remove=document.createElement('button');remove.type='button';remove.className='button ghost tiny';remove.textContent='Remover';
    remove.addEventListener('click',()=>{draft.quickGateSites=draft.quickGateSites.filter(r=>r!==rule);renderAll();notify('Removido da pergunta rápida. Clique em Salvar alterações.');});
    row.append(name,remove);target.append(row);
  }
}
$('quick-add').addEventListener('submit',event=>{
  event.preventDefault();
  const rule=PORTEIRO.cleanDomain($('quick-domain').value);
  if(!rule){notify('Domínio inválido. Exemplo: reddit.com',true);return;}
  if(!PORTEIRO.siteCatalogueFor(draft).some(site=>site.rule===rule)){notify('Cadastre o site numa categoria primeiro, depois adicione aqui.',true);return;}
  if(draft.quickGateSites.includes(rule)){notify('Esse site já tem a pergunta rápida.',true);return;}
  draft.quickGateSites.push(rule);$('quick-domain').value='';
  renderAll();notify(rule+' agora abre com a pergunta rápida. Clique em Salvar alterações.');
});
function renderAll(){renderCategories();renderQuick();updateMetrics();renderSave();}
$('search').addEventListener('input',renderCategories);
$('daily-limit').addEventListener('change',()=>{draft.maxDailyUnlocksPerSite=Number($('daily-limit').value);renderSave();});
$('wait').addEventListener('change',()=>{draft.minWaitSeconds=Number($('wait').value);renderSave();});
async function applySave(reason) {
  if(saving)return false;saving=true;renderSave();
  try {
    const result=await send({type:'SAVE_SETTINGS',settings:draft,reason});
    if(!result?.ok)throw Error(result?.error||'Não foi possível aplicar as regras.');
    saved=PORTEIRO.sanitizeSettings(result.settings);draft=structuredClone(saved);
    notify(result.released?'Liberação registrada com o seu motivo. Regras salvas.':'Regras salvas! O Porteiro já está segurando a porta.');
    renderAll();return true;
  }catch(error){
    if($('release-dialog').open)$('release-error').textContent=error.message;
    else notify(error.message,true);
    return false;
  }
  finally{saving=false;renderSave();}
}
function openReleaseDialog(released) {
  const list=$('release-list');list.replaceChildren();
  for(const site of released.slice(0,12)){
    const item=document.createElement('li');
    const name=document.createElement('strong');name.textContent=site.label||site.rule;
    const detail=document.createElement('span');detail.textContent=` ${site.rule} · ${site.category}`;
    item.append(name,detail);list.append(item);
  }
  if(released.length>12){
    const more=document.createElement('li');more.textContent=`… e mais ${released.length-12} sites.`;list.append(more);
  }
  $('release-count').textContent=released.length===1?'1 site':`${released.length} sites`;
  $('release-error').textContent='';$('release-reason').value='';
  $('release-dialog').showModal();$('release-reason').focus();
}
$('save').addEventListener('click',()=>{
  // Unblocking for good is a release: it only saves with a written reason.
  const released=PORTEIRO.releasedSites(saved,draft);
  if(released.length)openReleaseDialog(released);
  else void applySave('');
});
$('release-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const reason=$('release-reason').value;
  const validation=PORTEIRO.evaluateRelease(reason);
  if(!validation.ok){$('release-error').textContent=validation.message;return;}
  $('release-confirm').disabled=true;
  const ok=await applySave(reason);
  $('release-confirm').disabled=false;
  if(ok)$('release-dialog').close();
});
$('release-reason').addEventListener('input',()=>{$('release-error').textContent='';});
$('release-cancel').addEventListener('click',()=>$('release-dialog').close());
$('open-releases').addEventListener('click',()=>chrome.tabs.create({url:chrome.runtime.getURL('releases.html')}));
$('restore-defaults').addEventListener('click',()=>{
  if(!confirm('Restaurar padrões? Isso apagará os sites adicionados e suas exceções quando você salvar.'))return;
  draft=PORTEIRO.sanitizeSettings(PORTEIRO.DEFAULTS);
  $('daily-limit').value=draft.maxDailyUnlocksPerSite;
  $('wait').value=draft.minWaitSeconds;
  renderAll();notify('Padrões carregados. Clique em Salvar alterações.');
});
$('clear-history').addEventListener('click',async()=>{
  if(!confirm('Apagar histórico e contadores? As cotas de hoje serão preservadas.'))return;
  try {
    const result=await send({type:'CLEAR_HISTORY'});if(!result?.ok)throw Error(result?.error||'Falha');
    history=[];counters={blocked:0,approved:0,rejected:0};renderHistory();updateMetrics();notify('Histórico apagado.');
  }catch(error){notify(error.message,true);}
});
(async()=>{
  try {
    const response=await send({type:'GET_STATUS'});
    if(!response?.ok)throw Error(response?.error||'Extensão não respondeu.');
    draft=PORTEIRO.sanitizeSettings(response.settings);saved=structuredClone(draft);
    counters=response.stats||counters;history=response.history||[];
    $('daily-limit').value=String(draft.maxDailyUnlocksPerSite);
    $('wait').value=String(draft.minWaitSeconds);
    renderAll();renderHistory();
  }catch(error){notify('Erro ao carregar configurações: '+error.message,true);}
})();
