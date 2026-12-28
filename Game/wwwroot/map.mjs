import {medal,chapters,stages,number,chapterIndex,clock} from './records.mjs';
const stops=[{x:129,y:294},{x:357,y:201},{x:598,y:283},{x:828,y:173}];
const colors=['#ff3eae','#33ffe3','#90eaff','#ff8135','#ffc3fe','#ff4064'];
const landmarks=[
  'M0 400V190L90 142V240H210V100L260 60V225H350V410Z',
  'M0 410V366H100V128H46V110H100V75L125 63V110H320L355 128H125V366H181V314H272V366H350V410ZM240 128V230H212V272H268V230H245V128Z',
  'M0 414V292L50 240L70 255L171 65L231 207L263 157L364 331V414Z',
  'M0 418V351L65 288L73 100H115L124 297L168 322L188 155H221L236 326L273 282L303 351L365 320V418Z',
  'M0 410V374H360V410ZM8 226H305L253 258H183L159 284L128 258H58ZM65 226V160H91V114H117V160H149V83L169 49L189 83V171H212V142H247V226Z',
  'M0 412V342H48V149L87 97L118 149V242H135V97L174 33L213 97V232H240V161L274 111L310 161V339H360V412Z'
];
const gear = '<svg aria-hidden="true" viewBox="0 0 32 32"><path fill="currentColor" fill-rule="evenodd" d="M12 1h8l1 5 4-2 5 6-4 3 5 1v6l-5 1 3 4-5 5-4-3-1 4h-7l-1-5-4 3-5-5 3-4-5-1v-6l5-1-3-4 5-5 4 3zm4 9a6 6 0 1 0 0 12 6 6 0 1 0 0-12"/></svg>';
const lock = '<svg aria-hidden="true" viewBox="0 0 40 44"><path d="M10 19v-5a10 10 0 0 1 20 0v5" stroke="currentColor" fill="none" stroke-width="5"/><path fill-rule="evenodd" fill="currentColor" d="M4 17h32v24H4zM18 30v5h4v-5a4 4 0 1 0-4 0"/></svg>';
const trophy = '<svg aria-hidden="true" viewBox="0 0 32 32"><path fill="currentColor" d="M7 2h18v6q0 10-7 12v5h6v4H8v-4h6v-5Q7 17 7 8Z"/><path stroke="currentColor" stroke-width="3" fill="none" d="M9 6H2q0 10 10 10m10-10h8q0 10-10 10"/></svg>';
const route = ['M-15 294H129','C240 294 248 201 357 201','C468 201 495 283 598 283','C704 283 722 173 828 173','H1000'].join(' ');
const rails = `<svg class="route-lines" viewBox="0 0 960 540" aria-hidden="true">
  <defs>
    <path id="rails" d="${route}"/>
    <path id="support" d="M-25 0h50v12h-7l9 370h-54l9-370h-7z"/>
    <pattern id="screen-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#13072e"/></pattern>
  </defs>
  <g id="scenery" stroke-width="2" fill="#10072ce0"></g>
  <g fill="#110825" stroke="#29103c" stroke-width="2">
    ${stops.map(s=>`<use href="#support" x="${s.x}" y="${s.y}"/>`).join('')}
    <use href="#support" x="251" y="243"/><use href="#support" x="477" y="241"/><use href="#support" x="715" y="229"/>
  </g>
  <g fill="none" stroke-linecap="butt">
    <use href="#rails" stroke="#0a031f" stroke-width="28"/>
    <use href="#rails" stroke="#532967" stroke-width="22" stroke-dasharray="6 7"/>
    <use href="#rails" stroke="#d560ff" stroke-width="12"/>
    <use href="#rails" stroke="#0d0522" stroke-width="9"/>
    <use href="#rails" stroke="#ff36a4" stroke-width="2.5" stroke-dasharray="9 6"/>
    <use href="#rails" class="route-pulse" stroke="#99ffff" stroke-width="4" stroke-dasharray="45 980"/>
  </g>
  <path fill="#0b0421" d="M0 461l960-27v106H0z"/>
  <path fill="url(#screen-dots)" d="M0 461l960-27v106H0z"/>
  <path fill="#f51471" d="M0 451l960-19v5L0 461Z"/>
  <path fill="#69fffc" d="M0 448l279-5-16 5L0 453Z"/>
</svg>`;

const seals=[
  'M24 2L5 23H17L13 38L34 16H22Z',
  'M3 11L20 4L37 11V16L20 10L3 16ZM3 21L20 14L37 21V26L20 20L3 26ZM3 31L20 24L37 31V36L20 30L3 36Z',
  'M20 2L34 20L20 38L6 20ZM20 10L20 30L28 20Z',
  'M2 36L20 3L38 36L20 26Z',
  'M1 7L20 15L39 7L20 35Z',
  'M1 20Q20 -5 39 20Q20 45 1 20ZM13 20A7 7 0 1 0 27 20A7 7 0 1 0 13 20'
];
const marks={Brons:'●',Silver:'▲',Guld:'★',Diamant:'◆'};
const celebrationKey='askstal.stormexpressen.collection72';

export function createMap(root,select,back){
  const map=document.createElement('div');
  map.id='route-map';
  map.hidden=true;
  map.setAttribute('role','group');
  map.setAttribute('aria-label','Stormexpressen, välj bana');
  map.innerHTML=`
    ${rails}
    <button id="map-back" aria-label="Tillbaka till menyn"><svg viewBox="0 0 40 40"><path fill="currentColor" d="M2 20 19 3l6 6-7 7h20v8H18l7 7-6 6Z"/></svg></button>
    <div class="route-title"><b>KAPITEL 01</b><div>STORMEXPRESSEN</div></div>
    <div class="route-total">${gear}<span></span></div>
    <div class="chapter-tabs" aria-label="Kapitel"></div>
    <div class="collection" role="img"></div>
    <div class="route-stops"></div>
    <div class="route-detail" aria-live="polite"><b></b><span></span></div>
    <button id="map-start"><svg viewBox="0 0 30 30"><path fill="currentColor" d="M5 2L27 15 5 28Z"/></svg>SPELA</button>`;
  root.appendChild(map);
  let progress,selected,page,celebrated=false;
  const cleared=i=>!!(progress.best[4*i+3]||progress.training[4*i+3]);
  function collection(){
    const row=map.querySelector('.collection');
    const earned=chapters.filter((_,i)=>cleared(i));
    row.setAttribute('aria-label','Räddade kapitel – '+(earned.join(', ')||'inga ännu'));
    row.innerHTML=seals.map((path,i)=>`<svg class="${cleared(i)?'seal':'socket'}" aria-hidden="true" viewBox="0 0 40 40"><path fill-rule="evenodd" d="${path}"/></svg>`).join('');
    const full=progress.gears.length===24&&progress.gears.every(g=>g===7);
    map.classList.toggle('full',full);
    map.classList.remove('celebrate');
    if(!full||celebrated)return;
    celebrated=true;
    try{
      if(localStorage.getItem(celebrationKey))return;
      localStorage.setItem(celebrationKey,'1');
    }catch{ /* Keep the award once per session when storage is disabled. */ }
    map.classList.add('celebrate');
  }
  const tabs=chapters.map((name,i)=>{
    const tab=document.createElement('button');
    tab.textContent=i+1;
    tab.style.setProperty('--tone',colors[i]);
    tab.setAttribute('aria-label',name);
    tab.onclick=()=>highlight(Math.min(progress.unlocked,4*i+1));
    map.querySelector('.chapter-tabs').appendChild(tab);
    return tab;
  });
  const buttons=stops.map(({x,y},i)=>{
    const button=document.createElement('button');
    button.style.left=x/960*100+'%';
    button.style.top=y/540*100+'%';
    button.className='route-stop';
    button.onclick=()=>select(page*4+i+1);
    button.onfocus=()=>highlight(page*4+i+1);
    map.querySelector('.route-stops').appendChild(button);
    return button;
  });
  const start=map.querySelector('#map-start');
  start.onclick=()=>select(selected);
  map.querySelector('#map-back').onclick=back;
  function showChapter(index){
    page=index;
    map.classList.toggle('rescued',cleared(page));
    map.style.setProperty('--tone',colors[page]);
    map.setAttribute('aria-label',chapters[page]+', välj bana');
    map.querySelector('.route-title b').textContent='KAPITEL 0'+(page+1);
    map.querySelector('.route-title div').textContent=chapters[page].toUpperCase();
    map.querySelector('#scenery').innerHTML=[0,1,2].map(n=>
      `<path opacity=".66" transform="translate(${n*356-44} ${n===1?10:48})" stroke="${colors[page]}" d="${landmarks[page]}"/>`).join('');
    tabs.forEach((tab,i)=>{
      tab.disabled=i*4>=progress.unlocked;
      tab.setAttribute('aria-label',chapters[i]+(cleared(i)?', räddat':''));
      tab.setAttribute('aria-pressed',String(i===page));
    });
    let total=0;
    buttons.forEach((button,i)=>{
      const j=page*4+i,seconds=progress.best[j],mask=progress.gears[j];
      const score=seconds?progress.points[j]:progress.practice[j];
      const rank=score?medal(score):'';
      const count=[0,1,2].filter(bit=>mask&(1<<bit)).length;
      total+=count;
      button.dataset.level=j+1;
      button.disabled=j>=progress.unlocked;
      button.setAttribute('aria-label',stages[j]+', '+(button.disabled?'låst':(seconds?'personbästa '+clock(seconds):progress.training[j]?'träning '+clock(progress.training[j]):'inget rekord')+(rank?', '+rank:'')+', '+count+' av 3 kugghjul'));
      button.innerHTML=`${score?`<span class="rank" data-rank="${rank}" aria-hidden="true">${seconds?marks[rank]:'✚'}</span>`:''}<span class="stop-emblem">${button.disabled?lock:i+1}</span>
        <span class="stop-badge">
          <span class="stop-gears">${[0,1,2].map(n=>`<span class="${mask&(1<<n)?'found':''}">${gear}</span>`).join('')}</span>
          <span class="stop-time">${seconds?trophy+clock(seconds):progress.training[j]?'✚ '+clock(progress.training[j]):stages[j]}</span>
        </span>`;
    });
    map.querySelector('.route-total span').textContent=map.classList.contains('full')?'72/72':total+' / 12';
  }
  function highlight(level){
    selected=level;
    if(page!==chapterIndex(level))showChapter(chapterIndex(level));
    buttons.forEach((button,i)=>{
      if(page*4+i+1===level)button.setAttribute('aria-current','true');
      else button.removeAttribute('aria-current');
    });
    map.querySelector('.route-detail b').textContent=number(level)+'   '+stages[level-1];
    const total=progress.gears.reduce((sum,m)=>sum+(m&1)+((m>>1)&1)+((m>>2)&1),0);
    const points=progress.points[level-1],practice=progress.practice[level-1];
    const records=[points && medal(points)+' ⚡ '+points,practice && '✚ '+clock(progress.training[level-1])+' ⚡ '+practice].filter(Boolean);
    map.querySelector('.route-detail span').textContent=(records.join('  ·  ')||'3–5 min')+'  ·  '+total+' / 72 kugghjul';
    start.setAttribute('aria-label','Spela '+stages[level-1]);
  }
  return {
    show(data,level){
      progress=data;
      collection();
      page=null;
      highlight(Math.max(1,Math.min(data.unlocked,level??data.unlocked)));
      map.hidden=false;
    },
    hide(){map.hidden=true},
    move(direction){
      if(!map.hidden)highlight(Math.max(1,Math.min(progress.unlocked,selected+Math.sign(direction))));
    },
    confirm(){if(!map.hidden)select(selected)}
  };
}
