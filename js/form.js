// Contact form: sent by FormSubmit to the inbox below.
(function () {
  const form = document.querySelector('.form');
  if (!form) return;
  const status = form.querySelector('.form__status');
  const button = form.querySelector('button');
  const endpoint = 'https://formsubmit.co/ajax/' + encodeURIComponent('edoardodaves.06@gmail.com');
  const failed = 'Your message did not go through. Please try again, or write to me on Instagram at @edodvs.';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    if (data._honey) return;
    delete data._honey;
    data.consent = 'yes';
    data._subject = 'edodaves.com: ' + (data.interest || 'new message');
    data._template = 'table';
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok || String(out.success) !== 'true') throw new Error(out.message || r.status);
      form.reset();
      if (window.umami) umami.track('contact-sent', { interest: data.interest || '' });
      status.textContent = 'Thank you, your message is in. I’ll reply within 48 hours.';
    } catch (_) {
      status.textContent = failed;
    }
    button.disabled = false;
  });
})();
