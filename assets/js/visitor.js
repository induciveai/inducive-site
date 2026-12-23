(function () {
  var flag = 'inducive_internal';
  var choice = new URLSearchParams(location.search).get('me');
  var stored = false;
  try {
    if (choice === '1') localStorage.setItem(flag, '1');
    if (choice === '0') localStorage.removeItem(flag);
    stored = localStorage.getItem(flag) === '1';
  } catch (e) {
    stored = choice === '1';
  }
  var production = location.hostname === 'inducive.ai' || location.hostname === 'www.inducive.ai';
  window.inducive_internal = stored || navigator.webdriver === true || !production;
  window['ga-disable-G-Z2FFBD9T5H'] = window.inducive_internal;
})();
