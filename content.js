(function (root) {
  'use strict';

  // Text for the help dialog, and the tabs that are not ready yet.
  // | marks where a line may break (<wbr>) in a title or a label that keeps
  // each phrase whole (word-break: keep-all in style.css).
  const HELP = {
    ja: [
      { title: 'このツールでわかること', items: [
        '1つの錠前が、部屋の鍵・階の鍵・全館の鍵の3本以上で開く仕組みを、ピンの動きで見られます。',
        '1本の鍵がどの扉まで開けるか、鍵を1本なくしたら錠前をいくつ組み直すかを、数で確かめられます。',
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
        '鍵で開ける：建物の図で錠前を、ボタンで鍵を選び、「鍵を入れる」を押します。図の番号の丸を押すと、そのピンを正面から見た図になります。',
        '鍵と扉：手順1から順に押します。手順2では、組み直す錠前の数を先に答えてから答えを見ます。',
        '鍵違いを数える：大きな数字を左から順に押すと、作れる部屋の鍵の数が減る理由が出ます。'
      ] },
      { title: '扱わないこと', items: [
        'このツールの錠前・鍵・建物は架空の模型です。刻みの数や本数は模型の数で、実際の錠前や建物の安全さを表す数ではありません。',
        '実在のメーカーの刻みの規格や、特定の製品・建物に当てはめる計算は扱いません。'
      ] }
    ],
    en: [
      { title: 'What this tool shows', items: [
        'How one lock opens with three or more keys (a room key, a floor key, and a building key), shown by the moving pins.',
        'Which doors one key opens, and how many locks must be rekeyed when one key is lost, as numbers you can check.',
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
        '“Open with a key”: choose a lock in the building picture and a key with the buttons, and press “Insert key.” Select a numbered circle to see that pin from the front.',
        '“Keys and doors”: press the steps in order from step 1. In step 2, answer how many locks to rekey before you see the answer.',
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
