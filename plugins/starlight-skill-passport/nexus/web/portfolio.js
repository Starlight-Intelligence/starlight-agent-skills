/* Opt-in source shelf. Featured records stay outside the device inventory until saved. */
(function (root) {
  'use strict';
  const song = Object.freeze({
    id:'artifact:suno:1346ee88-26d9-4d48-9178-60d604576b27', title:'Stay A Little',
    url:'https://suno.com/song/1346ee88-26d9-4d48-9178-60d604576b27'
  });
  const commit = Object.freeze({
    id:'artifact:github:frankxai/skills:a6231a92f834f84b9b941c6e16840d62fd5d561a',
    url:'https://github.com/frankxai/skills/commit/a6231a92f834f84b9b941c6e16840d62fd5d561a'
  });
  const mounted = new WeakMap();
  function node(doc, tag, cls, text) {
    const el=doc.createElement(tag);
    if (cls) el.className=cls;
    if (text) el.textContent=text;
    return el;
  }
  function createShelf(container, passport, options = {}) {
    if (mounted.has(container)) return mounted.get(container);
    const doc = container.ownerDocument;
    const view = doc.defaultView || root;
    const make = (tag, cls, text) => node(doc,tag,cls,text);
    function original(label, url) {
      const anchor=make('a','pf-source-link',label); anchor.href=url;
      anchor.target='_blank'; anchor.rel='noopener noreferrer';
      anchor.setAttribute('aria-label',label+' (opens in a new tab)');
      return anchor;
    }
    function control(label, id, cls) {
      const button=make('button',cls,label);
      button.type='button'; button.id=id;
      return button;
    }
    function artwork(kind) {
      const art=make('div','pf-art pf-art-'+kind);
      art.setAttribute('aria-hidden','true');
      const pieces = kind==='record' ? ['vinyl','jacket','jacket-band','jacket-sun'] : ['tree','point','merge','hash'];
      for (const part of pieces) art.append(make('i','pf-'+part));
      return art;
    }
    const grid=make('div','pf-grid');
    const audio=make('article','pf-card pf-audio');
    audio.setAttribute('aria-label','Featured music source');
    const audioBody=make('div','pf-body');
    const audioTitle=make('h3','pf-title',song.title);
    audioBody.append(make('p','pf-byline','Music · Suno'), audioTitle, make('p','pf-credit','@frankx · 30 Nov 2026'));
    const saveSong=control('Save track reference','suno-example','pf-button');
    const audioActions=make('div','pf-actions');
    audioActions.append(saveSong,original('Open on Suno',song.url));
    audioBody.append(audioActions);
    audio.append(artwork('record'),audioBody);
    const code=make('article','pf-card pf-code');
    code.setAttribute('aria-label','Featured engineering source');
    const codeBody=make('div','pf-body');
    codeBody.append(make('p','pf-byline','Engineering · GitHub'),make('h3','pf-title','Skill quality evidence'),
      make('p','pf-credit','frankxai/skills · a6231a9'));
    const live=control('Import live commit','portfolio-live-commit','pf-button');
    const saveCommit=control('Save captured revision','snapshot-import','pf-inline');
    const codeActions=make('div','pf-actions');
    codeActions.append(live,original('Open on GitHub',commit.url));
    codeBody.append(codeActions);
    const offline=make('div','pf-offline');offline.append(saveCommit);
    codeBody.append(offline);code.append(artwork('branch'),codeBody);
    grid.append(audio,code);
    const status=make('p','pf-status');
    status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    container.replaceChildren(grid,status);
    let state, busy=false, closed=false;
    function sync() {
      if (closed) return;
      state=passport.view();
      const savedSong=state.artifacts.find(a=>a.id===song.id);
      const savedCommit=state.artifacts.find(a=>a.id===commit.id);
      saveSong.textContent=savedSong ? 'View saved track' : 'Save track reference';
      saveCommit.textContent=savedCommit ? 'View saved revision' : 'Save captured revision';
      live.textContent=busy ? 'Checking GitHub…' : savedCommit?.evidence==='provider-verified' ? 'Check source again' : 'Import live commit';
      live.disabled=busy;
    }
    function show(msg, error=false) {
      status.textContent=msg;
      status.dataset.tone=error ? 'error' : 'success';
    }
    function inspect(id) {
      if (typeof options.onInspect==='function') return options.onInspect(id);
      const list=doc.getElementById('artifact-list');
      const findEntry=()=>[...(list?.querySelectorAll('details[data-artifact-id]') || [])].find(el=>el.dataset.artifactId===id);
      let entry=findEntry();
      if (!entry) {doc.querySelector('#inventory-filters [data-filter="all"]')?.click();entry=findEntry();}
      if (entry) {entry.open=true;entry.querySelector('summary')?.focus();}
    }
    function save(id, saveFn, message) {
      try {
        if (state.artifacts.some(a=>a.id===id)) {inspect(id);return;}
        const ref=saveFn(); sync(); show(message); options.onImported?.(ref);
      } catch(error){show(error.message || 'Unable to save the reference on this device.',true);}
    }
    saveSong.addEventListener('click',()=>save(song.id,()=>passport.importSunoSnapshot(),'Suno reference saved on this device. Audio stays on Suno.'));
    saveCommit.addEventListener('click',()=>save(commit.id,()=>passport.importSnapshot(),'Captured GitHub revision saved on this device.'));
    live.addEventListener('click',async()=>{
      if (busy) return;
      busy=true;sync();show('Retrieving the public commit from GitHub.');
      try {
        const ref=await passport.importGitHub(commit.url);
        show('GitHub confirmed the revision. Its reference is saved on this device.');
        options.onImported?.(ref);
      } catch {
        show('GitHub could not confirm this revision. Open the original or save the captured revision.',true);
      } finally {busy=false;sync();}
    });
    view.addEventListener('nexus:change',sync);
    view.addEventListener('storage',sync);
    sync();
    const api={sync,destroy() {
      closed=true;view.removeEventListener('nexus:change',sync);view.removeEventListener('storage',sync);
      mounted.delete(container);container.replaceChildren();
    }};
    mounted.set(container,api);
    return api;
  }
  const api=Object.freeze({mount:createShelf});
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.NexusPortfolio=api;
})(globalThis);
