(function () {
  var messages = {
    invalid: 'Enter a full email address, like name@example.com.',
    limited: 'Too many tries. Wait a minute and try again.',
    failed: 'That did not save. Try again, or email skein@inducive.ai.',
    done: 'Saved. We will send one note when it opens.'
  };
  var pattern = /^[^\s@<>()",;:]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

  document.querySelectorAll('form[data-signup]').forEach(function (form) {
    var input = form.elements.email;
    var button = form.querySelector('button');
    var status = form.querySelector('.cs-status');

    function show(kind) {
      status.textContent = messages[kind];
      status.setAttribute('data-state', kind === 'done' ? 'success' : 'error');
      input.setAttribute('aria-invalid', kind === 'invalid' ? 'true' : 'false');
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var email = input.value.trim();
      if (!pattern.test(email)) {
        show('invalid');
        input.focus();
        return;
      }
      button.disabled = true;
      fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email, company_url: form.elements.company_url.value, internal: window.inducive_internal === true })
      }).then(function (response) {
        if (response.status === 429) return show('limited');
        if (response.status === 400) return show('invalid');
        if (!response.ok) return show('failed');
        show('done');
        form.reset();
        if (window.gtag) window.gtag('event', 'sign_up', { method: 'cross_stitch_notify' });
      }).catch(function () {
        show('failed');
      }).finally(function () {
        button.disabled = false;
      });
    });
  });

  document.querySelectorAll('[data-sample]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (window.gtag) window.gtag('event', 'sample_download', { file_name: link.getAttribute('href').split('/').pop() });
    });
  });
})();
