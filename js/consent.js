// Consentement à la mesure d'audience (Google Analytics).
// Google Analytics n'est chargé qu'après un clic sur « Accepter ».
// Le choix est conservé 6 mois, puis redemandé (recommandation CNIL).
(function () {
  'use strict';

  const GA_ID = 'G-EYK33DVNEX';
  const STORAGE_KEY = 'devmatch-consent';
  const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 182; // environ 6 mois

  function readChoice() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
      if (!saved || (saved.value !== 'granted' && saved.value !== 'denied')) return null;
      if (Date.now() - saved.date > MAX_AGE_MS) return null;
      return saved.value;
    } catch (error) {
      return null;
    }
  }

  function saveChoice(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ value, date: Date.now() }));
    } catch (error) {
      // Stockage indisponible : le choix sera redemandé à la prochaine visite.
    }
  }

  let analyticsLoaded = false;

  function loadAnalytics() {
    window[`ga-disable-${GA_ID}`] = false;
    if (analyticsLoaded) return;
    analyticsLoaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);
  }

  function disableAnalytics() {
    window[`ga-disable-${GA_ID}`] = true;

    // Supprime les cookies Google Analytics déjà déposés.
    const domains = ['', window.location.hostname, `.${window.location.hostname}`];
    document.cookie.split(';').forEach((cookie) => {
      const name = cookie.split('=')[0].trim();
      if (!name.startsWith('_ga')) return;
      domains.forEach((domain) => {
        document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
      });
    });
  }

  let banner = null;

  function hideBanner() {
    if (banner) banner.hidden = true;
  }

  function showBanner() {
    if (!banner) {
      banner = document.createElement('div');
      banner.className = 'consent-banner';
      banner.setAttribute('role', 'region');
      banner.setAttribute('aria-label', 'Gestion des cookies');
      banner.innerHTML = `
        <p>
          Nous aimerions utiliser Google Analytics pour mesurer la fréquentation du site.
          Tu peux accepter ou refuser, et changer d'avis à tout moment via
          « Gérer les cookies » en bas de page.
          <a href="/confidentialite/">En savoir plus</a>
        </p>
        <div class="consent-actions">
          <button type="button" class="btn btn-secondary" data-consent="denied">Refuser</button>
          <button type="button" class="btn btn-secondary" data-consent="granted">Accepter</button>
        </div>
      `;
      banner.addEventListener('click', (event) => {
        const button = event.target.closest('[data-consent]');
        if (!button) return;

        const value = button.dataset.consent;
        saveChoice(value);
        hideBanner();
        if (value === 'granted') {
          loadAnalytics();
        } else {
          disableAnalytics();
        }
      });
      document.body.appendChild(banner);
    }
    banner.hidden = false;
  }

  function init() {
    const choice = readChoice();
    if (choice === 'granted') {
      loadAnalytics();
    } else if (choice === null) {
      showBanner();
    }

    document.querySelectorAll('[data-consent-open]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        showBanner();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
