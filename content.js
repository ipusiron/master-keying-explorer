(function (root) {
  'use strict';

  // Text for the help dialog, and the tabs that are not ready yet.
  // | marks where a line may break (<wbr>) in a title or a label that keeps
  // each phrase whole (word-break: keep-all in style.css).
  const HELP = {
    ja: [
      { title: 'このツールでわかること', items: [
        '全館の鍵（支配人）1本で全部の扉が開く仕組みと、1つの錠前が全館の鍵・階の鍵・部屋の鍵の3本で開く仕組みを、ピンの動きで見られます。',
        '共用の入口は、配った9本の鍵のどれでも開くように組んであります。この使い方は、最後に入口の錠前で確かめられます。',
        '1本の鍵がどの扉まで開けるか、鍵を1本なくしたら部屋の錠前をいくつ組み直し、鍵を何本作り直すかを、数で確かめられます。入口は全員の鍵で開く作りなので、別に考えます。',
        '配っていない刻みでも開く扉があることを、全部の刻みの地図で見られます。'
      ] },
      { title: '言葉', items: [
        'チェンジキー：1つの部屋だけを開ける鍵。このツールでは「部屋の鍵（客）」と呼びます。',
        'マスターキー：いくつかの錠前をまとめて開ける鍵。このツールでは、1つの階を開ける「階の鍵（清掃係）」と、全部を開ける「全館の鍵（支配人）」の2段です。',
        'マスターピン：下ピンと上ピンの間に入れる短いピン。ピンの切れ目が2か所になり、2通りの刻みでそろうようになります。',
        'シアライン：内筒と外筒の境の線。5組のピンのどれも、切れ目がこの線にそろうと内筒が回ります。',
        '意図しない鍵：だれにも配っていないのに、ある扉を開けてしまう刻みの鍵。'
      ] },
      { title: 'タブの使い方', items: [
        '鍵で開ける：最初は、101の錠前に全館の鍵を差した所から始まります。1で差す鍵をカードで選び、2で中を見る扉を建物の図で押すと、鍵がその錠前に入ります。鍵は全館の鍵・階の鍵・部屋の鍵・ほかの人の鍵の順に試し、最後に入口の扉を押してください。扉はTabキーで選び、EnterキーかSpaceキーで押せます。図の番号の丸を押すと、そのピンを正面から見た図になります。',
        '鍵と扉：手順1から順に押します。手順2では、鍵をなくしたときに組み直す部屋の錠前の数を先に答え、そのあとで作り直す鍵の数と、客・清掃係・支配人の3本の比べを見ます。',
        '鍵違いを数える：大きな数字を左から順に押すと、作れる部屋の鍵の数が減る理由が出ます。'
      ] },
      { title: '扱わないこと', items: [
        'このツールの錠前・鍵・建物は架空の模型です。刻みの数や本数は模型の数で、実際の錠前や建物の安全さを表す数ではありません。',
        '実在のメーカーの刻みの規格や、特定の製品・建物に当てはめる計算は扱いません。'
      ] }
    ],
    en: [
      { title: 'What this tool shows', items: [
        'How the manager’s one building key opens every door, and how one lock opens with three keys (the building key, a floor key, and a room key), shown by the moving pins.',
        'The shared entrance is built so that any of the nine keys handed out opens it. You can try this last, with the entrance lock.',
        'Which doors one key opens, and how many room locks must be rekeyed and how many keys made again when one key is lost, as numbers you can check. The entrance opens with everyone’s key, so it is looked at apart.',
        'On a map of every key, that some keys never handed out still open doors.'
      ] },
      { title: 'Words', items: [
        'Change key: a key that opens one room only. This tool calls it the room key (guest).',
        'Master key: a key that opens several locks. This tool has two levels: the floor key (cleaner), which opens one floor, and the building key (manager), which opens everything.',
        'Master pin: a short pin between the key pin and the driver pin. It makes two breaks in the stack, so two different cuts line it up.',
        'Shear line: the line between the plug and the housing. When a break of every pin stack is at this line, the plug turns.',
        'Unintended key: a key nobody was given that still opens some door.'
      ] },
      { title: 'How to use the tabs', items: [
        '“Open with a key”: it starts with the building key in the lock of room 101. Choose a key card in step 1, then press a door in the building picture in step 2, and the key goes into that lock. Try the keys in order (building key, floor key, room key, someone else’s key), and press the entrance door last. You can reach a door with the Tab key and press it with Enter or Space. Select a numbered circle to see that pin from the front.',
        '“Keys and doors”: press the steps in order from step 1. In step 2, first answer how many room locks to rekey when the key is lost; then see how many keys must be made again, and the guest’s, cleaner’s, and manager’s keys compared.',
        '“Count the keys”: press the large numbers from left to right to see why fewer room keys can be made.'
      ] },
      { title: 'What this tool does not cover', items: [
        'The locks, keys, and building in this tool are a fictional model. The numbers of cuts and keys belong to the model; they do not measure how secure any real lock or building is.',
        'It does not cover the cut standards of any real maker, or calculations for a particular product or building.'
      ] }
    ]
  };

  const api = {
    help: lang => HELP[lang === 'en' ? 'en' : 'ja'],
    learnSoon: lang => lang === 'en' ? 'The learning cards are being prepared.' : '座学のカードは準備中です。',
    quizSoon: lang => lang === 'en' ? 'The quiz is being prepared.' : '確認問題は準備中です。'
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MasterContent = api;
}(typeof globalThis === 'object' ? globalThis : this));
