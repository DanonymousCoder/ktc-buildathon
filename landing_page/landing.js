const waitlistForms = document.querySelectorAll('[data-waitlist-form]');
const apiBase = document.querySelector('meta[name="flowtrakka-api-base"]')?.content?.replace(/\/$/, '');
const menuButton = document.querySelector('.menu-button');
const mobileMenu = document.querySelector('.mobile-menu');
const menuOverlay = document.querySelector('.menu-overlay');
const menuClose = document.querySelector('.menu-close');

function setMenuOpen(open) {
  if (!menuButton || !mobileMenu || !menuOverlay) return;

  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  mobileMenu.setAttribute('aria-hidden', String(!open));
  mobileMenu.toggleAttribute('inert', !open);
  mobileMenu.classList.toggle('is-open', open);
  menuOverlay.classList.toggle('is-open', open);
  menuOverlay.hidden = !open;
  document.body.style.overflow = open ? 'hidden' : '';

  if (open) menuClose?.focus();
}

menuButton?.addEventListener('click', () => {
  setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
});

menuClose?.addEventListener('click', () => setMenuOpen(false));
menuOverlay?.addEventListener('click', () => setMenuOpen(false));

mobileMenu?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => setMenuOpen(false));
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    menuButton.focus();
  }
});

function initializeScrollReveals() {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const revealGroups = [
    { selector: '.hero-copy', variant: 'reveal-left' },
    { selector: '.hero-panel', variant: 'reveal-scale' },
    { selector: '.intro > *', variant: 'reveal-up' },
    { selector: '.features-heading > *', variant: 'reveal-up' },
    { selector: '.orbit-node', variant: 'reveal-fade' },
    { selector: '.orbit-detail', variant: 'reveal-fade' },
    { selector: '.footer-brand, .footer-nav, .footer-signup', variant: 'reveal-up' },
    { selector: '.privacy-hero > *', variant: 'reveal-up' },
    { selector: '.privacy-card > *', variant: 'reveal-up' },
  ];

  const revealElements = [];

  revealGroups.forEach(({ selector, variant }) => {
    document.querySelectorAll(selector).forEach((element, index) => {
      if (element.classList.contains('reveal-item')) return;
      element.classList.add('reveal-item', variant);
      element.style.setProperty('--reveal-delay', `${Math.min(index, 4) * 80}ms`);
      revealElements.push(element);
    });
  });

  document.body.classList.add('reveal-enabled');

  const revealObserver = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );

  revealElements.forEach(element => revealObserver.observe(element));
}

initializeScrollReveals();

waitlistForms.forEach(form => {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = new FormData(form);
    const email = String(data.get('email') || '').trim();
    const note = form.parentElement.querySelector('[role="status"]');
    const button = form.querySelector('button[type="submit"]');
    const originalButtonText = button?.textContent || 'Notify me';

    note?.classList.remove('is-error');

    if (!email) {
      note?.classList.add('is-error');
      if (note) note.textContent = 'Enter your email and we will keep you posted.';
      return;
    }

    if (!apiBase) {
      note?.classList.add('is-error');
      if (note) note.textContent = 'Waitlist service is not configured yet.';
      return;
    }

    form.setAttribute('aria-busy', 'true');
    if (button) {
      button.disabled = true;
      button.textContent = 'Sending...';
    }
    if (note) note.textContent = '';

    try {
      const response = await fetch(`${apiBase}/api/waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          source: form.dataset.waitlistSource || 'landing-page',
        }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.ok !== true) {
        throw new Error(result.error || 'waitlist_subscription_failed');
      }

      if (note) note.textContent = form.dataset.success || 'You are on the list. We will keep you posted.';
      form.reset();
      if (form.dataset.redirect) window.location.assign(form.dataset.redirect);
    } catch {
      note?.classList.add('is-error');
      if (note) note.textContent = 'We could not save your email. Please try again.';
    } finally {
      form.removeAttribute('aria-busy');
      if (button) {
        button.disabled = false;
        button.textContent = originalButtonText;
      }
    }
  });
});

// Anonymous visit counts for the FlowTrakka reach dashboard: a random id for this browser, sent
// once per page view and once per click on "Open the web app" or "Add the Chrome extension",
// with where the visit came from as a host name (the server turns it into a fixed label).
// Nothing is sent when Do Not Track or Global Privacy Control is on. See privacy.html.
(function countVisit() {
  const base = document.querySelector('meta[name="flowtrakka-metrics-base"]')?.content?.replace(/\/$/, '');
  const optedOut = navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  if (!base || optedOut) return;

  let id;
  try {
    id = localStorage.getItem('ft_landing_id');
    if (!id || !/^[A-Za-z0-9_-]{16,64}$/.test(id)) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      id = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      localStorage.setItem('ft_landing_id', id);
    }
  } catch {
    return; // storage blocked: don't count rather than count every view as a new visitor
  }

  const send = body => {
    const json = JSON.stringify({ anon_id: id, ...body });
    const url = `${base}/api/metrics/landing`;
    // text/plain keeps this a simple request (no CORS preflight), and a beacon still goes out
    // when the click opens another page.
    try {
      if (navigator.sendBeacon?.(url, new Blob([json], { type: 'text/plain' }))) return;
    } catch {}
    fetch(url, { method: 'POST', body: json, keepalive: true, mode: 'no-cors' }).catch(() => {});
  };

  const utm = new URLSearchParams(location.search).get('utm_source');
  let referrer = '';
  try {
    const host = document.referrer ? new URL(document.referrer).hostname : '';
    if (host !== location.hostname) referrer = host;
  } catch {}
  send({ kind: 'view', source: utm || referrer });

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const href = link.href;
    const target = href.startsWith('https://flowtrakka-pwa.vercel.app') ? 'app'
      : href.startsWith('https://chromewebstore.google.com/') ? 'extension' : '';
    if (target) send({ kind: 'click', target });
  });
})();

