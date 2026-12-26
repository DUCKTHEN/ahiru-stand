// お知らせページ。毎週土曜の19時(日本時間)に、その1週間で増えた作品へ切りかわる。しくみは core.js の issues
//   news.html                    いちばん新しいお知らせ
//   news.html?day=2027-01-02     その土曜日のお知らせ
//   news.html?slack              Slackに貼る文も出す。19時より前なら、次のお知らせの下書きが見られる(管理する人用)
import { load, folder, links, issue, issues } from './core.js';
import { duck } from './duck.js';

const $ = i => document.getElementById(i), ask = new URLSearchParams(location.search), admin = ask.has('slack');
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const md = s => s.split('-').slice(1).map(Number).join('/');

const { cards, site, from } = await load(), next = issue(new Date());
const all = issues(cards, site.opened).filter(x => x.ready || admin), near = Math.max(0, all.findIndex(x => x.day === ask.get('day')));
const { day, ready, cards: news } = all[near] || { day: next, ready: false, cards: [] };
const fresh = !ready || +new Date(next) - +new Date(day) === 7 * 864e5; // いちばん最近の土曜日のものだけ「今週」と呼ぶ

$('when').textContent = md(day);
$('head').textContent = news.length ? (fresh ? '今週のあたらしいアヒル' : 'あたらしいアヒル') : `最初のお知らせは${md(day)}（土）19時です`;
if (news.length && !ready) $('note').textContent = `下書きです。${md(day)}（土）19時に公開されます`;
$('swim').append(...news.map((c, i) => {
  const a = el('a', { href: `#${c.id}` }, duck(c, { base: folder(c, from) })); a.style.setProperty('--i', i); a.setAttribute('aria-label', c.title); return a;
}));
$('list').append(...news.map(c => {
  const to = links(c, from), go = (text, href, sub) => href && el('a', { textContent: text, href, className: sub ? 'sub' : '' });
  return el('article', { className: 'new', id: c.id }, to.cover ? el('img', { src: to.cover, alt: `${c.title}の画面` }) : el('span'),
    el('div', {}, el('h2', { textContent: c.title }), el('p', { className: 'by', textContent: `つくった人: ${c.by}` }), el('p', { textContent: c.lead }),
      el('p', { className: 'tags', textContent: (c.tags || []).join('、') }), el('div', { className: 'row' }, go('くわしく見る', `./#duck-${c.id}`), go('すぐ試す', to.play || to.open, true))));
}));
const other = (x, text) => x && el('a', { href: `?day=${x.day}${admin ? '&slack' : ''}`, textContent: text });
$('weeks').append(...[other(all[near + 1], '前のお知らせ'), near > 0 && other(all[near - 1], '次のお知らせ')].filter(Boolean));

// 共有する文。Xは半角280文字ぶん(日本語は1文字が2つぶん、リンクは23)までなので、入るところまで作品を並べる
const url = `${site.home}news.html?day=${day}`, hello = `🦆 あひるスタンドに、新しいアヒルが${news.length}羽やってきました`;
const size = t => [...t].reduce((n, c) => n + (c.codePointAt(0) < 0x1100 ? 1 : 2), 0);
function forX() {
  let text = `${hello}\n`;
  for (const [i, c] of news.entries()) {
    const line = `\n● ${c.title}（${c.by}）`, rest = news.length - i;
    if (size(text + line) > 235) return `${text}\nほか${rest}羽`;
    text += line;
  }
  return news.length === 1 && size(`${text}\n${news[0].lead}`) <= 250 ? `${text}\n${news[0].lead}` : text;
}
const forSlack = () => `${hello}（${md(day)}）\n\n${news.map(c => `● ${c.title}（${c.by}）\n${c.lead}`).join('\n\n')}\n\n画面の写真とくわしい説明はこちら\n${url}\n\n自分の作品も、ブラウザだけでのせられます\n${site.home}#make\n\n院生や先生が使う、非公式のページです`;

if (news.length) {
  $('share').hidden = false;
  $('toX').href = `https://x.com/intent/post?${new URLSearchParams({ text: forX() + '\n', url })}`;
  $('post').value = forSlack(); $('slack').hidden = !admin;
  $('toSlack').onclick = async () => { // Slackには外から文を渡すリンクがないので、コピーして貼ってもらう
    try { await navigator.clipboard.writeText($('post').value); $('done').replaceChildren('コピーしました。Slackに貼ってください ', el('a', { href: 'https://app.slack.com/client', target: '_blank', rel: 'noopener', textContent: 'Slackを開く' })); }
    catch { $('slack').hidden = false; $('post').select(); $('done').textContent = '下の文を選びました。Ctrl+C でコピーしてください'; }
  };
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { // スマホでは、入っているアプリから選べる
    $('toApp').hidden = false; $('toApp').onclick = () => navigator.share({ title: document.title, text: forX(), url }).catch(() => {});
  }
}
