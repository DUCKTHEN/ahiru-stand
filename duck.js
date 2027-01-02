// アヒルカードの部品。色や柄は card.json の "duck" から受け取る
export const COLORS = { きいろ: '#ffcb3e', ピンク: '#f59cc0', みずいろ: '#86cdf0', むらさき: '#b79af0', みどり: '#8fd3a4', しろ: '#fbf6ee', オレンジ: '#ffa666', くろ: '#4a4458' };
export const EYES = { normal: 'ふつう', happy: 'にこにこ', joy: '大喜び', wink: 'ウインク', sleepy: 'すやすや', proud: 'ドヤ顔', worried: 'しょんぼり', surprised: 'びっくり', dizzy: '目が回る', cry: '泣き顔' };
export const PATTERNS = { none: 'なし', dots: '水玉', star: '星', heart: 'ハート', sprinkle: 'チョコスプレー', stripe: 'ボーダー', gingham: 'ギンガム', gradient: 'グラデーション' };
// 着せ替えの一覧は duck/wardrobe.json。from と to があるものは季節の服で、その期間だけ着る
export const WARDROBE = await fetch(new URL('duck/wardrobe.json', import.meta.url)).then(r => r.json()).catch(() => []);
const named = a => Object.fromEntries(a.map(w => [w.id, w.name])), cloth = id => WARDROBE.find(w => w.id === id);
export const HATS = { none: 'なし', ...named(WARDROBE.filter(w => !w.from)) };
export const SEASONS = WARDROBE.filter(w => w.from);
const md = d => `${d.getMonth() + 1}`.padStart(2, '0') + '-' + `${d.getDate()}`.padStart(2, '0');
export const inSeason = (w, d = new Date()) => w.from <= w.to ? w.from <= md(d) && md(d) <= w.to : md(d) >= w.from || md(d) <= w.to; // 年をまたぐ期間も使える
export const period = w => [w.from, w.to].map(x => x.split('-').map(Number).join('/')).join('〜');
export function dressed(d = {}, date = new Date()) { // きょう着ているもの。季節の服がなければ、ふだんのおめかし
  const now = SEASONS.filter(w => inSeason(w, date) && (d.season === w.id || d.season === 'auto' && !w.off));
  return now[0]?.id || (cloth(d.hat) ? d.hat : 'none');
}
// 絵はUnityのアヒルレースのアヒルを、体、くちばし、顔、おめかしに分けて撮ったもの
const LIDS = ['joy', 'wink', 'sleepy']; // 閉じた目は線だけなので、体の色に合わせて濃いか白かを選ぶ

const lum = h => { const n = parseInt(h.slice(1), 16), f = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); };
export const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;
// 体の色に合わせて、文字の色と、文字のまわりの色を決める。どの色でも読めるようにするため
const DARK = '#24172b', LIGHT = '#fffaf3';
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const inkOn = h => contrast(h, DARK) >= contrast(h, LIGHT) ? DARK : LIGHT;
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export const glowOn = h => mix(h, inkOn(h) === DARK ? '#ffffff' : '#000000', .6);

export function family(h) { // 近い色のなまえ
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), a = rgb(h);
  return Object.entries(COLORS).map(([k, v]) => [k, rgb(v).reduce((s, c, i) => s + (c - a[i]) ** 2, 0)]).sort((x, y) => x[1] - y[1])[0][0];
}

const at = p => new URL(p, import.meta.url).href;
const m = n => `-webkit-mask:url(${at(`duck/${n}.webp`)}) 0 0/100% 100%;mask:url(${at(`duck/${n}.webp`)}) 0 0/100% 100%`;
const CSS = `
:host{display:block;position:relative;aspect-ratio:690/730;container-type:inline-size;
 --body:#ffcb3e;--bill:#ff9753;--pattern:#fff;--outline:#fff;--shade:color-mix(in oklab,var(--body),#5b3a8a 40%);--ink:#33253a}
i,img,.halo,.face,.hat{position:absolute;inset:0;width:100%;height:100%;display:block}
/* 顔とおめかしは体より外へ出るので、ひとまわり大きい絵を使う */
.halo,.face,.hat{inset:-26.027% -13.043% auto;width:126.087%;height:130.137%}
.halo i{background:var(--outline)}
.body{background:var(--body);${m('body')}}
.pattern{background:var(--pattern);opacity:.7}
.shade{background:var(--shade);opacity:.75;${m('shade')}}
.light{background:#fff;${m('light')}}
.bill{background:var(--bill)}
.lids{background:var(--lid)}
.tint{background:var(--hat)}
.name{position:absolute;left:21%;right:9%;top:57%;height:31%;display:grid;align-content:center;text-align:center;color:var(--ink);
 font:700 8.2cqw/1.2 "M PLUS Rounded 1c",sans-serif;overflow-wrap:anywhere;overflow:hidden;
 -webkit-text-stroke:.2em var(--glow);paint-order:stroke fill}
.name.long{font-size:6.3cqw}
.name small{-webkit-text-stroke-width:.3em;font:500 4.4cqw/1.4 "M PLUS Rounded 1c",sans-serif;margin-top:.3em}
`;

export function duck(card, { base = '', name = true, date, wear: put } = {}) {
  const d = card.duck || {}, box = document.createElement('span'), host = document.createElement('span'), root = host.attachShadow({ mode: 'open' });
  box.className = 'duck'; box.append(host);
  // style.css で何を書いても、自分の場所からはみ出さないように囲う
  box.style.cssText = 'display:block;position:relative;aspect-ratio:690/730;contain:layout;clip-path:inset(-24% -10% -8%)';
  const pick = (v, set, def) => Object.hasOwn(set, v || '') ? v : def;
  const body = hex(d.body, '#ffcb3e'), eyes = pick(d.eyes, EYES, 'normal'), pat = pick(d.pattern, PATTERNS, 'none'), hat = cloth(put) || put === 'none' ? put : dressed(d, date), item = cloth(hat) || {}; // wear を渡すと、日付に関係なくそれを着る
  // wool は、体の色をほんのり混ぜた白い毛。名前は毛の上に来るので、文字の色も毛に合わせる
  const wool = item.wool && hex(item.from ? '' : d.hatColor, mix(body, '#fffaf4', lum(body) < .2 ? .92 : .82)), under = wool || item.suit || body; // suit は体ごと着る服。顔の穴から、もとの体の色が見える
  const vars = { body, bill: hex(d.bill, '#ff9753'), pattern: hex(d.patternColor, lum(body) > .8 ? '#f7a8c4' : '#ffffff'), ink: inkOn(under), glow: glowOn(under), lid: contrast(body, DARK) > 2.5 ? DARK : LIGHT, hat: wool || item.suit && body || hex(item.from ? '' : d.hatColor, item.color || '#ffffff') };
  const layer = (c, n) => `<i class="${c}" style="${m(n)}"></i>`, paint = n => `<img alt="" src="${at(`duck/${n}.webp`)}">`, on = hat !== 'none';
  const wear = on ? `<span class="hat">${layer('tint', 'tint-' + hat)}${paint('hat-' + hat)}</span>` : '', behind = item.behind; // 奥の耳当てや毛は顔の後ろにかくれる
  root.innerHTML = `<style>${CSS}</style><span class="halo outline">${item.suit ? '' : layer('', 'outline')}${layer('', 'edge-' + eyes)}${on ? layer('', 'edge-hat-' + hat) : ''}</span>
${item.suit ? '' : `<i class="body"></i>${pat === 'none' ? '' : layer('pattern', 'pat-' + pat)}<i class="shade"></i><i class="light"></i>`}
${behind ? wear : ''}<span class="face">${layer('bill', 'bill-' + eyes)}<span class="eyes">${paint('face-' + eyes)}${LIDS.includes(eyes) ? layer('lids', 'lid-' + eyes) : ''}</span></span>${behind ? '' : wear}`;
  root.querySelector('style').textContent += `:host{${Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(';')}}`;
  if (name) {
    const n = document.createElement('span'), s = document.createElement('small');
    n.className = 'name' + ([...card.title || ''].length > 13 || /[^\s]{10}/.test(card.title || '') ? ' long' : ''); n.textContent = card.title || 'なまえ';
    s.textContent = card.by || ''; if (card.by) n.append(s); root.append(n);
  }
  if (card.style && base) { // style.css はこのカードの中だけに効く
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(base + 'style.css', document.baseURI).href; root.append(l);
  }
  return box;
}
