// Contact form. With data-endpoint on the form (Google Apps Script, sites/edodaves-form/Code.gs) each message
// becomes a row in a Google Sheet plus an email. Without it, or if it does not answer, FormSubmit emails the inbox below.
(function () {
  const form = document.querySelector('.form');
  if (!form) return;
  const status = form.querySelector('.form__status');
  const button = form.querySelector('button');
  const sheet = form.dataset.endpoint;
  const inbox = 'edoardodaves.06@gmail.com';
  const NEXT = 8000;   // no answer after this long: also try the next route
  const LAST = 20000;  // how long the last route gets before we say it failed
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  // A plain form post: no preflight round trip. keepalive: it still goes out if the visitor leaves the page.
  async function post(url, data) {
    const r = await fetch(url, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams(data), keepalive: true });
    const out = await r.json();
    if (!r.ok || String(out.ok ?? out.success) !== 'true') throw new Error(out.message || r.status);
    return true;
  }

  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  // True once any route confirms. The sheet keeps one row per id, so asking it twice is safe.
  async function deliver(data) {
    const toSheet = { ...data, id: id() };
    const toInbox = { ...data, _subject: 'edodaves.com: ' + (data.interest || 'new message'), _template: 'table' };
    const viaInbox = () => post('https://formsubmit.co/ajax/' + encodeURIComponent(inbox), toInbox);
    const viaSheet = () => post(sheet, toSheet);
    const routes = sheet ? [viaSheet, viaSheet, viaInbox] : [viaInbox];
    const sent = [];
    for (let i = 0; i < routes.length; i++) {
      sent.push(routes[i]());
      const any = Promise.any(sent).catch(() => false);
      if (await Promise.race([any, wait(i === routes.length - 1 ? LAST : NEXT)])) return true;
    }
    return false;
  }

  function failed(data) {
    const mail = document.createElement('a');
    mail.className = 'inline';
    mail.textContent = 'send it by email';
    mail.href = 'mailto:' + inbox + '?subject=' + encodeURIComponent('edodaves.com: ' + (data.interest || 'new message')) +
      '&body=' + encodeURIComponent(data.message + '\n\n' + data.name + '\n' + data.contact);
    status.replaceChildren('Your message did not go through. Please try again, ', mail, ', or write to me on Instagram at @edodvs.');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    if (data._honey) return;
    delete data._honey;
    data.consent = 'yes';
    button.disabled = true;
    status.textContent = 'Sending…';
    const ok = await deliver(data);
    if (window.umami) umami.track(ok ? 'contact-sent' : 'contact-failed', { interest: data.interest || '' });
    if (ok) {
      form.reset();
      status.textContent = 'Thank you, your message is in. I’ll reply within 48 hours.';
    } else failed(data);
    button.disabled = false;
  });
})();
