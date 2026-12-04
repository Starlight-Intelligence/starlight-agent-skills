const directions = {tideglass:'Tideglass',folio:'Field Folio',sounding:'Sounding Room'};
const qs = new URLSearchParams(location.search);
const dir = Object.hasOwn(directions,qs.get('direction')) ? qs.get('direction') : 'tideglass';
let view = qs.get('view') === 'expedition' ? 'expedition' : 'profile';
const app=document.querySelector('main'), modal=document.querySelector('dialog');
const drawings={
 mark:'<path d="m12 1 3 7 7 4-7 3-3 8-3-8-7-3 7-4Z"/><path d="m12 5 0 14M5 12h14"/>',
 fork:'<path d="M6 3v6a6 6 0 0 0 12 0V3M12 15v7M9 2v6m6-6v6"/>',
 arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
 water:'<path d="M2 8q4 4 8 0t8 0q2 2 4 1M2 13q4 4 8 0t8 0q2 2 4 1M2 18q4 4 8 0t8 0q2 2 4 1"/>',
 map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3Z M9 2v17m6-14v17"/>',
 book:'<path d="M3 3h13a4 4 0 0 1 4 4v14H7a4 4 0 0 1-4-4V3Zm0 14c0-2 2-3 4-3h13M7 3v11"/>',
 link:'<path d="M8 15 5 18a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m7-2 3-3a3 3 0 0 1 4 4l-4 4a3 3 0 0 1-4 0m-8 4L17 7"/>',
 wave:'<path d="M1 12h4l3-8 4 16 4-13 3 5h4"/>',
 pin:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
 guard:'<path d="m12 2 8 4v5c0 5-4 8-8 11-4-3-8-6-8-11V6Z"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>'
};
const icon=(name,size=22)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">'+drawings[name]+'</svg>';
const brand='<span class="brand">'+icon('mark',25)+' Nexus</span>';
const link=(newView,label,ic)=>'<a class="launch" href="?direction='+dir+'&view='+newView+'">'+label+icon(ic)+'</a>';
const sheetButton=(key,label,ic,cl='')=>'<button class="'+cl+'" data-detail="'+key+'">'+(ic?icon(ic):'')+'<span>'+label+'</span></button>';
const image=(src,alt)=>'<img class="scene" src="assets/'+src+'.webp" alt="'+alt+'">';
const portrait=()=>image('bellwater-discovery-640','Field cartographer in a copper mantlet above the tidal lock');
const encounter=()=>image('bellwater-encounter-960','Shell-backed Bellmantle surfacing between water-worn walls');
const mapSvg='<svg class="mapdraw" aria-hidden="true" viewBox="0 0 360 115" fill="none"><g stroke="currentColor" opacity=".36"><path d="M-10 80Q40 42 91 62t84-10 80-22 100-35M-10 91Q40 53 91 73t84-10 80-22 100-35M-10 99Q40 64 91 83t84-10 80-22 100-35M-10 41Q40 1 91 22t79-10 80-22M-10 31Q40 -9 91 12t79-10"/></g><path d="m40 70 60-22 46 10 70-13 25-17 68 1" stroke="currentColor" stroke-dasharray="3 5"/><g stroke="currentColor"><circle cx="40" cy="70" r="6"/><circle cx="216" cy="45" r="5"/><circle cx="309" cy="29" r="6"/></g></svg>';
const head=(section)=>'<header>'+brand+'<span class="section">'+section+'</span></header>';
const kit=()=>sheetButton('fork','Sounding fork','fork','kit')+sheetButton('leyla','Leyla · Flow','water','kit');
const acts=()=>sheetButton('pulse','Sound pulse','wave','kit')+sheetButton('guard','Brace','guard','kit');
const launch=()=>link('expedition','Enter Bellwater','arrow');
const back=()=>link('profile','Return to passport','back');
function tide(profile){return head(profile?'Field passport':'Expedition')+(profile?
 '<div class="fullphoto">'+portrait()+'</div><div class="caption"><span class="spine">Arcanea / Bellwater</span><div class="kicker"><i></i> Explorer</div><h1>Field<br><em>cartographer</em></h1><p>Keeper of the sounding fork</p></div><section class="dock"><div class="kitrow">'+kit()+'</div>'+launch()+'</section>':
 '<div class="fullphoto monster">'+encounter()+'</div><div class="caption"><span class="spine">Arcanea / Lower sluice</span><div class="kicker"><i></i> Encounter</div><h1>The<br><em>Bellmantle</em></h1><p>Watch the ripple. Brace as its shell rises.</p></div><section class="dock"><div class="kitrow">'+acts()+'</div>'+back()+'</section>');}
function folio(profile){return head(profile?'Field passport':'Expedition')+'<article class="leaf"><div class="folio-title"><span class="kicker">'+(profile?'Bellwater / Field register':'Bellwater / Lower sluice')+'</span><h1>'+(profile?'The cartographer':'The Bellmantle')+'</h1></div><figure>'+(profile?portrait():encounter())+'<figcaption><b>'+(profile?'Portrait':'Habitat')+'</b><span>'+(profile?'North lock, Bellwater':'Lower sluice, Bellwater')+'</span></figcaption></figure><div class="maparea">'+mapSvg+'<span>'+(profile?'North lock':'Approach')+'</span><span>Lower sluice</span></div><div class="ruled">'+(profile?kit():acts())+'</div>'+(profile?launch():back())+'</article>';}
const waveform=Array.from({length:62},(_,i)=>{const h=5+Math.abs(Math.sin(i*.43)*Math.cos(i*.123))*31+Math.abs(Math.cos(i*.233))*7;return '<i style="height:'+h.toFixed(0)+'px"></i>'}).join('');
function sounding(profile){return head(profile?'Field passport':'Expedition')+'<div class="soundtitle"><span class="live"></span><span class="kicker">'+(profile?'Survey instrument':'Acoustic encounter')+'</span><h1>'+(profile?'Cartographer':'Bellmantle')+'</h1></div><div class="scope">'+(profile?portrait():encounter())+'<span class="optics"></span><span class="reticle"></span><span class="scope-label">'+(profile?'North lock':'Lower sluice')+'</span></div><div class="monitor"><div class="waveform">'+waveform+'</div><div class="readout"><span>'+(profile?'Fork resonance':'Shell resonance')+'</span><b>'+(profile?'Reference tone':'Rising')+'</b></div></div><div class="controls"><div class="kitrow">'+(profile?kit():acts())+'</div>'+(profile?launch():back())+'</div>';}
app.className=dir+' '+view;app.innerHTML=({tideglass:tide,folio:folio,sounding:sounding}[dir])(view==='profile');
if(view==='expedition'){
 const route=document.createElement('div');route.className='route';
 route.innerHTML='<svg aria-hidden="true" viewBox="0 0 300 98" preserveAspectRatio="none"><path d="M29 78 105 52 162 65 239 28" stroke="currentColor" stroke-width="2" stroke-dasharray="4 5" fill="none"/><circle cx="29" cy="78" r="8" fill="#f4d89e" stroke="#101916" stroke-width="3" class="position"/><g stroke="#f4d89e" stroke-width="2" fill="#21312c"><path d="m239 17 11 11-11 11-11-11z"/><path d="M239 24v6m0 2v1"/></g></svg><span class="player-text">You</span><span class="threat-text">Shell wake</span><button class="move">Step to refuge '+icon('arrow',15)+'</button>';
 const stage=app.querySelector('.fullphoto,.scope,figure');if(dir==='tideglass')app.append(route);else stage.append(route);route.querySelector('.move').onclick=e=>{route.classList.toggle('stepped');e.currentTarget.innerHTML=(route.classList.contains('stepped')?'Return to stair ':'Step to refuge ')+icon('arrow',15);};
}
const details={
 fork:['Carried equipment','Sounding fork','Strike brass against the lock rail to hear the water return. The cartographer carries this instrument on entry.'],
 leyla:['Guardian of Flow','Leyla','Leyla guards the Gate of Flow with Veloura. The explorer carries no Guardian rank.'],
 pulse:['Encounter study','Sound pulse','The water answers the fork. A ripple spreads toward the Bellmantle.'],
 guard:['Encounter study','Brace','Plant your feet on the wet stair and let the shell wake pass.']
};
app.addEventListener('click',e=>{let b=e.target.closest('[data-detail]');if(!b)return;let [meta,title,copy]=details[b.dataset.detail];document.querySelector('#sheet-meta').textContent=meta;document.querySelector('#sheet-title').textContent=title;document.querySelector('#sheet-copy').textContent=copy;modal.showModal()});
modal.querySelectorAll('button').forEach(b=>b.onclick=()=>modal.close());modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
