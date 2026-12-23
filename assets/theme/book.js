// Hero loop, search demo and template lab. The template functions follow the plugin's src/utils.
import { playPause } from '../core/core.js';

/* ---------- Template variables (same results as the plugin) ---------- */

const ARTICLES = new Set(['a', 'an', 'the']);
const NAME_SUFFIXES = /^(jr|sr|ii|iii|iv)\.?$/i;
const LATIN_LETTERS = { ø: 'o', ł: 'l', đ: 'd', ß: 'ss', æ: 'ae', œ: 'oe' };
const VARIABLE = /{{([^{}]+)}}/g;

// Lower case, no Latin accents, only letters and digits. NFC puts Hangul back together.
const keyPart = text =>
  text
    .normalize('NFKD')
    .replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[øłđßæœ]/g, letter => LATIN_LETTERS[letter])
    .replace(/[^\p{L}\p{M}\p{N}]/gu, '');

// "Rowling, J. K." and "J. K. Rowling" both give "Rowling".
function familyName(author) {
  if (author.includes(',')) {
    const [family, rest] = author.split(',');
    if (!NAME_SUFFIXES.test(rest.trim())) return family;
    author = family;
  }
  const words = author.trim().split(/\s+/);
  while (words.length > 1 && NAME_SUFFIXES.test(words[words.length - 1])) words.pop();
  // A Korean family name written apart comes first.
  if (words.length > 1 && /^\p{Script=Hangul}$/u.test(words[0])) return words[0];
  return words[words.length - 1];
}

function titleWord(title) {
  const untagged = title.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  const words = (keyPart(untagged) ? untagged : title)
    .replace(/['’]/g, '')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .map(keyPart)
    .filter(Boolean);
  return words.find(word => !ARTICLES.has(word)) ?? words[0] ?? '';
}

function citeKey(book, year) {
  const authors = book.authors ?? [];
  const first = Array.isArray(authors) ? authors[0] : authors.split(',')[0];
  return keyPart(familyName(first || book.author || '')) + year + titleWord(book.title ?? '');
}

// `[[A [2nd]]]` does not link, so a bracket pair at the end of a name becomes parentheses.
function trailingBracket(name) {
  if (!name.endsWith(']')) return name;
  let depth = 0;
  for (let i = name.length - 1; i >= 0; i--) {
    if (name[i] === ']') depth++;
    else if (name[i] === '[' && --depth === 0) return `${name.slice(0, i)}(${name.slice(i + 1, -1)})`;
  }
  return trailingBracket(name.slice(0, -1).trim());
}

/** The file name, without `.md`, of the note created for this book. */
export function noteName(book) {
  const raw = book.author ? `${book.title ?? ''} - ${book.author}` : (book.title ?? '');
  const encoder = new TextEncoder();
  let bytes = 0;
  let name = '';
  for (const char of raw.replace(/[\\#%&{}/*<>$":@.?|]/g, '').replace(/\s+/g, ' ')) {
    bytes += encoder.encode(char).length;
    if (bytes > 200) break; // file systems limit names by bytes
    name += char;
  }
  return trailingBracket(name.trim());
}

function bookValues(book) {
  // `id` and `service` belong to this page, not to the plugin's book.
  const { id, service, ...fields } = book;
  const publishYear = String(book.publishDate ?? '').match(/\d{4}/)?.[0] ?? '';
  const computed = { publishYear, citekey: citeKey(book, publishYear), noteName: noteName(book) };
  const values = new Map();
  for (const [key, value = ''] of Object.entries({ ...fields, ...computed })) {
    if (!values.has(key.toLowerCase())) values.set(key.toLowerCase(), String(value));
  }
  return values;
}

// An unknown word is removed. Other unknown text is kept (undefined).
const lookup = (values, name) => values.get(name.toLowerCase()) ?? (/^\w+$/.test(name) ? '' : undefined);

function formatDate(format, now) {
  const two = n => String(n).padStart(2, '0');
  const parts = {
    YYYY: String(now.getFullYear()),
    MM: two(now.getMonth() + 1),
    DD: two(now.getDate()),
    HH: two(now.getHours()),
    mm: two(now.getMinutes()),
    ss: two(now.getSeconds()),
  };
  return format.replace(/YYYY|MM|DD|HH|mm|ss/g, token => parts[token]);
}

const fillDates = text => {
  const now = new Date();
  return text.replace(/{{DATE(?::([^{}]*))?}}/g, (_, format) => formatDate(format || 'YYYY-MM-DD', now));
};

export function replaceVariables(text, book) {
  const values = bookValues(book);
  return fillDates(text)
    .replace(VARIABLE, (match, name) => lookup(values, name)?.replace(/<%/g, '< %') ?? match)
    .trim();
}

/* ---------- Page ---------- */

const PRESETS = {
  list: '- [[{{noteName}}]] by {{author}} [status:: unread] [year:: {{publishYear}}]',
  cite: '{{author}}. *{{title}}*. {{publisher}}, {{publishYear}}. ISBN {{isbn13}}. ^{{citekey}}',
};
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const propValue = (book, prop) => (prop === 'status' ? 'unread' : String(book[prop] ?? ''));
const propRows = list => [...list.querySelectorAll('[data-prop]')];

function fillProps(list, book) {
  for (const row of propRows(list)) {
    row.querySelector('.prop-value').textContent = propValue(book, row.dataset.prop);
  }
}

const flashTimers = new WeakMap();
function flash(row) {
  clearTimeout(flashTimers.get(row));
  row.classList.remove('is-flash');
  void row.offsetWidth; // restart the CSS animation
  row.classList.add('is-flash');
  flashTimers.set(row, setTimeout(() => row.classList.remove('is-flash'), 900));
}

let pick;
/** Shows a book in the search demo. */
export function selectBook(id, options) {
  pick?.(id, options);
}

function setupDemo(books, strings) {
  const root = document.querySelector('[data-demo]');
  if (!root) return;
  const input = root.querySelector('#demo-q');
  const buttons = [...root.querySelectorAll('.result')];
  const empty = root.querySelector('.empty');
  const list = root.querySelector('.props');
  const title = root.querySelector('.note-title');
  const cover = root.querySelector('.note-cover svg');
  const status = root.querySelector('[data-demo-status]');
  const fold = text => String(text ?? '').normalize('NFC').toLowerCase();
  const visible = () => buttons.filter(button => !button.parentElement.hidden);
  let flight;

  function filter() {
    const query = fold(input.value.trim());
    for (const button of buttons) {
      const book = books.get(button.dataset.book);
      const fields = [book.title, book.author, book.publisher, book.isbn13, book.isbn10, book.firstPublishYear];
      button.parentElement.hidden = !fields.some(field => fold(field).includes(query));
    }
    empty.hidden = visible().length > 0;
  }

  function land() {
    if (!flight) return;
    clearTimeout(flight.timer);
    flight.abort.abort();
    for (const { animation, clone } of flight.parts) {
      animation.cancel();
      clone.remove();
    }
    flight = null;
  }

  // Each value travels from the chosen result to its place in the note.
  function fly(button, book, done) {
    const targets = [
      { element: cover, from: button.querySelector('.result-cover') },
      ...propRows(list).map(row => ({
        row,
        element: row.querySelector('.prop-value'),
        from: button.querySelector('.result-text'),
      })),
    ];
    let left = targets.length;
    const arrive = ({ element, row }) => {
      element.style.visibility = '';
      if (row) flash(row);
      if (--left) return;
      flight = null;
      done();
    };
    targets.forEach((target, i) => {
      const { element, from, row } = target;
      const start = from.getBoundingClientRect();
      const end = element.getBoundingClientRect();
      const empty = row && !element.textContent;
      const clone = empty ? document.createElement('span') : element.cloneNode(true);
      clone.setAttribute('class', 'fly'); // SVG has no settable className
      clone.setAttribute('aria-hidden', 'true');
      // Document coordinates, so the clone stays on course if the page scrolls.
      Object.assign(clone.style, {
        position: 'absolute', left: `${end.left + scrollX}px`, top: `${end.top + scrollY}px`,
        width: `${end.width}px`, height: `${end.height}px`, margin: '0', zIndex: '50',
        pointerEvents: 'none', transformOrigin: 'top left', opacity: '0', visibility: 'visible',
      });
      if (row) {
        const style = getComputedStyle(element);
        Object.assign(clone.style, { font: style.font, color: style.color });
      }
      document.body.append(clone);
      const dx = start.left - end.left;
      const dy = start.top - end.top;
      const scale = row ? 1 : start.width / end.width || 1;
      const opacity = empty ? 0 : 1;
      const animation = clone.animate(
        [
          { opacity, transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
          { opacity, offset: 0.5, transform: `translate(${dx / 2}px, ${dy / 2 - 60}px) scale(${(scale + 1) / 2})` },
          { opacity, transform: 'translate(0, 0) scale(1)' },
        ],
        { duration: 520, delay: i * 80, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' },
      );
      flight.parts.push({ animation, clone });
      animation.onfinish = () => {
        clone.remove();
        arrive(target);
      };
    });
  }

  pick = (id, { animate = true, scroll = false } = {}) => {
    const book = books.get(id);
    if (!book) return;
    land();
    const button = buttons.find(item => item.dataset.book === id);
    if (button.parentElement.hidden) {
      input.value = '';
      filter();
    }
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    title.textContent = noteName(book);
    cover.querySelector('use').setAttribute('href', `#cover-${id}`);
    fillProps(list, book);
    status.textContent = '';
    const done = () => (status.textContent = strings.demo.status.replace('{title}', () => book.title));
    const hidden = [cover, ...list.querySelectorAll('.prop-value')];
    const section = document.querySelector('#demo');
    const moves = scroll && Math.abs(section.getBoundingClientRect().top) > 4;
    const motion = animate && !reducedMotion();
    for (const element of hidden) element.style.visibility = motion ? 'hidden' : '';

    if (motion) {
      const current = (flight = { parts: [], abort: new AbortController() });
      const go = () => {
        if (flight !== current || current.parts.length) return;
        clearTimeout(current.timer);
        fly(button, book, done);
      };
      if (moves) {
        // Fly once the page has arrived. The timer covers browsers without scrollend.
        addEventListener('scrollend', go, { once: true, signal: current.abort.signal });
        current.timer = setTimeout(go, 900);
      } else go();
    } else done();
    if (moves) section.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  input.addEventListener('input', filter);
  input.addEventListener('search', filter);
  for (const button of buttons) button.addEventListener('click', () => pick(button.dataset.book));
  root.querySelector('.window').addEventListener('keydown', event => {
    if (event.isComposing) return;
    const shown = visible();
    const at = shown.indexOf(event.target);
    if (event.target !== input && at < 0) return;
    if (event.key === 'Enter' && event.target === input && shown.length) {
      event.preventDefault();
      pick(shown[0].dataset.book);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = at + (event.key === 'ArrowDown' ? 1 : -1);
      (next < 0 ? input : shown[Math.min(next, shown.length - 1)])?.focus();
    }
  });
  filter(); // the browser may restore an earlier query
}

function setupHero(books) {
  const stage = document.querySelector('[data-stage]');
  if (!stage) return;
  const hero = stage.closest('.hero') ?? stage;
  const rig = stage.querySelector('.rig');
  const typed = stage.querySelector('[data-typed]');
  const card = stage.querySelector('[data-card]');
  const list = card.querySelector('.card-props');
  const items = [...stage.querySelectorAll('.book')];
  const toggle = stage.querySelector('[data-stage-toggle]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const steps = new Set();
  let shown = 0;
  let next = 0;
  let typing = false; // true until the next book has come to the front
  let paused = false;
  let hovered = false;
  let focused = false;
  let onScreen = true;

  const later = (run, delay) => {
    const timer = setTimeout(() => {
      steps.delete(timer);
      run();
    }, delay);
    steps.add(timer);
  };
  const bookAt = index => books.get(items[index].dataset.book);

  // Ends any running step with the pill and card matching the book in front.
  function settle() {
    for (const timer of steps) clearTimeout(timer);
    steps.clear();
    typing = false;
    typed.textContent = bookAt(shown).title;
    for (const value of list.querySelectorAll('.prop-value')) value.style.visibility = '';
  }

  function front(index) {
    shown = index;
    const book = bookAt(index);
    items.forEach((item, i) => item.classList.toggle('is-front', i === index));
    card.dataset.book = book.id;
    card.querySelector('.card-title').textContent = noteName(book);
    fillProps(list, book);
  }

  function step() {
    next = setTimeout(step, 4200);
    settle();
    const index = (shown + 1) % items.length;
    const letters = [...bookAt(index).title];
    typing = true;
    letters.forEach((_, i) => later(() => (typed.textContent = letters.slice(0, i + 1).join('')), i * 35));
    typed.textContent = '';
    later(() => {
      typing = false;
      front(index);
      const rows = propRows(list);
      for (const row of rows) row.querySelector('.prop-value').style.visibility = 'hidden';
      rows.forEach((row, i) =>
        later(() => {
          row.querySelector('.prop-value').style.visibility = '';
          flash(row);
        }, 250 + i * 90),
      );
    }, letters.length * 35 + 200);
  }

  function update() {
    const active = !paused && !motion.matches && onScreen && !document.hidden;
    stage.classList.toggle('is-playing', active);
    toggle.hidden = motion.matches;
    // Hover and focus hold the loop but leave the books floating.
    if (active && !hovered && !focused) {
      next ||= setTimeout(step, 4200);
      return;
    }
    clearTimeout(next);
    next = 0;
    // A step whose book is already in front may finish. Nothing else moves under the pointer.
    if (typing || !active) settle();
  }

  stage.addEventListener('pointerenter', () => {
    hovered = true;
    update();
  });
  stage.addEventListener('pointerleave', () => {
    hovered = false;
    update();
  });
  stage.addEventListener('focusin', event => {
    focused = event.target.matches(':focus-visible');
    update();
  });
  stage.addEventListener('focusout', event => {
    if (stage.contains(event.relatedTarget)) return;
    focused = false;
    update();
  });
  playPause(toggle, value => {
    paused = value;
    // Play must work although the pointer and focus are still on the button.
    if (!paused) hovered = focused = false;
    update();
  });
  items.forEach((item, index) =>
    item.addEventListener('click', () => {
      clearTimeout(next);
      next = 0;
      settle();
      front(index);
      typed.textContent = bookAt(index).title;
      update();
      const id = item.dataset.book;
      selectBook(id, { animate: true, scroll: true });
      document.querySelector(`.result[data-book="${id}"]`)?.focus({ preventScroll: true });
    }),
  );
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(entries => {
    onScreen = entries[entries.length - 1].isIntersecting;
    update();
  }).observe(stage);

  // Tilt eases toward the pointer and stops asking for frames once it is there.
  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let frame = 0;
  let last = 0;
  function ease(time) {
    const k = 1 - Math.exp(-Math.min(time - last, 50) / 140);
    last = time;
    let moving = false;
    for (const axis of ['x', 'y']) {
      now[axis] += (target[axis] - now[axis]) * k;
      if (Math.abs(target[axis] - now[axis]) < 0.002) now[axis] = target[axis];
      else moving = true;
      rig.style.setProperty(`--m${axis}`, now[axis].toFixed(3));
    }
    frame = moving ? requestAnimationFrame(ease) : 0;
  }
  function tilt(x, y) {
    target.x = x;
    target.y = y;
    if (frame || (x === now.x && y === now.y)) return;
    last = performance.now();
    frame = requestAnimationFrame(ease);
  }
  const clamp = n => Math.max(-1, Math.min(1, n));
  hero.addEventListener('pointermove', event => {
    if (!fine.matches || motion.matches) return;
    const box = stage.getBoundingClientRect();
    tilt(
      clamp(((event.clientX - box.left) / box.width) * 2 - 1),
      clamp(((event.clientY - box.top) / box.height) * 2 - 1),
    );
  });
  hero.addEventListener('pointerleave', () => tilt(0, 0));
  motion.addEventListener('change', () => {
    if (motion.matches) tilt(0, 0);
    update();
  });
  update();
}

function setupLab(books, strings) {
  const root = document.querySelector('[data-lab]');
  if (!root) return;
  const area = root.querySelector('#lab-template');
  const select = root.querySelector('#lab-book');
  const result = root.querySelector('[data-result]');
  const note = root.querySelector('[data-empty-note]');
  const buttons = [...root.querySelectorAll('[data-preset]')];
  const presets = { ...PRESETS, log: area.defaultValue };
  const emptyText = strings.templates?.emptyNote ?? strings.emptyNote;
  let preset = 'log';
  let touched = false;

  function render() {
    const book = books.get(select.value);
    result.textContent = replaceVariables(area.value, book);
    const values = bookValues(book);
    const names = new Map(); // lower-case key, name as typed
    for (const [, name] of fillDates(area.value).matchAll(VARIABLE)) {
      if (lookup(values, name) === '') names.set(name.toLowerCase(), name);
    }
    note.hidden = !names.size;
    note.textContent = names.size ? emptyText.replace('{names}', () => [...names.values()].join(', ')) : '';
  }

  function use(name) {
    preset = name;
    area.value = presets[name];
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.preset === name));
    render();
  }

  for (const button of buttons) button.addEventListener('click', () => use(button.dataset.preset));
  root.querySelector('[data-reset]').addEventListener('click', () => use(preset));
  for (const button of root.querySelectorAll('[data-var]')) {
    button.addEventListener('click', () => {
      // An untouched textarea has its cursor before the front matter; append instead.
      if (!touched) area.setSelectionRange(area.value.length, area.value.length);
      touched = true;
      area.setRangeText(`{{${button.dataset.var}}}`, area.selectionStart, area.selectionEnd, 'end');
      area.focus();
      render();
    });
  }
  area.addEventListener('focus', () => (touched = true));
  area.addEventListener('input', render);
  select.addEventListener('change', render);
  render();
}

if (typeof document !== 'undefined') {
  const data = id => JSON.parse(document.getElementById(id).textContent);
  const books = new Map(data('books').map(book => [book.id, book]));
  const strings = data('strings');
  setupDemo(books, strings);
  setupHero(books);
  setupLab(books, strings);
}
