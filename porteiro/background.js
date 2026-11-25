importScripts('shared.js');

const BLOCK_PAGE=chrome.runtime.getURL('blocked.html');
// The ?site= query keeps the blocked host readable in the browser history.
const siteOf=url=>{try{return new URL(url).hostname.replace(/^www\./,'');}catch{return '';}};
const blockURL=original=>`${BLOCK_PAGE}?site=${encodeURIComponent(siteOf(original))}#src=${encodeURIComponent(original)}`;
const sessionKey=(type,tabId)=>`${type}_${tabId}`;
const grantRuleId=tabId=>200000+tabId;
const confirming=new Set();

async function getSettings() {
  const {settings}=await chrome.storage.local.get('settings');
  return PORTEIRO.sanitizeSettings(settings||PORTEIRO.DEFAULTS);
}
function originalFromTab(tabUrl) {
  const marker='#src=';
  if(typeof tabUrl!=='string'||!tabUrl.startsWith(BLOCK_PAGE)||!tabUrl.includes(marker))return null;
  try {
    let raw=tabUrl.slice(tabUrl.indexOf(marker)+marker.length);
    if(!/^https?:\/\//i.test(raw)) raw=decodeURIComponent(raw);
    const url=new URL(raw);
    return ['http:','https:'].includes(url.protocol)&&url.href.length<=4000 ? url.href : null;
  } catch {return null;}
}
function sourceInfo(tabUrl,settings) {
  const url=originalFromTab(tabUrl);
  if(!url)return null;
  const match=PORTEIRO.findMatch(url,settings);
  return match?{...match,url}:null;
}
async function syncRules(settings) {
  // Regras mais específicas vencem regras gerais. Um site pode ser liberado
  // dentro de uma categoria bloqueada, mesmo que exista domínio-pai bloqueado.
  const decisions=PORTEIRO.allDecisions(settings);
  const current=await chrome.declarativeNetRequest.getDynamicRules();
  const list=decisions.map(({rule,blocked},index)=>({
    id:index+1,
    priority:100+rule.length*2+(blocked?0:1),
    action:blocked
      ? {type:'redirect',redirect:{regexSubstitution:BLOCK_PAGE+'?site='+encodeURIComponent(rule.split('/')[0])+'#src=\\1'}}
      : {type:'allow'},
    condition:{regexFilter:PORTEIRO.ruleRegex(rule),resourceTypes:['main_frame']}
  }));
  await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds:current.map(r=>r.id),addRules:list});
}
async function cleanupSession() {
  const current=await chrome.declarativeNetRequest.getSessionRules();
  if(current.length)await chrome.declarativeNetRequest.updateSessionRules({removeRuleIds:current.map(r=>r.id)});
  const entries=await chrome.storage.session.get(null);
  const keys=Object.keys(entries).filter(k=>/^(?:grant|pending|seen)_\d+$/.test(k));
  if(keys.length)await chrome.storage.session.remove(keys);
}
async function boot({installed=false}={}) {
  const state=await chrome.storage.local.get(['settings','stats','history','releases']);
  if(!state.settings)await chrome.storage.local.set({settings:structuredClone(PORTEIRO.DEFAULTS)});
  if(!state.stats)await chrome.storage.local.set({stats:{blocked:0,approved:0,rejected:0}});
  if(!state.history)await chrome.storage.local.set({history:[]});
  // 4.3: the releases log is separate from the short history. Seed it once with past pauses.
  if(!Array.isArray(state.releases)){
    const past=(state.history||[]).filter(item=>item?.type==='approved').map(item=>({
      kind:'temporary',at:item.at,domain:item.domain||'',category:'',minutes:item.minutes||0,
      reason:item.activity||'',deliverable:item.result||''}));
    await chrome.storage.local.set({releases:past});
  }
  // Segurança e privacidade: apagar qualquer chave remanescente da antiga versão IA.
  await chrome.storage.local.remove('aiKey');
  await cleanupSession();
  await syncRules(await getSettings());
  if(!await chrome.alarms.get('sweep'))await chrome.alarms.create('sweep',{periodInMinutes:1});
  const tabs=await chrome.tabs.query({});
  for(const tab of tabs)if(Number.isInteger(tab.id)&&tab.url?.startsWith('http'))void forceBlock(tab.id,tab.url);
  if(installed)await chrome.runtime.openOptionsPage();
}
chrome.runtime.onInstalled.addListener(details=>{void boot({installed:details.reason==='install'}).catch(console.error);});
chrome.runtime.onStartup.addListener(()=>{void boot().catch(console.error);});

async function readGrant(tabId) {
  const key=sessionKey('grant',tabId);
  return (await chrome.storage.session.get(key))[key]||null;
}
async function isAllowed(tabId,match) {
  const grant=await readGrant(tabId);
  return Boolean(grant&&grant.expiresAt>Date.now()&&PORTEIRO.ruleMatches(new URL(match.url),grant.rule));
}
async function forceBlock(tabId,url) {
  if(!Number.isInteger(tabId)||tabId<0)return;
  const match=PORTEIRO.findMatch(url,await getSettings());
  if(!match||await isAllowed(tabId,{...match,url}))return;
  try {await chrome.tabs.update(tabId,{url:blockURL(url)});} catch {/* aba fechada */}
}
chrome.webNavigation.onHistoryStateUpdated.addListener(details=>{
  if(details.frameId===0 && /^https?:\/\//i.test(details.url))void forceBlock(details.tabId,details.url);
});

async function statsRecord(type,detail={}) {
  const state=await chrome.storage.local.get(['stats','history']);
  const stats={blocked:0,approved:0,rejected:0,...(state.stats||{})};
  if(Object.hasOwn(stats,type))stats[type]++;
  const history=state.history||[];
  if(type!=='blocked')history.unshift({type,at:Date.now(),...detail});
  await chrome.storage.local.set({stats,history:history.slice(0,150)});
}
const MAX_RELEASES=1000;
async function recordRelease(entry) {
  const {releases=[]}=await chrome.storage.local.get('releases');
  releases.unshift({at:Date.now(),...entry});
  await chrome.storage.local.set({releases:releases.slice(0,MAX_RELEASES)});
}
async function logOneBlock(tabId,source) {
  const key=sessionKey('seen',tabId);
  const previous=(await chrome.storage.session.get(key))[key];
  if(previous?.url===source&&Date.now()-previous.at<60000)return;
  await chrome.storage.session.set({[key]:{url:source,at:Date.now()}});
  await statsRecord('blocked');
}
async function usageFor(domain) {
  const {dailyUsage={}}=await chrome.storage.local.get('dailyUsage');
  return Number(dailyUsage[PORTEIRO.dayKey()+'|'+domain]||0);
}
async function increaseUsage(domain) {
  const today=PORTEIRO.dayKey();
  const {dailyUsage={}}=await chrome.storage.local.get('dailyUsage');
  const pruned=Object.fromEntries(Object.entries(dailyUsage).filter(([key])=>key.startsWith(today+'|')));
  const key=today+'|'+domain;
  pruned[key]=(pruned[key]||0)+1;
  await chrome.storage.local.set({dailyUsage:pruned});
}
async function closeGrant(tabId) {
  const grant=await readGrant(tabId);
  if(grant){
    await chrome.declarativeNetRequest.updateSessionRules({removeRuleIds:[grant.ruleId||grantRuleId(tabId)]});
    await chrome.storage.session.remove(sessionKey('grant',tabId));
  }
  await chrome.alarms.clear('expire_'+tabId);
}
async function expire(tabId) {
  const grant=await readGrant(tabId);
  if(!grant)return;
  if(grant.expiresAt>Date.now()){
    await chrome.alarms.create('expire_'+tabId,{when:grant.expiresAt});return;
  }
  await closeGrant(tabId);
  try {
    const tab=await chrome.tabs.get(tabId);
    if(tab.url?.startsWith('http'))await forceBlock(tabId,tab.url);
  }catch {/* aba fechada */}
}
async function sweep() {
  const all=await chrome.storage.session.get(null);
  for(const [key,value] of Object.entries(all)){
    if(key.startsWith('grant_')&&value?.expiresAt<=Date.now())await expire(Number(key.slice(6)));
  }
}
// Self-update for the unpacked install: when the manifest version on disk differs
// from the running one, reload so a new version applies without visiting brave://extensions.
async function reloadIfUpdated() {
  const response=await fetch(chrome.runtime.getURL('manifest.json'),{cache:'no-store'});
  const {version}=await response.json();
  if(version&&version!==chrome.runtime.getManifest().version)chrome.runtime.reload();
}
chrome.alarms.onAlarm.addListener(alarm=>{
  if(alarm.name==='sweep'){void sweep().catch(console.warn);void reloadIfUpdated().catch(()=>{});}
  if(alarm.name.startsWith('expire_'))void expire(Number(alarm.name.slice(7))).catch(console.warn);
});
chrome.tabs.onRemoved.addListener(tabId=>{
  void closeGrant(tabId).catch(console.warn);
  void chrome.storage.session.remove([sessionKey('pending',tabId),sessionKey('seen',tabId)]);
});

async function prepareUnlock(message,sender) {
  const tabId=sender.tab?.id;
  if(!Number.isInteger(tabId))return {ok:false,error:'Abra este pedido pela tela de bloqueio.'};
  const settings=await getSettings();
  const tab=await chrome.tabs.get(tabId);
  const info=sourceInfo(tab.url,settings);
  if(!info)return {ok:false,error:'A origem do bloqueio mudou. Reabra o site.'};
  if(await usageFor(info.domain)>=settings.maxDailyUnlocksPerSite)return {ok:false,error:'Você já utilizou todas as liberações deste site hoje.'};
  const activity=String(message.activity||'').trim(),result=String(message.result||'').trim();
  const minutes=Number(message.minutes);
  const validation=PORTEIRO.evaluateReason(activity,result);
  if(!validation.ok){await statsRecord('rejected',{domain:info.domain,reason:validation.message});return {ok:false,error:validation.message};}
  if(![5,10,15].includes(minutes))return {ok:false,error:'Escolha um prazo válido: 5, 10 ou 15 minutos.'};
  const preparedAt=Date.now();
  const waitUntil=preparedAt+settings.minWaitSeconds*1000;
  await chrome.storage.session.set({[sessionKey('pending',tabId)]:{url:info.url,domain:info.domain,rule:info.rule,activity,result,minutes,waitUntil}});
  return {ok:true,waitUntil,minutes};
}
async function confirmUnlock(sender) {
  const tabId=sender.tab?.id;
  if(!Number.isInteger(tabId))return {ok:false,error:'Aba inválida.'};
  const settings=await getSettings();
  const tab=await chrome.tabs.get(tabId);
  const info=sourceInfo(tab.url,settings);
  if(!info)return {ok:false,error:'Esta aba não está bloqueada. Abra o site novamente.'};
  const key=sessionKey('pending',tabId);
  const pending=(await chrome.storage.session.get(key))[key];
  if(!pending||pending.url!==info.url||pending.rule!==info.rule)return {ok:false,error:'Pedido expirado. Preencha novamente.'};
  if(Date.now()<pending.waitUntil)return {ok:false,error:'O tempo de reflexão ainda não terminou.'};
  if(confirming.has(info.domain))return {ok:false,error:'Outra liberação deste domínio está sendo processada.'};
  confirming.add(info.domain);
  try {
    if(await usageFor(info.domain)>=settings.maxDailyUnlocksPerSite)return {ok:false,error:'Limite diário deste site atingido.'};
    const latest=await chrome.tabs.get(tabId);
    if(originalFromTab(latest.url)!==pending.url)return {ok:false,error:'A aba mudou. Reabra o site.'};
    const expiresAt=await openDoor(tabId,info,pending.minutes,pending.activity,pending.result);
    await chrome.storage.session.remove(key);
    return {ok:true,expiresAt};
  }finally{confirming.delete(info.domain);}
}
// Opens the door for one tab, for a number of minutes, and logs it. The alarm closes it again.
async function openDoor(tabId,info,minutes,activity,result) {
  await closeGrant(tabId);
  const ruleId=grantRuleId(tabId);
  await chrome.declarativeNetRequest.updateSessionRules({removeRuleIds:[ruleId],addRules:[{
    id:ruleId,priority:10000,
    action:{type:'allow'},
    condition:{regexFilter:PORTEIRO.ruleRegex(info.rule),resourceTypes:['main_frame'],tabIds:[tabId]}
  }]});
  const expiresAt=Date.now()+minutes*60000;
  await chrome.storage.session.set({[sessionKey('grant',tabId)]:{ruleId,rule:info.rule,domain:info.domain,expiresAt}});
  await chrome.alarms.create('expire_'+tabId,{when:expiresAt});
  try {await chrome.tabs.update(tabId,{url:info.url});}
  catch(error){await closeGrant(tabId);throw error;}
  await increaseUsage(info.domain);
  await statsRecord('approved',{domain:info.domain,activity,result,minutes});
  await recordRelease({kind:'temporary',domain:info.domain,label:info.label||info.domain,category:info.category||'',
    minutes,reason:activity,deliverable:result});
  return expiresAt;
}
// 4.4 quick question: "work or waste time?". Waste time keeps the door shut; work asks for minutes.
async function quickInfo(sender) {
  const tabId=sender.tab?.id;
  if(!Number.isInteger(tabId))return {error:'Abra este pedido pela tela de bloqueio.'};
  const settings=await getSettings();
  const tab=await chrome.tabs.get(tabId);
  const info=sourceInfo(tab.url,settings);
  if(!info)return {error:'A origem do bloqueio mudou. Reabra o site.'};
  if(!info.quickGate)return {error:'Este site usa a missão completa, não a pergunta rápida.'};
  return {tabId,settings,info};
}
// When the quick-question time is over, the door stays shut for a while: no asking again right away.
async function quickCooldownUntil(domain) {
  const {quickCooldowns={}}=await chrome.storage.local.get('quickCooldowns');
  return Number(quickCooldowns[domain]||0);
}
const clock=time=>new Date(time).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
async function quickUnlock(message,sender) {
  const {error,tabId,settings,info}=await quickInfo(sender);
  if(error)return {ok:false,error};
  const minutes=Number(message.minutes);
  if(!PORTEIRO.QUICK_MINUTES.includes(minutes))return {ok:false,error:'Escolha quantos minutos você precisa.'};
  const until=await quickCooldownUntil(info.domain);
  if(until>Date.now())return {ok:false,error:`O seu tempo acabou há pouco. A porta abre de novo às ${clock(until)}.`};
  if(confirming.has(info.domain))return {ok:false,error:'Outra liberação deste domínio está sendo processada.'};
  confirming.add(info.domain);
  try {
    if(await usageFor(info.domain)>=settings.maxDailyUnlocksPerSite)return {ok:false,error:'Você já utilizou todas as liberações deste site hoje.'};
    const expiresAt=await openDoor(tabId,info,minutes,'Pergunta rápida: disse que ia trabalhar','');
    const {quickCooldowns={}}=await chrome.storage.local.get('quickCooldowns');
    for(const [domain,time] of Object.entries(quickCooldowns))if(time<Date.now())delete quickCooldowns[domain];
    quickCooldowns[info.domain]=expiresAt+PORTEIRO.QUICK_COOLDOWN_MINUTES*60000;
    await chrome.storage.local.set({quickCooldowns});
    return {ok:true,expiresAt};
  }finally{confirming.delete(info.domain);}
}
async function quickRefuse(sender) {
  const {error,tabId,info}=await quickInfo(sender);
  if(error)return {ok:false,error};
  await statsRecord('rejected',{domain:info.domain,reason:'Disse que ia perder tempo. Porta fechada.'});
  await chrome.storage.session.remove(sessionKey('pending',tabId));
  await chrome.tabs.update(tabId,{url:'chrome://newtab/'});
  return {ok:true};
}
async function revokeAllGrants() {
  const sessionRules=await chrome.declarativeNetRequest.getSessionRules();
  if(sessionRules.length)await chrome.declarativeNetRequest.updateSessionRules({removeRuleIds:sessionRules.map(r=>r.id)});
  const all=await chrome.storage.session.get(null);
  const keys=Object.keys(all).filter(k=>k.startsWith('grant_')||k.startsWith('pending_'));
  if(keys.length)await chrome.storage.session.remove(keys);
  const alarms=await chrome.alarms.getAll();
  for(const alarm of alarms)if(alarm.name.startsWith('expire_'))await chrome.alarms.clear(alarm.name);
}
async function saveSettings(newSettings,reason) {
  const validated=PORTEIRO.sanitizeSettings(newSettings);
  // A permanent release needs a written reason, checked here too (not only in the page).
  const released=PORTEIRO.releasedSites(await getSettings(),validated);
  const why=String(reason||'').trim();
  if(released.length){
    const validation=PORTEIRO.evaluateRelease(why);
    if(!validation.ok)return {ok:false,error:validation.message,needsReason:true};
  }
  await syncRules(validated);
  await chrome.storage.local.set({settings:validated});
  await revokeAllGrants();
  const tabs=await chrome.tabs.query({});
  for(const tab of tabs){
    if(!Number.isInteger(tab.id))continue;
    if(tab.url?.startsWith('http'))void forceBlock(tab.id,tab.url);
    else {
      const original=originalFromTab(tab.url);
      if(original&&!PORTEIRO.findMatch(original,validated)){
        try{await chrome.tabs.update(tab.id,{url:original});}catch {/* aba fechada */}
      }
    }
  }
  if(released.length){
    await recordRelease({kind:'permanent',summary:PORTEIRO.releaseSummary(released),count:released.length,
      sites:released.slice(0,80).map(site=>({rule:site.rule,label:site.label,category:site.category})),
      categories:[...new Set(released.map(site=>site.category))],reason:why});
  }
  return {ok:true,settings:validated,released:released.length};
}
async function handle(message,sender) {
  if(!message||typeof message.type!=='string')return {ok:false,error:'Comando inválido.'};
  if(message.type==='GET_STATUS'){
    const {stats={},history=[]}=await chrome.storage.local.get(['stats','history']);
    const settings=await getSettings();
    return {ok:true,settings,stats,history,activeCount:PORTEIRO.allActiveRules(settings).length};
  }
  if(message.type==='GET_BLOCK_INFO'){
    const tabId=sender.tab?.id;
    if(!Number.isInteger(tabId))return {ok:false,error:'Origem desconhecida.'};
    const settings=await getSettings();
    const info=sourceInfo(sender.tab?.url,settings);
    if(!info)return {ok:false,error:'Bloqueio não encontrado. Abra o site outra vez.'};
    await logOneBlock(tabId,info.url);
    const pending=(await chrome.storage.session.get(sessionKey('pending',tabId)))[sessionKey('pending',tabId)];
    return {ok:true,site:{url:info.url,domain:info.domain,category:info.category,label:info.label},
      quickGate:Boolean(info.quickGate),quickMinutes:PORTEIRO.QUICK_MINUTES,
      quickCooldownUntil:info.quickGate?await quickCooldownUntil(info.domain):0,
      remaining:Math.max(0,settings.maxDailyUnlocksPerSite-await usageFor(info.domain)),
      minWaitSeconds:settings.minWaitSeconds,
      pending:pending?.url===info.url ? {activity:pending.activity,result:pending.result,minutes:pending.minutes,waitUntil:pending.waitUntil} : null};
  }
  if(message.type==='PREPARE_UNLOCK')return prepareUnlock(message,sender);
  if(message.type==='CONFIRM_UNLOCK')return confirmUnlock(sender);
  if(message.type==='QUICK_UNLOCK')return quickUnlock(message,sender);
  if(message.type==='QUICK_REFUSE')return quickRefuse(sender);
  if(message.type==='GO_BACK'){
    const tabId=sender.tab?.id;
    if(!Number.isInteger(tabId))return {ok:false,error:'Aba inválida.'};
    await chrome.storage.session.remove(sessionKey('pending',tabId));
    await chrome.tabs.update(tabId,{url:'chrome://newtab/'});
    return {ok:true};
  }
  if(message.type==='SAVE_SETTINGS')return saveSettings(message.settings,message.reason);
  if(message.type==='GET_RELEASES'){
    const {releases=[]}=await chrome.storage.local.get('releases');
    return {ok:true,releases};
  }
  if(message.type==='CLEAR_HISTORY'){
    await chrome.storage.local.set({history:[],stats:{blocked:0,approved:0,rejected:0}});
    return {ok:true};
  }
  return {ok:false,error:'Comando não reconhecido.'};
}
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  handle(message,sender).then(respond).catch(error=>{
    console.warn('Porteiro:',error);
    respond({ok:false,error:String(error?.message||'Falha interna.').slice(0,260)});
  });
  return true;
});
