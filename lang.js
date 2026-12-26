// 画面の言葉の切りかえ。訳は lang/en.json と lang/zh.json にあり、日本語の文をそのまま見出しにしている
// 訳がない文は日本語のまま出る。選んだ言葉は、見ている人のブラウザが覚える
export const LANGS = { ja: '日本語', en: 'English', zh: '中文' };
const ask = new URLSearchParams(location.search).get('lang'), known = v => Object.hasOwn(LANGS, v || '') ? v : '';
let kept = ''; try { if (known(ask)) localStorage.setItem('lang', ask); kept = localStorage.getItem('lang'); } catch {}
const own = (navigator.languages || []).map(l => l.slice(0, 2)).find(known); // はじめての人には、ブラウザで使っている言葉で出す
export const LANG = known(ask) || known(kept) || own || 'ja';
const words = LANG === 'ja' ? {} : await fetch(new URL(`lang/${LANG}.json`, import.meta.url)).then(r => r.json()).catch(() => ({}));

// tr('さがす') でも tr`あと${n}羽` でも使える。訳の中の {} には、順番に中身が入る
export function tr(text, ...v) {
  if (typeof text === 'string') return words[text] ?? text;
  const key = text.join('{}'), hit = words[key]; let i = 0;
  return hit === undefined ? text.reduce((s, x, n) => s + v[n - 1] + x) : hit.replace(/\{\}/g, () => v[i++]);
}
// 作品の文。card.json に "en" や "zh" の訳があればそれを、なければ元の文を出す
export const said = (card, k) => card[LANG]?.[k] || card[k] || '';

export function page(root = document) { // HTMLに書いてある文を、まとめて置きかえる
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG;
  if (LANG === 'ja') return;
  const put = s => { const t = s.trim(); return t && words[t] !== undefined ? s.replace(t, () => words[t]) : s; };
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (walk.nextNode()) walk.currentNode.data = put(walk.currentNode.data);
  for (const n of root.querySelectorAll('[placeholder],[aria-label],[title],meta[name=description]')) for (const a of ['placeholder', 'aria-label', 'title', 'content']) if (n.hasAttribute(a)) n.setAttribute(a, put(n.getAttribute(a)));
}
export function switcher(box) { // 言葉をえらぶボタン。選ぶと同じ場所を開き直す
  box.replaceChildren(...Object.entries(LANGS).map(([k, v]) => {
    const u = new URL(location.href); u.searchParams.set('lang', k);
    const a = Object.assign(document.createElement('a'), { href: u.href, textContent: v, lang: k === 'zh' ? 'zh-CN' : k, hreflang: k });
    if (k === LANG) a.setAttribute('aria-current', 'true');
    return a;
  }));
}
