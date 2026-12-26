// Google Analytics 4 for both pages. The measurement ID is set here, and nowhere else.
// Without it, nothing is loaded or sent, and the notice in the footer is not shown.
const MEASUREMENT_ID = 'G-H3R06HJGMB';
const SITE_HOST = 'anpigon.github.io'; // local copies are not counted

const NOTICE = {
  en: 'This site uses Google Analytics to count visits and clicks on its links.',
  ko: '이 사이트는 방문 수와 링크 클릭 수를 알기 위해 Google Analytics를 사용합니다.',
};

/** The event for a link, or undefined when its clicks are not counted. */
function eventFor(href) {
  if (href.startsWith('obsidian://show-plugin')) return 'install_click';
  if (href.startsWith('https://community.obsidian.md/')) return 'directory_click';
  if (href.startsWith('https://github.com/')) return 'github_click';
}

function start() {
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments); // gtag.js reads `arguments` objects, not arrays
  }
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.append(script);

  // Only the address of the link is sent, never text that a visitor typed.
  document.addEventListener('click', event => {
    const href = event.target.closest?.('a[href]')?.href;
    const name = href && eventFor(href);
    if (name) gtag('event', name, { link_url: href });
  });

  const notice = document.createElement('p');
  notice.className = 'footer-note';
  notice.textContent = NOTICE[document.documentElement.lang] ?? NOTICE.en;
  document.querySelector('.footer-links')?.before(notice);
}

if (MEASUREMENT_ID && location.hostname === SITE_HOST) start();
