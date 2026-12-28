'use strict';
const $=id=>document.getElementById(id);
const spells=[
 {name:'Искра',icon:'fire',element:'ОГОНЬ',kind:'АТАКУЮЩАЯ МАГИЯ',color:'#ff793d',range:'12 м',cool:'1,2 с',ms:1200,desc:'Выпускает сгусток раскалённого пепла. При попадании он разрывается небольшим всполохом.',wiki:'Базовое быстрое заклинание. Хорошо подходит для одиночных противников и удержания дистанции.'},
 {name:'Раскол',icon:'bolt',element:'МОЛНИЯ',kind:'АТАКУЮЩАЯ МАГИЯ',color:'#ffdb68',range:'18 м',cool:'2,0 с',ms:2000,desc:'Пробивает воздух узким разрядом. Цель на линии удара получает мгновенный импульс.',wiki:'Обращайте внимание на направление прицела. Раскол имеет большую дальность и более долгую перезарядку.'},
 {name:'Иней',icon:'ice',element:'ЛЁД',kind:'КОНТРОЛЬ',color:'#70d6ff',range:'9 м',cool:'3,0 с',ms:3000,desc:'Замораживает область перед магом. Частицы инея замедляют движение духа.',wiki:'Контролирующая магия помогает отступить, когда враги подходят слишком близко.'},
 {name:'Воронка',icon:'void',element:'ПУСТОТА',kind:'АТАКУЮЩАЯ МАГИЯ',color:'#e176ff',range:'10 м',cool:'3,5 с',ms:3500,desc:'Искажает пространство, стягивая чёрные частицы в центр. Воронка исчезает после всплеска.',wiki:'Удерживайте врагов в одной области перед применением. В прототипе это визуальная демонстрация.'},
 {name:'Знак защиты',icon:'ward',element:'ОБЕРЕГ',kind:'ЗАЩИТНАЯ МАГИЯ',color:'#66f3b1',range:'Вокруг себя',cool:'4,0 с',ms:4000,desc:'Чертит под ногами защитную печать, на короткое время закрывающую путь тени.',wiki:'Используйте оберег перед опасной волной. В демо показатели и механики условны.'}
];
const wiki={
 spells:spells.map((s,i)=>({name:s.name,icon:s.icon,color:s.color,category:s.kind,text:s.desc+' '+s.wiki,extra:'Дальность: '+s.range+' · Перезарядка: '+s.cool,spell:i})),
 world:[
 {name:'Двор забвения',icon:'void',color:'#b8c2a0',category:'ЛОКАЦИЯ',text:'Заброшенный двор, в котором волны теней сближаются с уцелевшим магом. Вдали видна старая печать.',extra:'Демонстрационная область'},
 {name:'Тени',icon:'fire',color:'#d1b3a5',category:'СУЩЕСТВА',text:'Бесформенные создания, оставшиеся после магической катастрофы. Их силуэты почти не отражают свет.',extra:'Враждебное существо'},
 {name:'Печать уцелевших',icon:'ward',color:'#c7c78c',category:'СИМВОЛ',text:'Старинный знак, который помогает магу сосредоточиться. Печать используется на титульном экране.',extra:'Лор для концепта'}
 ],
 guide:[
 {name:'Прогресс волны',icon:'ash',color:'#66f3b1',category:'ИНТЕРФЕЙС',text:'Кристалл постепенно заполняется при демонстрационном использовании магии. На 100% номер волны увеличивается, кристалл начинает заполняться заново.',extra:'Проверить: применить несколько заклинаний'},
 {name:'Прах',icon:'coin',color:'#dcc17e',category:'ВАЛЮТА',text:'Обычная демонстрационная валюта. В примере начисляется после применения заклинания.',extra:'Названия и экономика условные'},
 {name:'Осколки',icon:'ash',color:'#9cd8c0',category:'ВАЛЮТА',text:'Вторая, редкая демонстрационная валюта: в примере начисляется при переходе к следующей волне.',extra:'Названия и экономика условные'},
 {name:'Гримуар',icon:'book',color:'#d1c5aa',category:'УПРАВЛЕНИЕ',text:'Откройте книгу клавишей G или сенсорной кнопкой. Перелистывайте Q/E или кнопками: каждая страница сразу выбирает заклинание. Закройте книгу и применяйте F. I быстро перелистнёт к Вики в начале книги. Z приближает книгу для чтения.',extra:'Кнопка I открывает Вики, Esc — паузу'}
 ]
};
const state={screen:'menu',panel:null,stack:[],page:0,active:0,wave:3,progress:62,gold:240,essence:18,elapsed:84,category:'spells',selected:0,search:'',coolUntil:0,fx:true,reduce:false,hud:100};
const panels={book:'bookPanel',wiki:'wikiPanel',settings:'settingsPanel',shop:'shopPanel',pause:'pausePanel',help:'helpPanel',collection:'collectionPanel',party:'partyPanel',tasks:'tasksPanel',achievements:'achievementsPanel',ranks:'ranksPanel'};
let lastFocus=null,toastTimer=0,coolTimer=0;
const icon=(name)=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
function setUse(id,name){$(id).setAttribute('href','#i-'+name);}
function setText(id,val){$(id).textContent=String(val);}
let heldEpoch=0,heldClosing=false,heldFlipping=false;
const physical=name=>name==='book'||name==='wiki';
const isHeld=()=>state.screen==='game'&&physical(state.panel)&&!$('heldBook').hidden;
const reduced=()=>state.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
function setHeldLock(on){
 const held=$('heldBook');
 if(on){
  held.querySelectorAll('button:not(.close),input').forEach(el=>{if(!el.disabled){el.dataset.heldLocked='1';el.disabled=true;}});
  $('heldSurface').setAttribute('aria-busy','true');
 }else{
  held.querySelectorAll('[data-held-locked]').forEach(el=>{delete el.dataset.heldLocked;el.disabled=false;});
  $('heldSurface').setAttribute('aria-busy','false');
 }
}

function syncZoom(){
 const held=$('heldBook'),on=held.classList.contains('zoomed'),btn=$('heldZoom');
 btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',on?'Отдалить книгу':'Приблизить книгу');setText('zoomLabel',on?'Дальше':'Ближе');btn.classList.toggle('zoom-active',on);
}
function toggleZoom(){
 if(!isHeld()||heldClosing||heldFlipping)return;
 $('heldBook').classList.toggle('zoomed');syncZoom();
}
function resetHeld(){
 heldEpoch++;heldClosing=false;heldFlipping=false;setHeldLock(false);
 const held=$('heldBook');held.className='held-book';syncZoom();held.hidden=true;$('heldBook').classList.remove('opening','closing','in-motion');$('heldBook').querySelector('.held-turn').className='held-turn';document.body.classList.remove('holding-book');
 for(const id of ['bookPanel','wikiPanel']){const el=$(id);el.hidden=true;$('overlay').insertBefore(el,$('settingsPanel'));}
}
function screen(name){resetHeld();state.screen=name;$('menu').hidden=name!=='menu';$('game').hidden=name!=='game';document.body.classList.toggle('playing',name==='game');state.stack=[];closePanel(true);if(name==='game'){updateHUD();$('castBtn').focus({preventScroll:true});}else $('start').focus({preventScroll:true});}
function updateTabs(name){
 $('heldWikiTab').classList.toggle('active',name==='wiki');$('heldSpellTab').classList.toggle('active',name==='book');
 $('heldWikiTab').setAttribute('aria-pressed',String(name==='wiki'));$('heldSpellTab').setAttribute('aria-pressed',String(name==='book'));
}
function showHeldSection(name,resetPage=true){
 state.panel=name;Object.entries(panels).forEach(([key,id])=>$(id).hidden=key!==name);updateTabs(name);
 if(name==='book'){if(resetPage)state.page=state.active;renderBook();}
 if(name==='wiki'){if(resetPage){state.search='';$('wikiSearch').value='';}renderWiki();$('wikiPanel').querySelector('.panel-footer').textContent='СТР. 01 · ВИКИ · АРХИВ УЦЕЛЕВШИХ';}
}
function animateTurn(backwards,multi,commit){
 if(heldFlipping||heldClosing)return false;
 const held=$('heldBook'),leaf=held.querySelector('.held-turn');let epoch=++heldEpoch;
 if(reduced()){commit();return true;}
 heldFlipping=true;setHeldLock(true);held.classList.add('in-motion');leaf.className='held-turn';void leaf.offsetWidth;
 leaf.classList.add('flipping');if(backwards)leaf.classList.add('backwards');if(multi)leaf.classList.add('multi');
 setTimeout(()=>{if(epoch===heldEpoch){commit();setHeldLock(true);}},multi?340:160);
 setTimeout(()=>{if(epoch!==heldEpoch)return;heldFlipping=false;leaf.className='held-turn';held.classList.remove('in-motion');setHeldLock(false);if(state.panel==='book')renderBook();},multi?700:350);
 return true;
}
function openHeld(name){
 if(isHeld()){
  if(state.panel!==name)animateTurn(name==='wiki',true,()=>showHeldSection(name));return;
 }
 if(heldClosing)resetHeld();
 if(state.panel){state.panel=null;state.stack=[];}
 lastFocus=document.activeElement;state.stack=[];$('overlay').hidden=true;
 for(const id of ['bookPanel','wikiPanel'])$('heldSurface').append($(id));
 const held=$('heldBook');held.hidden=false;held.className='held-book';syncZoom();document.body.classList.add('holding-book');
 const animated=!reduced();const initial=animated&&name==='wiki'?'book':name;showHeldSection(initial);
 let epoch=++heldEpoch;
 if(animated){heldFlipping=true;setHeldLock(true);held.classList.add('opening','in-motion');setTimeout(()=>{if(epoch!==heldEpoch)return;heldFlipping=false;held.classList.remove('opening','in-motion');setHeldLock(false);if(initial!==name)animateTurn(true,true,()=>showHeldSection(name));},540);}
 const active=held.querySelector('[data-held-section="'+name+'"]');active?.focus({preventScroll:true});
}
function finishHeld(){
 let returnFocus=lastFocus;resetHeld();state.panel=null;state.stack=[];
 if(returnFocus&&document.contains(returnFocus)&&!returnFocus.closest('[hidden]'))returnFocus.focus({preventScroll:true});
}
function closeHeld(immediate=false){
 if($('heldBook').hidden||heldClosing)return;
 state.panel=null;state.stack=[];
 if(immediate||reduced()){finishHeld();return;}
 heldClosing=true;heldFlipping=false;const held=$('heldBook'),epoch=++heldEpoch;held.querySelector('.held-turn').className='held-turn';held.classList.remove('opening','in-motion');held.classList.add('closing');
 setTimeout(()=>{if(epoch===heldEpoch)finishHeld();},390);
}
function openPanel(name,fromStack=false){
 if(['inventory','spells','books','skins'].includes(name)){collectionType=name;collectionSelection=0;collectionCat='all';name='collection';}
 if(!panels[name])return;
 if(name==='book'&&state.screen!=='game')return;
 if(state.screen==='game'&&physical(name)){openHeld(name);return;}
 if(!$('heldBook').hidden){resetHeld();state.panel=null;state.stack=[];}
 if(!state.panel){lastFocus=document.activeElement;state.stack=[];}
 else if(!fromStack&&state.panel!==name)state.stack.push(state.panel);
 state.panel=name;Object.entries(panels).forEach(([key,id])=>$(id).hidden=key!==name);$('overlay').hidden=false;
 if(name==='wiki'){state.search='';$('wikiSearch').value='';renderWiki();$('wikiPanel').querySelector('.panel-footer').textContent='ЗАПИСИ ДЛЯ ДЕМО · ВНУТРИИГРОВОЙ СПРАВОЧНИК';}
 if(name==='shop')renderShop();if(name==='collection')renderCollection();if(name==='party')renderParty();if(name==='tasks')renderTasks();if(name==='achievements')renderAchievements();if(name==='ranks')renderRanks();
 const close=$(panels[name]).querySelector('.close');if(close)close.focus({preventScroll:true});
}
function closePanel(all=false){
 if(!$('heldBook').hidden){closeHeld(false);return;}
 if(!all&&state.stack.length){const back=state.stack.pop();openPanel(back,true);return;}
 state.panel=null;state.stack=[];$('overlay').hidden=true;Object.values(panels).forEach(id=>$(id).hidden=true);
 if(lastFocus&&document.contains(lastFocus)&&!lastFocus.closest('[hidden]'))lastFocus.focus({preventScroll:true});
}
const shopCatalog={
 passes:[
 {id:'vip',name:'VIP · Хранитель',icon:'crown',color:'#ffda78',price:'249 R$',kind:'ПОСТОЯННЫЙ ПРОПУСК',desc:'Для тех, кто хочет поддержать мир Пепла.',features:['Особая метка игрока','Золотая окантовка имени','Эксклюзивный облик гримуара']},
 {id:'double',name:'Двойной прах',icon:'coin',color:'#ffe66f',price:'149 R$',kind:'ИГРОВОЙ ПРОПУСК',desc:'Пример бонуса к наградам за завершение волн.',features:['×2 праха в концепте','Не изменяет реальный баланс демо']},
 {id:'starter',name:'Набор новичка',icon:'shop',color:'#49e9cf',price:'99 R$',kind:'НАБОР ПОДДЕРЖКИ',desc:'Условный набор для начала путешествия.',features:['500 праха (макет)','5 осколков (макет)','Титул «Новичок»']}
 ],
 powers:[
 {id:'chain',name:'Цепная молния',icon:'bolt',color:'#ffdb68',price:'350 праха',kind:'ЗАКЛИНАНИЕ',desc:'Разряд перескакивает между несколькими тенями.',features:['До 3 целей','Средняя дальность']},
 {id:'nova',name:'Ледяная нова',icon:'ice',color:'#70d6ff',price:'6 осколков',kind:'ЗАКЛИНАНИЕ',desc:'Лёд расходится кольцом от мага.',features:['Круговая область','Замедление']},
 {id:'eclipse',name:'Затмение',icon:'void',color:'#e176ff',price:'12 осколков',kind:'РЕДКОЕ ЗАКЛИНАНИЕ',desc:'Магическая пустота поглощает свет вокруг цели.',features:['Контроль области','Условное редкое умение']}
 ],
 looks:[
 {id:'mask',name:'Маска тени',icon:'mask',color:'#e176ff',price:'79 R$',kind:'КОСМЕТИКА',desc:'Маска с двумя светящимися прорезями.',features:['Только внешний вид','Не влияет на силу']},
 {id:'cloak',name:'Мятный плащ',icon:'cape',color:'#49e9cf',price:'120 праха',kind:'КОСМЕТИКА',desc:'Изношенный плащ с бирюзовой нитью.',features:['Новый оттенок ткани','Не влияет на силу']},
 {id:'book',name:'Книга Затмения',icon:'book',color:'#e176ff',price:'89 R$',kind:'КОСМЕТИКА',desc:'Тёмный переплёт для гри­муара.',features:['Визуальный облик книги','Не влияет на силу']}
 ]
};
let shopSection='passes',shopIndex=0,shopDemo=new Set();
function renderShop(){
 const items=shopCatalog[shopSection];shopIndex=Math.max(0,Math.min(items.length-1,shopIndex));
 const list=$('shopCards');list.replaceChildren();
 $('shopTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.section===shopSection)));
 items.forEach((v,i)=>{
  const b=document.createElement('button');b.className='shop-card'+(i===shopIndex?' selected':'');b.dataset.shopIndex=String(i);b.setAttribute('aria-pressed',String(i===shopIndex));
  b.style.setProperty('--item',v.color);b.innerHTML='<span class="shop-card-icon">'+icon(v.icon)+'</span><span class="shop-card-name"></span><span class="shop-card-price"></span><small class="shop-card-flag"></small>';
  b.querySelector('.shop-card-name').textContent=v.name;b.querySelector('.shop-card-price').textContent=v.price;b.querySelector('.shop-card-flag').textContent=shopDemo.has(v.id)?'✓ ПРОСМОТРЕНО':'УСЛОВНАЯ ЦЕНА';list.append(b);
 });
 const v=items[shopIndex];$('shopDetail').style.setProperty('--item',v.color);setUse('shopUse',v.icon);
 setText('shopKind',v.kind);setText('shopName',v.name);setText('shopDescription',v.desc);setText('shopPrice',v.price+' · макет');const f=$('shopFeatures');f.replaceChildren();v.features.forEach(t=>{const li=document.createElement('li');li.textContent=t;f.append(li);});
 setText('shopResult',shopDemo.has(v.id)?'✓ Предпросмотр завершён. Валюты не списаны, предметы не выданы.':'Нажатие покажет только демонстрационное подтверждение.');
 setText('shopPreview',shopDemo.has(v.id)?'Повторить предпросмотр':'Предпросмотр покупки');
}
$('shopTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-section]');if(!b)return;shopSection=b.dataset.section;shopIndex=0;renderShop();});
$('shopCards').addEventListener('click',e=>{const b=e.target.closest('button[data-shop-index]');if(!b)return;shopIndex=Number(b.dataset.shopIndex);renderShop();$('shopCards').querySelector('[data-shop-index="'+shopIndex+'"]').focus({preventScroll:true});});
$('shopPreview').addEventListener('click',()=>{const v=shopCatalog[shopSection][shopIndex];shopDemo.add(v.id);renderShop();$('shopPreview').focus({preventScroll:true});});

const collections={
 inventory:[
 {name:'Печать уцелевших',icon:'ward',color:'#ffda8b',cat:'artifact',desc:'Даёт магу памятный знак.',meta:'Артефакт · редкий',action:'Выбрать для превью'},
 {name:'Осколок бездны',icon:'void',color:'#e176ff',cat:'artifact',desc:'Тихий осколок неизвестной силы.',meta:'Артефакт · эпический',action:'Выбрать для превью'},
 {name:'Походная книга',icon:'book',color:'#e7d4a0',cat:'gear',desc:'Хранит записи испытаний.',meta:'Снаряжение · обычное',action:'Выбрать для превью'},
 {name:'Мятный плащ',icon:'cape',color:'#55efc7',cat:'gear',desc:'Облик для путешественника.',meta:'Снаряжение · обычное',action:'Выбрать для превью'},
 {name:'Заря',icon:'ash',color:'#ffba5d',cat:'potion',desc:'Образец расходуемого эликсира.',meta:'Расходник · 3 шт.',action:'Осмотреть'},
 {name:'Иней',icon:'ice',color:'#70d6ff',cat:'potion',desc:'Образец ледяного эликсира.',meta:'Расходник · 1 шт.',action:'Осмотреть'}
 ],
 spells:spells.map((v,i)=>({name:v.name,icon:v.icon,color:v.color,desc:v.desc,meta:v.kind+' · '+v.range,spell:i})).concat([
 {name:'Цепная молния',icon:'bolt',color:'#ffdb68',desc:'Условный пример заклинания.',meta:'Будущая способность',locked:true},
 {name:'Ледяная нова',icon:'ice',color:'#70d6ff',desc:'Условный пример заклинания.',meta:'Будущая способность',locked:true},
 {name:'Затмение',icon:'void',color:'#e176ff',desc:'Условный пример заклинания.',meta:'Будущая способность',locked:true}]),
 books:[
 {name:'Старая книга',icon:'book',color:'#e8d2a0',desc:'Потрёпанный гримуар странника.',meta:'Обычный · выбрано по умолчанию'},
 {name:'Архив севера',icon:'wiki',color:'#72d7ff',desc:'Закрытый переплёт цвета льда.',meta:'Редкий · доступен в макете'},
 {name:'Книга Затмения',icon:'book',color:'#e176ff',desc:'Старинная книга с тёмным переплётом.',meta:'Эпический · только макет',locked:true},
 {name:'Королевский фолиант',icon:'crown',color:'#ffda8b',desc:'Пример коллекционного гримуара.',meta:'Легендарный · только макет',locked:true}],
 skins:[
 {name:'Странник',icon:'mask',color:'#55efc7',desc:'Базовый угловатый силуэт уцелевшего.',meta:'Обычный'},
 {name:'Мятный плащ',icon:'cape',color:'#55efc7',desc:'Изношенный плащ с бирюзовой нитью.',meta:'Редкий'},
 {name:'Ледяной вестник',icon:'mask',color:'#70d6ff',desc:'Холодное свечение маски.',meta:'Редкий'},
 {name:'Маска тени',icon:'mask',color:'#e176ff',desc:'Маска с двумя сияющими прорезями.',meta:'Эпический · закрыт',locked:true},
 {name:'Хранитель',icon:'crown',color:'#ffdf77',desc:'Облик из демонстрационного VIP-набора.',meta:'Пропуск · закрыт',locked:true}]
};
const collectionTitles={inventory:'Инвентарь',spells:'Заклинания',books:'Гримуары',skins:'Облики'};
let collectionType='inventory',collectionSelection=0,collectionCat='all',lobbyBookIndex=0,lobbySkinIndex=0;const inspectedInventory=new Set();
function listCollection(){return collections[collectionType].map((v,i)=>({v,i})).filter(({v})=>collectionCat==='all'||v.cat===collectionCat);}
function renderCollection(){
 setText('collectionTitle',collectionTitles[collectionType]);$('collectionTabs').hidden=collectionType!=='inventory';$('collectionTabs').querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset.collectionCat===collectionCat));
 const items=listCollection();if(!items.some(x=>x.i===collectionSelection))collectionSelection=items[0]?.i??0;
 const grid=$('collectionGrid');grid.replaceChildren();
 let current=collectionType==='books'?lobbyBookIndex:collectionType==='skins'?lobbySkinIndex:collectionType==='spells'?state.active:-1;
 for(const {v,i} of items){const b=document.createElement('button');b.className='collect-card'+(i===collectionSelection?' selected':'')+(v.locked?' locked':'');b.dataset.item=String(i);b.style.setProperty('--item',v.color);b.innerHTML=icon(v.icon)+'<b></b><small></small>';b.querySelector('b').textContent=v.name;b.querySelector('small').textContent=v.locked?'ЗАКРЫТО':current===i?'ВЫБРАНО':collectionType==='inventory'&&inspectedInventory.has(i)?'ОСМОТРЕНО':'ДОСТУПНО';grid.append(b);}
 const v=collections[collectionType][collectionSelection];$('collectionPanel').style.setProperty('--item',v.color);setUse('collectionUse',v.icon);setText('collectionKind',v.meta);setText('collectionName',v.name);setText('collectionDescription',v.desc);setText('collectionMeta',v.locked?'Закрытый предмет в демонстрационной коллекции':collectionType==='spells'?'Можно установить стартовое заклинание':collectionType==='inventory'?'Осмотр предмета не меняет игровой баланс':'Выбор меняет карточку лобби, не игровой режим');
 $('collectionSelect').disabled=!!v.locked;setText('collectionSelect',v.locked?'Недоступно':current===collectionSelection?'Уже выбрано':collectionType==='inventory'?(v.action||'Осмотреть'):'Выбрать');setText('collectionResult',collectionType==='inventory'&&inspectedInventory.has(collectionSelection)?'Предмет осмотрен. Списаний нет.':'');
}
$('collectionTabs').addEventListener('click',e=>{const b=e.target.closest('[data-collection-cat]');if(!b)return;collectionCat=b.dataset.collectionCat;renderCollection();});
$('collectionGrid').addEventListener('click',e=>{const b=e.target.closest('[data-item]');if(!b)return;collectionSelection=Number(b.dataset.item);renderCollection();$('collectionGrid').querySelector('[data-item="'+collectionSelection+'"]').focus({preventScroll:true});});
$('collectionSelect').addEventListener('click',()=>{const v=collections[collectionType][collectionSelection];if(v.locked)return;
 if(collectionType==='spells'){state.active=v.spell;state.page=v.spell;updateHUD();renderBook();setUse('lobbySpell',v.icon);setText('lobbySpellName',v.name);}
 else if(collectionType==='books'){lobbyBookIndex=collectionSelection;setUse('lobbyBook',v.icon);setText('lobbyBookName',v.name);}
 else if(collectionType==='skins'){lobbySkinIndex=collectionSelection;setUse('lobbySkin',v.icon);setText('lobbySkinName',v.name);}
 else inspectedInventory.add(collectionSelection);
 renderCollection();setText('collectionResult',collectionType==='inventory'?'Осмотрено · баланс не меняется.':'Выбрано в лобби.');});
const guestNames=['Пепельный','Искатель','Тихий Мох'];let partyGuests=0,partyReady=false;
function renderParty(){
 const l=$('partyList');l.replaceChildren();let names=['Странник · лидер',...guestNames.slice(0,partyGuests)];for(let i=0;i<4;i++){const row=document.createElement('div');row.className='party-player';row.innerHTML='<span class="party-avatar">'+icon(i<names.length?'mask':'party')+'</span><b></b><small></small>';row.querySelector('b').textContent=names[i]||'Свободное место';row.querySelector('small').textContent=i===0?(partyReady?'ГОТОВ':'НЕ ГОТОВ'):i<names.length?'ДЕМО-УЧАСТНИК':'—';l.append(row);}
 setText('partyCount',(partyGuests+1)+' / 4');setText('partyStatus',(partyGuests+1)+' из 4 · '+(partyReady?'готов':'сбор группы'));$('partyMini').querySelectorAll('i').forEach((el,i)=>{el.classList.toggle('member-on',i<=partyGuests);el.textContent=i<=partyGuests?'●':'+';});$('partyAdd').disabled=partyGuests>=3;setText('partyReady',partyReady?'Снять готовность':'Отметиться готовым');setText('partyNote','Локальная демонстрация. Игровое испытание остаётся одиночным.');
}
$('partyAdd').addEventListener('click',()=>{if(partyGuests<3)partyGuests++;renderParty();});
$('partyReady').addEventListener('click',()=>{partyReady=!partyReady;renderParty();});
$('partyClear').addEventListener('click',()=>{partyGuests=0;partyReady=false;renderParty();});
const taskData=[['Первые искры','Пройти 3 волны','3 / 3','100%','50 праха'],['Коллекционер','Открыть пять заклинаний','5 / 5','100%','1 осколок'],['Полуночник','Выжить 10 минут','4 / 10','40%','100 праха']];const claimedDemo=new Set();
function renderTasks(){const el=$('taskList');el.replaceChildren();taskData.forEach((v,i)=>{let row=document.createElement('div');row.className='task-row';row.innerHTML='<div class="task-rune">'+icon(['fire','book','ash'][i])+'</div><div class="task-desc"><b></b><small></small><div class="task-track"><i></i></div></div><div class="task-meta"><strong></strong><button class="rough-button"></button></div>';row.querySelector('b').textContent=v[0];row.querySelector('small').textContent=v[1]+' · '+v[2];row.querySelector('.task-track i').style.width=v[3];row.querySelector('strong').textContent=v[4];const b=row.querySelector('button');b.disabled=i>1||claimedDemo.has(i);b.textContent=claimedDemo.has(i)?'Отмечено':i>1?'В процессе':'Демо-награда';b.addEventListener('click',()=>{claimedDemo.add(i);renderTasks();setText('taskNote','Награда отмечена в демо. Валюта не начислена.');});el.append(row);});}
function renderAchievements(){const el=$('achievementsList');el.replaceChildren();[['Первый шаг','Войти в приют','ash',true],['Огонёк','Применить магию','fire',true],['Мастер молний','Развить молнию','bolt',false],['Ледяное сердце','Открыть ледяную школу','ice',false],['Коллекция','Собрать все гримуары','book',false],['Уцелевший','Пройти 30 волн','crown',false]].forEach(v=>{const row=document.createElement('div');row.className='task-row achievement-row';row.innerHTML='<div class="task-rune">'+icon(v[2])+'</div><div class="task-desc"><b></b><small></small></div><div class="task-meta"><strong></strong></div>';row.querySelector('b').textContent=v[0];row.querySelector('small').textContent=v[1];row.querySelector('strong').textContent=v[3]?'✓ ПОЛУЧЕНО':'ЗАКРЫТО';row.classList.toggle('locked',!v[3]);el.append(row);});}
let ranking='waves';function renderRanks(){const el=$('rankList');el.replaceChildren();$('rankTabs').querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset.rank===ranking));const rows=ranking==='waves'?[['Пепельный Век','43'],['Лунная Пыль','38'],['Маг Рощи','31'],['Ночной След','28'],['Странник','3']]:[['Лунная Пыль','42:18'],['Маг Рощи','37:50'],['Пепельный Век','32:42'],['Ночной След','27:02'],['Странник','01:24']];rows.forEach((v,i)=>{const row=document.createElement('div');row.className='rank-row'+(i===4?' rank-you':'');row.innerHTML='<b></b><span></span><strong></strong>';row.querySelector('b').textContent=String(i+1).padStart(2,'0');row.querySelector('span').textContent=v[0];row.querySelector('strong').textContent=v[1];el.append(row);});}
$('rankTabs').addEventListener('click',e=>{const b=e.target.closest('[data-rank]');if(!b)return;ranking=b.dataset.rank;renderRanks();});

function renderBook(){
 const s=spells[state.page];$('bookRune').style.setProperty('--active',s.color);$('bookPanel').style.setProperty('--active',s.color);setUse('bookRuneUse',s.icon);
 setText('chapterNum',['XXI','XXII','XXIII','XXIV','XXV'][state.page]);setText('bookElement',s.element);setText('bookKind',s.kind);setText('bookName',s.name);setText('bookDescription',s.desc);setText('bookRange',s.range);setText('bookCool',s.cool);
 setText('pageCount','Стр. '+(21+state.page)+' · '+(state.page+1)+' / '+spells.length);$('prev').disabled=state.page===0;$('next').disabled=state.page===spells.length-1;
 $('equip').disabled=false;setText('equip',state.page===state.active?'Закрыть книгу':'Выбрать заклинание');
}
function turnPage(delta){
 const i=Math.max(0,Math.min(spells.length-1,state.page+delta));if(i===state.page)return;
 const commit=()=>{state.page=i;state.active=i;state.coolUntil=0;updateHUD();renderBook();};
 if(isHeld())animateTurn(delta<0,false,commit);else commit();
}
function selectSpell(i){state.active=i;state.coolUntil=0;updateHUD();if(state.screen==='game'){closePanel(true);toast('Выбрано: '+spells[i].name);}}
function updateHUD(){
 setText('gold',state.gold);setText('essence',state.essence);setText('wave',String(state.wave).padStart(2,'0'));setText('progressNumber',state.progress+'%');
 let h=108*state.progress/100,y=112-h;$('crystalFill').setAttribute('y',y);$('crystalFill').setAttribute('height',h+5);$('crystalLine').setAttribute('d','M8 '+y+'q20-6 42 0t44 0');setText('timer',String(Math.floor(state.elapsed/60)).padStart(2,'0')+':'+String(state.elapsed%60).padStart(2,'0'));
 const s=spells[state.active];document.documentElement.style.setProperty('--active',s.color);setText('activeName',s.name);setUse('activeRune',s.icon);setUse('lobbySpell',s.icon);setText('lobbySpellName',s.name);
 const cooling=Date.now()<state.coolUntil;$('castBtn').disabled=cooling;$('castBtn').classList.toggle('cooldown',cooling);$('castBtn').setAttribute('aria-label',cooling?'Перезарядка':'Применить '+s.name);
}
function toast(message){setText('notice',message);$('notice').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').classList.remove('show'),1600);}
function cast(){
 if(state.screen!=='game'||state.panel||heldClosing||Date.now()<state.coolUntil)return;
 const s=spells[state.active];state.coolUntil=Date.now()+s.ms;state.gold+=5;state.progress+=13;
 if(state.progress>=100){state.progress-=100;state.wave++;state.essence+=1;toast('Волна '+state.wave+' · +1 осколок');}else toast(s.name+' · +5 праха');
 if(state.fx&&!state.reduce){setUse('castRune',s.icon);$('castFx').classList.remove('burst');void $('castFx').offsetWidth;$('castFx').classList.add('burst');}
 updateHUD();clearTimeout(coolTimer);coolTimer=setTimeout(updateHUD,s.ms+15);
}
function renderWiki(){
 document.querySelectorAll('#wikiTabs button').forEach(b=>{b.classList.toggle('selected',b.dataset.cat===state.category);b.setAttribute('aria-selected',String(b.dataset.cat===state.category));});
 const list=wiki[state.category],q=state.search.trim().toLowerCase(),items=list.map((e,i)=>({e,i})).filter(({e})=>!q||(e.name+' '+e.text+' '+e.category).toLowerCase().includes(q));
 if(!items.some(x=>x.i===state.selected))state.selected=items[0]?.i??-1;
 const target=$('wikiList');target.innerHTML='';
 for(const {e,i} of items){const btn=document.createElement('button');btn.className='wiki-entry'+(i===state.selected?' selected':'');btn.style.setProperty('--entrycolor',e.color);btn.innerHTML=icon(e.icon)+'<span></span>';btn.querySelector('span').textContent=e.name;btn.addEventListener('click',()=>{state.selected=i;renderWiki();});target.append(btn);}
 const art=$('wikiArticle');art.innerHTML='';
 if(state.selected<0){target.textContent='Ничего не найдено';target.classList.add('empty');art.textContent='Измените запрос или выберите другую категорию.';return;}target.classList.remove('empty');
 const e=list[state.selected];art.style.setProperty('--entrycolor',e.color);art.innerHTML=icon(e.icon)+'<p class="category"></p><h3></h3><p class="info"></p><p class="extra"></p>';art.querySelector('.category').textContent=e.category;art.querySelector('h3').textContent=e.name;art.querySelector('.info').textContent=e.text;art.querySelector('.extra').textContent=e.extra;
 if(typeof e.spell==='number'&&state.screen==='game'){const btn=document.createElement('button');btn.className='rough-button';btn.textContent=e.spell===state.active?'Заклинание выбрано':'Выбрать заклинание';btn.disabled=e.spell===state.active;btn.addEventListener('click',()=>selectSpell(e.spell));art.append(btn);}
}
$('start').addEventListener('click',()=>screen('game'));$('leave').addEventListener('click',()=>screen('menu'));$('bookBtn').addEventListener('click',()=>state.panel==='book'?closePanel():openPanel('book'));$('castBtn').addEventListener('click',cast);
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>b.dataset.open==='wiki'&&isHeld()&&state.panel==='wiki'?closePanel():openPanel(b.dataset.open)));
document.querySelectorAll('[data-held-section]').forEach(b=>b.addEventListener('click',()=>openPanel(b.dataset.heldSection)));
$('heldZoom').addEventListener('click',toggleZoom);
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closePanel()));
$('prev').addEventListener('click',()=>turnPage(-1));$('next').addEventListener('click',()=>turnPage(1));$('equip').addEventListener('click',()=>{if(state.page===state.active)closePanel(true);else selectSpell(state.page);});
$('wikiTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-cat]');if(!b)return;state.category=b.dataset.cat;state.selected=0;renderWiki();});
$('wikiSearch').addEventListener('input',e=>{state.search=e.target.value;renderWiki();});
$('fxSetting').addEventListener('change',e=>{state.fx=e.target.checked;});$('motionSetting').addEventListener('change',e=>{state.reduce=e.target.checked;document.body.classList.toggle('reduced',state.reduce);});
$('hudSetting').addEventListener('input',e=>{state.hud=Number(e.target.value);document.documentElement.style.setProperty('--hud-alpha',state.hud/100);setText('hudValue',state.hud+'%');});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();if(state.panel)closePanel();else if(state.screen==='game')openPanel('pause');return;}
 if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
 const k=e.key.toLowerCase();
 if(k==='enter'&&state.screen==='menu'&&!state.panel&&e.target.tagName!=='BUTTON'){e.preventDefault();screen('game');}
 if(k==='g'&&state.screen==='game'){e.preventDefault();state.panel==='book'?closePanel():openPanel('book');}
 if(k==='i'){e.preventDefault();state.panel==='wiki'?closePanel():openPanel('wiki');}
 if(k==='z'&&isHeld()){e.preventDefault();toggleZoom();}
 if(state.panel==='book'&&(k==='q'||k==='e'||k==='arrowleft'||k==='arrowright')){e.preventDefault();turnPage(k==='q'||k==='arrowleft'?-1:1);}
 if(k==='f'&&state.screen==='game'&&!state.panel){e.preventDefault();cast();}
});
setInterval(()=>{if(state.screen==='game'&&(!state.panel||isHeld())){state.elapsed++;updateHUD();}},1000);
updateHUD();renderBook();renderWiki();
