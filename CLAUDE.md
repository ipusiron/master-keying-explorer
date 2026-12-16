# Master Keying Explorer

Day136「生成AIで作るセキュリティツール200」の静的Web教材。
正式名はMaster Keying Explorer、slugは`master-keying-explorer`。
Day133 Pin Tumbler Explorerの見た目と作りを引き継ぐ。

## ファイルの役割

- `core.js`：DOMに依存しない計算部（`MasterCore`）。建物の模型（GMK 33333、階の鍵11333・55333、部屋の鍵6本、共用の入口）、どの刻みでどの扉が開くか、錠前ごとに開く刻みの数、3,125通りの集計、紛失時に組み直す錠前、鍵の刃の輪郭とピンの組を扱う。
- `diagrams.js`：横から見た図と正面から見た図をSVGで描く（`MasterDiagrams`）。
- `content.js`：ヘルプの日英の文（`MasterContent`）。
- `app.js`：画面の構造、状態、入力、動き、状態の文。
- `style.css`：狭幅、明暗、操作状態、フォーカスの表示。
- `tests/*.test.cjs`：Node.js組み込みの単体テストと構造の検査。

## コマンド

Node.js 22以上で、依存パッケージをインストールせず実行する。

```sh
npm test
```

画面は`index.html`を直接開くfile://と、`python -m http.server 8000 --bind 127.0.0.1`の両方で確かめる。
幅320px・390px・1280px、明暗、日英で、横あふれ・コンソールのエラー・CSP違反がないことを確かめる。

## 決まり

- meta CSPは`style-src 'self'`。style属性、`<style>`、`el.style`を使わない。位置や大きさは`style.css`のクラスで指定する。
- 画面はDOMの関数で組み立てる。innerHTMLなどHTMLの文字列を使わない。可変の文はtextContentで入れる。
- 外部への通信、CDN、解析用ビーコン、`Math.random`を使わない。
- localStorageへ保存するのは言語、テーマ、動きの速さだけ（`master-keying-`で始まるキー）。
- 色：上ピン#4788c2、マスターピン#d6336c（縁#8c1d44）、下ピン#e49a4b、鍵#e6be5b、シアラインは紫の点線。
- 鍵の刃の切り込みはV字（描いた図で45度）で、切り込みのあいだに山が立つ。刃の上の線は`core.profile()`と同じ。
- タップ領域は44px以上。例外は図の中の番号の丸と地図のます（地図は前後のボタンでも選べる）。
- 画面の日本語：説明の文はですます調、ラベル・表・箇条書きは体言止めかである調。和文と英数字の間に空白を入れない。見出しやボタンの文は`|`で折り返せる所を示し、`word-break:keep-all`で語の途中で折らない。
- 英語は米国式の綴りで、日本語と同じ内容にする。
- 扱わないこと：変更鍵や錠前から親鍵を割り出す手順、特定の製品の解錠手順、実在のメーカーの刻みの規格。模型の数は架空で、安全さの数字として書かない。
