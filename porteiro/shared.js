/* PORTEIRO V4 — catálogo local, sites por categoria e regras determinísticas. Sem IA. */
const PORTEIRO = (() => {
  const CATEGORIES = {
    sociais: {label:'Redes sociais', icon:'◉', description:'Feeds, stories, comentários e rolagem infinita', sites:[
      ['Instagram','instagram.com'],['Facebook','facebook.com'],['X / Twitter','x.com'],['Twitter antigo','twitter.com'],
      ['TikTok','tiktok.com'],['Reddit','reddit.com'],['Threads','threads.net'],['Pinterest','pinterest.com'],
      ['Snapchat','snapchat.com'],['Bluesky','bsky.app'],['Tumblr','tumblr.com'],['Kwai','kwai.com'],
      ['LinkedIn','linkedin.com'],['Mastodon.social','mastodon.social'],['VK','vk.com'],['Weibo','weibo.com'],
      ['Tinder','tinder.com'],['Bumble','bumble.com'],['Badoo','badoo.com'],['Lemon8','lemon8-app.com'],
      ['BeReal','bereal.com'],['Nextdoor','nextdoor.com'],['Grindr Web','web.grindr.com']
    ]},
    noticias: {label:'Notícias e portais', icon:'▤', description:'Jornais, portais brasileiros e imprensa internacional', sites:[
      ['UOL (portal)','uol.com.br'],['Globo.com (portal)','globo.com'],['G1','g1.globo.com'],
      ['Folha de S.Paulo','folha.uol.com.br'],['Estadão','estadao.com.br'],['O Globo','oglobo.globo.com'],
      ['CNN Brasil','cnnbrasil.com.br'],['CNN Internacional','cnn.com'],['Metrópoles','metropoles.com'],
      ['Poder360','poder360.com.br'],['Terra','terra.com.br'],['R7','r7.com'],['IG','ig.com.br'],
      ['MSN','msn.com'],['Yahoo Notícias','news.yahoo.com'],['Google Notícias','news.google.com'],
      ['Google Discover','google.com/discover'],['Bing Notícias','bing.com/news'],['Gazeta do Povo','gazetadopovo.com.br'],
      ['CartaCapital','cartacapital.com.br'],['Brasil 247','brasil247.com'],['Revista Fórum','revistaforum.com.br'],
      ['Jovem Pan','jovempan.com.br'],['Veja','veja.abril.com.br'],['IstoÉ','istoe.com.br'],
      ['Época Negócios','epocanegocios.globo.com'],['Exame','exame.com'],['Valor Econômico','valor.globo.com'],
      ['InfoMoney','infomoney.com.br'],['InvestNews','investnews.com.br'],['Seu Dinheiro','seudinheiro.com'],
      ['Money Times','moneytimes.com.br'],['Brazil Journal','braziljournal.com'],['NeoFeed','neofeed.com.br'],
      ['O Antagonista','oantagonista.com.br'],['Crusoé','crusoe.com.br'],['Congresso em Foco','congressoemfoco.uol.com.br'],
      ['Agência Brasil','agenciabrasil.ebc.com.br'],['Nexo Jornal','nexojornal.com.br'],['The Intercept Brasil','intercept.com.br'],
      ['Aos Fatos','aosfatos.org'],['Lupa','lupa.uol.com.br'],['Jornal do Brasil','jb.com.br'],
      ['Correio Braziliense','correiobraziliense.com.br'],['Estado de Minas','em.com.br'],
      ['O Tempo','otempo.com.br'],['Hoje em Dia','hojeemdia.com.br'],['Jornal O Dia','odia.ig.com.br'],
      ['Extra','extra.globo.com'],['Diário do Rio','diariodorio.com'],['A Tarde','atarde.com.br'],
      ['Correio 24 Horas','correio24horas.com.br'],['Tribuna da Bahia','tribunadabahia.com.br'],
      ['Diário de Pernambuco','diariodepernambuco.com.br'],['JC Online','jc.ne10.uol.com.br'],
      ['O Povo','opovo.com.br'],['Diário do Nordeste','diariodonordeste.verdesmares.com.br'],
      ['Zero Hora / GZH','gauchazh.clicrbs.com.br'],['Correio do Povo','correiodopovo.com.br'],
      ['Diário Gaúcho','diariogaucho.clicrbs.com.br'],['NSC Total','nsctotal.com.br'],
      ['Banda B','bandab.com.br'],
      ['Bem Paraná','bemparana.com.br'],['Campo Grande News','campograndenews.com.br'],
      ['Midiamax','midiamax.com.br'],['Olhar Direto','olhardireto.com.br'],
      ['Gazeta Digital','gazetadigital.com.br'],['O Liberal','oliberal.com'],['Diário do Pará','diariodopara.com.br'],
      ['A Crítica','acritica.com'],['Diário do Centro do Mundo','diariodocentrodomundo.com.br'],
      ['Band Jornalismo','band.uol.com.br/noticias'],['SBT News','sbtnews.sbt.com.br'],
      ['Record News','record.r7.com/record-news'],['Portal 6','portal6.com.br'],
      ['BBC Brasil','bbc.com/portuguese'],['BBC News','bbc.com/news'],['The Guardian','theguardian.com'],
      ['The New York Times','nytimes.com'],['Washington Post','washingtonpost.com'],
      ['Wall Street Journal','wsj.com'],['Reuters','reuters.com'],['Associated Press','apnews.com'],
      ['Bloomberg','bloomberg.com'],['Financial Times','ft.com'],['The Economist','economist.com'],
      ['Al Jazeera','aljazeera.com'],['Deutsche Welle','dw.com'],['France 24','france24.com'],
      ['Euronews','euronews.com'],['Politico','politico.com'],['Axios','axios.com'],
      ['The Hill','thehill.com'],['ABC News','abcnews.go.com'],['NBC News','nbcnews.com'],
      ['CBS News','cbsnews.com'],['Fox News','foxnews.com'],['Newsweek','newsweek.com'],
      ['Time','time.com'],['The Atlantic','theatlantic.com'],['Vox','vox.com'],
      ['HuffPost','huffpost.com'],['Business Insider','businessinsider.com'],
      ['MarketWatch','marketwatch.com'],['CNBC','cnbc.com'],['Barrons','barrons.com'],
      ['USA Today','usatoday.com'],['Los Angeles Times','latimes.com'],['New York Post','nypost.com'],
      ['Le Monde','lemonde.fr'],['Le Figaro','lefigaro.fr'],['El País','elpais.com'],
      ['El Mundo','elmundo.es'],['La Nación','lanacion.com.ar'],['Clarín','clarin.com'],
      ['Infobae','infobae.com'],['El Universal','eluniversal.com.mx'],['RT','rt.com'],['Sputnik','sputniknews.com']
    ]},
    videos: {label:'Vídeos e streaming', icon:'▷', description:'Vídeos, transmissões e serviços de séries', sites:[
      ['YouTube','youtube.com'],['Links do YouTube','youtu.be'],['Twitch','twitch.tv'],['Kick','kick.com'],
      ['Netflix','netflix.com'],['Prime Video','primevideo.com'],['Disney+','disneyplus.com'],
      ['Max','max.com'],['Globoplay','globoplay.globo.com'],['Crunchyroll','crunchyroll.com'],
      ['Vimeo','vimeo.com'],['Dailymotion','dailymotion.com'],['TikTok Video','vm.tiktok.com'],
      ['Pluto TV','pluto.tv'],['Plex','plex.tv'],['Rumble','rumble.com'],
      ['Odysee','odysee.com'],['Tubi','tubitv.com'],['Apple TV+','tv.apple.com'],
      ['Paramount+','paramountplus.com'],['MUBI','mubi.com'],['HBO','hbo.com'],['Bilibili','bilibili.com']
    ]},
    entretenimento: {label:'Memes e entretenimento', icon:'✧', description:'Humor, celebridades, curiosidades e fóruns', sites:[
      ['9GAG','9gag.com'],['BuzzFeed','buzzfeed.com'],['Imgur','imgur.com'],['iFunny','ifunny.co'],
      ['TV Tropes','tvtropes.org'],['4chan','4chan.org'],['Quora','quora.com'],
      ['Know Your Meme','knowyourmeme.com'],['Bored Panda','boredpanda.com'],['Fandom','fandom.com'],
      ['AdoroCinema','adorocinema.com'],['IMDb','imdb.com'],['Rotten Tomatoes','rottentomatoes.com'],
      ['Letterboxd','letterboxd.com'],['TMZ','tmz.com'],['E! Online','eonline.com'],
      ['Fofocalizando','sbt.com.br/fofocalizando'],['Hugo Gloss','hugogloss.uol.com.br'],
      ['CHOQUEI','choquei.com.br'],['Omelete','omelete.com.br'],['IGN','ign.com'],
      ['Kotaku','kotaku.com'],['The Verge','theverge.com']
    ]},
    jogos: {label:'Jogos e comunidades', icon:'♜', description:'Games de navegador, lojas e comunidades gamer', sites:[
      ['Roblox','roblox.com'],['Chess.com','chess.com'],['Lichess','lichess.org'],['Poki','poki.com'],
      ['CrazyGames','crazygames.com'],['Friv','friv.com'],['Steam Community','steamcommunity.com'],
      ['Steam Store','store.steampowered.com'],['Epic Games','store.epicgames.com'],
      ['Miniclip','miniclip.com'],['Kongregate','kongregate.com'],['Armor Games','armorgames.com'],
      ['Tibia','tibia.com'],['Tibia Wiki','tibia.fandom.com'],['Tibia Bazaar','tibiabazaar.com'],
      ['OP.GG','op.gg'],['League of Legends','leagueoflegends.com'],['GameFAQs','gamefaqs.gamespot.com'],
      ['Pokémon Showdown','play.pokemonshowdown.com'],['Sporcle','sporcle.com']
    ]},
    compras: {label:'Compras e vitrines', icon:'◇', description:'Ofertas, anúncios e compras por impulso', sites:[
      ['Mercado Livre','mercadolivre.com.br'],['Shopee','shopee.com.br'],['Amazon Brasil','amazon.com.br'],
      ['Amazon global','amazon.com'],['AliExpress','aliexpress.com'],['Shein','shein.com'],
      ['OLX','olx.com.br'],['Temu','temu.com'],['Magalu','magazineluiza.com.br'],
      ['Americanas','americanas.com.br'],['Casas Bahia','casasbahia.com.br'],['KaBuM!','kabum.com.br'],
      ['Enjoei','enjoei.com.br'],['Etsy','etsy.com'],['eBay','ebay.com'],
      ['SHEIN BR','br.shein.com'],['Wish','wish.com'],['Netshoes','netshoes.com.br'],
      ['Dafiti','dafiti.com.br'],['AliExpress BR','pt.aliexpress.com']
    ]},
    esportes: {label:'Esportes e resultados', icon:'⚽', description:'Placares, clubes e notícias esportivas', sites:[
      ['ge','ge.globo.com'],['ESPN','espn.com.br'],['Lance!','lance.com.br'],['UOL Esporte','uol.com.br/esporte'],
      ['Gazeta Esportiva','gazetaesportiva.com'],['Terra Esportes','terra.com.br/esportes'],
      ['SofaScore','sofascore.com'],['Flashscore','flashscore.com.br'],['365Scores','365scores.com'],
      ['OneFootball','onefootball.com'],['Goal','goal.com'],['Trivela','trivela.com.br'],
      ['Meu Timão','meutimao.com.br'],['Coluna do Fla','colunadofla.com'],
      ['Transfermarkt','transfermarkt.com.br'],['NBA','nba.com'],['F1','formula1.com']
    ]},
    apostas: {label:'Apostas e cassino', icon:'♠', description:'Sites de apostas, palpites e cassino online', sites:[
      ['Bet365','bet365.com'],['Betano','betano.com'],['Sportingbet','sportingbet.com'],
      ['Betfair','betfair.com'],['Betway','betway.com'],['PokerStars','pokerstars.com'],
      ['Stake','stake.com'],['Betsul','betsul.com'],['Betnacional','betnacional.com'],
      ['KTO','kto.com'],['Novibet','novibet.com'],['Superbet','superbet.com']
    ]},
    personalizados: {label:'Meus sites', icon:'＋', description:'Sites personalizados fora das categorias prontas', sites:[]}
  };
  const DEFAULTS = {
    categories:{sociais:true,noticias:true,videos:true,entretenimento:true,jogos:false,compras:false,esportes:false,apostas:false,personalizados:false},
    siteOverrides:{}, customSites:[], maxDailyUnlocksPerSite:3, minWaitSeconds:12,
    // 4.4: sites that open with the quick question ("work or waste time?") instead of the mission form.
    // A quick-question site is always behind the door, even if its switch is off.
    quickGateSites:['reddit.com']
  };
  const QUICK_MINUTES=[5,10,15,20,30,45,60];
  // After a quick-question release ends, the site stays shut for this long before you can ask again.
  const QUICK_COOLDOWN_MINUTES=15;
  const builtinSites=Object.entries(CATEGORIES).flatMap(([categoryKey,cat])=>cat.sites.map(([label,rule])=>({label,rule,categoryKey,category:cat.label,custom:false})));
  const builtins=new Set(builtinSites.map(s=>s.rule));
  function cleanDomain(raw) {
    let value=String(raw||'').trim().toLowerCase();
    if(!value || value.length>350) return null;
    try {
      if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value=new URL(value).hostname;
      else value=value.replace(/^\*\./,'').split('/')[0];
    } catch {return null;}
    value=value.replace(/^www\./,'').replace(/\.$/,'');
    if (!value||value.length>253||!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(value))return null;
    if (value.split('.').some(x=>x.startsWith('-')||x.endsWith('-')))return null;
    return value;
  }
  function boundedInt(raw,fallback,min,max) {
    const num=Number(raw);
    return Number.isFinite(num)&&String(raw).trim()!==''?Math.max(min,Math.min(max,Math.floor(num))):fallback;
  }
  function sanitizeSettings(raw={}) {
    if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};
    const categories={};
    for(const key of Object.keys(CATEGORIES))categories[key]=raw.categories?.[key]===undefined?DEFAULTS.categories[key]:raw.categories[key]===true;
    const customSites=[];const used=new Set(builtins);
    const input=[...(Array.isArray(raw.customSites)?raw.customSites:[])];
    // Migração automática da V3: domínios personalizados seguem bloqueados.
    for(const domain of (Array.isArray(raw.customDomains)?raw.customDomains:[]))input.push({rule:domain,label:domain,categoryKey:'personalizados',migrated:true});
    const migrated=[];
    for(const site of input){
      if(!site || typeof site!=='object')continue;
      const rule=cleanDomain(site.rule),categoryKey=String(site.categoryKey||'personalizados');
      if(!rule||!Object.hasOwn(CATEGORIES,categoryKey)||used.has(rule))continue;
      used.add(rule);
      const label=String(site.label||rule).trim().slice(0,70)||rule;
      customSites.push({label,rule,categoryKey});
      if(site.migrated)migrated.push(rule);
      if(customSites.length>=500)break;
    }
    const siteOverrides={};
    if(raw.siteOverrides&&typeof raw.siteOverrides==='object'&&!Array.isArray(raw.siteOverrides)){
      for(const [rule,flag] of Object.entries(raw.siteOverrides))if(used.has(rule)&&typeof flag==='boolean')siteOverrides[rule]=flag;
    }
    for(const rule of migrated)if(!Object.hasOwn(siteOverrides,rule))siteOverrides[rule]=true;
    const quickGateSites=[];
    for(const entry of (Array.isArray(raw.quickGateSites)?raw.quickGateSites:DEFAULTS.quickGateSites)){
      const rule=cleanDomain(entry);
      if(rule&&used.has(rule)&&!quickGateSites.includes(rule))quickGateSites.push(rule);
      if(quickGateSites.length>=50)break;
    }
    return {categories,siteOverrides,customSites,quickGateSites,
      maxDailyUnlocksPerSite:boundedInt(raw.maxDailyUnlocksPerSite,DEFAULTS.maxDailyUnlocksPerSite,1,10),
      minWaitSeconds:boundedInt(raw.minWaitSeconds,DEFAULTS.minWaitSeconds,0,60)};
  }
  function siteCatalogueFor(settings) {
    const cfg=sanitizeSettings(settings);
    return [...builtinSites,...cfg.customSites.map(site=>({...site,custom:true,category:CATEGORIES[site.categoryKey].label}))];
  }
  function siteIsBlockedFast(site,cfg) {
    if(cfg.quickGateSites.includes(site.rule))return true;
    return Object.hasOwn(cfg.siteOverrides,site.rule)?cfg.siteOverrides[site.rule]:cfg.categories[site.categoryKey]===true;
  }
  function siteIsBlocked(site,settings) {return siteIsBlockedFast(site,sanitizeSettings(settings));}
  function allActiveRules(settings) {
    const cfg=sanitizeSettings(settings);
    return siteCatalogueFor(cfg).filter(site=>siteIsBlockedFast(site,cfg));
  }
  function allDecisions(settings) {
    const cfg=sanitizeSettings(settings);
    return siteCatalogueFor(cfg).map(site=>({...site,blocked:siteIsBlockedFast(site,cfg),quickGate:cfg.quickGateSites.includes(site.rule)}));
  }
  function ruleMatches(url,rule) {
    const slash=rule.indexOf('/');const domain=slash<0?rule:rule.slice(0,slash);
    const path=slash<0?'':rule.slice(slash);
    const hostname=url.hostname.toLowerCase().replace(/^www\./,'');
    const pathname=url.pathname.toLowerCase();
    return (hostname===domain||hostname.endsWith('.'+domain))&&(!path||pathname===path||pathname.startsWith(path+'/'));
  }
  function findMatch(rawUrl,settings) {
    let url;try{url=new URL(rawUrl);}catch{return null;}
    if(!['http:','https:'].includes(url.protocol))return null;
    // A regra mais específica sempre vence. Permite liberar G1 apesar de bloquear Globo.com.
    const matching=allDecisions(settings).filter(site=>ruleMatches(url,site.rule));
    matching.sort((a,b)=>b.rule.length-a.rule.length || Number(a.blocked)-Number(b.blocked));
    const match=matching[0];
    return match?.blocked?{...match,domain:match.rule.split('/')[0]}:null;
  }
  function ruleRegex(rule) {
    const slash=rule.indexOf('/'),domain=slash<0?rule:rule.slice(0,slash),path=slash<0?'':rule.slice(slash);
    const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const host='(?:[a-z0-9-]+\\.)*'+esc(domain);
    const tail=path?esc(path)+'(?:[/?#].*|$)':'(?:[/?#].*)?';
    return '^(https?://'+host+'(?::[0-9]+)?'+tail+')$';
  }
  const normText=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const EXCUSES=['so dar uma olhada','so olhar rapidinho','passar o tempo','sem motivo','porque sim','quero procrastinar','so ver o que tem'];
  function evaluateReason(activity,result) {
    const a=String(activity||'').trim(),r=String(result||'').trim();
    if(a.length<24||a.split(/\s+/).length<5)return {ok:false,message:'Descreva a tarefa: ao menos 24 caracteres e 5 palavras.'};
    if(r.length<16||r.split(/\s+/).length<3)return {ok:false,message:'Descreva a entrega: ao menos 16 caracteres e 3 palavras.'};
    if(a.length>600||r.length>600)return {ok:false,message:'Máximo de 600 caracteres por campo.'};
    if(EXCUSES.some(s=>normText(a+' '+r).includes(s)))return {ok:false,message:'Justificativa genérica. Declare uma tarefa e uma entrega específicas.'};
    if(normText(a)===normText(r))return {ok:false,message:'Tarefa e entrega não podem ser iguais.'};
    return {ok:true,message:'Pedido registrado. Confirme após a espera.'};
  }
  // A permanent release (made in the settings page) needs one written reason.
  function evaluateRelease(reason) {
    const r=String(reason||'').trim();
    if(r.length<24||r.split(/\s+/).length<5)return {ok:false,message:'Explique por que vai liberar: ao menos 24 caracteres e 5 palavras.'};
    if(r.length>600)return {ok:false,message:'Máximo de 600 caracteres.'};
    if(EXCUSES.some(s=>normText(r).includes(s)))return {ok:false,message:'Justificativa genérica. Diga para que você precisa do site.'};
    return {ok:true,message:'Motivo registrado.'};
  }
  function effectiveBlocked(decisions,rule) {
    let url;try{url=new URL('https://'+rule);}catch{return false;}
    const matching=decisions.filter(site=>ruleMatches(url,site.rule));
    matching.sort((a,b)=>b.rule.length-a.rule.length || Number(a.blocked)-Number(b.blocked));
    return Boolean(matching[0]?.blocked);
  }
  // Sites that were effectively blocked under `before` and are open under `after`:
  // a category or site switched off, a site removed, or a more specific exception added.
  function releasedSites(before,after) {
    const b=allDecisions(before),a=allDecisions(after);
    const known=new Map();
    for(const site of [...a,...b])if(!known.has(site.rule))known.set(site.rule,site);
    const out=[];
    for(const site of known.values()){
      if(effectiveBlocked(b,site.rule)&&!effectiveBlocked(a,site.rule))
        out.push({rule:site.rule,label:site.label,categoryKey:site.categoryKey,category:CATEGORIES[site.categoryKey].label});
    }
    return out;
  }
  function releaseSummary(sites) {
    if(!sites.length)return '';
    if(sites.length<=3)return sites.map(site=>site.label||site.rule).join(', ');
    const categories=[...new Set(sites.map(site=>site.category))];
    return `${sites.length} sites (${categories.slice(0,3).join(', ')}${categories.length>3?'…':''})`;
  }
  function dayKey(time=Date.now()) {
    const d=new Date(time);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  return {CATEGORIES,DEFAULTS,QUICK_MINUTES,QUICK_COOLDOWN_MINUTES,siteCatalogue:builtinSites,siteCatalogueFor,cleanDomain,sanitizeSettings,
    siteIsBlocked,allActiveRules,allDecisions,ruleMatches,ruleRegex,findMatch,evaluateReason,evaluateRelease,releasedSites,releaseSummary,dayKey};
})();
if(typeof module!=='undefined')module.exports=PORTEIRO;
