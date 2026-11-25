const $=id=>document.getElementById(id);
const send=message=>chrome.runtime.sendMessage(message);
let waitUntil=0;
let timer=null;
let remaining=0;
function say(text,error=false){$('message').textContent=text;$('message').className='inline-message'+(error?' bad':'');}
function showWait(pending){
  $('mission-form').hidden=true;$('countdown-section').hidden=false;
  waitUntil=pending.waitUntil;
  $('activity').value=pending.activity||$('activity').value;
  $('result').value=pending.result||$('result').value;
  $('minutes').value=pending.minutes||$('minutes').value;
  if(timer)clearInterval(timer);
  const tick=()=>{
    const seconds=Math.max(0,Math.ceil((waitUntil-Date.now())/1000));
    $('countdown').textContent=seconds===0?'✓':String(seconds);
    $('countdown-title').textContent=seconds===0?'Missão pronta para confirmação.':'Pense antes de clicar.';
    $('confirm').disabled=seconds>0||remaining<=0;
    $('confirm').textContent=seconds>0?`Aguarde ${seconds}s`:'Autorizar acesso por '+$('minutes').value+' min';
  };
  tick();timer=setInterval(tick,250);
}
$('mission-form').addEventListener('submit',async event=>{
  event.preventDefault();$('prepare').disabled=true;say('');
  try{
    const response=await send({type:'PREPARE_UNLOCK',activity:$('activity').value,result:$('result').value,minutes:Number($('minutes').value)});
    if(!response?.ok)throw Error(response?.error||'Pedido recusado.');
    showWait({waitUntil:response.waitUntil,activity:$('activity').value,result:$('result').value,minutes:Number($('minutes').value)});
  }catch(err){say(err.message,true);}
  finally{$('prepare').disabled=remaining<=0;}
});
$('confirm').addEventListener('click',async()=>{
  $('confirm').disabled=true;say('Validando a pausa...');
  try{
    const response=await send({type:'CONFIRM_UNLOCK'});
    if(!response?.ok)throw Error(response?.error||'Acesso não autorizado.');
    say('Acesso concedido. Cumpra a missão e volte ao foco.');
  }catch(err){say(err.message,true);$('confirm').disabled=Date.now()<waitUntil||remaining<=0;}
});
$('edit').addEventListener('click',()=>{
  $('countdown-section').hidden=true;$('mission-form').hidden=false;
  if(timer)clearInterval(timer);say('');
});
$('leave').addEventListener('click',async()=>{try{await send({type:'GO_BACK'});}catch{history.back();}});
// 4.4 quick question: work or waste time?
function quickMode(minutes) {
  $('mission-form').hidden=true;$('quick-gate').hidden=false;
  $('lead').textContent='Você liberou este site para trabalhar. Antes de entrar, uma pergunta só.';
  $('fine-print').textContent='Sem IA: o Porteiro não sabe se é verdade. Você sabe.';
  const select=$('quick-minutes');select.replaceChildren();
  for(const value of minutes){
    const option=document.createElement('option');option.value=String(value);option.textContent=value+' minutos';
    if(value===10)option.selected=true;select.append(option);
  }
  const label=()=>{$('quick-open').textContent='É verdade. Abrir por '+select.value+' min';};
  select.addEventListener('change',label);label();
}
async function shutDoor() {
  $('quick-work').disabled=true;$('quick-waste').disabled=true;$('quick-giveup').disabled=true;
  say('Porta fechada. Volta pro que importa.');
  try{
    const response=await send({type:'QUICK_REFUSE'});
    if(!response?.ok)throw Error(response?.error||'Falha ao fechar.');
  }catch(err){say(err.message,true);}
}
$('quick-waste').addEventListener('click',shutDoor);
$('quick-giveup').addEventListener('click',shutDoor);
$('quick-work').addEventListener('click',()=>{$('quick-ask').hidden=true;$('quick-time').hidden=false;say('');$('quick-minutes').focus();});
$('quick-open').addEventListener('click',async()=>{
  $('quick-open').disabled=true;say('Abrindo a porta...');
  try{
    const response=await send({type:'QUICK_UNLOCK',minutes:Number($('quick-minutes').value)});
    if(!response?.ok)throw Error(response?.error||'Acesso não autorizado.');
    say('Porta aberta. Quando o tempo acabar, ela fecha sozinha.');
  }catch(err){say(err.message,true);$('quick-open').disabled=remaining<=0;}
});
(async()=>{
  try{
    const response=await send({type:'GET_BLOCK_INFO'});
    if(!response?.ok)throw Error(response?.error||'A origem não foi encontrada.');
    $('site-name').textContent=response.site.label&&response.site.label!==response.site.domain ? response.site.label : response.site.domain;
    $('site-category').textContent=response.site.domain+' · '+response.site.category;
    remaining=response.remaining;
    $('remaining').textContent=remaining;
    if(response.quickGate)quickMode(response.quickMinutes||[5,10,15]);
    if(response.quickGate&&response.quickCooldownUntil>Date.now()){
      const at=new Date(response.quickCooldownUntil).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
      $('quick-work').disabled=true;
      say(`O seu tempo acabou há pouco. A porta abre de novo às ${at}.`,true);
    }
    if(remaining===0){$('prepare').disabled=true;$('quick-work').disabled=true;say('O limite de liberações deste site foi alcançado hoje.',true);}
    if(response.pending&&!response.quickGate)showWait(response.pending);
  }catch(err){$('prepare').disabled=true;say(err.message,true);}
})();
