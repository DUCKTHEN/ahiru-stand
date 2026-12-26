// しくみだけのファイル。画面のことは何も知らないので、どんな見た目からでも使える
// 設計は SPEC.md、使いかたの見本は starter/index.html

export const MOODS = ['はかどりたい', 'なにか作りたい', 'ながめていたい', 'じっくり調べたい', '笑いたい'];
export const TIMES = ['さくっと', 'ほどほど', 'たっぷり'];
export const TAGS = ['ブラウザで動く', 'インストールなし', 'Windowsで動く', 'Macで動く', '日本語OK', '改造OK'];
export const POINTS = { mood: 3, time: 2, color: 2, tag: 1.5 };

export const list = v => Array.isArray(v) ? v : [];
export const https = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
export const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

/* 読む */
// 作品のカードは、site.json の home にある大元の1か所から読む。だから、どんなUIのスタンドを開いても同じ作品が並ぶ
export function source(site, here = location.href) { // カードの置き場所。大元のサイトと、手元で動かしているときは自分のフォルダ
  const home = https(site.home), at = new URL(here);
  return !home || here.startsWith(home) || /^(localhost|127\.0\.0\.1)$/.test(at.hostname) ? '' : home;
}
// root は、このサイトのいちばん上への道。返ってきた from は links() と folder() に渡す
export async function load(root = '', here) {
  const get = u => fetch(u).then(r => { if (!r.ok) throw Error(`${u} を読めませんでした`); return r.json(); });
  const site = await get(root + 'site.json'), home = source(site, here);
  if (home) try { return { cards: await get(home + 'cards.json'), site, from: home, shared: true }; } catch {} // つながらないときは、手元の写しを出す
  return { cards: await get(root + 'cards.json'), site, from: root, shared: !source(site, here) };
}
export const folder = (c, from = '') => `${from}cards/${c.id}/`;
export const links = (c, from = '') => ({ play: c.play ? `${from}play.html#${c.id}` : '', open: https(c.open), url: https(c.url), cover: c.cover ? folder(c, from) + c.cover : '' });

/* えらぶ */
// want = { mood, time, color, tags: [] }。colorOf は、カードから色のなまえを返す関数(色を使わないなら不要)
export function match(c, want, colorOf = () => '') {
  const hit = [], miss = []; let score = 0, max = 0;
  const test = (word, ok, p) => { if (!word) return; max += p; if (ok) { score += p; hit.push(word); } else miss.push(word); };
  test(want.mood, list(c.moods).includes(want.mood), POINTS.mood);
  test(want.time, c.time === want.time, POINTS.time);
  test(want.color, colorOf(c) === want.color, POINTS.color);
  for (const t of list(want.tags)) test(t, list(c.tags).includes(t), POINTS.tag);
  return { c, score, max, hit, miss };
}
export const order = (cards, want, colorOf) => mix(cards).map(c => match(c, want, colorOf)).sort((a, b) => b.score - a.score); // 同点はくじ引き
export const search = (cards, words) => { const q = words.trim().toLowerCase(); return cards.filter(c => [c.title, c.by, c.lead, c.text, ...['ja', 'en', 'zh'].flatMap(g => [c[g]?.lead, c[g]?.text]), ...list(c.tags)].join(' ').toLowerCase().includes(q)); };
export const today = (cards, d = new Date()) => cards[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % cards.length]; // 1日で変わるおすすめ
// 今週のランキング。votes は { カードのid: 今週のいいねの数 }。まだ集計のしくみがないので、渡さなければ見本として先頭から並べる
export function ranking(cards, votes, n = 3) {
  const top = votes ? cards.filter(c => votes[c.id] > 0).sort((a, b) => votes[b.id] - votes[a.id]) : cards;
  return { sample: !votes, top: top.slice(0, n) };
}

/* お知らせ */
// 毎週土曜の19時(日本時間)に、その1週間で増えた作品をまとめて出す。issue は、その日時の作品がのるお知らせの日付(土曜日)
export function issue(when) {
  const d = new Date(Math.floor((+new Date(when) + 14 * 36e5) / 864e5) * 864e5); // 日本時間は+9時間。19時で日付が変わるように、さらに5時間進める
  return new Date(+d + (6 - d.getUTCDay()) * 864e5).toISOString().slice(0, 10);
}
// opened より前からある作品は、お知らせにのせない。返すのは新しい順の [{ day, cards, ready }]。ready が false のものは、まだ19時になっていない下書き
export function issues(cards, opened = '', now = new Date()) {
  const by = {}, next = issue(now);
  for (const c of cards) if (c.added && !(new Date(c.added) <= new Date(opened))) (by[issue(c.added)] ??= []).push(c);
  return Object.keys(by).sort().reverse().map(day => ({ day, ready: day < next, cards: by[day].sort((a, b) => new Date(b.added) - new Date(a.added)) }));
}

/* 覚える */
// いいねとお気に入り。同じ id は1回しか入らず、もう一度押すと外れる。見ている人のブラウザの中だけに残る
export function marks(key) {
  let set; try { set = new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch { set = new Set(); }
  return {
    has: id => set.has(id), get size() { return set.size; },
    toggle(id) { set.has(id) ? set.delete(id) : set.add(id); try { localStorage.setItem(key, JSON.stringify([...set])); } catch {} return set.has(id); }
  };
}

/* 提出する */
export const slug = card => ((card.url || '').match(/github\.com\/[^/]+\/([^/?#]+)/)?.[1] || card.title || '').replace(/\.git$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 38).replace(/-+$/, '');
export function lacks(card, cards = [], id = slug(card)) { // 足りないもの。空ならそのまま提出できる
  const out = [[https(card.url), 'URL'], [card.title, 'なまえ'], [card.by, 'つくった人'], [card.lead, 'ひとこと'], [id.length > 1, '英数字のなまえ（フォルダ名に使います）']].filter(x => !x[0]).map(x => x[1]);
  if (card.open && !https(card.open)) out.push('https:// で始まる「すぐ試せるページ」');
  if (cards.some(c => c.id === id)) out.push('ほかのカードと重ならないなまえ');
  return out;
}
export const plain = ({ id, style, play, cover, trial, added, ...card }) => card; // cards.json で足された項目を外して、card.json の中身に戻す
export function submission(card, site, id) { // GitHubで新しいファイルを作る画面へのリンク。id を渡すと、いまあるカードを直す画面になる
  if (id) return { path: `cards/${id}/card.json`, json: JSON.stringify(card, null, 2) + '\n', fits: false, href: `https://github.com/${site.repo}/edit/${site.branch}/cards/${id}/card.json` };
  const path = `cards/${slug(card) || 'my-tool'}/card.json`, json = JSON.stringify(card, null, 2) + '\n';
  const to = `https://github.com/${site.repo}/new/${site.branch}?filename=${encodeURIComponent(path)}`, full = `${to}&value=${encodeURIComponent(json)}`;
  const fits = full.length < 7500; // 長すぎるリンクはGitHubで開けないので、中身は手で貼ってもらう
  return { path, json, fits, href: fits ? full : to };
}
// 自分のAIに説明を書いてもらう。askAI の文をAIに貼り、返ってきた答えを fromAI に渡すと、使える項目だけが残る
export const askAI = (card, speak = '日本語') => `わたしが作ったツールを紹介する文を、${speak}で書いてください。わたしへの質問や返事も${speak}でお願いします。大学院のみんなの作品が並ぶポータルにのせます。

いまわかっていること
- URL: ${card.url || 'まだありません'}
- なまえ: ${card.title || 'まだ決めていません'}
- ひとこと: ${card.lead || 'まだありません'}
- くわしい説明: ${card.text || 'まだありません'}

進めかた
1. URLが開けるなら、READMEを読んでください
2. 開けないときや、何ができるツールかはっきりしないときは、書く前にわたしへ3つまで質問してください
3. 確かめられないことは書かないでください。大げさにほめず、友だちに話すようなふつうの文にしてください
4. 最後に、次の形のJSONだけをコードブロックで出してください

{
  "title": "ツールのなまえ。40文字まで",
  "lead": "何ができるかをひとことで。60文字まで",
  "text": "できること、使いかた、必要なもの。300文字くらい",
  "ja": { "lead": "leadの日本語訳。60文字まで", "text": "textの日本語訳を短く" },
  "en": { "lead": "leadの英語訳。60文字まで", "text": "textの英語訳を短く" },
  "zh": { "lead": "leadの中国語（簡体字）訳。60文字まで", "text": "textの中国語訳を短く" },
  "moods": ["合うものを1つか2つ: ${MOODS.join(' / ')}"],
  "time": "どれか1つ: ${TIMES.join(' / ')}",
  "tags": ["当てはまると確かめられたものだけ: ${TAGS.join(' / ')}"]
}`;
export function fromAI(answer) { // 読めなければ null
  const raw = String(answer).match(/\{[\s\S]*\}/)?.[0]; if (!raw) return null;
  let r; for (const s of [raw, raw.replace(/[“”]/g, '"')]) try { r = JSON.parse(s); break; } catch {}
  if (!r || typeof r !== 'object') return null;
  const out = {}, word = (k, n) => { if (typeof r[k] === 'string' && r[k].trim()) out[k] = [...r[k].trim()].slice(0, n).join(''); };
  word('title', 40); word('lead', 60); word('text', 2000);
  for (const g of ['ja', 'en', 'zh']) { const t = {}; for (const [k, n] of [['lead', 60], ['text', 2000]]) if (typeof r[g]?.[k] === 'string' && r[g][k].trim()) t[k] = [...r[g][k].trim()].slice(0, n).join(''); if (Object.keys(t).length) out[g] = t; }
  for (const [k, all] of [['moods', MOODS], ['tags', TAGS]]) { const v = all.filter(x => list(r[k]).includes(x)); if (v.length) out[k] = v; }
  if (TIMES.includes(r.time)) out.time = r.time;
  return Object.keys(out).length ? out : null;
}
export async function fromGitHub(url) { // 公開リポジトリから、名前や説明の下書きをもらう
  const m = (url || '').match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)/); if (!m) return null;
  try {
    const r = await (await fetch(`https://api.github.com/repos/${m[1]}/${m[2].replace(/\.git$/, '')}`)).json();
    return r.name ? { title: r.name.slice(0, 40), by: r.owner.login, lead: (r.description || '').slice(0, 60), open: https(r.homepage || '') } : null;
  } catch { return null; }
}
