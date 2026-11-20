const $=id=>document.getElementById(id);
$('settings').addEventListener('click',()=>chrome.runtime.openOptionsPage());
$('releases').addEventListener('click',()=>chrome.tabs.create({url:chrome.runtime.getURL('releases.html')}));
chrome.runtime.sendMessage({type:'GET_STATUS'}).then(res=>{
  if(!res?.ok)return;
  $('active').textContent=res.activeCount||0;
  $('blocked').textContent=res.stats?.blocked||0;
  $('approved').textContent=res.stats?.approved||0;
}).catch(console.warn);
