# あひるスタンド（DHGS非公式）

[English](https://duckthen.github.io/ahiru-stand/?lang=en) / [中文](https://duckthen.github.io/ahiru-stand/?lang=zh)

> **English**: An unofficial portal for tools made by students and teachers at our grad school. Open the site, choose English, and use "Add your work" to make a duck card and submit it on GitHub. You can write in Japanese, English or Chinese.
>
> **中文**：展示研究生院学生和老师作品的非官方网站。打开网站选择“中文”，点“发布我的作品”，做好鸭子卡片后在GitHub上提交。用日语、英语或中文写都可以。

[![あひるスタンドの紹介動画を見る](pr/1-stand.jpg)](https://duckthen.github.io/ahiru-stand/pr/movie.mp4)

**[▶ 1分の紹介動画を見る / Watch the video / 观看视频](https://duckthen.github.io/ahiru-stand/pr/movie.mp4)**（音が出ます）

| アヒルの着せかえ | 自分だけのUIも作れる |
|---|---|
| ![猫耳やひつじの服を着た8羽のアヒル](pr/2-dress.jpg) | ![同じ作品を、アヒル、美術館、雑誌、デスクトップの見た目で並べた見本](pr/3-your-ui.jpg) |

院生や先生がつくったツールを、いまの気分でさがせるスタンドです。1つの作品が1羽のアヒルになります。
Gitを使って自分のアヒルを足したり、しくみを好きなだけ改造したりできます（[使ってよい範囲](#ライセンス)）。

## 自分の作品をのせる（ブラウザだけでできます）

1. [GitHub](https://github.com/) のアカウントをつくります
2. サイトの「自分の作品をのせる」で、色やおめかしを選びます。「プールに浮かべてみる」と「提出を練習する」は自分の画面だけで動くので、何度でも試せます。説明を書くのが苦手なら、「説明をAIに書いてもらう」を開いて、自分のClaudeに手伝ってもらえます
3. 「GitHubで提出する」を押します
4. 緑の「Commit changes」、次に「Propose changes」を押します
5. 「Create pull request」を押します

これで提出できました。自動チェックが通って取りこまれると、数分でスタンドに並びます。

### 出てくることば

| ことば | 意味 |
|---|---|
| リポジトリ | 作品のファイルと、変更の記録が入った置き場所 |
| フォーク | 人のリポジトリを自分用に写したもの |
| コミット | 変更を記録すること。ゲームのセーブに近いです |
| プルリクエスト | 「この変更を取りこんでください」というお願い |

## アヒルの中身

```
cards/
  my-tool/          フォルダ名は英小文字、数字、ハイフン
    card.json       説明と見た目（必須）
    cover.webp      画面の画像（png、jpg でもOK。1MBまで）
    style.css       自分のアヒルだけに効くCSS
    play/           ブラウザで動く作品
```

ほかの人のフォルダは変更しないでください。

### ほかの言葉の訳をつける

説明は、日本語、英語、中国語のどれで書いても大丈夫です。訳があれば、`card.json` に足せます。見る人が選んだ言葉の訳がないときは、元の文が出ます。「説明をAIに書いてもらう」を使うと、訳も一緒に入ります。

```json
"en": { "lead": "A tiny weather window", "text": "Type a place name..." },
"zh": { "lead": "小小的天气窗口", "text": "输入地名……" }
```

### あとから着がえさせる

1. サイトで自分のアヒルを押して、「このアヒルを着がえさせる」を押します
2. 表情、もよう、おめかし、季節の着がえを選びます。ひとことや説明も直せます
3. 「中身をコピーしてGitHubを開く」を押し、開いた画面の文字を全部選んで貼りつけます
4. 提出のときと同じボタンを押します

季節の服は、決まった期間だけ着ます。期間が終わると、`hat` で選んだふだんのおめかしに戻ります。

### card.json で変えられる見た目

| 項目 | 選べるもの |
|---|---|
| `body` `bill` `patternColor` `hatColor` | `#ffcb3e` のような色 |
| `eyes` | `normal` `happy` `joy` `wink` `sleepy` `proud` `worried` `surprised` `dizzy` `cry` |
| `pattern` | `none` `dots` `star` `heart` `sprinkle` `stripe` `gingham` `gradient` |
| `hat` | `none` `crown` `ribbon` `flower` `leaf` `cap` `chick` `headphones` `glasses` `cat` `calico` `blackcat` |
| `season` | `none`（着がえない） `auto`（季節の服が出たら自動で着がえる） `sheep`（12/20〜1/31） |

`moods` と `time` は「気分に合うツールをさがす」の結果に使われます。選べることばは「自分の作品をのせる」の画面と同じです。

### style.css でもっと自由に

`style.css` は自分のアヒルの中だけに効くので、ほかの人のカードは崩れません。

| クラス | 場所 |
|---|---|
| `.outline` | 白い縁取り。`:host { --outline: #ffd84a }` で色を変えられます |
| `.body` | 体 |
| `.shade` `.light` | 影とつや |
| `.bill` | くちばし |
| `.eyes` | 目と口の中 |
| `.pattern` | もよう |
| `.hat` | おめかし |
| `.name` | お腹の文字 |

見本は [cards/where-weather/style.css](cards/where-weather/style.css) です。`@keyframes` で動かすこともできます。
画像を使うときは同じフォルダに置いてください。

### Unityの作品を入れる

1. Unityの Build Settings で WebGL を選びます
2. Player Settings の Publishing Settings で Compression Format を `Disabled` にします
3. 書き出したファイルを `cards/my-tool/play/` に入れます（`play/index.html` がある形）

カードに「ここで遊ぶ」ボタンが出ます。1ファイル100MBを超えるものはGitHubに置けません。

## 自分のUIで作りたい人へ

アヒルとプールは、DUCKTHENが好きで作っている見た目の一例です。しくみは `core.js` に分けてあるので、フォークして、まったくちがう見た目のサイトにできます。どのUIで開いても、院のみんなの同じ作品が並びます。

作りかたは [設計仕様書](SPEC.md)、始めるときのひな形は [starter/index.html](starter/index.html) にあります。

## しくみを知りたい人へ

![あひるスタンドのなかみ地図。カードを読んで計算し、アヒルにして見せるまでの流れ、アヒルの層、提出から公開まで、ファイルの役割、弱いところ](docs/nakami-map.png)

手元で動かしているときは http://localhost:8080/nakami-map.html でも見られます。暗い表示では夜のプールになります。

## 手元で動かす

Python 3 があれば動きます。

```
git clone https://github.com/DUCKTHEN/ahiru-stand.git
cd ahiru-stand
python tools/serve.py
```

http://localhost:8080 を開きます。カードを直したら、ページを開き直すと反映されます。

提出する前に、書きまちがいを調べられます。

```
python tools/build.py --check
```

## テスト

改造したら、こわれていないかを2つのテストで調べられます。

1. カードのチェック: `python tests/test_build.py`
2. 画面の動き: `python tools/serve.py` を動かして http://localhost:8080/tests/ を開く

## 管理する人へ

- 最初に GitHub の Settings → Pages → Source で「GitHub Actions」を選びます
- 取りこむ前に「Files changed」を開いて、変わったのが提出した人の `cards/` のフォルダだけかを見ます。`.github` `tools` `core.js` などが変わっていたら、わかるまで取りこまないでください
- `play/` は中身を見てから取りこんでください。「ここで遊ぶ」からは箱の中で動くので、いいねなどの保存データには触れません。ただし、`play/index.html` のURLを直接開くと箱の外で動きます
- `main` は、下の「`main` の守り」の決まりで守ります。Actions の設定では、はじめての人のチェックに承認が要るようにします
- 自分のGitHubは2段階認証にします。取りこめる人は、信頼できる人だけにします
- リポジトリの場所を変えたときは `site.json` の `repo` と `home`（公開されたサイトのURL）、`index.html` の上のほうにある `duckthen.github.io` を直します

### `main` の守り

`main` は、公開されているサイトの元です。Settings → Rules → Rulesets の「Protect main」で、次の3つを守っています。管理者も例外ではありません。

| 決まり | GitHubでの名前 | 防げること |
|---|---|---|
| プルリクエストを通す | Require a pull request before merging | `main` がいきなり書きかわること |
| 自動チェックに合格する | Require status checks to pass（`check`） | こわれたカードがのること |
| 削除と、記録の書きかえを禁止する | Restrict deletions、Block force pushes | `main` や過去の記録が消えること |

ほかの人の承認は、なくても取りこめる設定です（Required approvals は 0）。この設定はフォークには写らないので、自分のスタンドを作った人は、自分で入れてください。

### 毎週のお知らせ

[お知らせページ](https://duckthen.github.io/ahiru-stand/news.html)は、毎週土曜の19時（日本時間）に、その1週間で増えた作品へ自動で切りかわります。

1. 作品を取りこむと、`tools/build.py` がGitの記録から `main` に入った日時を調べて、`cards.json` に書きます
2. `core.js` の `issues` が、土曜の19時を区切りにして、作品を週ごとにまとめます。19時ちょうどからの作品は、次の週に入ります
3. 新しい作品がない週は、前のお知らせがそのまま残ります

`site.json` の `opened` より前からある作品は、お知らせにのりません。

| ボタン | 動き |
|---|---|
| Xで共有 | 文とリンクが入った、Xの投稿画面を開きます |
| Slack用にコピー | お知らせの文をコピーします。Slackに貼って使います |
| ほかのアプリで共有 | スマホなどで、対応しているときだけ出ます |

どのボタンも、自動では投稿しません。
管理する人は、`news.html?slack` を開くと、次のお知らせの下書きと、Slackに貼る文を19時より前に見られます。このページはリンクを知っている人ならだれでも開けるので、秘密のものは入れないでください。

### 画面の言葉を直す

訳は `lang/en.json` と `lang/zh.json` にあります。左が画面の日本語、右が訳です。`{}` には数や名前が入るので、消さないでください。画面の日本語を変えたときは、左の見出しも同じ文に直します。訳がない文は、日本語のまま出ます。

### 季節の服を足す

着せ替えの一覧は `duck/wardrobe.json` です。絵を3枚入れて1行足すと、選ぶ画面にもチェックにも出てきます。プログラムは変えません。

```json
{ "id": "sheep", "name": "ひつじ", "from": "12-20", "to": "01-31", "wool": true, "behind": true }
```

| 項目 | 意味 |
|---|---|
| `id` | 英小文字の名前。絵のファイル名にも使います |
| `from` `to` | 着る期間。年をまたいでも大丈夫です。毎年くり返します。書かなければ、いつでも着られるおめかしになります |
| `color` | もとの色 |
| `wool` | `true` にすると、`color` の代わりに、体の色をほんのり混ぜた白でぬります |
| `behind` | `true` にすると、顔の後ろに重ねます |
| `suit` | 体ごと着る着ぐるみのときに、お腹のあたりの色を書きます。もとの体はかくれて、`tint-` の絵（顔の穴）に体の色が出ます |
| `off` | `true` にすると、選ぶ画面に出なくなり、「おまかせ」でも着ません。もう選んでいるアヒルはそのままです |

絵は `duck/tint-名前.webp`（色をぬる形）、`duck/hat-名前.webp`（影や飾り）、`duck/edge-hat-名前.webp`（白いふち）の3枚です。大きさはほかの服と同じにします。
名前の訳は `lang/en.json` と `lang/zh.json` に足します。
服をやめるときは行を消さずに `off` を使ってください。消すと、その服を選んでいるカードがチェックに落ちます。

## ライセンス

**English**: The code and documentation are under the [MIT License](LICENSE). Works in `cards/` belong to the people who made them. Images and videos are not covered by the MIT License, but you may use and change the duck images in `duck/` as part of a modified version of this site.

| もの | 使ってよい範囲 |
|---|---|
| プログラムと説明文 | [MITライセンス](LICENSE)。著作権の表示とライセンスの文を残せば、自由に使えて、改造もできます |
| `cards/` の作品、文、画像 | 作った人のものです。使いたいときは、作った人の決まりを見るか、本人に聞いてください |
| アヒルの絵（`duck/` の画像） | あひるスタンドを改造したサイトの中でなら、使うことも、描きかえることもできます。グッズや別の作品など、ほかの使い方は許可していません |
| そのほかの画像と動画 | MITライセンスには入りません |

院生や先生が使う非公式のページです。大学が運営する公式サイトではありません。
