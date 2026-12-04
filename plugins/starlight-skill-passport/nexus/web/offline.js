/* No provider data or personal records enter the offline asset cache. */
(() => {
  'use strict';
  const button = document.getElementById('keep-offline');
  const status = document.getElementById('offline-status');
  if (!button || !status || !window.isSecureContext || !('serviceWorker' in navigator) ||
      !('caches' in window) || location.protocol === 'file:') return;
  const scope = new URL('./', location.href);
  const scriptURL = new URL('offline-worker.js', scope).href;
  async function existing() {
    const reg = await navigator.serviceWorker.getRegistration(scope.href);
    return reg?.scope === scope.href && [reg.active, reg.installing, reg.waiting].some(
      worker => worker?.scriptURL === scriptURL
    ) ? reg : null;
  }
  async function saved() {
    const prefix = 'nexus-offline:' + scope.pathname + ':';
    return (await existing())?.active && (await caches.keys()).some(key => key.startsWith(prefix));
  }
  function state(ready, message) {
    button.textContent = ready ? 'Remove offline download' : 'Save for offline play';
    status.textContent = message || (ready ? 'Bellwater is available offline on this device.' : '');
    button.disabled = false;
    button.hidden = false;
  }
  async function activate(reg) {
    if (reg.active) return;
    const worker = reg.installing || reg.waiting;
    if (!worker) throw Error('No installation in progress.');
    await new Promise((resolve, reject) => {
      function changed() {
        if (worker.state === 'activated' || worker.state === 'redundant') {
          worker.removeEventListener('statechange', changed);
          if (worker.state === 'activated') resolve();
          else reject(Error('The download did not finish.'));
        }
      }
      worker.addEventListener('statechange', changed);
      changed();
    });
  }
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      if (await saved()) {
        const reg = await existing();
        if (reg) await reg.unregister();
        for (const key of await caches.keys()) {
          if (key.startsWith('nexus-offline:' + scope.pathname + ':')) await caches.delete(key);
        }
        state(false, 'Offline files removed. Your passport and game progress are still on this device.');
        return;
      }
      status.textContent = 'Downloading the expedition and passport…';
      const reg = await navigator.serviceWorker.register(scriptURL, {scope: scope.href, updateViaCache: 'none'});
      await activate(reg);
      if (!await saved()) throw Error('Download unavailable.');
      state(true);
    } catch {
      state(false, 'Could not finish the offline download. Reconnect and try again.');
    }
  });
  saved().then(ready => state(ready)).catch(() => { button.hidden = true; });
})();
