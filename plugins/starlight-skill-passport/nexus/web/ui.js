/* Local passport presentation. Provider and verifier contracts live in the adapters. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const label = value => String(value ?? '').replace(/[-_]/g, ' ').replace(/^./, s => s.toUpperCase());
  const providerName = value => ({github:'GitHub', suno:'Suno', figma:'Figma', higgsfield:'Higgsfield', steam:'Steam', canva:'Canva', chatgpt:'ChatGPT', gencreator:'GenCreator'})[value] || label(value);
  const domainName = value => ({creative:'Creative production', gaming:'Gaming', education:'Education', engineering:'Engineering'})[value] || label(value);
  const make = (tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined) el.textContent = value;
    return el;
  };
  const setText = (id, value) => { $(id).textContent = value; };
  const safeLink = value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
    } catch { return null; }
  };
  let timer;
  function notice(message, error = false) {
    clearTimeout(timer);
    const node = $('notice');
    node.setAttribute('role', error ? 'alert' : 'status');
    node.textContent = message;
    node.classList.add('visible');
    timer = setTimeout(() => node.classList.remove('visible'), error ? 10000 : 5000);
  }
  let p;
  try { p = window.Nexus.open(); }
  catch (e) {
    const message = 'Passport unavailable. ' + e.message;
    notice(message, true);
    $('artifact-list').append(make('p','',message));
    document.querySelectorAll('main button, main input, .portable button, .view-switch button').forEach(el => el.disabled = true);
    return;
  }
  window.passport = p;
  let mode = 'starlight', filter = 'all', editingRevision;
  const preference = 'starlight.nexus.preferences.mode';
  try { if (localStorage.getItem(preference) === 'arcanea') mode='arcanea'; } catch {}
  function setMode(next) {
    mode = next;
    try { localStorage.setItem(preference,next); } catch {}
    paintProfile(p.view());
    try { p.record('mode_' + next); } catch(e) { notice(e.message, true); }
  }
  function paintProfile(state) {
    const arcanea = mode === 'arcanea';
    document.documentElement.dataset.mode = mode;
    if (document.documentElement.dataset.screen === 'passport') document.querySelector('meta[name=theme-color]').content = arcanea ? '#101b1a' : '#f4f3ec';
    document.querySelectorAll('[data-view]').forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.view === mode)));
    setText('profile-label', arcanea ? 'Arcanea · Local sample passport' : 'Starlight · Local sample passport');
    setText('profile-name', arcanea ? state.identity.arcaneaName : state.identity.name);
    setText('profile-role', arcanea ? 'Realm identity of ' + state.identity.name : state.identity.title);
    const hero = $('hero-action');
    hero.replaceChildren(document.createTextNode(arcanea ? 'Enter expedition ' : 'Open portfolio '), make('span','action-arrow down'));
    hero.lastChild.setAttribute('aria-hidden','true');
    hero.href = arcanea ? '#expedition' : '#inventory';
    $('art-caption').textContent = arcanea ? 'Arcanea · Bellwater Sluice' : 'Starlight · Identity edition';
    $('cover-art').setAttribute('aria-label',arcanea ? 'A field cartographer holds a brass sounding fork beside the half-submerged bell at Bellwater Sluice.' : 'An embossed Starlight identity passport in forest green and gold.');
    setText('count-artifacts',state.artifacts.length);
    setText('count-members',state.swarm.members.length);
    setText('count-achievements',state.achievements.length);
  }
  document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click',() => {
    if (mode === btn.dataset.view) return;
    if (activeRoute === 'starlight' || activeRoute === 'arcanea') {
      navigate(btn.dataset.view, btn);
    } else setMode(btn.dataset.view);
  }));
  function showPanel(button, panel, visible) {
    panel.hidden = !visible;
    button.setAttribute('aria-expanded',String(visible));
  }
  $('import-toggle').addEventListener('click',() => {
    const open = $('import-panel').hidden;
    showPanel($('import-toggle'),$('import-panel'),open);
    if (open) $('github-url').focus();
  });
  function empty(text, hint) {
    const wrap = make('div','empty');
    const icon = make('span','empty-icon','◇');
    icon.setAttribute('aria-hidden','true');
    const copy = make('div');
    copy.append(make('strong','',text),make('p','',hint));
    wrap.append(icon,copy);
    return wrap;
  }
  function artifactEntry(artifact, expanded) {
    const entry = make('details','record');
    entry.dataset.artifactId = artifact.id;
    entry.open = expanded.has(artifact.id);
    const head = make('summary');
    const text = make('span','row-copy');
    text.append(make('strong','',artifact.title),make('small','',providerName(artifact.provider) + ' · ' + label(artifact.kind)));
    const plus = make('span','control-icon','+'); plus.setAttribute('aria-hidden','true');
    head.append(text,plus);
    const meta = make('div','record-meta');
    const verification = {'user-declared':'User-supplied reference','connector-snapshot':'Connector metadata snapshot','provider-verified':'Verified with provider'}[artifact.evidence] || label(artifact.evidence);
    meta.append(make('p','',verification + ' · ' + label(artifact.visibility)),
      make('p','','Ownership ' + (artifact.ownership || 'unverified') + '. License ' + (artifact.license || 'unspecified') + '.'),
      make('p','','Metadata reference only. Redistribution permission has not been established.'));
    if (artifact.ownerAttribution) meta.append(make('p','','Source attribution · ' + artifact.ownerAttribution));
    const actions = make('div','record-actions');
    const href = safeLink(artifact.url);
    if (href) {
      const source = make('a','','Open source');
      source.href = href; source.target='_blank'; source.rel='noopener noreferrer';
      actions.append(source);
    }
    const remove = make('button','text-action','Remove reference');
    remove.type = 'button';
    remove.addEventListener('click',() => {
      if (window.confirm('Remove this reference from your device? The original artifact stays with its provider.')) {
        try { p.forgetArtifact(artifact.id); notice('Reference removed.'); } catch(e) { notice(e.message,true); }
      }
    });
    actions.append(remove); meta.append(actions);
    if (window.NexusHandoff && ['github','suno','higgsfield','steam','chatgpt','figma','canva','gencreator'].includes(artifact.provider)) {
      const handoff=make('details','format-note'), links=make('div','handoff-actions');
      handoff.append(make('summary','','Export reference'),make('p','','Each file contains the provider, the artifact type and a fresh reference ID. The original title, URL and account stay on this device.'));
      for (const dest of ['memory','atlas']) {
        const btn=make('button','button secondary',dest==='memory'?'Memory handoff':'Atlas note'); btn.type='button';
        btn.addEventListener('click',async()=>{
          try {const packet=await window.NexusHandoff.prepare(artifact,dest);download(packet.filename,packet.mime,packet.text);notice('Reference downloaded.');}
          catch(e) {notice(e.message,true);}
        });
        links.append(btn);
      }
      handoff.append(links);meta.append(handoff);
    }
    entry.append(head,meta);
    return entry;
  }
  function paintInventory(state) {
    const container = $('artifact-list');
    const expanded = new Set([...container.querySelectorAll('details[open]')].map(el => el.dataset.artifactId));
    const selected = filter === 'creative' ? state.portfolio : state.artifacts;
    $('inventory-filters').hidden = !state.artifacts.length;
    document.querySelectorAll('[data-filter]').forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.filter === filter)));
    container.replaceChildren(...selected.map(a => artifactEntry(a,expanded)));
    if (!selected.length) container.append(empty(filter === 'creative' ? 'No creative works yet' : 'Your inventory is empty',filter === 'creative' ? 'Import a work from a supported creative provider.' : 'Import a source record to add the first artifact.'));
  }
  document.querySelectorAll('[data-filter]').forEach(btn => btn.addEventListener('click',() => {filter = btn.dataset.filter; paintInventory(p.view());}));
  async function runImport(control, task) {
    control.disabled = true;
    try {
      const before = p.view();
      const result = await task();
      if (!result) return;
      const existing = [...before.artifacts,...before.achievements].some(a => a.id === result.id);
      filter = 'all'; render();
      notice(existing ? 'Already in your passport.' : (result.type === 'achievement' ? 'Outcome accepted. ' : 'Imported. ') + result.title);
      if (result.type === 'artifact') {
        const entry = [...$('artifact-list').querySelectorAll('details')].find(el => el.dataset.artifactId===result.id);
        if (entry) entry.open=true;
      }
    } catch(e) { notice(e.message || 'Import failed.',true); }
    finally { control.disabled=false; }
  }
  $('github-form').addEventListener('submit',event => {
    event.preventDefault();
    runImport(event.submitter || $('github-form').querySelector('button'),() => p.importGitHub($('github-url').value.trim()));
  });
  $('file-import').addEventListener('change',event => {
    const input = event.currentTarget, file = input.files[0];
    if (!file) return;
    runImport(input,async () => {
      if (file.size > 2000000) throw new Error('Select one artifact file under 2 MB.');
      let raw;
      try { raw = JSON.parse(await file.text()); } catch { throw new Error('This file is not valid JSON.'); }
      if (raw?.schema === 'starlight.receipt.v1') return p.importAcceptedReceipt(raw);
      if (raw?.schemaVersion === 'source-snapshot.v1') {
        const title = raw.source?.title;
        if (typeof title !== 'string' || !title.trim() || title.length > 500 || /[\p{Cc}\p{Bidi_Control}]/u.test(title)) throw new Error('Choose a GenCreator receipt with a readable source title.');
        if (!window.confirm('Save “' + title + '” on this device? Only its title, kind, revision fingerprint and eligible public link will be retained.')) return null;
        return p.importFile(raw,{allowGenCreator:true});
      }
      return p.importFile(raw);
    }).finally(() => {input.value='';});
  });
  function paintCrew(swarm) {
    setText('crew-title',swarm.name); setText('crew-desc',swarm.description || '');
    const el = $('crew-members'); el.replaceChildren();
    swarm.members.forEach(member => {
      const card = make('div','member');
      const initials = member.name.split(/\s+/u).slice(0,2).map(word => [...word][0]).join('');
      const badge = make('span','member-badge',initials); badge.setAttribute('aria-hidden','true');
      const content = make('div');
      content.append(make('span','member-name',member.name),make('span','member-role',member.role));
      card.append(badge,content); el.append(card);
    });
    if (!swarm.members.length) el.append(make('p','lede','Add a member to this swarm.'));
  }
  function addMemberField(member) {
    const wrap=make('div','member-field');
    if (member?.id) wrap.dataset.id=member.id;
    const field=(title,key,max) => {
      const node=make('label','',title), input=make('input');
      input.type='text'; input.dataset.field=key; input.maxLength=max; input.required=true; input.value=member?.[key] || '';
      node.append(input);wrap.append(node);
      return input;
    };
    const name=field('Agent name','name',80); field('Role','role',100);
    const remove=make('button','button secondary remove','×');
    remove.type='button';remove.setAttribute('aria-label','Remove member row');
    remove.addEventListener('click',() => {wrap.remove();$('member-add').focus();});
    wrap.append(remove);$('member-fields').append(wrap);return name;
  }
  function closeCrew() { showPanel($('crew-edit'),$('crew-form'),false); $('crew-edit').focus(); }
  $('crew-edit').addEventListener('click',() => {
    if (!$('crew-form').hidden) {closeCrew();return;}
    const swarm=p.view().swarm;
    editingRevision=swarm.revision;
    $('swarm-name').value=swarm.name;$('swarm-description').value=swarm.description || '';
    $('member-fields').replaceChildren();swarm.members.forEach(addMemberField);
    showPanel($('crew-edit'),$('crew-form'),true);$('swarm-name').focus();
  });
  $('member-add').addEventListener('click',() => {
    if ($('member-fields').children.length>=16) {notice('A swarm supports up to 16 members.',true);return;}
    addMemberField().focus();
  });
  $('swarm-cancel').addEventListener('click',closeCrew);
  $('crew-form').addEventListener('submit',event => {
    event.preventDefault();
    const members=[...$('member-fields').children].map(row => ({
      ...(row.dataset.id ? {id:row.dataset.id} : {}),
      name:row.querySelector('[data-field=name]').value,role:row.querySelector('[data-field=role]').value
    }));
    try { p.saveSwarm({revision:editingRevision,name:$('swarm-name').value,description:$('swarm-description').value,members});closeCrew(); notice('Swarm profile saved.'); }
    catch(e) {notice(e.message,true);}
  });
  function paintMastery(state) {
    const container=$('mastery-list');
    const expanded=new Set([...container.querySelectorAll('details[open]')].map(el=>el.dataset.domain));
    container.replaceChildren();
    for (const [domain,path] of Object.entries(state.progress)) {
      const entry=make('details','mastery');entry.dataset.domain=domain;entry.open=expanded.has(domain);
      const head=make('summary'),meter=make('span','progress-meter'),fill=make('span'),plus=make('span','control-icon','+');
      const next=path.mastery.find(m=>!m.unlocked);
      const percent=next ? Math.min(100,Math.max(0,path.xp / next.threshold * 100)) : 100;
      fill.style.width=percent+'%';meter.setAttribute('aria-hidden','true');plus.setAttribute('aria-hidden','true');meter.append(fill);
      head.append(make('span','mastery-title',domainName(domain)),meter,make('span','xp',path.xp+' XP'),plus);
      const detail=make('div','mastery-detail');const list=make('ol');
      path.mastery.forEach(m=>list.append(make('li',m.unlocked?'unlocked':'',m.name+' · '+m.threshold+' XP · '+(m.unlocked?'Unlocked':'Locked'))));
      detail.append(make('p','',path.requirement+'.'),list);entry.append(head,detail);container.append(entry);
    }
    setText('guild-line',state.guild.name+' · Level '+state.guild.level+' · '+state.guild.xp+' guild XP');
    const wins=$('achievement-list');wins.replaceChildren();
    state.achievements.forEach(a=>wins.append(make('p','',a.title+' · '+a.xp+' '+domainName(a.domain)+' XP · '+label(a.evidence))));
  }
  function paintActivity(state) {
    const el=$('activity-list');el.replaceChildren();
    state.events.slice(0,8).forEach(e=>{
      const row=make('div','activity-row'),time=make('time');
      time.dateTime=e.at;
      time.textContent=new Date(e.at).toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'});
      row.append(make('strong','',label(e.type)),time);el.append(row);
    });
    if (!state.events.length) el.textContent='Activity will appear after your first action.';
  }
  const destinations = Object.freeze({
    discover: ['discover','discovery-title'], passport: ['passport','profile-name'],
    starlight: ['passport','profile-name'], arcanea: ['passport','profile-name'],
    inventory: ['passport','inventory-title'], crew: ['passport','crew-title'], mastery: ['passport','mastery-title'],
    expedition: ['expedition','expedition-title'], play: ['expedition','expedition-title']
  });
  const routeFromLocation = () => {
    const name = location.hash.slice(1);
    return Object.hasOwn(destinations,name) ? name : 'discover';
  };
  let activeRoute = null, game;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const gameOptions = {passport: p, onMastery: () => navigate('mastery')};
  function paintSession(state, provided) {
    const status = provided || game?.getStatus?.() || window.NexusExpedition?.status?.(gameOptions);
    const earned = state.achievements.find(a => a.domain === 'gaming' && a.missionId === 'arcanea.bellwater.sluice.v1');
    const statusText = {fresh:'Ready to descend','in-progress':'Expedition in progress',complete:'Crossing complete',failed:'Returned to shore'};
    setText('run-state',statusText[status?.status] || 'Ready to descend');
    setText('run-detail',status && status.status !== 'fresh' ? status.label + ' · saved here' : 'Local expedition session');
    setText('first-crossing',earned ? earned.xp + ' XP earned' : window.Nexus.policy.gaming.xp + ' gaming XP');
    setText('crossing-detail',earned ? 'Verified crossing in this passport' : 'Awarded after replay verification');
    setText('play-label',status?.status === 'in-progress' ? 'Resume Bellwater' : status?.status === 'complete' ? 'Revisit Bellwater' : 'Play Bellwater');
  }
  function showRoute(name, saved = null, initial = false, traversal = false) {
    const [screen, headingId] = destinations[name];
    const previous = activeRoute ? destinations[activeRoute][0] : null;
    activeRoute = name;
    for (const id of ['discover','passport','expedition']) $(id).hidden = id !== screen;
    document.documentElement.dataset.screen = screen;
    if ((name === 'starlight' || name === 'arcanea') && name !== mode) setMode(name);
    document.querySelector('meta[name=theme-color]').content = screen === 'passport' && mode === 'starlight' ? '#f4f3ec' : '#0c1919';
    document.title = ({discover:'Bellwater Sluice',passport:'Identity passport',expedition:'Play Bellwater Sluice'})[screen] + ' · Nexus Field Journal';
    document.querySelectorAll('[data-nav]').forEach(link => {
      if (link.dataset.nav === screen) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    document.querySelector('.skip').href = '#' + headingId;
    if (screen === 'expedition' && !game) {
      if (window.NexusExpedition?.mount) game = window.NexusExpedition.mount($('expedition-mount'),gameOptions);
      else $('expedition-mount').textContent = 'The expedition module is unavailable.';
    }
    if (screen === 'passport' && previous !== 'passport') p.record('profile_opened');
    if (name === 'inventory') p.record('portfolio_opened');
    if (name === 'crew') p.record('swarm_opened');
    let focusNode = null;
    if (saved?.focusId) focusNode = $(saved.focusId);
    if (!focusNode || focusNode.closest('[hidden]')) focusNode = $(headingId);
    focusNode.tabIndex = focusNode.matches('a,button,input,select') ? focusNode.tabIndex : -1;
    function restorePosition() {
      if (activeRoute !== name) return;
      if (!initial || location.hash) focusNode.focus({preventScroll:true});
      if (Number.isFinite(saved?.scroll)) window.scrollTo(0, saved.scroll);
      else if (name === 'crew' || name === 'mastery' || name === 'inventory') $(name).scrollIntoView({block:'start'});
      else window.scrollTo(0,0);
    }
    // Fragment traversal performs default focus changes after the popstate handler.
    if (traversal) requestAnimationFrame(restorePosition);
    else restorePosition();
  }
  function navigate(name, trigger) {
    if (!Object.hasOwn(destinations,name)) return;
    if (activeRoute !== name) {
      if (trigger && !trigger.id) trigger.id = 'field-return-' + document.querySelectorAll('[id^=field-return-]').length;
      const previous = {...history.state,nexusView:{focusId:trigger?.id || '',scroll:scrollY}};
      history.replaceState(previous,'',location.href);
      history.pushState(null,'','#' + name);
    }
    showRoute(name);
  }
  document.addEventListener('click',event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const name = link.getAttribute('href').slice(1);
    if (Object.hasOwn(destinations,name)) {event.preventDefault();navigate(name,link);}
    else if (link.classList.contains('skip')) {
      event.preventDefault();const heading=$(name);heading.tabIndex=-1;heading.focus();
    }
  });
  window.addEventListener('popstate',()=>showRoute(routeFromLocation(),history.state?.nexusView,false,true));
  window.addEventListener('hashchange',()=>{
    if (routeFromLocation() !== activeRoute) showRoute(routeFromLocation(),history.state?.nexusView);
  });
  document.addEventListener('nexus:expedition',e => paintSession(p.view(),e.detail));
  function render() {
    const state=p.view();
    paintProfile(state);paintInventory(state);paintCrew(state.swarm);paintMastery(state);paintActivity(state);paintSession(state);
  }
  window.addEventListener('nexus:change',render);
  window.addEventListener('storage',event=>{if (!event.key || event.key.startsWith(window.Nexus.prefix)) {render();p.refreshSignedReceipts().catch(e=>notice(e.message,true));}});
  document.addEventListener('nexus:progress',render);
  function download(filename, mime, text) {
    const url=URL.createObjectURL(new Blob([text],{type:mime}));
    const a=make('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('export-form').addEventListener('submit',async event=>{
    event.preventDefault();
    try {
      const scope=$('export-scope').value;
      if (scope==='measurements') {await window.NexusMeasurement.download(p);notice('Device measurements downloaded.');return;}
      const complete=p.exportPassport(), state=p.view();
      const subset=scope==='portfolio'?state.portfolio:scope==='swarm'?state.swarm:state.achievements;
      const data=scope==='passport'?complete:{schemaVersion:'starlight.nexus.export.v1',scope:'device',exportedAt:complete.exportedAt,[scope]:subset};
      download('nexus-'+scope+'.json','application/json',JSON.stringify(data,null,2));notice('Private export downloaded.');
    } catch(e) {notice(e.message,true);}
  });
  if (!location.pathname.includes('/gaming/') && !location.pathname.includes('/passport/') && !location.pathname.includes('/nexus/')) $('gaming-link').hidden=true;
  if (location.protocol==='file:') $('gaming-link').hidden=true;
  try {
    render();
    window.NexusPortfolio?.mount($('portfolio-shelf'),p);
    showRoute(routeFromLocation(),null,true);
    Promise.resolve(p.ready).then(render).catch(e=>notice(e.message,true));
  } catch(e) {notice(e.message,true);}
})();
