"""カードのチェックが正しく働くかを調べる: python tests/test_build.py"""
import json, re, sys, tempfile, unittest, unittest.mock
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import build

GOOD = {'title': 'ツール', 'lead': 'ひとこと', 'by': 'なまえ', 'url': 'https://example.com/',
        'moods': ['笑いたい'], 'time': 'さくっと', 'tags': ['日本語OK'], 'duck': {'body': '#ffcb3e', 'eyes': 'happy'}}


class カード(unittest.TestCase):
    def look(self, name='my-tool', css=None, raw=None, files=(), **change):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / name
            f.mkdir()
            (f / 'card.json').write_text(raw or json.dumps({**GOOD, **change}), encoding='utf-8')
            for n in files:
                (f / n).parent.mkdir(exist_ok=True)
                (f / n).write_text('x')
            if css:
                (f / 'style.css').write_text(css, encoding='utf-8')
            return build.check(f)[1]

    def test_正しいカードは通る(self):
        self.assertEqual(self.look(), [])
        self.assertEqual(self.look(css='.body { background: url(sky.webp) }'), [])

    def test_まちがいを見つける(self):
        for change in [{'title': ''}, {'title': 'あ' * 41}, {'url': 'javascript:alert(1)'}, {'open': 'http://example.com'},
                       {'moods': ['ねむい']}, {'moods': '笑いたい'}, {'time': '1年'}, {'tags': [1]}, {'duck': 'yellow'},
                       {'duck': {'body': 'red'}}, {'duck': {'eyes': 'big'}}, {'duck': {'hat': ['crown']}}, {'duck': {'pattern': '__proto__'}}]:
            with self.subTest(change):
                self.assertTrue(self.look(**change))

    def test_こわれたファイルとフォルダ名(self):
        self.assertIn('1 行目', self.look(raw='{"title": "x",}')[0])
        self.assertTrue(self.look(raw='[]'))
        self.assertTrue(self.look(name='My_Tool'))

    def test_外を読むCSSは止める(self):
        for css in ['@import "x.css";', '.body{background:url(https://example.com/a.png)}', '.body{background:url("//example.com/a.png")}',
                    r'.body{background:\75rl(ht\74ps://example.com)}', '.body{background:image-set("/\t/example.com/a" 1x)}', '.body{background:url("h\tttp:example.com")}']:
            with self.subTest(css):
                self.assertTrue(self.look(css=css))

    def test_選べることばが画面とそろっている(self):
        js = (ROOT / 'core.js').read_text(encoding='utf-8') + (ROOT / 'duck.js').read_text(encoding='utf-8')
        words = lambda n: re.findall(r"'([^']+)'", re.search(rf'export const {n} = \[(.*?)\]', js)[1])
        keys = lambda n: re.findall(r"(\w+): '", re.search(rf'export const {n} = {{(.*?)}}', js)[1])
        self.assertEqual(words('MOODS'), build.MOODS)
        self.assertEqual(words('TIMES'), build.TIMES)
        for k, n in {'eyes': 'EYES', 'pattern': 'PATTERNS'}.items():
            self.assertEqual(keys(n), build.LOOKS[k])

    def test_プログラムを隠したファイルは止める(self):
        for n in ['evil.html', 'cover.svg', 'x.js', 'sub/a.htm', 'sub/style.css']:
            with self.subTest(n):
                self.assertTrue(self.look(files=[n]))
        self.assertEqual(self.look(files=['cover.webp', 'play/index.html', 'play/game.js']), [])

    def test_こわれたカードが1枚あっても全体は止まらない(self):
        for raw in [b'\xff\xfe', b'{"title": NaN}', b'{"title": "\\ud800"}', b'[' * 200000, b'{"n": ' + b'9' * 5000 + b'}']:
            with self.subTest(raw[:20]), tempfile.TemporaryDirectory() as d:
                f = Path(d) / 'my-tool'
                f.mkdir()
                (f / 'card.json').write_bytes(raw)
                self.assertTrue(build.check(f)[1])

    def test_リンクは止める(self):
        with unittest.mock.patch.object(Path, 'is_symlink', lambda p: p.name == 'cover.webp'):
            self.assertIn('リンク', self.look(files=['cover.webp'])[0])

    def test_不合格のカードはファイルも公開されない(self):
        with tempfile.TemporaryDirectory() as d, unittest.mock.patch.object(build, 'ROOT', Path(d)):
            for n, x in [('good-one', GOOD), ('bad-one', {**GOOD, 'url': 'javascript:1'})]:
                (Path(d) / 'cards' / n).mkdir(parents=True)
                (Path(d) / 'cards' / n / 'card.json').write_text(json.dumps(x), encoding='utf-8')
            build.build(site=Path(d) / '_site')
            self.assertEqual([p.name for p in (Path(d) / '_site' / 'cards').iterdir()], ['good-one'])

    def test_着せ替えの一覧と絵がそろっている(self):
        self.assertEqual(build.check_wardrobe(), [])
        for w in [{'id': 'nai', 'name': 'ない服'}, {'id': 'crown', 'name': 'x', 'from': '13-40', 'to': '01-31'}, {'id': 'crown', 'name': 'x', 'from': '12-20'}, {'id': '../x', 'name': 'x'}, {'id': 'crown', 'name': 'x', 'color': 'red'}]:
            with self.subTest(w):
                self.assertTrue(build.check_wardrobe([w]))

    def test_訳した文(self):
        self.assertEqual(self.look(en={'lead': 'Hi', 'text': 'ok'}, zh={'lead': '你好'}), [])
        for bad in ({'en': 'Hi'}, {'en': {'lead': 'x' * 61}}, {'zh': {'title': 'x'}}, {'ja': {'text': 3}}):
            with self.subTest(bad):
                self.assertTrue(self.look(**bad))

    def test_画面の訳がそろっている(self):
        en, zh = (json.loads((build.ROOT / 'lang' / f'{n}.json').read_text(encoding='utf-8')) for n in ('en', 'zh'))
        self.assertEqual(set(en), set(zh))
        for k in en:
            self.assertEqual({k.count('{}')}, {en[k].count('{}'), zh[k].count('{}')}, k)
        for w in build.WARDROBE:
            self.assertIn(w['name'], en)
        for w in build.MOODS + build.TIMES:
            self.assertIn(w, en)

    def test_季節の服はseasonにだけ書ける(self):
        self.assertEqual(self.look(duck={'season': 'sheep', 'hat': 'crown'}), [])
        self.assertEqual(self.look(duck={'season': 'auto'}), [])
        self.assertTrue(self.look(duck={'hat': 'sheep'}))
        self.assertTrue(self.look(duck={'season': 'crown'}))

    def test_いまあるカード(self):
        for f in (ROOT / 'cards').iterdir():
            with self.subTest(f.name):
                self.assertEqual(build.check(f)[1], [])


if __name__ == '__main__':
    unittest.main()
