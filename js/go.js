// Short-link hop for /us/ and /class/: sends the visitor to ../?mode=<mode>, keeping every other
// URL parameter (src above all) and the #hash. It waits up to 1.5 s so the anonymous,
// cookieless visit counter (kv-track.js, kids mode) can count the hop first.
(function () {
  var me = document.currentScript;
  var mode = (me && me.getAttribute('data-mode')) || 'eu';
  var target = '../?mode=' + mode;
  try {
    var q = new URLSearchParams(location.search);
    q.set('mode', mode);
    target = '../?' + q.toString();
  } catch (e) { /* old browser: plain link */ }
  target += location.hash || '';
  var a = document.getElementById('go');
  if (a) a.setAttribute('href', target);
  var t0 = Date.now(), done = false;
  function go() { if (!done) { done = true; location.replace(target); } }
  (function wait() {
    if (window.umami && window.umami.track) { setTimeout(go, 400); return; }
    if (Date.now() - t0 > 1500) { go(); return; }
    setTimeout(wait, 100);
  })();
})();
