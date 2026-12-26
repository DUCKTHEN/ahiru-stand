import { duck, family, hex, inkOn, glowOn, contrast, COLORS, EYES, PATTERNS, HATS, SEASONS, period, inSeason } from './duck.js';
import { scene } from './scene.js';
import { tr, said, page, switcher, LANG } from './lang.js';
import * as core from './core.js'; // 計算、保存、提出のしくみは全部ここ
const { MOODS, TIMES, TAGS, list, mix, https } = core;
const $ = i => document.getElementById(i);
const el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k.filter(Boolean)); return n; };
page(); switcher($('lang'));
if (LANG === 'zh') document.head.append(el('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;800&display=swap' }));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const any = a => a[Math.floor(Math.random() * a.length)];
const LIGHT = { はかどりたい: [1.05, .99, .88], なにか作りたい: [1.05, .93, .98], ながめていたい: [.9, .97, 1.06], じっくり調べたい: [.66, .62, .86], 笑いたい: [.97, 1.04, .93], '': [1, 1, 1] };
let cards = [], site = {}, from = '', view = [], menu = [], pos = 0, open = null;
const likes = core.marks('like'), fav = core.marks('fav');
const color = c => family(hex(c.duck?.body, '#ffcb3e'));
const base = c => core.folder(c, from);

/* えらぶボタン */
function chips(box, name, items, { multi, value, all, onpick } = {}) {
  const make = (v, text, c) => {
    const i = el('input', { type: multi ? 'checkbox' : 'radio', name, value: v, checked: list(value).includes(v) || v === value });
    const s = el('span', { textContent: tr(text), title: tr(text) });
    if (c) s.style.setProperty('--c', c);
    return el('label', { className: v === '' ? 'any' : '' }, i, s);
  };
  $(box).replaceChildren(...(all ? [make('', all)] : []), ...items.map(x => Array.isArray(x) ? make(...x) : make(x, x)));
  if (onpick) $(box).onchange = onpick;
}
const got = box => [...$(box).querySelectorAll('input:checked')].map(i => i.value).filter(Boolean);
const swatch = Object.entries(COLORS).map(([k, v]) => [k, k, v]);

/* 気分でさがす */
const room = scene($('room'), $('glass'), 'look/pool.webp', calm);
function pour(o, shake = true) { // 気分は部屋の光、時間は水の深さ、こだわりはシャボン玉の数に変わる
  room.set({ light: LIGHT[o.mood || ''], level: { さくっと: -.05, ほどほど: 0, たっぷり: .06 }[o.time] ?? 0, orbs: 3 + o.tags.length });
  if (shake) play($('glass'), 'shake');
}
function play(n, c) { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); }
const order = () => ({ mood: got('oMood')[0], time: got('oTime')[0], color: got('oColor')[0], tags: got('oTag') });
function serve(o, say) {
  if (!cards.length) return;
  menu = core.order(cards, o, color); pos = 0; put(say);
}
function put(say) {
  const { c, hit, miss, score, max } = menu[pos];
  $('servedDuck').replaceChildren(duck(c, { base: base(c), name: false }));
  $('mirror').replaceChildren(duck(c, { base: base(c), name: false }));
  play($('servedDuck'), 'plop'); $('shot').hidden = !c.cover; if (c.cover) { $('shot').src = base(c) + c.cover; $('shot').alt = tr`${c.title} の画面`; play($('shot'), 'plop'); }
  $('lNo').textContent = say || tr`見つかったアヒル${pos ? tr`・${pos + 1}羽目` : ''}`;
  $('lName').textContent = c.title; $('lLead').textContent = said(c, 'lead');
  $('lWhy').textContent = say ? list(c.moods)[0] ? tr`「${tr(c.moods[0])}」気分の日に` : '' : !hit.length ? miss.length ? tr('条件とはちがうけど、こんなのもあります') : tr('おまかせで選びました')
    : miss.length ? tr`${hit.map(x => tr(x)).join(LANG === 'en' ? ', ' : '、')} が合いました` : tr('条件にぴったりです');
  $('lScore').hidden = !max; $('lScore').replaceChildren(`score ${score} / ${max}`, el('i', {}, el('u'))); $('lScore').querySelector('u').style.width = `${max ? score / max * 100 : 0}%`;
  open = null; $('servedDuck').dataset.id = c.id;
}
$('order').onchange = () => pour(order(), false);
$('order').onsubmit = e => { e.preventDefault(); const o = order(); pour(o); setTimeout(() => serve(o), calm ? 0 : 450); reveal(); };
$('any').onclick = () => {
  const o = { mood: any(MOODS), time: any(TIMES), tags: mix(TAGS).slice(0, 2) };
  setPick('oMood', [o.mood]); setPick('oTime', [o.time]); setPick('oColor', ['']); setPick('oTag', o.tags);
  pour(o); setTimeout(() => serve(o), calm ? 0 : 450); reveal();
};
const reveal = () => { if (innerWidth <= 820) $('glass').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); };
const setPick = (box, v) => $(box).querySelectorAll('input').forEach(i => i.checked = v.includes(i.value));
$('again').onclick = () => { if (!menu.length) return; pos = (pos + 1) % menu.length; put(); };
$('see').onclick = $('servedDuck').onclick = $('shot').onclick = () => show($('servedDuck').dataset.id);

/* いいね */
// 1つのツールに1回だけ。もう一度押すと取り消し。いまは見ている人のブラウザの中だけで数える
function like(c) {
  const b = el('button', { type: 'button', className: 'like' }); b.dataset.like = c.id; b.setAttribute('aria-label', tr`${c.title} にいいね`);
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3C5.2 15.6 3 12.4 3 8.9 3 6.2 5 4.3 7.5 4.3c1.9 0 3.5 1 4.5 2.8 1-1.8 2.6-2.8 4.5-2.8C19 4.3 21 6.2 21 8.9c0 3.5-2.2 6.7-9 11.4Z"/></svg><span></span>';
  b.onclick = () => { likes.toggle(c.id); document.querySelectorAll(`[data-like="${c.id}"]`).forEach(x => paint(x)); if (nodes.has(c.id)) paint(nodes.get(c.id).querySelector('.like')); if (likes.has(c.id)) play(b, 'pop'); };
  paint(b); return b;
}
function paint(b) { const on = likes.has(b.dataset.like); b.ariaPressed = String(on); b.lastChild.textContent = on ? tr('いいね済み') : tr('いいね'); }

/* プール */
const nodes = new Map(), STEP = 12; // 一度に出す数。多くなっても、下の「自分の作品をのせる」まですぐ行けるようにする
let shown = STEP;
function node(c, i) {
  if (!nodes.has(c.id)) {
    const b = el('button', { type: 'button', className: 'card', onclick: () => show(c.id) }, duck(c, { base: base(c) }), c.cover && el('img', { src: base(c) + c.cover, alt: '', loading: 'lazy', onerror() { this.remove(); } }), el('p', { textContent: said(c, 'lead') }), el('span', { className: 'spec' }, el('i'), `${c.trial ? 'my-tool' : c.id} ${hex(c.duck?.body, '#ffcb3e')}`), c.trial && el('span', { className: 'trial', textContent: tr('おためし') }));
    b.setAttribute('aria-label', `${c.title}。${said(c, 'lead')}`); b.style.setProperty('--c', hex(c.duck?.body, '#ffcb3e'));
    const n = el('div', { className: 'slot' }, b, !c.trial && like(c)); n.style.setProperty('--d', `${-i * .9}s`); nodes.set(c.id, n);
  }
  return nodes.get(c.id);
}
function draw(move) {
  const col = got('fColor')[0], f = $('onlyFav').ariaPressed === 'true';
  const now = core.search(view, $('q').value).filter(c => (!col || color(c) === col) && (!f || fav.has(c.id)));
  const old = new Map([...$('ducks').children].map(n => [n, n.getBoundingClientRect()]));
  $('ducks').replaceChildren(...now.slice(0, shown).map(node));
  const rest = now.length - shown; $('moreRow').hidden = rest <= 0; $('more').textContent = tr`もっと見る（あと${rest}羽）`;
  $('count').textContent = now.length ? tr`${now.length}羽が泳いでいます` : f && !fav.size ? tr('お気に入りはまだいません。カードの中から追加できます') : tr('あてはまるアヒルがいません。色や言葉を変えてみてください');
  if (move && !calm) for (const n of $('ducks').children) {
    const a = old.get(n), b = n.getBoundingClientRect(); if (!a) continue;
    const x = a.left - b.left, y = a.top - b.top;
    n.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x / 2}px,${y / 2 - 60}px) rotate(${x > 0 ? -14 : 14}deg)` }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)' });
  }
}
$('shuffle').onclick = () => { const was = view.map(c => c.id).join(); do view = mix(view); while (view.length > 1 && view.map(c => c.id).join() === was); draw(true); };
$('rainbow').onclick = () => { const k = Object.keys(COLORS); view = [...view].sort((a, b) => k.indexOf(color(a)) - k.indexOf(color(b))); draw(true); };
$('onlyFav').onclick = () => { $('onlyFav').ariaPressed = String($('onlyFav').ariaPressed !== 'true'); shown = STEP; draw(true); };
$('q').oninput = () => { shown = STEP; draw(); };
$('more').onclick = () => { const n = shown; shown += STEP; draw(); $('ducks').children[n]?.querySelector('.card').focus({ preventScroll: true }); };

/* カードの中身 */
function show(id, fromHash) {
  const c = cards.find(x => x.id === id); if (!c) return;
  open = id; const body = hex(c.duck?.body, '#ffcb3e');
  $('cHead').replaceChildren(duck(c, { base: base(c), name: false }));
  $('cBelly').style.setProperty('--body', body); $('cBelly').style.setProperty('--tx', inkOn(body)); $('cBelly').style.setProperty('--glow', glowOn(body));
  $('cName').textContent = c.title; $('cBy').textContent = tr`${c.by} がつくりました`;
  $('cCover').hidden = !c.cover; if (c.cover) $('cCover').src = base(c) + c.cover;
  $('cLead').textContent = said(c, 'lead'); $('cText').textContent = said(c, 'text');
  $('cTags').replaceChildren(...[...list(c.moods), c.time, ...list(c.tags)].filter(Boolean).map(t => el('span', { textContent: tr(t) })));
  const a = (t, href, cls = '') => href && el('a', { textContent: t, href, className: cls, target: '_blank', rel: 'noopener' });
  const heart = el('button', { type: 'button', textContent: fav.has(id) ? tr('お気に入り済み') : tr('お気に入り') });
  heart.onclick = () => { fav.toggle(id); heart.textContent = fav.has(id) ? tr('お気に入り済み') : tr('お気に入り'); draw(); };
  $('cLinks').replaceChildren(...[!c.trial && like(c), c.play && a(tr('ここで遊ぶ'), core.links(c, from).play, 'go'), a(tr('すぐ試す'), https(c.open), 'go'), a(tr('つくったものを見る'), https(c.url)), heart,
    c.trial ? el('button', { type: 'button', textContent: tr('おためしを片づける'), onclick: () => { trial(null); $('card').close(); } }) : el('button', { type: 'button', textContent: tr('このアヒルを着がえさせる'), onclick: () => { $('card').close(); change(c); } }), !c.trial && a(tr('このアヒルのファイル'), `https://github.com/${site.repo}/tree/${site.branch}/cards/${id}`)].filter(Boolean));
  if (!$('card').open) $('card').showModal(); $('card').querySelector('.scroll').scrollTop = 0;
  if (!fromHash) history.replaceState(null, '', '#duck-' + id);
}
$('cX').onclick = () => $('card').close();
$('card').onclick = e => { if (e.target === $('card') || e.target.classList.contains('scroll')) $('card').close(); };
$('card').onclose = () => { open = null; if (location.hash.startsWith('#duck-')) history.replaceState(null, '', location.pathname + location.search); };
const route = () => { const m = location.hash.match(/^#duck-([a-z0-9-]+)$/); if (m && m[1] !== open) show(m[1], true); };
addEventListener('hashchange', route);

/* 自分の作品をのせる */
const own = (box, name, cur) => {
  chips(box, name, box === 'mBill' ? [['#ff9753', tr('オレンジ'), '#ff9753'], ['#ffc23d', tr('きいろ'), '#ffc23d'], ['#f0708f', tr('ピンク'), '#f0708f'], ['#7f6bd1', tr('むらさき'), '#7f6bd1'], ['#5b4a52', tr('こげちゃ'), '#5b4a52']] : Object.entries(COLORS).map(([k, v]) => [v, k, v]), { value: cur });
  const p = el('input', { type: 'color', value: cur, id: box + 'Free', title: tr('好きな色') }); p.setAttribute('aria-label', tr('好きな色'));
  p.oninput = () => { $(box).querySelectorAll('[type=radio]').forEach(r => r.checked = false); made(); };
  $(box).append(p); $(box).addEventListener('change', e => { if (e.target.type === 'radio') p.value = e.target.value; });
};
let editing = null, wear, keepDraft = null; // editing は着がえ中のカード、wear は見本に着せるもの
const slug = () => editing?.id || core.slug(recipe());
let spoken = {}, spokenFor = ''; // ほかの言葉の訳と、その元になった文
const source = () => $('mLead').value.trim() + '\n' + $('mText').value.trim();
function recipe() {
  const v = i => $(i).value.trim(), d = { body: $('mBodyFree').value, bill: $('mBillFree').value, eyes: got('mEyes')[0], pattern: got('mPattern')[0], hat: got('mHat')[0], season: got('mSeason')[0] };
  const old = editing ? core.plain(editing) : {}, was = { ...old.duck }; for (const k of ['open', 'ja', 'en', 'zh']) delete old[k]; if (was.hat !== d.hat) delete was.hatColor; // 画面にない項目は、そのまま残す
  return { ...old, title: v('mTitle'), by: v('mBy'), lead: v('mLead'), text: v('mText'), url: v('mUrl'), ...(v('mOpen') && { open: v('mOpen') }), moods: got('mMoods'), time: got('mTime')[0], tags: got('mTags'), ...(source() === spokenFor && spoken), duck: { ...was, ...d } };
}
const lacks = r => core.lacks(r, cards.filter(c => c !== editing), slug());
function made() {
  const r = recipe(), { path, json, fits, href } = core.submission(r, site, editing?.id);
  $('mDuck').replaceChildren(duck({ ...r, title: r.title || tr('なまえ'), style: editing?.style }, { base: editing ? base(editing) : '', wear }));
  $('mTip').textContent = near(r.duck.body, r.duck.bill) ? tr('体とくちばしの色が近くて、顔が見えにくいかも') : '';
  $('mPath').textContent = path; $('mJson').textContent = json;
  const lack = lacks(r);
  $('mWarn').textContent = lack.length ? tr`あと必要なもの: ${lack.map(x => tr(x)).join(LANG === 'en' ? ', ' : '、')}` : editing ? tr('着がえる準備ができました') : tr('作品をのせる準備ができました');
  if (lack.length) { $('mGo').removeAttribute('href'); $('mGo').ariaDisabled = 'true'; }
  else {
    $('mGo').href = href; $('mGo').ariaDisabled = 'false';
    if (!fits && !editing) $('mWarn').textContent = tr('説明が長くてリンクに入りきりません。「中身をコピー」を押してから開いて、GitHubの画面に貼ってください');
  }
  const s = SEASONS.find(w => w.id === r.duck.season);
  $('mWhen').textContent = s ? tr`${tr(s.name)}は${period(s)}のあいだ着ます。ほかの日は、上で選んだおめかしに戻ります` : r.duck.season === 'auto' ? tr('新しい季節の服が出ると、そのたびに自動で着がえます') : '';
  if (!editing) try { localStorage.setItem('draft', json); } catch {}
}
function load(r) {
  const d = r.duck || {};
  for (const [i, k] of [['mUrl', 'url'], ['mTitle', 'title'], ['mBy', 'by'], ['mLead', 'lead'], ['mText', 'text'], ['mOpen', 'open']]) $(i).value = r[k] || '';
  spoken = Object.fromEntries(['ja', 'en', 'zh'].filter(k => r[k]).map(k => [k, r[k]])); spokenFor = source();
  own('mBody', 'mb', hex(d.body, COLORS.きいろ)); own('mBill', 'mi', hex(d.bill, '#ff9753'));
  chips('mEyes', 'me', Object.entries(EYES), { value: EYES[d.eyes] ? d.eyes : 'normal' }); chips('mPattern', 'mp', Object.entries(PATTERNS), { value: PATTERNS[d.pattern] ? d.pattern : 'none' });
  chips('mHat', 'mh', Object.entries(HATS), { value: HATS[d.hat] ? d.hat : 'none' });
  chips('mSeason', 'ms', [['none', tr('着がえない')], ['auto', tr('おまかせ')], ...SEASONS.filter(w => !w.off || w.id === d.season).map(w => [w.id, `${tr(w.name)} ${period(w)}`])], { value: d.season === 'auto' || SEASONS.some(w => w.id === d.season) ? d.season : 'none' }); chips('mMoods', 'mm', MOODS, { multi: true, value: list(r.moods) });
  chips('mTime', 'mt', TIMES, { value: r.time || TIMES[0] }); chips('mTags', 'mg', TAGS, { multi: true, value: list(r.tags) });
  made();
}
$('mHat').addEventListener('change', () => wear = got('mHat')[0]);
$('mSeason').addEventListener('change', () => { const v = got('mSeason')[0]; wear = v === 'none' ? got('mHat')[0] : v === 'auto' ? (SEASONS.find(w => !w.off && inSeason(w)) || SEASONS.find(w => !w.off))?.id : v; });
$('mk').oninput = $('mk').onchange = made; $('mk').onsubmit = e => e.preventDefault();
$('mix').onclick = () => { wear = undefined; load({ ...recipe(), duck: { season: got('mSeason')[0], body: any(Object.values(COLORS)), bill: any(['#ff9753', '#ff9753', '#ffc23d', '#f0708f']), eyes: any(Object.keys(EYES)), pattern: any(Object.keys(PATTERNS)), hat: any(Object.keys(HATS)) } }); play($('mDuck'), 'plop'); };
$('mCopy').onclick = async () => { let t = tr('コピーしました'); try { await navigator.clipboard.writeText($('mJson').textContent); } catch { t = tr('コピーできませんでした'); } $('mCopy').textContent = t; setTimeout(() => $('mCopy').textContent = tr('中身をコピー'), 1800); };
$('mUrl').addEventListener('change', async () => { // GitHubの公開情報から、空いている欄だけ埋める
  const r = await core.fromGitHub($('mUrl').value); if (!r) return;
  $('mTitle').value ||= r.title; $('mBy').value ||= r.by; $('mLead').value ||= r.lead; $('mOpen').value ||= r.open; made();
});

/* 着がえ */
function change(c) { // いまあるカードを読みこんで直す。null でもとの画面に戻る
  if (c && !editing) keepDraft = recipe();
  editing = c; wear = undefined; load(c ? core.plain(c) : keepDraft || {});
  $('make').classList.toggle('editing', !!c); $('eBar').hidden = !c; $('mAI').hidden = !!c;
  if (c) $('eName').textContent = tr`${c.title} を着がえさせています`;
  $('mGo').textContent = c ? tr('中身をコピーしてGitHubを開く') : tr('GitHubで提出する');
  $('sNew').hidden = !!c; $('sEdit').hidden = !c; $('sHead').textContent = c ? tr('着がえを届ける') : tr('スタンドに並べる');
  if (c) $('eBar').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
}
$('eQuit').onclick = () => change(null);
$('mGo').addEventListener('click', () => { if (editing && $('mGo').href) navigator.clipboard?.writeText($('mJson').textContent).then(() => $('mWarn').textContent = tr('新しい中身をコピーしました。GitHubの画面で全部選んで貼ってください'), () => $('mWarn').textContent = tr('コピーできませんでした。「中身をコピー」を押してください')); });

/* AIに書いてもらう */
let before = null;
$('aAsk').onclick = async () => { let t = tr('コピーしました'); try { await navigator.clipboard.writeText(core.askAI(recipe(), { ja: '日本語', en: '英語', zh: '中国語（簡体字）' }[LANG])); } catch { t = tr('コピーできませんでした'); } $('aAsk').textContent = t; setTimeout(() => $('aAsk').textContent = tr('頼む文をコピー'), 1800); };
$('aBack').oninput = e => {
  e.stopPropagation(); const v = $('aBack').value; if (!v.trim()) return $('aSay').textContent = '';
  const got = core.fromAI(v), now = recipe();
  if (!got) return $('aSay').textContent = tr('答えを読みとれませんでした。{ から } までが入っているか見てください');
  before ||= now; load({ ...now, ...got, title: now.title || got.title }); $('aBack').value = ''; $('aUndo').hidden = false;
  $('aSay').textContent = tr('下の欄に入れました。まちがいがないか、のせる前に読んでください');
};
$('aUndo').onclick = () => { load(before); before = null; $('aUndo').hidden = true; $('aSay').textContent = tr('貼る前にもどしました'); };

/* おためしと練習 */
const near = (a, b) => contrast(a, b) < 1.25 && [1, 3, 5].reduce((s, i) => s + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0) < 90;
function trial(r, quiet) { // 自分の画面だけに浮かべる
  cards = cards.filter(c => !c.trial); view = view.filter(c => !c.trial); menu = menu.filter(m => !m.c.trial); pos = 0; nodes.delete('my-trial');
  if (r) { const c = { ...r, title: r.title || tr('なまえ'), by: r.by || tr('わたし'), lead: r.lead || tr('つくりかけのアヒル'), id: 'my-trial', trial: true }; cards.push(c); view.unshift(c); }
  try { r ? localStorage.setItem('trial', JSON.stringify(r)) : localStorage.removeItem('trial'); } catch {}
  if (r && !quiet) { $('q').value = ''; setPick('fColor', ['']); $('onlyFav').ariaPressed = 'false'; }
  draw();
  if (r && !quiet) { nodes.get('my-trial').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); play(nodes.get('my-trial'), 'plop'); }
  else if (!r && $('servedDuck').dataset.id === 'my-trial' && menu.length) put();
}
$('mTry').onclick = () => trial(recipe());
const DRILL = [
  [tr('1. フォークする'), tr('人の置き場所には直接書けないので、まず自分用の写しを作ります。GitHubで提出するときは自動で作られます。'), tr('写しを作る'), () => tr`${site.repo}\n  ↓ 写す\nあなた/${site.repo.split('/')[1]}`],
  [tr('2. コミットする'), tr('アヒルのファイルを足したり直したりして、その変更を記録します。ゲームのセーブと同じで、あとから戻れます。'), 'Commit changes', () => `${editing ? '±' : '+'} cards/${slug() || 'my-tool'}/card.json\n\n${$('mJson').textContent}`],
  [tr('3. プルリクエストを送る'), tr('「このアヒルを取りこんでください」とお願いします。ひとこと添えると親切です。'), 'Create pull request', () => `${recipe().title || tr('なまえ')} ${editing ? tr('のアヒルを着がえさせました') : tr('のアヒルを足しました')}`],
  [tr('4. 自動チェック'), tr('カードの書きまちがいを機械が調べます。直すところがあれば、日本語で教えてくれます。'), tr('チェックを受ける'), () => { const l = lacks(recipe()); return l.length ? tr`NG 本番までに必要なもの\n   - ${l.map(x => tr(x)).join('\n   - ')}` : `OK ${slug()}`; }],
  [tr('5. 取りこまれる'), tr('管理する人が中身を見て Merge を押すと、スタンドに並びます。これで提出は完了です。'), tr('プールへ泳がせる'), () => 'Merged']
];
let at = 0;
function drill() {
  const [t, x, b, code] = DRILL[at];
  $('dTitle').textContent = t; $('dText').textContent = x; $('dNext').textContent = b; $('dCode').textContent = code();
  $('dSteps').replaceChildren(...DRILL.map((_, i) => el('i', { className: i <= at ? 'on' : '' })));
}
$('mDrill').onclick = () => { at = 0; $('dDuck').replaceChildren(duck({ ...recipe(), title: recipe().title || tr('なまえ') })); drill(); $('drill').showModal(); };
$('dNext').onclick = () => { if (++at < DRILL.length) { drill(); play($('dDuck'), 'shake'); } else { $('drill').close(); trial(recipe()); } };
$('dQuit').onclick = () => $('drill').close();

/* 今週のランキング */
function rank(votes) { // 集計ができるようになったら、votes を渡すだけで本物になる
  const { sample, top } = core.ranking(cards, votes); $('rankTag').hidden = $('rankNote').hidden = !sample; $('rank').hidden = !top.length;
  $('rankList').replaceChildren(...top.map((c, i) => el('li', {}, el('button', { type: 'button', onclick: () => show(c.id) }, el('b', { textContent: i + 1 }), duck(c, { base: base(c), name: false }), el('span', { textContent: c.title })))));
}

/* 息抜き */
$('race').onclick = () => { const v = $('fVideo'); if (!v.getAttribute('src')) { v.src = 'look/race.mp4'; v.volume = .6; } $('film').showModal(); v.play().catch(() => {}); }; // 動画は押した人だけが読みこむ
$('fX').onclick = () => $('film').close(); $('film').onclick = e => { if (e.target === $('film')) $('film').close(); };
$('film').onclose = () => $('fVideo').pause();

/* 自分のUIで作る */
$('oAsk').onclick = async () => { // Claudeなどに渡す文
  const t = tr`「あひるスタンド」の設計仕様で、オリジナルのUIを作りたいです。\n\n1. まず SPEC.md を読んでください\n2. core.js と tools/build.py はそのまま使ってください\n3. site.json と cards/ は変えないでください。院のみんなの同じ作品が並ぶポータルにします\n4. 見た目は starter/index.html から始めて、アヒルのデザインは使わずに、わたしの好きな世界観で作ってください\n5. 作り始める前に、どんな世界観にしたいかをわたしに聞いてください\n\nリポジトリ: https://github.com/${site.repo}`;
  let s = tr('コピーしました'); try { await navigator.clipboard.writeText(t); } catch { s = tr('コピーできませんでした'); } $('oAsk').textContent = s; setTimeout(() => $('oAsk').textContent = tr('Claudeに頼む文をコピー'), 1800);
};

/* はじまり */
chips('oMood', 'om', MOODS, { all: tr('なんでも'), value: '' }); chips('oTime', 'ot', TIMES, { all: tr('なんでも'), value: '' });
chips('oColor', 'oc', swatch, { all: tr('何色でも'), value: '' }); chips('oTag', 'og', TAGS, { multi: true });
chips('fColor', 'fc', swatch, { all: tr('全部の色'), value: '', onpick: () => { shown = STEP; draw(true); } });
pour({ tags: [] }, false);
try {
  ({ cards, site, from } = await core.load());
  view = mix(cards); draw();
  const d = new Date(), pick = cards.length && core.today(cards);
  if (cards.length) { menu = [pick, ...mix(cards.filter(c => c !== pick))].map(c => core.match(c, {})); put(tr`きょうのおすすめ ${d.getMonth() + 1}/${d.getDate()}`); }
  $('repo').append(tr('このサイトの中身: '), el('a', { href: `https://github.com/${site.repo}`, textContent: `github.com/${site.repo}` }));
  $('oFork').href = `https://github.com/${site.repo}/fork`;
  rank(); route();
} catch (e) { $('count').textContent = tr('アヒルを呼べませんでした。手元で見るときは python tools/serve.py を使ってください。'); }
let draft = {}; try { draft = JSON.parse(localStorage.getItem('draft') || '{}'); } catch {}
load(draft);
try { const t = JSON.parse(localStorage.getItem('trial')); if (t && cards.length) { trial(t, true); route(); } } catch {}
