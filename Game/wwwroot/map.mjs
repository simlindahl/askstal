const stops = [
  {name:'Uppvaknandet', x:129, y:294, hint:'3–5 min  ·  Tre kontrollpunkter'},
  {name:'Full fart', x:357, y:201, hint:'3–5 min  ·  Fartportar och pressar'},
  {name:'Kortslutning', x:598, y:283, hint:'3–5 min  ·  Slå tillbaka skotten!'},
  {name:'Järnjätten', x:828, y:173, hint:'3–5 min  ·  Besegra Järnjätten!'}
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

function clock(cs){
  const pair=n=>String(n).padStart(2,'0');
  return pair(Math.floor(cs/6000))+':'+pair(Math.floor(cs/100)%60)+','+pair(cs%100);
}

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
    <div class="route-port" hidden>
      <svg viewBox="0 0 170 58" aria-hidden="true">
        <path fill="#240e40" d="M4 40h85l-9 10H24Zm15-14h14v14H19Zm17 6h16v8H36Z"/>
        <g fill="none" stroke="#62f8ff" stroke-width="2">
          <path d="M4 40h85l-9 10H24Zm15-14h14v14H19Zm17 6h16v8H36Zm22 0h16V11H58m8 0v15"/>
          <path d="M59 12h94v5H74m4-6 44-9 27 9M92 50h69m-49 0 5-33h10l6 33m-18-8 13-9-11-8 10-7M17 56h78m9 0h46"/>
        </g>
        <path fill="#ffca22" d="M56 25h19v12H56Z"/>
        <path fill="#ff2861" d="M160 4l10 9-10 9Z"/>
      </svg>NEONHAMNEN
    </div>
    <div class="route-stops"></div>
    <div class="route-detail" aria-live="polite"><b></b><span></span></div>
    <button id="map-start"><svg viewBox="0 0 30 30"><path fill="currentColor" d="M5 2L27 15 5 28Z"/></svg>SPELA</button>`;
  root.appendChild(map);
  let progress,selected;
  const buttons=stops.map(({x,y},i)=>{
    const button=document.createElement('button');
    button.dataset.level=i+1;
    button.style.left=x/960*100+'%';
    button.style.top=y/540*100+'%';
    button.className='route-stop';
    button.onclick=()=>select(i+1);
    button.onfocus=()=>highlight(i+1);
    map.querySelector('.route-stops').appendChild(button);
    return button;
  });
  const start=map.querySelector('#map-start');
  start.onclick=()=>select(selected);
  map.querySelector('#map-back').onclick=back;
  function highlight(level){
    selected=level;
    buttons.forEach((button,i)=>{
      if(i+1===selected)button.setAttribute('aria-current','true');
      else button.removeAttribute('aria-current');
    });
    map.querySelector('.route-detail b').textContent='1–'+level+'   '+stops[level-1].name;
    map.querySelector('.route-detail span').textContent=progress.chapterComplete && level===4
      ? 'Nästa kapitel  ·  Neonhamnen'
      : progress.best[level-1] ? 'Slå ditt rekord!' : stops[level-1].hint;
    start.setAttribute('aria-label','Spela '+stops[level-1].name);
  }
  return {
    show(data,level){
      progress=data;
      map.querySelector('.route-port').hidden=!data.chapterComplete;
      let total=0;
      buttons.forEach((button,i)=>{
        const cs=data.best[i],mask=data.gears[i];
        const won=[0,1,2].filter(bit=>mask&(1<<bit)).length;
        total+=won;
        button.disabled=i>=data.unlocked;
        button.setAttribute('aria-label',`${i+1}. ${stops[i].name}, ${button.disabled?'låst':(cs?'personbästa '+clock(cs):'inget rekord')+', '+won+' av 3 kugghjul'}`);
        button.innerHTML=`<span class="stop-emblem">${button.disabled?lock:i+1}</span>
          <span class="stop-badge">
            <span class="stop-gears">${[0,1,2].map(n=>`<span class="${mask&(1<<n)?'found':''}">${gear}</span>`).join('')}</span>
            <span class="stop-time">${cs?trophy+clock(cs):stops[i].name}</span>
          </span>`;
      });
      map.querySelector('.route-total span').textContent=total+' / 12';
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
