"""cards/ の中を全部しらべて cards.json を作る。
  python tools/build.py          しらべて cards.json を作る
  python tools/build.py --check  しらべるだけ(プルリクエスト用)
  python tools/build.py --site _site  合格したカードのファイルだけを _site/cards に写す(公開用)
"""
import json, os, re, shutil, subprocess, sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEXT = {'title': 40, 'lead': 60, 'by': 40, 'text': 2000}
NEED = ['title', 'lead', 'by', 'url']
TIMES = ['さくっと', 'ほどほど', 'たっぷり']
MOODS = ['はかどりたい', 'なにか作りたい', 'ながめていたい', 'じっくり調べたい', '笑いたい']
LOOKS = {
    'eyes': ['normal', 'happy', 'joy', 'wink', 'sleepy', 'proud', 'worried', 'surprised', 'dizzy', 'cry'],
    'pattern': ['none', 'dots', 'star', 'heart', 'sprinkle', 'stripe', 'gingham', 'gradient'],
}
WARDROBE = json.loads((ROOT / 'duck' / 'wardrobe.json').read_text(encoding='utf-8'))
LOOKS['hat'] = ['none'] + [w['id'] for w in WARDROBE if 'from' not in w]
LOOKS['season'] = ['none', 'auto'] + [w['id'] for w in WARDROBE if 'from' in w]
COVERS = ['cover.webp', 'cover.png', 'cover.jpg']
FILES = {'.webp', '.png', '.jpg', '.jpeg', '.gif', '.woff2', '.md', '.txt'}  # play/ の外に置けるもの。HTMLやSVGはプログラムを隠せるので置けない


def no_number(x):
    raise ValueError(f'{x} は使えません')


def risky_css(css):
    t = re.sub(r'\s+', '', css).lower()  # 空白やタブをはさんだ書き方でもすり抜けないようにする
    return '\\' in t or re.search(r'@import|https?:|(?<!\*)//(?!\*)', t)


def added(folder):  # スタンドに並んだ日時(日本時間)。お知らせページで週ごとに分けるのに使う
    try:
        out = subprocess.run(['git', 'log', '-m', '--first-parent', '--diff-filter=A', '--date=iso-strict-local', '--format=%cd', '--', f'cards/{folder.name}/card.json'],
                             cwd=ROOT, capture_output=True, text=True, env={**os.environ, 'TZ': 'JST-9'}).stdout.split()
        return out[0] if out else ''
    except OSError:
        return ''  # Git がなくても、スタンドはふつうに動く


def check(folder):
    bad = []
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,38}', folder.name):
        bad.append('フォルダ名は英小文字、数字、ハイフンだけにしてください')
    for f in [folder, *folder.rglob('*')]:
        if f.is_symlink():  # 公開するとき、リンク先の関係ないファイルまで出てしまう
            return None, bad + [f'{f.name!r} はリンクです。本物のファイルを置いてください']
    for f in folder.rglob('*'):
        top = f.relative_to(folder).parts[0]
        if f.is_file() and top != 'play' and f.relative_to(folder).as_posix() not in ('card.json', 'style.css') and f.suffix.lower() not in FILES:
            bad.append(f'{f.name!r} は置けません。プログラムは play フォルダに入れてください')
    try:
        card = json.loads((folder / 'card.json').read_text(encoding='utf-8-sig'), parse_constant=no_number)
        json.dumps(card, ensure_ascii=False).encode('utf-8')
    except FileNotFoundError:
        return None, bad + ['card.json がありません']
    except json.JSONDecodeError as e:
        return None, bad + [f'card.json の {e.lineno} 行目あたりで、カンマかカギかっこが合っていません']
    except (ValueError, RecursionError):
        return None, bad + ['card.json を読めません。文字コードをUTF-8にして、見本と見くらべてください']
    if not isinstance(card, dict):
        return None, bad + ['card.json は { から始めてください']
    if 'trial' in card:
        bad.append('"trial" は使えません')
    for k in NEED:
        if not card.get(k):
            bad.append(f'"{k}" を書いてください')
    for k, n in TEXT.items():
        v = card.get(k, '')
        if not isinstance(v, str) or len(v) > n:
            bad.append(f'"{k}" は {n} 文字までの文章にしてください')
    for g in ('ja', 'en', 'zh'):  # ほかの言葉に訳した文。なくてもよい
        t = card.get(g, {})
        if not isinstance(t, dict) or not set(t) <= {'lead', 'text'} or any(not isinstance(v, str) or len(v) > TEXT[k] for k, v in t.items()):
            bad.append(f'"{g}" は {{ "lead": "60文字まで", "text": "2000文字まで" }} の形にしてください')
    for k in ('url', 'open'):
        if card.get(k) and not re.fullmatch(r'https://[^\s"<>\\@]+', str(card[k])):
            bad.append(f'"{k}" は https:// で始まるリンクにしてください')
    for k in ('moods', 'tags'):
        if not isinstance(card.get(k, []), list) or not all(isinstance(x, str) and len(x) <= 16 for x in card.get(k, [])):
            bad.append(f'"{k}" は ["ことば", "ことば"] の形にしてください')
    if card.get('moods') and isinstance(card['moods'], list) and not set(map(str, card['moods'])) <= set(MOODS):
        bad.append('"moods" は次から選んでください: ' + '、'.join(MOODS))
    if card.get('time', TIMES[0]) not in TIMES:
        bad.append('"time" は次から選んでください: ' + '、'.join(TIMES))
    duck = card.get('duck', {})
    if not isinstance(duck, dict):
        bad.append('"duck" は { } の形にしてください')
    else:
        for k in ('body', 'bill', 'patternColor', 'hatColor'):
            if duck.get(k) and not re.fullmatch(r'#[0-9a-fA-F]{6}', str(duck[k])):
                bad.append(f'"duck" の "{k}" は #ffcb3e のような色にしてください')
        for k, names in LOOKS.items():
            if k in duck and duck[k] not in names:
                bad.append(f'"duck" の "{k}" は次から選んでください: ' + '、'.join(names))
    css = folder / 'style.css'
    if css.exists() and risky_css(css.read_text(encoding='utf-8', errors='replace')):
        bad.append('style.css から外のサイトは読みこめません。画像は同じフォルダに置いてください。\\ と // も使えません')
    for f in folder.rglob('*'):
        if f.is_file() and f.relative_to(folder).parts[0] != 'play' and f.stat().st_size > 1_000_000:
            bad.append(f'{f.name!r} は 1MB より小さくしてください')
    card.update(id=folder.name, style=css.exists(), play=(folder / 'play' / 'index.html').exists(),
                cover=next((c for c in COVERS if (folder / c).exists()), ''))
    return card, bad


def day(s):
    try:
        return bool(date.fromisoformat(f'2024-{s}')) and len(s) == 5
    except ValueError:
        return False


def check_wardrobe(items=WARDROBE, root=ROOT):  # 着せ替えの一覧と絵がそろっているか
    bad = []
    for w in items:
        i = w.get('id', '')
        if not re.fullmatch(r'[a-z][a-z0-9-]*', i) or i in ('none', 'auto') or not w.get('name'):
            bad.append(f'{i or "名前のない服"}: id は英小文字、name は画面に出す名前にしてください')
        if [x.get('id') for x in items].count(i) > 1:
            bad.append(f'{i}: 同じ id が2つあります')
        if ('from' in w or 'to' in w) and not (day(str(w.get('from'))) and day(str(w.get('to')))):
            bad.append(f'{i}: from と to は "12-20" のような月日にしてください')
        if w.get('color') and not re.fullmatch(r'#[0-9a-fA-F]{6}', w['color']):
            bad.append(f'{i}: color は #ffcb3e のような色にしてください')
        bad += [f'{i}: duck/{n}-{i}.webp がありません' for n in ('tint', 'hat', 'edge-hat') if not (root / 'duck' / f'{n}-{i}.webp').exists()]
    return bad


def build(write=True, site=None):
    cards, ng = [], 0
    worn = check_wardrobe()
    if worn:
        sys.exit('\n   - '.join(['NG duck/wardrobe.json', *worn]))
    for folder in sorted(p for p in (ROOT / 'cards').iterdir() if p.is_dir()):
        card, bad = check(folder)
        print(('NG ' if bad else 'OK ') + folder.name)
        for b in bad:
            print('   -', b)
        ng += bool(bad)
        if card and not bad:
            card['added'] = added(folder) if write else ''
            cards.append(card)
            if site:
                shutil.copytree(folder, Path(site) / 'cards' / folder.name)
    if write:
        (ROOT / 'cards.json').write_text(json.dumps(cards, ensure_ascii=False), encoding='utf-8')
    print(f'{len(cards)}羽そろいました' + (f'。直すカードが{ng}枚あります' if ng else ''))
    return ng


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if '--site' in sys.argv:
        build(site=sys.argv[sys.argv.index('--site') + 1])  # 直すところがあるカードは飛ばして公開する
    else:
        sys.exit(1 if build('--check' not in sys.argv) else 0)
