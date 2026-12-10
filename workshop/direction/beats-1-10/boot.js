window.filmHostReady = (async () => {
  if (!navigator.serviceWorker) throw new Error('Open this player in a browser that supports service workers.');
  const script = new URL('media-worker.js', location.href);
  const workers = navigator.serviceWorker;
  await workers.register(script, { updateViaCache: 'none' });
  if (workers.controller?.scriptURL === script.href) return;
  await new Promise((resolve, reject) => {
    function ready() {
      if (workers.controller?.scriptURL !== script.href) return;
      clearTimeout(timer);
      workers.removeEventListener('controllerchange', ready);
      resolve();
    }
    const timer = setTimeout(() => {
      workers.removeEventListener('controllerchange', ready);
      reject(new Error('Could not start the media loader. Reload to try again.'));
    }, 15000);
    workers.addEventListener('controllerchange', ready);
    ready();
  });
})();
