<!--
---
id: day136
slug: master-keying-explorer
title: "Master Keying Explorer"
subtitle_ja: "マスターキーシステムのシミュレーター"
subtitle_en: "A master key system simulator"
description_ja: "1つの錠前が何本の鍵で開くか、1本の鍵がどの扉まで開けるかがわかる、マスターキーシステムのシミュレーターです。架空の2階建てのホテル（6部屋と共用の入口）で、支配人の鍵・清掃係の鍵・客の鍵を錠前に差し、マスターピンのどの切れ目がシアラインにそろうかを横と正面からの図で確かめられます。鍵をなくしたときに組み直す錠前と作り直す鍵の数を3本で比べたり、配っていない鍵でも扉が開くことを鍵山の高さの全部の組み合わせのます目の表で見たり、マスターキーを設けると鍵違いがなぜ減るのかを順に数えたりできます。25枚の座学カードと24問の確認問題があります。"
description_en: "A master key system simulator: see how many keys open one lock, and how many doors one key opens. In a fictional two-story hotel with six rooms and a shared entrance, put the manager’s, a cleaner’s, or a guest’s key into a lock and watch which break of the master pins lines up with the shear line, from the side and from the front. Compare how many locks must be rekeyed and keys made again when each key is lost, see in a table of every key that keys nobody was given still open doors, and count step by step why master keys leave fewer key differs. It has 25 learning cards and 24 quiz questions."
category_ja:
  - 物理的セキュリティ
category_en:
  - Physical Security
difficulty: 2
tags:
  - master-key
  - master-keying
  - pin-tumbler
  - lock-mechanism
  - physical-security
  - access-control
  - interactive-learning
repo_url: "https://github.com/ipusiron/master-keying-explorer"
demo_url: "https://ipusiron.github.io/master-keying-explorer/"
hub: true
---
-->

[English](README.en.md) · 日本語

# Master Keying Explorer - マスターキーシステムのシミュレーター

![GitHub Repo stars](https://img.shields.io/github/stars/ipusiron/master-keying-explorer?style=social)
![GitHub forks](https://img.shields.io/github/forks/ipusiron/master-keying-explorer?style=social)
![GitHub last commit](https://img.shields.io/github/last-commit/ipusiron/master-keying-explorer)
![GitHub license](https://img.shields.io/github/license/ipusiron/master-keying-explorer)
[![GitHub Pages](https://img.shields.io/badge/demo-GitHub%20Pages-blue?logo=github)](https://ipusiron.github.io/master-keying-explorer/)

**Day136 - 生成AIで作るセキュリティツール200**

1つの錠前が何本の鍵で開くか、1本の鍵がどの扉まで開けるかがわかる、マスターキーシステムのシミュレーターです。
架空の2階建てのホテル（6部屋と共用の入口）で、支配人の鍵・清掃係の鍵・客の鍵を錠前に差し、マスターピンのどの切れ目がシアラインにそろうかを、横と正面からの図で確かめられます。25枚の座学カードと24問の確認問題があります。

## 🌐 デモページ

👉 [https://ipusiron.github.io/master-keying-explorer/](https://ipusiron.github.io/master-keying-explorer/)

ブラウザーだけで動きます。入力したものを外部へ送ることはありません。

## 📸 スクリーンショット

![「鍵で開ける」タブ。101の錠前に全館の鍵を差した状態](assets/screenshot1.png)

*「鍵で開ける」タブの最初の画面。101の錠前に全館の鍵（33333）を差すと、建物の図で7枚の扉が全部開き、5本のピンの切れ目がすべてシアラインにそろいます。*

![1階の鍵で内筒を回した状態](assets/screenshot2.png)

*1階の鍵（11333）で内筒を回すと、正面からの図で、シアラインより下の部品が内筒と一緒に回ります。*

![入口の錠前に101の鍵を差した状態](assets/screenshot3.png)

*入口の錠前は、どのピンにもマスターピンが2つあり、配った9本のどの鍵でも開きます。*

![「鍵と扉」タブの手順2。清掃係の鍵をなくしたときの比べ](assets/screenshot4.png)

*「鍵と扉」タブの手順2。清掃係の鍵をなくすと、組み直す部屋の錠前は3つ、作り直す鍵は4本です。客・清掃係・支配人の3本を横棒で比べます。*

![「鍵と扉」タブの手順3。配っていない鍵33115で101と201が開く](assets/screenshot5.png)

*手順3。だれにも配っていない鍵33115でも、101と201の扉が開きます。錠前のピンの切れ目から、合う鍵山の高さへと順に確かめます。*

![「鍵と扉」タブの手順4。243通りの鍵のます目の表](assets/screenshot6.png)

*手順4。鍵山の高さが1・3・5だけでできる243通りの鍵を、開ける部屋の扉の数で色分けしたます目の表です。ますに合わせると、その鍵で開く扉が吹き出しに出ます。*

![「鍵違いを数える」タブ](assets/screenshot7.png)

*「鍵違いを数える」タブ。マスターキーを設けると、部屋の鍵に使える鍵山の高さの組み合わせが3,125通りから1,024通り、32通りへと減る理由を、手順ごとに確かめます。*

![「座学」タブ。作りと階層のカード](assets/screenshot8.png)

*「座学」タブ。マスターピンの切れ目、鍵の階層、全部の鍵で開く入口などを、図や表のあるカードで読みます。*

![「確認問題」タブ。問1に答えた状態](assets/screenshot9.png)

*「確認問題」タブ。答えを選ぶと、正解かどうかと解説が出ます。まちがえたときは、答えのあるカードへ移れます。*

## ✨ 機能

| タブ | できることと学べること |
|---|---|
| 鍵で開ける | 差す鍵（全館の鍵・階の鍵・部屋の鍵・ほかの人の鍵）を選び、建物の図で扉を押して、その錠前に差す。開く扉は建物の図で開いた扉になる。横からの図と正面からの図で、どの切れ目がシアラインにそろうか、マスターピンが内筒と外筒のどちらの側に残るかを見る。自分で鍵山の高さを選んだ鍵も試せる |
| 鍵と扉 | 手順1〜4で、鍵ごとに開く扉の数、鍵をなくしたときに組み直す錠前と作り直す鍵の数（3本の比べ）、配っていない鍵でも開く例、全部の鍵のます目の表を順に見る。全部の鍵と扉の表もある |
| 鍵違いを数える | 手順1〜5で、鍵違い（3,125通り）、支配人の鍵を設けたとき（1,024通り）、薄すぎるマスターピンを避けたとき（32通り）、階と部屋の分け方、1つの錠前を開けられる鍵の数（部屋32通り・入口243通り）を確かめる |
| 座学 | ピンタンブラー錠のおさらい（ピンをつまんで確かめられる図と、Pin Tumbler Explorer へのリンク）、作りと階層、鍵と扉と紛失、弱点と対策、情報セキュリティとの対応、使われる場面の25枚のカード |
| 確認問題 | 24問の3択。予測の問いを含む。まちがえたら答えのあるカードへ移れる |

日本語と英語、明るい表示と暗い表示を切り替えられます。
選んだ言語・表示・動きの速さだけをブラウザーに保存します。

## 📖 使い方

### 鍵を選んで、扉を押す

1. 「鍵で開ける」タブを開くと、101の錠前に全館の鍵（支配人）が差してあります。
2. 「1 差す鍵を選ぶ」で鍵のカードを押すと、いま見ている錠前にその鍵が入ります。
3. 「2 中を見る扉を、建物の図で押す」で扉を押すと、その錠前に同じ鍵が入ります。扉はTabキーで選び、EnterキーかSpaceキーでも押せます。
4. 5本とも、切れ目がシアラインにそろったら「内筒を回す」で回します。鍵を替えるときは、先に「元に戻す」を押します。
5. 最後に入口の扉を押して、全部の鍵で開く入口の作りを確かめます。

### 図の見方

- 青が上ピン、赤紫がマスターピン、橙が下ピン、紫の点線がシアラインです。
- 緑の線の所が、シアラインにそろった切れ目です。
- 図の中の番号の丸を押すと、そのピンを正面から見た図になります。

### 鍵と扉、鍵違いを数える

「鍵と扉」と「鍵違いを数える」は、手順のカードを上から順に押していけば、ひと通りわかるようにしてあります。
手順によっては、先に数を予想して答えてから、答えを見ます。
鍵を抜いた錠前の図では、ピンをつまんで上下に動かせます（矢印キーでも）。どの切れ目でもシアラインにそろうことを、手で確かめられます。シアラインにそろえて離すと、内筒に軽く回す力がかかっているつもりで、シアラインより上の部品は外筒に引っかかって残り、下の部品は落ちます。5本とも残すと内筒が回ります。ほかの位置で離すと、バネで元へ戻ります（キーボードでは、矢印で動かし、EnterキーかSpaceキーで離し、Homeキーで戻します）。
「鍵と扉」の手順4では、243通りの鍵を「枚数で分ける」（棒グラフと鍵の札）と「表で見る」で切り替えられます。表のますに合わせると、その鍵で開く扉が吹き出しに出ます。

### 表示とキーボード操作

右上のボタンで、言語（EN／JA）、明暗、ヘルプを切り替えます。
タブは左右の矢印キーでも移れます。
狭い画面では、タブの名前が短くなり（鍵・扉・数える・座学・問題）、横からの図と正面からの図を切り替えて使います。

## 🎯 ユースケース

このツールならではの使い方

- 1本の鍵が開ける範囲を数で見せる：建物の管理や防犯を学ぶ人が、全館の鍵は7枚、1階の鍵は4枚、101の鍵は2枚の扉を開けることを確かめ、便利な鍵ほど開ける範囲が広いことを説明する。
- 鍵をなくしたときの手間を比べる：客の鍵なら錠前1つ・鍵1本、清掃係の鍵なら錠前3つ・鍵4本、支配人の鍵なら錠前6つ・鍵9本を組み直したり作り直したりすることを、3本の横棒で見比べる。マスターキーの管理がなぜ大事かの例になる。
- 意図しない鍵が出ることを見せる：配っていない鍵33115が101と201の両方を開けることや、配っていないのに2枚以上の部屋を開ける鍵が40通りあることを、ます目の表と一覧で確かめる。仕組みを足すと思わぬ抜け道が生まれる例になる。
- 情報システムの権限と結びつける：全館の鍵を管理者のパスワード、意図しない鍵を権限の広がりすぎにたとえ、たとえの限界（錠前では1本だけを止められない）も含めて考える。
- 組み合わせの数を数える：数学を学ぶ人が、5×5×5×5×5＝3,125、4×4×4×4×4＝1,024、2×2×2×2×2＝32、3×3×3×3×3＝243を、条件を足すと数がどう変わるかの例として確かめる。

勉強会で錠前の中の図を示したり、ホテルや事務所の鍵の仕組みを説明したりする用途にも使えます。
[Pin Tumbler Explorer](https://ipusiron.github.io/pin-tumbler-explorer/)と並べると、マスターピンのない錠前とある錠前の違いを確かめられます。

## 🔬 教材モデルと限界

- 錠前は5本のピン、鍵山の高さは1〜5の5段の架空の模型です。寸法や鍵山の高さは教材上の値で、実在の製品のものではありません。
- 全館の鍵は33333、1階の鍵は11333、2階の鍵は55333、部屋の鍵は前の2けたが階、後ろの3けたが部屋を表します（例：101の鍵は11115）。
- 同じピンをそろえる鍵山の高さどうしの差は2以上にしています。差が1の薄いマスターピンは、内筒と外筒のすき間にずれ込むおそれがあり、鍵山の高さが少し違う鍵でも開きやすくなるためです。
- 入口は、どのピンにもマスターピンが2つあり、鍵山の高さが1・3・5のどの鍵でもそろいます。
- 隣り合う鍵山の高さの差の上限（MACS）など、実際の錠前の決まりは入れていません。
- 鍵違いなどの数は模型の数え方で、実際の錠前や建物の安全さを表す数ではありません。
- 部屋の鍵からマスターキーを割り出す手順は扱いません。

## 📚 参考図書

- IPUSIRON『ハッカーの学校 鍵開けの教科書』

## 🔗 参考資料

- Matt Blaze: [Rights Amplification in Master-Keyed Mechanical Locks](https://www.mattblaze.org/papers/mk.pdf)（IEEE Security & Privacy, 2003）
- Matt Blaze: [Keep it secret, stupid!](https://www.mattblaze.org/papers/kiss.html)
- [Wikipedia: Master keying](https://en.wikipedia.org/wiki/Master_keying)
- [Lockwiki: Master key](https://lockwiki.com/index.php/Master_Key)
- [LIST Council: The Professional Locksmith Dictionary](https://www.listcouncil.org/wp-content/uploads/2022/12/LIST-Dictionary-UPDATED_12-25-22.html)
- [Locksmith Ledger: Masterkeying by the Numbers](https://www.locksmithledger.com/home/article/21095739/masterkeying-by-the-numbers)
- [ASSA ABLOY: Master Key Systems](https://www.assaabloy.com/id/en/solutions/topics/master-key-systems)

## 🔒 データの扱いと安全対策

- 入力した鍵山の高さや答えを外部へ送りません。外部のライブラリーやCDNも使いません。
- ページはContent Security Policy（meta要素）で、読み込めるものを同じ場所のファイルに限っています。
- ブラウザーに保存するのは、言語・明暗・動きの速さだけです。

## ❓ FAQ

### 101の錠前は、なぜ32通りの鍵で開くのか

どのピンにも切れ目が2か所あり、5本のピンのどれも、合う鍵山の高さが2通りあるためです（2×2×2×2×2＝32）。配ったのはそのうち3本（客・清掃係・支配人）だけです。

### 鍵山が低いのに、なぜ上の切れ目がそろうのか

鍵山が低いと下ピンが低い所にとどまり、下ピンとマスターピンを合わせた高さで、ちょうど上の切れ目がシアラインに来るためです。

### 入口だけを組み直して、なくした鍵を締め出せないのか

入口は配った9本のどれでも開く作りなので、なくした1本だけを締め出すことはできません。締め出すには、全員の鍵を替えることになります。

### 実際の鍵の作成や錠前の性能評価に使えるか

使えません。模型の数と決まりで動く教材です。

## 🧪 テスト

Node.js 22以上で、依存パッケージをインストールせずに実行できます。

```sh
npm test
```

画面撮影には、Python、Playwright、Chromiumが別途必要です。

```sh
python scripts/capture-screenshots.py --out assets
```

## 📁 ディレクトリー構造

```text
master-keying-explorer/          # プロジェクトルート
├── index.html                   # ページの入口とCSP
├── app.js                       # 画面の構造と状態、操作、アニメーション
├── core.js                      # 建物の模型、開く扉、錠前ごとに開けられる鍵の数、集計、紛失時の数、鍵の刃とピンの組
├── diagrams.js                  # 横から見た図、正面から見た図、建物の図、ピンの組の図、比べの横棒のSVG描画
├── content.js                   # 日英のヘルプ、座学のカード、確認問題
├── style.css                    # 画面幅と明暗に対応するスタイル
├── favicon.svg                  # ブラウザー用アイコン
├── package.json                 # Node.jsのテスト実行設定
├── README.md                    # 日本語の説明
├── README.en.md                 # 英語の説明
├── LICENSE                      # MITライセンス
├── CLAUDE.md                    # 開発時に守る仕様と確認手順
├── .gitignore                   # 生成物などのGit除外設定
├── .gitattributes               # テキストの改行設定
├── .nojekyll                    # GitHub Pagesの静的配信設定
├── .github/                     # GitHub用設定
│   └── workflows/               # 自動検証のワークフロー
│       └── test.yml             # GitHub Actionsのテスト
├── tests/                       # Node.js組み込みテスト
│   ├── core.test.cjs            # 模型の数、開く扉、紛失時の数、鍵の刃とピンの組の検証
│   ├── building.test.cjs        # 建物の図、ピンの枠、札、比べの横棒、手順の文の検証
│   ├── learn.test.cjs           # 座学のカード、確認問題と模型の数の一致、文の決まりの検証
│   ├── interact.test.cjs        # ピンを手で動かす操作、手順4の見せ方と表、2本ピンの錠前、暗い表示の色の検証
│   ├── state.test.cjs           # 画面全体を模擬ブラウザーで動かした検証（言語、注記、落ちるピン、画面幅、ドラッグ、ます目の表）
│   ├── fake-dom.cjs             # state.test.cjs用の模擬ブラウザー
│   └── structure.test.cjs       # CSP、保存する値、外部リンク、使わない書き方の検証
├── scripts/                     # 保守用スクリプト
│   └── capture-screenshots.py   # ローカル版の画面撮影
└── assets/                      # 日本語のスクリーンショット
    ├── screenshot1.png          # 鍵で開ける：101に全館の鍵を差した最初の画面
    ├── screenshot2.png          # 鍵で開ける：1階の鍵で内筒を回した状態
    ├── screenshot3.png          # 鍵で開ける：入口の錠前
    ├── screenshot4.png          # 鍵と扉：手順2（清掃係の鍵をなくしたとき）
    ├── screenshot5.png          # 鍵と扉：手順3（配っていない鍵33115）
    ├── screenshot6.png          # 鍵と扉：手順4（243通りのます目の表）
    ├── screenshot7.png          # 鍵違いを数える：全部の手順
    ├── screenshot8.png          # 座学：作りと階層のカード
    ├── screenshot9.png          # 確認問題：問1に答えた状態
    └── en/                      # 英語のスクリーンショット（同じ9枚）
```

## 💻 動作環境

- JavaScript、SVG、Pointer Events、dialogに対応したブラウザー
- マウス、タッチ、またはキーボード
- ビルド不要のHTML・CSS・JavaScript。通常の利用にNode.jsやPythonは不要
- テストにはNode.js 22以上。画面撮影にはPython、Playwright、Chromiumが別途必要

OSで動きを減らす設定が有効な場合は、動きの途中を省き、動き終えた状態を表示します。

## 📄 ライセンス

MITライセンスで公開しています。
詳しくは[LICENSE](LICENSE)を参照してください。
アプリの実行に外部ライブラリーは使っていません。
画面撮影に使うPlaywrightなどの開発用ツールは、それぞれのライセンスに従います。

## 🛠️ このツールについて

本ツールは、「生成AIで作るセキュリティツール200」プロジェクトの一環として開発されました。
このプロジェクトでは、AIの支援を活用しながら、セキュリティに関連するさまざまなツールを100日間にわたり制作・公開していく取り組みを行っています。

プロジェクトの詳細やほかのツールについては、以下のページをご覧ください。

🔗 [https://akademeia.info/?page_id=44607](https://akademeia.info/?page_id=44607)

このツールの進捗は、[ハッキング・ラボ・オンラインのこのツールのカード](https://hackinglab.online/#day136)で付けられます。
