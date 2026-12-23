(() => {
  const config = window.daymarkPinCounts;
  if (!config || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  document.addEventListener('click', event => {
    if (!event.isTrusted || event.defaultPrevented || !event.target.closest('a.dm-pin[href^="https://www.pinterest.com/pin/create/button/"]')) return;
    const {endpoint, post, token} = config;
    fetch(endpoint, {
      method: 'POST', mode: 'same-origin', credentials: 'omit', redirect: 'error',
      referrerPolicy: 'no-referrer', keepalive: true,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({post, token})
    }).catch(() => {});
  });
})();
