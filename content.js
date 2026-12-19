(function (root) {
  'use strict';

  // Text for the help dialog, the cards of "Learn", and the questions of
  // "Quiz", in Japanese and English.
  // | marks where a line may break (<wbr>) in a title or a label that keeps
  // each phrase whole (word-break: keep-all in style.css).
  // {NN} in a paragraph becomes a link to card NN.
  const HELP = {
    ja: [
      { title: 'このツールでわかること', items: [
        '全館の鍵（支配人）1本で全部の扉が開く仕組みと、1つの錠前が全館の鍵・階の鍵・部屋の鍵の3本で開く仕組みを、ピンの動きで見られます。',
        '共用の入口は、配った9本の鍵のどれでも開くように組んであります。この使い方は、最後に入口の錠前で確かめられます。',
        '1本の鍵がどの扉まで開けるか、鍵を1本なくしたら部屋の錠前をいくつ組み直し、鍵を何本作り直すかを、数で確かめられます。入口は全員の鍵で開く作りなので、別に考えます。',
        '配っていない鍵でも開く扉があることを、全部の鍵のます目の表で見られます。'
      ] },
      { title: '言葉', items: [
        'チェンジキー：1つの部屋だけを開ける鍵。このツールでは「部屋の鍵（客）」と呼びます。',
        'マスターキー：いくつかの錠前をまとめて開ける鍵。このツールでは、1つの階を開ける「階の鍵（清掃係）」と、全部を開ける「全館の鍵（支配人）」の2階層です。',
        'マスターピン：下ピンと上ピンの間に挟む短いピン。ピンの切れ目が2か所になり、鍵山の高さが違う2通りの鍵でそろうようになります。',
        'シアライン：内筒と外筒の境の線。5本のピンのどれも、切れ目がこの線にそろうと内筒が回ります。',
        '意図しない鍵：だれにも配っていないのに、ある扉を開けてしまう鍵。',
        '鍵山：鍵のギザギザのうち、ピンが乗る所。33333のような数字は、5か所の鍵山の高さ（1が低く、5が高い）。',
        '鍵違い：鍵山の高さの組み合わせが違う鍵を何通り作れるかの数。'
      ] },
      { title: 'タブの使い方', items: [
        '鍵で開ける（狭い画面のタブでは「鍵」）：最初は、101の錠前に全館の鍵を差した所から始まります。1で差す鍵をカードで選び、2で中を見る扉を建物の図で押すと、鍵がその錠前に入ります。鍵は全館の鍵・階の鍵・部屋の鍵・ほかの人の鍵の順に試し、最後に入口の扉を押してください。扉はTabキーで選び、EnterキーかSpaceキーで押せます。図の番号の丸を押すと、そのピンを正面から見た図になります。',
        '鍵と扉（タブの「扉」）：手順1から順に押します。手順2では、鍵をなくしたときに組み直す部屋の錠前の数を先に答え、そのあとで作り直す鍵の数と、客・清掃係・支配人の3本の比べを見ます。手順4の答えのあとは、「枚数で分ける」（棒グラフと鍵の札）と「表で見る」を切り替えられます。表のますに合わせるか押すと、その鍵で開く扉が吹き出しに出ます。',
        'ピンを手で動かす：「鍵と扉」と「鍵違いを数える」のピンの図では、ピンをつまんで上下に動かせます（矢印キーでも）。切れ目がシアラインに来た所で止まり、どの切れ目でもそろうことを確かめられます。内筒に軽く回す力がかかっているつもりで、シアラインにそろえて離すと、シアラインより上の部品は外筒に引っかかって残り、下の部品は落ちます。5本ともそろえて離すと内筒が回ります。ほかの位置で離すと、バネで元へ戻ります。矢印キーで動かした位置は保たれ、EnterキーかSpaceキーで離し、Homeキーで戻ります。「元に戻す」で元の図に戻ります。',
        '鍵違いを数える（タブの「数える」）：手順1から5のボタンを順に押すと、マスターキーを設けたときに部屋の鍵に使える鍵山の高さの組み合わせが減る理由と、よい点・困る点が出ます。',
        '座学と確認問題（タブの「座学」「問題」）：座学のカードで仕組みと弱点を読み、確認問題で確かめます。まちがえた問題からは、答えが書いてあるカードへ移れます。'
      ] },
      { title: '扱わないこと', items: [
        'このツールの錠前・鍵・建物は架空の模型です。鍵山の高さの数や本数は模型の数で、実際の錠前や建物の安全さを表す数ではありません。',
        '実在のメーカーの鍵山の高さの規格や、特定の製品・建物に当てはめる計算は扱いません。部屋の鍵からマスターキーを割り出す手順も扱いません。'
      ] }
    ],
    en: [
      { title: 'What this tool shows', items: [
        'How the manager’s one building key opens every door, and how one lock opens with three keys (the building key, a floor key, and a room key), shown by the moving pins.',
        'The shared entrance is built so that any of the nine keys handed out opens it. You can try this last, with the entrance lock.',
        'Which doors one key opens, and how many room locks must be rekeyed and how many keys made again when one key is lost, as numbers you can check. The entrance opens with everyone’s key, so it is considered separately.',
        'That some keys never handed out still open doors, shown in a table of every key.'
      ] },
      { title: 'Words', items: [
        'Change key: a key that opens one room only. This tool calls it the room key (guest).',
        'Master key: a key that opens several locks. This tool has two levels: the floor key (cleaner), which opens one floor, and the building key (manager), which opens everything.',
        'Master pin: a short pin between the key pin and the driver pin. It makes two breaks in the stack, so two different cuts line it up.',
        'Shear line: the line between the plug and the housing. When a break of every pin stack is at this line, the plug turns.',
        'Unintended key: a key nobody was given that still opens some door.',
        'Cut: a place on the key’s edge where a pin rests. A number like 33333 gives the heights of the five cuts (1 is low, 5 is high).',
        'Key differs: how many keys with different combinations of cut heights can be made.'
      ] },
      { title: 'How to use the tabs', items: [
        '“Open with a key” (the “Key” tab on a narrow screen): it starts with the building key in the lock of room 101. Choose a key card in step 1, then press a door in the building picture in step 2, and the key goes into that lock. Try the keys in order (building key, floor key, room key, someone else’s key), and press the entrance door last. You can reach a door with the Tab key and press it with Enter or Space. Select a numbered circle to see that pin from the front.',
        '“Keys and doors” (the “Doors” tab): press the steps in order from step 1. In step 2, first answer how many room locks to rekey when the key is lost; then see how many keys must be made again, and the guest’s, cleaner’s, and manager’s keys compared. After answering step 4, switch between “By number of doors” (bars and key tags) and “See the table.” Point at or press a cell of the table, and a bubble shows the doors that key opens.',
        'Moving pins by hand: in the pin pictures of “Keys and doors” and “Count the keys,” pick up a pin and move it up or down (or use the arrow keys). It stops where a break reaches the shear line, so you can see that any of its breaks can line up. Think of a light turning force on the plug: let a pin go at the shear line, and the parts above it catch on the housing and stay while the parts below fall. Do it for all five pins, and the plug turns. Let it go anywhere else, and the spring takes it back down. The arrow keys move a pin and keep it there; Enter or Space lets it go; Home puts it back. “Put back” returns the picture to how it started.',
        '“Count the keys” (the “Count” tab): press the buttons of steps 1 to 5 in order to see why setting up master keys leaves fewer cuts for room keys, and what is good and bad about it.',
        '“Learn” and “Quiz” (the “Learn” and “Quiz” tabs): read on the cards how the system works and where it is weak, then check it with the questions. From a question you got wrong, you can go to the card with the answer.'
      ] },
      { title: 'What this tool does not cover', items: [
        'The locks, keys, and building in this tool are a fictional model. The numbers of cuts and keys belong to the model; they do not measure how secure any real lock or building is.',
        'It does not cover the cut standards of any real maker, or calculations for a particular product or building. Nor does it cover how to work out a master key from a room key.'
      ] }
    ]
  };

  // A card: title, figure (or ''), paragraphs, text of the figure for screen
  // readers, table [caption, head, rows] (or null), and a note in small type.
  // A figure "building:CUTS" is the hotel with the doors that key opens.
  const cards = {
    ja: [
      // ピンタンブラー錠のおさらい
      ['ピンタンブラー錠の|しくみ（おさらい）', 'stacks:plain', [
        '鍵を差すと、鍵山がピンを押し上げます。ピンは下ピンと上ピンの2つに分かれていて、その切れ目が内筒と外筒の境の線（シアライン）に5本ともそろうと、内筒が回って扉が開きます。',
        '1本でもずれていると、シアラインをまたいだピンが内筒を止めます。マスターキーシステムでは、ここにマスターピンを足して、切れ目を2つにします（{03}）。'], 'マスターピンのないふつうのピンタンブラー錠に鍵を差し、5本とも切れ目がシアラインにそろった図', null, ''],
      // 作りと階層
      ['1つの錠前が|2本以上の鍵で開く', 'building:11333', [
        'マスターキーシステムでは、1つの錠前が、その部屋の鍵と、まとめて開ける鍵の両方で開きます。',
        '鍵そのものはふつうの鍵で、違いは錠前の側にあります。鍵のギザギザのうち、ピンが乗る所を「鍵山（かぎやま）」と呼び、33333のような数字は5か所の鍵山の高さです。'], '1階の鍵で、101〜103と入口が開いている建物の図', null,
        'この模型の101の錠前は、客の鍵（11115）・1階の鍵（11333）・全館の鍵（33333）の3本で開きます。'],
      ['マスターピン：切れ目を|2か所にする部品', 'stacks:one', [
        'マスターピンは、下ピンと上ピンの間に挟む短いピンです。',
        '1組のピンに切れ目が2か所でき、どちらの切れ目がシアラインに来ても、そのピンはそろいます。'], '下ピン・マスターピン・上ピンの1組を横から見た図。切れ目が2か所ある',
        ['1組のピン（下から順に）', ['部品', '役目'], [['下ピン', '鍵に触れる'], ['マスターピン', '2つめの|切れ目を作る'], ['上ピン', 'バネに押され、|内筒を止める']]], ''],
      ['鍵山が低いか高いかで、|そろう切れ目が替わる', 'stacks:pair', [
        '鍵山が低い（数字が小さい）鍵では、下ピンが低い所にとどまるので、下ピンとマスターピンを合わせた高さで、ちょうど上の切れ目（マスターピンと上ピンの間）がシアラインに来ます。',
        '鍵山が高い鍵では、ピンが押し上げられ、下の切れ目（下ピンとマスターピンの間）がシアラインに来ます。この101の1番では、鍵山の高さが1と3以外（2・4・5）の鍵だと、どの切れ目もそろいません。'], '101の1番に、鍵山の高さが1の鍵と3の鍵を差した図。1では上の切れ目、3では下の切れ目がシアラインにそろう',
        ['この模型の|101の錠前の1番', ['鍵山の高さ', 'そろう切れ目'], [['1（客の鍵）', 'マスターピンと|上ピンの間'], ['3（全館の鍵）', '下ピンと|マスターピンの間'], ['2・4・5', 'そろわない']]], '図の左は鍵山の高さが1、右は3の鍵を差した所です（どちらも101の1番と同じピン）。'],
      ['1つの錠前は|32通りの鍵で開く', '', [
        '5本のピンは、それぞれ別々にそろうかどうかが決まります。',
        'どのピンも、鍵山の高さが2通りの鍵でそろうので、2×2×2×2×2＝32通りの鍵で開きます。配ったのは、そのうち3本だけです。'], '',
        ['この模型の|101の錠前', ['ピン', '1', '2', '3', '4', '5'], [['そろえる|鍵山の高さ', '1か3', '1か3', '1か3', '1か3', '3か5']]],
        '鍵山の高さを場所ごとに混ぜた鍵でも開くことは、Blaze（2003）が書いています。'],
      ['チェンジキー・マスターキー・|グランドマスターキー', '', [
        'チェンジキーは1つの錠前だけ、マスターキーは錠前の1群（ひとまとまりのグループ）を開ける鍵です。',
        'グランドマスターキーは、別々のマスターキーで開く2つ以上の群を開けます。さらに上に、グレートグランドマスターキーを置く仕組みもあります。'], '',
        ['この模型での名前', ['名前', '開ける範囲', 'この模型'], [['チェンジキー', '1つの錠前', '部屋の鍵（客）'], ['マスターキー', '錠前の1群', '階の鍵（清掃係）'], ['グランドマスターキー', '2つ以上の群', '全館の鍵（支配人）']]],
        '名前の定義は、錠前の業界の辞書（LIST Council）によります。このホテルの例では、階の鍵をサブマスターキー、全館の鍵をグランドマスターキーとも呼びます（『ハッカーの学校 鍵開けの教科書』）。'],
      ['階層を|重ねる|2つの作り方', '', [
        '1つは、ピンの組に切れ目を3か所以上作り、上の階層の鍵でもそろうようにする方法です。',
        'もう1つは、群ごとに鍵穴の形（キーウェイ）を変え、いちばん上の鍵だけを、どの鍵穴にも入る形にする方法です。'], '',
        ['作り方', ['方法', '仕組み'], [['切れ目を|増やす', '1組のピンに|切れ目を|3か所以上作る'], ['鍵穴の形で|分ける', '群ごとに|鍵穴の形を変える']]],
        '2つの方法は、Blaze（2003）が挙げています。この模型の入口は、切れ目を増やす方法です。'],
      ['全部の鍵で開く入口|（逆マスターキーシステム）', 'building:55115', [
        '全部の鍵で開く入口の仕組みを、逆マスターキーシステム（共通入口鍵システム、海外ではメゾンキーシステム）と呼びます。名前にマスターキーと入りますが、本来はマスターキーシステムではなく、同一キーシステム（1本の鍵で複数の錠前を開ける仕組み）の仲間です。',
        'この模型の入口は、どのピンにもマスターピンが2つあり、3×3×3×3×3＝243通りの鍵で開きます。'], '201の鍵で、201と入口が開いている建物の図', null,
        '資料：IPUSIRON『ハッカーの学校 鍵開けの教科書』、Wikipedia（Master keying）。'],
      ['クロスキーイング', '', [
        '本来一緒に使わない2本以上の鍵で開くよう、わざと錠前を組むことをクロスキーイングと呼びます。',
        '意図せず別の鍵で開いてしまうことも、「意図しないクロスキーイング」と呼ばれます。'], '',
        ['2つの意味', ['言い方', '中身'], [['クロスキーイング', 'わざと|2本以上で|開くように組む'], ['意図しない|クロスキーイング', '組んだ人が|考えていない鍵で|開く']]], ''],
      // 鍵と扉と紛失
      ['鍵によって|開ける扉の数が違う', 'building:33333', [
        '全館の鍵は7枚、1階の鍵は4枚、101の鍵は2枚の扉を開けます。',
        '開ける扉が多い鍵ほど便利ですが、なくしたときの影響も大きくなります。'], '全館の鍵で、7枚の扉が全部開いている建物の図',
        ['この模型の鍵と|開く扉', ['鍵', '開く扉'], [['全館の鍵（支配人）', '7枚'], ['1階の鍵（清掃係）', '4枚（101〜103・入口）'], ['101の鍵（客）', '2枚（101・入口）']]], ''],
      ['鍵をなくしたら、|組み直す錠前と作り直す鍵', '', [
        '鍵をなくしたら、その鍵で開く錠前を組み直し、同じ鍵山の高さを使う鍵を作り直します。',
        '階の鍵をなくすと階を表す鍵山の高さを替えるので、その階の部屋の鍵も作り直します。'], '',
        ['この模型の数|（部屋の錠前で数える）', ['なくした鍵', '組み直す錠前', '作り直す鍵'], [['101の鍵（客）', '1', '1本'], ['1階の鍵（清掃係）', '3', '4本'], ['全館の鍵（支配人）', '6', '9本']]],
        'マスターキーが見つかったら、マスターキー付きの錠前を全部組み直し、鍵を配り直す必要があると、Blaze（2003）も書いています。'],
      ['入口は、なくした1本を|締め出せない', '', [
        '入口は、配った9本のどれでも開く作りです。入口を組み直しても、なくした1本だけを締め出すことはできません。',
        '締め出すには、全員の鍵を替えることになります。安全性に問題があるので、この仕組みを禁止している集合住宅もあり、そうした所ではエリアごとに細かく設定できる、カードリーダーやキーパッドの電子錠を使います。'], '',
        ['入口となくした鍵', ['なくした鍵', '入口'], [['101の鍵・|1階の鍵', '開いたまま'], ['全館の鍵', '9本とも|作り直せば|締め出せる']]], '資料：IPUSIRON『ハッカーの学校 鍵開けの教科書』。'],
      ['配っていない鍵でも|開く', 'building:33115', [
        '33115は、だれにも配っていない鍵ですが、101と201の両方を開けます。',
        '1・2番の3は全館の鍵と同じ鍵山の高さで、3〜5番の115は101と201の客の鍵と同じだからです（{05}）。'], '33115で、101・201・入口が開いている建物の図',
        ['この模型の|3,125通りの内訳', ['部屋の扉', '鍵の数'], [['1枚も開けない', '2,992'], ['1枚', '90'], ['2枚以上', '43（配っていないのは40）']]], 'この表は2か4を含む鍵も入れた3,125通りを数えています。「鍵と扉」の手順4は1・3・5だけの243通りを数えるので、1枚も開けない鍵は110通りになります。'],
      // 弱点と対策
      ['意図しない鍵が|出やすくなる', '', [
        'マスターピンでピンごとにそろう位置が増えると、組んだ人が考えていない鍵でも開きやすくなります。',
        'この模型でも、2枚以上の部屋を開ける鍵のうち40通りは、配っていない鍵です。'], '',
        ['この模型の数', ['数えたもの', '数'], [['部屋の扉を|2枚以上開ける鍵', '43'], ['そのうち|配った鍵', '3'], ['配っていない鍵', '40']]],
        '意図しないクロスキーイングが起きやすいことは、Blaze（2003）とLockwikiが書いています。'],
      ['ピッキングと|インプレッションに弱くなる', '', [
        'そろう位置が増えると、ピッキング（鍵を使わず、細い道具でピンをそろえて開けること）でもそろえやすくなります。',
        '何も刻んでいない鍵を差して回そうとすると、ピンに当たった所に跡が付きます。この跡から鍵山の高さを探るインプレッションにも弱くなると書く資料があります。'], '',
        ['シアラインに|そろう位置', ['錠前', '1組のピン'], [['マスターなし', '1か所'], ['この模型の|部屋', '2か所'], ['この模型の|入口', '3か所']]],
        '資料：Blaze（2003）、Wikipedia（Master keying）、Lockwiki。'],
      ['マスターキーは|解析で作れることが知られている', '', [
        '2003年に発表された論文は、マスターキー付きの錠前1つとその部屋の鍵があれば、その仕組みのマスターキーを作れてしまうことを示しました。',
        '錠前は「回る」か「回らない」かだけを答えるので、ピンを1組ずつ確かめられてしまうのが理由です。暗証番号を1けたずつ「当たり」「外れ」と教えてくれる金庫が、すぐに開けられてしまうのと同じ考え方です。'], '',
        ['錠前が答えること', ['差した鍵', '錠前の答え'], [['開く鍵', '回る'], ['開かない鍵', '回らない']]], '資料：Matt Blaze（2003）。このツールでは、割り出す手順は扱いません。'],
      ['弱点を|公開するかどうか', '', [
        '論文の著者は、この方法は錠前の業界では以前から知られていたが、使う人は知らなかったと書いています。',
        '公開には反対もありましたが、弱点を知らせれば使う人が選べるようになり、より強い作りへ移ると考えて公開しました。'], '',
        ['公開をめぐる|2つの考え', ['立場', '考え'], [['公開に反対', '弱点が|広まってしまう'], ['論文の著者', '知らせれば|使う人が選べ、|強い作りへ移る']]], '資料：Matt Blaze「Keep it secret, stupid!」。'],
      ['弱点への対策', '', [
        'マスターリングは、内筒のまわりに筒をもう1つ重ね、マスター用と部屋用のシアラインを別々にする仕組みです。偽の切れ目は、どの鍵にも使わない切れ目をピンに足し、割り出すときの手がかりをまぎらわしくする方法です。',
        'ほかに手に入りにくい鍵の素材や鍵の管理もあります。偽の切れ目では鍵違いが減り、手に入りにくい素材は効果が限られるなど、対策ごとに代わりに困ることがあります。'], '',
        ['対策と|代わりに困ること', ['対策', '仕組み', '代わりに|困ること'], [['マスターリング', 'マスター用と|部屋用の|シアラインを分ける', '資料には|書かれていない'], ['偽の切れ目', '使わない|切れ目を足し、|候補を増やす', '鍵違いの|数が減る'], ['手に入りにくい|鍵の素材', '合鍵を|作りにくくする', '効果は|限られる'], ['鍵の管理', '配った鍵を|記録し、|回収する', '人の手間が|かかる']]],
        '資料：Blaze（2003）、ASSA ABLOY（登録制の鍵の素材）。'],
      ['薄すぎる|マスターピンは避ける', '', [
        '1本のピンの2つの切れ目をそろえる鍵山の高さの差が1だと、マスターピンはとても薄くなります。薄いマスターピンは内筒と外筒のすき間にずれ込み、鍵が抜けなくなったり差せなくなったりするおそれがあります。',
        'また、鍵山の高さが少しだけ違う鍵でも開きやすくなります。この模型では差を2以上にする決まりにしたので、部屋の鍵に使える鍵山の高さは1と5だけになりました。'], '',
        ['この模型の数え方', ['決まり', '部屋の鍵の数'], [['マスターなし', '5×5×5×5×5\u2060＝\u20603,125'], ['全館の鍵の|鍵山の高さ（3）を|使わない', '4×4×4×4×4\u2060＝\u20601,024'], ['差が1の|2と4も使わない', '2×2×2×2×2\u2060＝\u206032']]],
        '資料：IPUSIRON『ハッカーの学校 鍵開けの教科書』。'],
      ['実際の鍵違いは|さらに減る', '', [
        '実際の鍵には、隣どうしの鍵山の高さの差に上限があり、MACSと呼ばれます。上限を超える組み合わせは刻めません（鍵山が低いほど、刃への切り込みは深くなります）。',
        'ある記事は、4×4×4×4×4＝1,024通りのうち、約10%が使えないと書いています。'], '',
        ['記事の数', ['条件', '数'], [['5か所、|各位置4通り', '4×4×4×4×4\u2060＝\u20601,024'], ['高さの差の|上限で|使えないもの', '約10%']]], '資料：Locksmith Ledger「Masterkeying by the Numbers」。この模型には、この上限を設けていません。'],
      // 情報セキュリティとの対応
      ['全館の鍵と|管理者のパスワード', '', [
        '全館の鍵は、情報システムの管理者（システム全体を設定できる人）のパスワードに似ています。',
        '1本で全部を開けられるので、なくしたときの影響もいちばん大きくなります。'], '',
        ['錠前と情報システム', ['錠前', '情報システム'], [['全館の鍵', '管理者の|パスワード'], ['なくしたら|組み直す', 'パスワードや|鍵を入れ替える'], ['意図しない|鍵で開く', '権限（だれが|何をしてよいかの|決まり）が|広がりすぎている']]], ''],
      ['たとえの限界', '', [
        '錠前では、なくした1本だけを使えなくすることはできず、錠前を組み直します。',
        '情報システムでは、なくしたカードやパスワードを1つだけ止められることが多く、だれがいつ使ったかの記録（ログ）も残ることが多い点が違います。'], '',
        ['違うところ', ['', '錠前', '情報システム'], [['1本だけ止める', 'できない', 'できることが|多い'], ['だれが|開けたか', '残らない', '記録が|残ることが多い']]], ''],
      ['権限は|必要な分だけ', '', [
        'メーカーの資料には、役割ごとに開ける範囲を決める例があります。経営者と警備責任者は全部、IT担当はサーバー室、清掃員は部屋だけ、といった分け方です。',
        '必要な扉だけを開けられる鍵を配ると、なくしたときの影響も小さくなります。'], '',
        ['資料の例', ['役割', '開ける範囲'], [['経営者・|警備責任者', '全部'], ['IT担当', 'サーバー室'], ['清掃員', '部屋（戸棚や|郵便受けは|開けられない）']]], '資料：ASSA ABLOY「Master Key Systems」。'],
      // 使われる場面とほかの錠前
      ['使われる場面', 'building:11333', [
        'ホテルでは、客は自分の部屋、清掃係は受け持つ階、支配人は全部を開けられるように組む例があります。',
        '事務所でも、役割ごとに開ける範囲を分けて使われます（{23}）。'], '1階の鍵で、1階の部屋と入口が開いている建物の図', null,
        '資料：IPUSIRON『ハッカーの学校 鍵開けの教科書』、ASSA ABLOY。'],
      ['ほかの錠前と比べる', '', [
        'ピンタンブラー錠のピンの動きは、Pin Tumbler Explorerで確かめられます。',
        'ディスクディテイナー錠とディスクタンブラー錠は、それぞれのExplorerで見られます。'], '', ['シリーズの錠前', ['錠前', 'そろえる部品'], [['ピンタンブラー錠', 'ピンの組'], ['ディスクディテイナー錠', '回る円板'], ['ディスクタンブラー錠', '板（ディスク）'], ['この模型', 'マスターピンの|入ったピンの組']]], '']
    ],
    en: [
      // A quick review of pin tumbler locks
      ['How a pin tumbler lock works (a quick review)', 'stacks:plain', [
        'Put a key in, and its cuts push the pins up. Each pin is in two pieces, a key pin and a driver pin, and when the breaks line up with the line between the plug and the housing (the shear line) in all five, the plug turns and the door opens.',
        'If even one is off, a pin across the shear line stops the plug. Master keying adds a master pin here to make two breaks ({03}).'], 'An ordinary pin tumbler lock with no master pins, with a key in: the breaks of all five pins line up at the shear line', null, ''],
      ['One lock opens with two or more keys', 'building:11333', [
        'In a master key system, one lock opens both with the key of its room and with a key that opens many locks.',
        'The keys themselves are ordinary keys; the difference is in the lock. The places on the key’s edge where the pins rest are its cuts; a number like 33333 gives the heights of the five cuts.'], 'The building with the floor 1 key: rooms 101 to 103 and the entrance are open', null,
        'In this model, the lock of room 101 opens with three keys: the guest’s key (11115), the floor 1 key (11333), and the building key (33333).'],
      ['Master pins make two breaks', 'stacks:one', [
        'A master pin is a short pin placed between the key pin and the driver pin.',
        'The stack then has two breaks, and the pin lines up when either break is at the shear line.'], 'One stack of a key pin, a master pin, and a driver pin seen from the side, with two breaks',
        ['One pin stack, from the bottom', ['Part', 'What it does'], [['Key pin', 'Touches the key'], ['Master pin', 'Makes a second break'], ['Driver pin', 'Pushed by the spring, stops the plug']]], ''],
      ['A low or a high cut lines up a different break', 'stacks:pair', [
        'With a low cut (a small number), the key pin stays low, so the key pin and the master pin together just reach the shear line: the upper break (between the master pin and the driver pin) lines up.',
        'With a high cut, the stack is pushed up, and the lower break (between the key pin and the master pin) comes to the shear line. At pin 1 of 101, with any cut but 1 and 3 (2, 4, or 5), no break lines up.'], 'Pin 1 of room 101 with cut 1 and with cut 3: the upper break lines up with cut 1, the lower break with cut 3',
        ['Pin 1 of the lock of room 101 in this model', ['Cut height', 'Break that lines up'], [['1 (guest’s key)', 'Master pin and driver pin'], ['3 (building key)', 'Key pin and master pin'], ['2, 4, or 5', 'None']]], 'In the picture, a key with cut height 1 is on the left and 3 on the right (both are pin 1 of 101).'],
      ['One lock opens with 32 keys', '', [
        'Each of the five pin stacks lines up or not on its own.',
        'Every stack lines up with two cuts, so 2×2×2×2×2 = 32 keys open the lock. Only 3 of them were handed out.'], '',
        ['The lock of room 101 in this model', ['Pin', '1', '2', '3', '4', '5'], [['Cut heights that line it up', '1 or 3', '1 or 3', '1 or 3', '1 or 3', '3 or 5']]],
        'Blaze (2003) writes that keys mixing the cuts place by place also open the lock.'],
      ['Change keys, master keys, and grand master keys', '', [
        'A change key opens one lock; a master key opens a group (a set) of locks.',
        'A grand master key opens two or more groups, each opened by its own master key. Some systems add a great grand master key above that.'], '',
        ['Names in this model', ['Name', 'What it opens', 'In this model'], [['Change key', 'One lock', 'Room key (guest)'], ['Master key', 'One group of locks', 'Floor key (cleaner)'], ['Grand master key', 'Two or more groups', 'Building key (manager)']]],
        'The names are defined as in a locksmith dictionary (LIST Council). In this hotel, the floor key is also called a sub-master key, and the building key a grand master key (Hacker no Gakko: Kagiake no Kyokasho).'],
      ['Two ways to add levels', '', [
        'One way is to give a pin stack three or more breaks, so that the key of the level above also lines it up.',
        'The other is to give each group its own keyway shape, and make only the top key in a shape that fits every keyway.'], '',
        ['Ways to build levels', ['Way', 'How'], [['More breaks', 'Three or more breaks in one pin stack'], ['Keyway shapes', 'A different keyway shape for each group']]],
        'Blaze (2003) names both ways. The entrance of this model uses more breaks.'],
      ['An entrance every key opens (reverse master key system)', 'building:55115', [
        'An entrance that every key opens is called a reverse master key system (also called a shared entrance key system, and abroad a maison key system). Despite its name, it is not really a master key system but a kind of keyed-alike system, where one key opens several locks.',
        'Every pin of this model’s entrance has two master pins, so 3×3×3×3×3 = 243 keys open it.'], 'The building with the room 201 key: room 201 and the entrance are open', null,
        'Sources: IPUSIRON, Hacker no Gakko: Kagiake no Kyokasho; Wikipedia (Master keying).'],
      ['Cross keying', '', [
        'Building a lock on purpose so that two or more keys that are not normally used together open it is called cross keying.',
        'A lock opening by accident with another key is also called unintended cross keying.'], '',
        ['Two meanings', ['Term', 'What it means'], [['Cross keying', 'Built on purpose to open with two or more keys'], ['Unintended cross keying', 'Opens with a key the builder did not plan for']]], ''],
      ['Each key opens a different number of doors', 'building:33333', [
        'The building key opens 7 doors, the floor 1 key 4, and the room 101 key 2.',
        'The more doors a key opens, the handier it is, and the worse it is to lose it.'], 'The building with the building key: all 7 doors are open',
        ['Keys and doors in this model', ['Key', 'Doors it opens'], [['Building key (manager)', '7'], ['Floor 1 key (cleaner)', '4 (101 to 103 and the entrance)'], ['Room 101 key (guest)', '2 (101 and the entrance)']]], ''],
      ['When a key is lost: locks to rekey and keys to make again', '', [
        'When a key is lost, the locks it opens are rekeyed, and the keys that use the same cuts are made again.',
        'Losing a floor key changes the floor cuts, so the room keys of that floor are made again too.'], '',
        ['Numbers in this model (room locks only)', ['Lost key', 'Locks to rekey', 'Keys to make again'], [['Room 101 key (guest)', '1', '1'], ['Floor 1 key (cleaner)', '3', '4'], ['Building key (manager)', '6', '9']]],
        'Blaze (2003) also writes that once a master key is found, every master-keyed lock must be rekeyed and the keys handed out again.'],
      ['The entrance cannot shut out one lost key', '', [
        'The entrance is built to open with any of the nine keys. Rekeying it cannot shut out just the one lost key.',
        'Shutting it out would mean changing everyone’s key. Because of this weakness, some apartment buildings do not allow the system and use electronic locks with card readers or keypads instead, which can be set area by area.'], '',
        ['The entrance and a lost key', ['Lost key', 'Entrance'], [['Room 101 key or floor 1 key', 'Still opens'], ['Building key', 'Shut out once all nine keys are made again']]], 'Source: IPUSIRON, Hacker no Gakko: Kagiake no Kyokasho.'],
      ['Keys nobody was given can open doors', 'building:33115', [
        'Nobody was given 33115, but it opens both 101 and 201.',
        'The 3s at pins 1 and 2 are the building key’s cuts, and the 115 at pins 3 to 5 matches the guest keys of both 101 and 201 (see {05}).'], 'The building with 33115: rooms 101 and 201 and the entrance are open',
        ['The 3,125 keys of this model', ['Room doors', 'Keys'], [['None', '2,992'], ['1', '90'], ['2 or more', '43 (40 never handed out)']]], 'This table counts all 3,125 keys, those with a 2 or a 4 too. Step 4 of “Keys and doors” counts only the 243 made of 1, 3, and 5, so 110 of them open no room.'],
      ['Unintended keys turn up more easily', '', [
        'When master pins give each pin more places to line up, keys the builder did not plan for open the lock more easily.',
        'In this model too, 40 of the keys that open two or more rooms were never handed out.'], '',
        ['Numbers in this model', ['What was counted', 'Number'], [['Keys that open two or more rooms', '43'], ['Of these, keys handed out', '3'], ['Keys never handed out', '40']]],
        'Blaze (2003) and Lockwiki write that unintended cross keying happens more easily.'],
      ['Easier to pick and to impression', '', [
        'With more places to line up, the pins are easier to line up by picking (opening a lock without its key, by lining up the pins with thin tools) as well.',
        'When a key with no cuts is put in and turned, the pins leave marks where they touch it. Some sources write that the lock is also weaker against impressioning, which finds the cuts from such marks.'], '',
        ['Places where a pin stack lines up', ['Lock', 'One pin stack'], [['No master', '1'], ['Room in this model', '2'], ['Entrance in this model', '3']]],
        'Sources: Blaze (2003), Wikipedia (Master keying), Lockwiki.'],
      ['It is known that master keys can be worked out', '', [
        'A paper published in 2003 showed that one master-keyed lock and its room key are enough to make a master key for that system.',
        'The reason is that a lock answers only “turns” or “does not turn,” so the pin stacks can be checked one at a time. It is like a safe that tells you “right” or “wrong” for each digit of its code, one digit at a time: it can be opened quickly.'], '',
        ['What the lock answers', ['Key put in', 'Answer'], [['A key that opens it', 'Turns'], ['A key that does not', 'Does not turn']]], 'Source: Matt Blaze (2003). This tool does not cover how to work it out.'],
      ['Whether to make a weakness public', '', [
        'The author of the paper writes that locksmiths had long known this method, but the people using the locks did not.',
        'Some opposed publishing it, but he published it, believing that people who know the weakness can choose, and that makers will move to stronger designs.'], '',
        ['Two views on publishing', ['Who', 'View'], [['Against publishing', 'The weakness would spread'], ['The author', 'People who know can choose, and makers move to stronger designs']]], 'Source: Matt Blaze, “Keep it secret, stupid!”'],
      ['Ways to deal with the weakness', '', [
        'A master ring puts one more ring around the plug, so the shear lines for master keys and for room keys are kept apart. False cuts are extra breaks no key uses, added to make the clues confusing for anyone working the master key out.',
        'Hard-to-get key blanks and key control also help. False cuts leave fewer key differs, and hard-to-get blanks help only so much: each measure has its own cost.'], '',
        ['Measures and what they cost', ['Measure', 'How', 'What it costs'], [['Master ring', 'Separate shear lines for master keys and room keys', 'Not stated in the sources'], ['False cuts', 'Extra breaks that are not used', 'Fewer key differs'], ['Hard-to-get blanks', 'Copies are harder to make', 'Limited effect'], ['Key control', 'Record the keys handed out and get them back', 'Takes people’s time']]],
        'Sources: Blaze (2003), ASSA ABLOY (registered key blanks).'],
      ['Avoid master pins that are too thin', '', [
        'When two cuts that line up are only 1 apart, the master pin is very thin. A thin master pin can slip into the gap between the plug and the housing, so the key may get stuck or no longer go in.',
        'It also lets a key whose cuts differ only a little open the lock more easily. This model keeps them 2 or more apart, so only 1 and 5 are left for room keys.'], '',
        ['How this model counts', ['Rule', 'Room keys'], [['No master', '5×5×5×5×5 = 3,125'], ['Without the building cut 3', '4×4×4×4×4 = 1,024'], ['Without 2 and 4, 1 away from 3', '2×2×2×2×2 = 32']]],
        'Source: IPUSIRON, Hacker no Gakko: Kagiake no Kyokasho.'],
      ['Real key differs drop further', '', [
        'Real keys have a limit on how much the heights of two neighboring cuts may differ, called MACS. Combinations over the limit cannot be cut (a lower cut is a deeper notch in the blade).',
        'One article writes that about 10% of 4×4×4×4×4 = 1,024 keys cannot be used.'], '',
        ['Numbers in the article', ['Condition', 'Number'], [['Five places, four cuts each', '4×4×4×4×4 = 1,024'], ['Cannot be used because of the height limit', 'About 10%']]], 'Source: Locksmith Ledger, “Masterkeying by the Numbers.” This model does not include this limit.'],
      ['The building key and the administrator’s password', '', [
        'The building key is like the password of the administrator (the person who can set up the whole system) of a computer system.',
        'One key opens everything, so losing it does the most harm.'], '',
        ['Locks and computer systems', ['Locks', 'Computer systems'], [['Building key', 'Administrator’s password'], ['Rekey after a loss', 'Change passwords or keys'], ['Opens with an unintended key', 'Permissions (rules on who may do what) spread too wide']]], ''],
      ['Where the comparison stops', '', [
        'With locks, one lost key cannot be turned off by itself; the locks are rekeyed.',
        'Computer systems can often stop just the one lost card or password, and often keep a record of who used it and when (a log), which is different.'], '',
        ['Differences', ['', 'Locks', 'Computer systems'], [['Stop just one', 'Not possible', 'Often possible'], ['Who opened it', 'Not recorded', 'Often recorded']]], ''],
      ['Only as much access as needed', '', [
        'A maker’s guide gives an example of deciding what each role may open. The managers and the head of security open everything, IT staff the server room, and cleaners only the rooms.',
        'Handing out keys that open only the doors needed also makes a loss less harmful.'], '',
        ['The example in the guide', ['Role', 'What it opens'], [['Managers and the head of security', 'Everything'], ['IT staff', 'The server room'], ['Cleaners', 'The rooms (not cabinets or mailboxes)']]], 'Source: ASSA ABLOY, “Master Key Systems.”'],
      ['Where master keys are used', 'building:11333', [
        'In a hotel, for example, guests open their own rooms, cleaners the floors they look after, and the manager everything.',
        'Offices use them too, with the doors each role may open decided role by role (see {23}).'], 'The building with the floor 1 key: the rooms of floor 1 and the entrance are open', null,
        'Sources: IPUSIRON, Hacker no Gakko: Kagiake no Kyokasho; ASSA ABLOY.'],
      ['Compare with other locks', '', [
        'You can check how the pins of a pin tumbler lock move in Pin Tumbler Explorer.',
        'Disc detainer locks and wafer tumbler locks each have their own Explorer.'], '', ['Locks in the series', ['Lock', 'Parts lined up'], [['Pin tumbler lock', 'Pin stacks'], ['Disc detainer lock', 'Turning discs'], ['Wafer tumbler lock', 'Wafers'], ['This model', 'Pin stacks with master pins']]], '']
    ]
  };
  // The groups of cards: name, a line about them, and how many cards.
  const groups = {
    ja: [['ピンタンブラー錠のおさらい', 'このツールの前提になる、ふつうのピンタンブラー錠のしくみ。', 1], ['作りと階層', '1つの錠前が2本以上の鍵で開く仕組みと、鍵の階層の重ね方。', 8], ['鍵と扉と紛失', 'どの鍵がどの扉を開けるかと、なくしたときの手間。', 4],
      ['弱点と対策', 'マスターキーの仕組みが弱くなる所と、資料が挙げる対策。', 7], ['情報セキュリティとの対応', '鍵と扉の関係を、情報システムの権限にたとえる。', 3], ['使われる場面とほかの錠前', '', 2]],
    en: [['A quick review of pin tumbler locks', 'How an ordinary pin tumbler lock works, which this tool builds on.', 1], ['How it is built', 'How one lock opens with two or more keys, and how levels are added.', 8], ['Keys, doors, and losses', 'Which key opens which door, and the work after a loss.', 4],
      ['Weak points and measures', 'Where master keying makes a lock weaker, and the measures the sources name.', 7], ['Compared with information security', 'Keys and doors, compared with access in computer systems.', 3], ['Where they are used, and other locks', '', 2]]
  };
  const others = [
    ['https://ipusiron.github.io/pin-tumbler-explorer/', 'Pin Tumbler Explorer', 'ピンタンブラー錠', 'pin tumbler locks'],
    ['https://ipusiron.github.io/disc-detainer-explorer/', 'Disc Detainer Explorer', 'ディスクディテイナー錠', 'disc detainer locks'],
    ['https://ipusiron.github.io/wafer-tumbler-explorer/', 'Wafer Tumbler Explorer', 'ディスクタンブラー錠', 'wafer tumbler locks']
  ];
  const sources = [
    ['https://www.mattblaze.org/papers/mk.pdf', 'Matt Blaze: Rights Amplification in Master-Keyed Mechanical Locks（IEEE Security & Privacy, 2003）', 'Matt Blaze: Rights Amplification in Master-Keyed Mechanical Locks (IEEE Security & Privacy, 2003)'],
    ['https://www.mattblaze.org/papers/kiss.html', 'Matt Blaze: Keep it secret, stupid!', 'Matt Blaze: Keep it secret, stupid!'],
    ['https://en.wikipedia.org/wiki/Master_keying', 'Wikipedia: Master keying（英語）', 'Wikipedia: Master keying'],
    ['https://lockwiki.com/index.php/Master_Key', 'Lockwiki: Master key（英語）', 'Lockwiki: Master key'],
    ['https://www.listcouncil.org/wp-content/uploads/2022/12/LIST-Dictionary-UPDATED_12-25-22.html', 'LIST Council: The Professional Locksmith Dictionary（英語）', 'LIST Council: The Professional Locksmith Dictionary'],
    ['https://www.locksmithledger.com/home/article/21095739/masterkeying-by-the-numbers', 'Locksmith Ledger: Masterkeying by the Numbers（英語）', 'Locksmith Ledger: Masterkeying by the Numbers'],
    ['https://www.assaabloy.com/id/en/solutions/topics/master-key-systems', 'ASSA ABLOY: Master Key Systems（英語）', 'ASSA ABLOY: Master Key Systems'],
    ['', 'IPUSIRON『ハッカーの学校 鍵開けの教科書』', 'IPUSIRON: Hacker no Gakko: Kagiake no Kyokasho (a book on lock picking, in Japanese)']
  ];

  // Each question: text, three choices, index of the right one, the reason
  // shown after a right answer, and the card to read after a wrong one.
  // The right answers are spread over the three positions, never three in a
  // row at the same one.
  const quizzes = {
    ja: [
      ['ふつうの|ピンタンブラー錠で、|内筒が|回るのは|どんなときですか。', ['鍵山が|5か所とも|いちばん|高いとき', '鍵を|半分くらいまで|差しこんだとき', '5本とも、|ピンの|切れ目が|シアラインに|そろったとき'], 2, '5本とも切れ目がシアラインにそろうと、内筒が回ります。1本でもずれていると、シアラインをまたいだピンが内筒を止めます。', 1],
      ['マスターキーシステムで、|ふつうの錠前と|違うのは|どこですか。', ['鍵山の|数', '錠前の|中の|ピン', '鍵穴の|形'], 1, '鍵はふつうの鍵で、違いは錠前の側（マスターピン）にあります。', 2],
      ['マスターピンを|挟んだ|1組の|ピンには、|切れ目が|いくつありますか。', ['2か所', '1か所', '3か所'], 0, 'マスターピンを挟むと、下ピンとの間と上ピンとの間の2か所に切れ目ができます。', 3],
      ['この模型の|101の|1番に、|鍵山の|高さが|2の|鍵が|来たら|どうなりますか。（予測）', ['上の|切れ目が|そろう', '下の|切れ目が|そろう', 'どの|切れ目も|そろわない'], 2, '101の1番は、鍵山の高さが1か3の鍵でだけそろいます。2ではどの切れ目もシアラインに来ません。', 4],
      ['101の|錠前を|開けられる|鍵は、|全部で|何通りですか。', ['3通り', '32通り', '243通り'], 1, '5本のピンが、どれも2通りの鍵山の高さでそろうので、2×2×2×2×2＝32通りです。', 5],
      ['グランドマスターキーが|開けるのは|どれですか。', ['1つの|錠前だけ', '1つの|群だけ', '2つ以上の|群'], 2, 'グランドマスターキーは、別々のマスターキーで開く2つ以上の群を開けます。', 6],
      ['全部の|鍵で|開く|入口の|仕組みを|何と|呼びますか。', ['逆マスターキーシステム', 'クロスキーイング', 'マスターリング'], 0, '全部の鍵で開く入口の仕組みを、逆マスターキーシステム（海外ではメゾンキーシステム）と呼びます。', 8],
      ['入口の|錠前を|開けられる|鍵は|何通りですか。', ['9通り', '32通り', '243通り'], 2, '入口はどのピンも1・3・5の3通りでそろうので、3×3×3×3×3＝243通りです。', 8],
      ['1階の|鍵で|開く|扉は|何枚ですか。', ['7枚', '4枚', '2枚'], 1, '1階の鍵は、101〜103と入口の4枚を開けます。', 10],
      ['1階の|鍵を|なくしたら、|作り直す|鍵は|何本ですか。（予測）', ['1本', '9本', '4本'], 2, '1階を表す鍵山の高さを替えるので、1階の鍵と101〜103の鍵の4本を作り直します。全館の鍵は替えません。', 11],
      ['1階の|鍵を|なくしたとき、|101の|客の|鍵まで|作り直すのは|なぜですか。', ['客の|鍵にも、|替える|階の|鍵山の|高さ11が|入っているから', '客の|鍵も、|全館の|鍵と|同じ|鍵山の|高さで|できているから', '客の|鍵でも|入口が|開くので、|入口の|錠前を|組み直すことに|なるから'], 0, '階を表す鍵山の高さを替えるので、同じ高さ（前の2けたの11）を持つ客の鍵も合わなくなります。', 11],
      ['101の|鍵を|なくしたとき、|入口は|どうなりますか。', ['入口を|組み直せば|締め出せる', 'なくした|鍵で|開いたまま', '入口は|開かなくなる'], 1, '入口は配った9本のどれでも開く作りなので、なくした1本だけを締め出すことはできません。', 12],
      ['配っていない|33115で|開くのは|どれですか。（予測）', ['101と201', '101だけ', 'どの|扉も|開かない'], 0, '1・2番は全館の鍵と同じ鍵山の高さ、3〜5番は101と201の客の鍵と同じなので、両方開きます。', 13],
      ['この模型で、|鍵山の|高さ33331の|鍵は|部屋の|扉を|何枚|開けますか。（予測）', ['1枚', '4枚', '6枚'], 1, '5番の1でそろうのは、5番が1か3の錠前（102・103・202・203）です。ほかの場所の3はどの錠前でもそろうので、4枚開きます。', 5],
      ['全館の|鍵を|なくしたら、|組み直す|部屋の|錠前は|いくつですか。', ['6つ', '7つ', '3つ'], 0, '全館の鍵は全部の部屋を開けるので、6つ全部を組み直します。', 11],
      ['マスターピンで|ピンが|そろう|位置が|増えると、|何が|起きやすくなりますか。', ['錠前を|組み直しにくくなる', '意図しない|鍵で|開く', '部屋の|鍵が|抜けにくくなる'], 1, 'そろう位置が増えると、組んだ人が考えていない鍵でも開きやすくなります。', 14],
      ['マスターピンを|組み込んだ|錠前は、|ピッキングに|対して|どうなると|書く|資料が|ありますか。', ['ピンが|長くなるので|強くなる', 'ピンの|組の|数は|同じなので|変わらない', 'そろう|位置が|増えるので|弱くなる'], 2, 'そろう位置が増えるので、ピッキングでもそろえやすくなります。', 15],
      ['Blaze（2003）の|考え方で、|ピンを|1組ずつ|確かめられて|しまう|理由は|どれですか。', ['ピンが|1本ずつ|別々に|そろい、|錠前は|回るかどうかだけを|答えるから', '鍵山が|5か所しか|ないので、|どの|鍵を|差しても|錠前には|同じように|見えるから', 'マスターピンが|薄く、|どの|切れ目でも|内筒が|回ってしまうから'], 0, '錠前は「回る」か「回らない」かだけを答えるので、ピンを1組ずつ確かめられてしまいます。', 16],
      ['偽の切れ目を|足す|対策で、|代わりに|困ることは|どれですか。', ['ピッキングに|弱くなる', '鍵違いの|数が|減る', '鍵が|抜けなくなる'], 1, '使わない切れ目を足すと、部屋の鍵に使える鍵山の高さの組み合わせが減ります。', 18],
      ['この模型で、|1本の|ピンの|切れ目を|そろえる|鍵山の|高さの|差を|2以上に|したのは|なぜですか。', ['差が1だと|全館の|鍵で|錠前が|開かなくなって|しまうから', '差が1だと|部屋の|鍵を|作れなくなるから', '薄い|マスターピンは|すき間に|ずれ込みやすいから'], 2, '差が1だとマスターピンがとても薄くなり、内筒と外筒のすき間にずれ込むおそれがあるからです。鍵山の高さが少し違う鍵でも開きやすくなります。', 19],
      ['全館の|鍵に|似ている|ものは|どれですか。', ['管理者の|パスワード', '部署で|共有する|パスワード', '1回だけ|使える|パスワード'], 0, '1本で全部を開けられる点が、管理者のパスワードに似ています。', 21],
      ['錠前と|情報システムで|違う|点は|どれですか。', ['錠前も|カードも、|なくした|1本だけを|止められる', '錠前は、|なくした|1本だけを|止められない', '錠前は、|だれが|いつ|開けたかの|記録が|残る'], 1, '錠前では、なくした1本だけを使えなくできず、錠前を組み直します。', 22],
      ['なくしたときの|影響を|小さくするには、|どう|鍵を|配るとよいですか。', ['清掃係にも|全館の|鍵を|配る', '鍵の|本数を|減らすため、|階の|鍵だけを|配る', '必要な|扉だけを|開けられる|鍵を|配る'], 2, '必要な扉だけを開けられる鍵なら、なくしても影響の範囲が小さくなります。', 23],
      ['「意図しない|鍵で|開く」に|当たる|情報システムの|状態は|どれですか。', ['パスワードが|短すぎる', '権限が|広がりすぎている', 'ログが|消えている'], 1, '考えていない人まで開けられる状態は、権限が広がりすぎている状態にたとえられます。', 21]
    ],
    en: [
      ['In an ordinary pin tumbler lock, when does the plug turn?', ['When every cut is as high as it can be', 'When the key is about halfway in', 'When all five pin breaks line up at the shear line'], 2, 'When all five breaks line up at the shear line, the plug turns. If even one is off, a pin across the line stops it.', 1],
      ['In a master key system, what differs from an ordinary lock?', ['How many cuts the key has', 'The pins inside the lock', 'The shape of the keyhole'], 1, 'The keys are ordinary keys. The difference is in the lock (the master pins).', 2],
      ['How many breaks does a pin stack with a master pin have?', ['Two', 'One', 'Three'], 0, 'The master pin makes a break below it and a break above it.', 3],
      ['In this model, what happens at pin 1 of room 101 with a cut height of 2? (predict)', ['The upper break lines up', 'The lower break lines up', 'No break lines up'], 2, 'Pin 1 of room 101 lines up only with a key of cut height 1 or 3. With 2, no break comes to the shear line.', 4],
      ['How many keys open the lock of room 101?', ['3', '32', '243'], 1, 'Each of the five stacks lines up with two cuts: 2×2×2×2×2 = 32.', 5],
      ['What does a grand master key open?', ['Just one lock', 'Just one group', 'Two or more groups'], 2, 'A grand master key opens two or more groups, each opened by its own master key.', 6],
      ['What is an entrance that every key opens called?', ['A reverse master key system', 'Cross keying', 'A master ring'], 0, 'An entrance every key opens is called a reverse master key system (abroad, a maison key system).', 8],
      ['How many keys open the entrance lock?', ['9', '32', '243'], 2, 'Every pin of the entrance lines up with 1, 3, or 5: 3×3×3×3×3 = 243.', 8],
      ['How many doors does the floor 1 key open?', ['7', '4', '2'], 1, 'The floor 1 key opens 101 to 103 and the entrance: 4 doors.', 10],
      ['If the floor 1 key is lost, how many keys are made again? (predict)', ['1', '9', '4'], 2, 'The floor 1 cuts change, so the floor 1 key and the keys of 101 to 103 are made again: 4 keys. The building key stays.', 11],
      ['When the floor 1 key is lost, why is the guest key of 101 made again too?', ['It has the floor cuts 11, which change', 'It has the same cuts as the building key', 'It opens the entrance, whose lock is rekeyed too'], 0, 'The floor cuts change, so the guests’ keys with the same first two digits (11) no longer fit.', 11],
      ['When the room 101 key is lost, what about the entrance?', ['Rekeying it alone shuts the key out', 'It still opens with the lost key', 'It no longer opens'], 1, 'The entrance opens with any of the nine keys, so it cannot shut out just the one lost key.', 12],
      ['Which doors does 33115, a key nobody was given, open? (predict)', ['101 and 201', 'Only 101', 'No door'], 0, 'Pins 1 and 2 have the building cuts, and pins 3 to 5 match the guest keys of 101 and 201, so both open.', 13],
      ['In this model, how many room doors does 33331 open? (predict)', ['1', '4', '6'], 1, 'Cut 1 at pin 5 lines up where pin 5 takes 1 or 3 (102, 103, 202, 203). The 3s line up in every lock, so 4 doors open.', 5],
      ['If the building key is lost, how many room locks are rekeyed?', ['6', '7', '3'], 0, 'The building key opens every room, so all 6 are rekeyed.', 11],
      ['With more places for a pin to line up, what happens more easily?', ['Locks are harder to rekey', 'Unintended keys open the lock', 'Room keys get stuck'], 1, 'With more places to line up, keys the builder did not plan for open the lock more easily.', 14],
      ['What do sources say master pins do to picking?', ['Harder, since the pins get longer', 'No change, since the number of stacks is the same', 'Easier, since there are more places to line up'], 2, 'With more places to line up, the pins are easier to line up by picking too.', 15],
      ['In Blaze (2003), why can the pin stacks be checked one at a time?', ['Each pin lines up on its own; the lock only says whether it turns', 'A key has only five cuts, so every key looks almost the same to the lock', 'The master pins are thin, so the plug turns at any break'], 0, 'A lock answers only “turns” or “does not turn,” so the pin stacks can be checked one at a time.', 16],
      ['What does adding false cuts cost?', ['Easier to pick', 'Fewer key differs', 'The key gets stuck'], 1, 'Extra breaks that are not used leave fewer cuts for room keys.', 18],
      ['Why does this model keep the cuts that line up 2 or more apart?', ['A gap of 1 would stop the building key from opening', 'A gap of 1 would leave no room keys', 'Thin master pins slip into gaps'], 2, 'When the cuts are only 1 apart, the master pin is very thin and can slip into the gap between the plug and the housing. A key whose cuts differ a little also opens the lock more easily.', 19],
      ['What is the building key like?', ['The administrator’s password', 'A password shared by one department', 'A password that works only once'], 0, 'Like the administrator’s password, one key opens everything.', 21],
      ['Which is a difference between locks and computer systems?', ['Both locks and cards can stop just the lost one', 'A lock cannot stop just the one lost key', 'A lock keeps a record of who opened it and when'], 1, 'With locks, one lost key cannot be turned off by itself; the locks are rekeyed.', 22],
      ['How should keys be handed out so that a loss does less harm?', ['Give the cleaners the building key too', 'Hand out only floor keys, to have fewer keys', 'Hand out keys that open only the doors needed'], 2, 'A key that opens only the doors needed does less harm when it is lost.', 23],
      ['Which state of a computer system is like “opens with an unintended key”?', ['Passwords are too short', 'Permissions spread too wide', 'Logs are missing'], 1, 'When people nobody planned for can open the lock, it is like permissions spread too wide.', 21]
    ]
  };
  const quizGroups = {
    ja: [['作りと階層', 8], ['鍵と扉と紛失', 7], ['弱点と対策', 5], ['情報セキュリティとの対応', 4]],
    en: [['How it is built', 8], ['Keys, doors, and losses', 7], ['Weak points and measures', 5], ['Compared with information security', 4]]
  };

  const L = lang => lang === 'en' ? 'en' : 'ja';
  const pad = n => String(n).padStart(2, '0');
  const api = {
    help: lang => HELP[L(lang)],
    cards: lang => cards[L(lang)].map((c, i) => ({ number: pad(i + 1), title: c[0], figure: c[1], paragraphs: c[2], figureLabel: c[3], table: c[4], note: c[5] })),
    groups: lang => groups[L(lang)].map(g => ({ title: g[0], lead: g[1], count: g[2] })),
    quiz: lang => quizzes[L(lang)].map(q => ({ question: q[0], choices: q[1], correct: q[2], reason: q[3], card: pad(q[4]) })),
    quizGroups: lang => quizGroups[L(lang)].map(g => ({ title: g[0], count: g[1] })),
    others: lang => others.map(o => ({ url: o[0], name: o[1], kind: L(lang) === 'en' ? o[3] : o[2] })),
    sources: lang => sources.map(s => ({ url: s[0], title: L(lang) === 'en' ? s[2] : s[1] })),
    cardCount: cards.ja.length,
    questionCount: quizzes.ja.length
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MasterContent = api;
}(typeof globalThis === 'object' ? globalThis : this));
