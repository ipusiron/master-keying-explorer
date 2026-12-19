[日本語](README.md) · English

# Master Keying Explorer - A master key system simulator

![GitHub Repo stars](https://img.shields.io/github/stars/ipusiron/master-keying-explorer?style=social)
![GitHub forks](https://img.shields.io/github/forks/ipusiron/master-keying-explorer?style=social)
![GitHub last commit](https://img.shields.io/github/last-commit/ipusiron/master-keying-explorer)
![GitHub license](https://img.shields.io/github/license/ipusiron/master-keying-explorer)
[![GitHub Pages](https://img.shields.io/badge/demo-GitHub%20Pages-blue?logo=github)](https://ipusiron.github.io/master-keying-explorer/?lang=en)

**Day136 - Generative AI Security Tools 200**

A master key system simulator: see how many keys open one lock, and how many doors one key opens.
In a fictional two-story hotel with six rooms and a shared entrance, put the manager’s, a cleaner’s, or a guest’s key into a lock and watch which break of the master pins lines up with the shear line, from the side and from the front. It has 25 learning cards and 24 quiz questions.

## 🌐 Live demo

👉 [https://ipusiron.github.io/master-keying-explorer/?lang=en](https://ipusiron.github.io/master-keying-explorer/?lang=en)

It runs in the browser only. Nothing you enter is sent anywhere.

## 📸 Screenshots

![“Open with a key”: the building key in the lock of room 101](assets/en/screenshot1.png)

*The first screen of “Open with a key.” With the building key (33333) in the lock of room 101, all seven doors in the building picture are open and the breaks of all five pins line up at the shear line.*

![The plug turned with the floor 1 key](assets/en/screenshot2.png)

*Turning the plug with the floor 1 key (11333): in the front view, the parts below the shear line turn with the plug.*

![The room 101 key in the entrance lock](assets/en/screenshot3.png)

*Every pin of the entrance lock has two master pins, so any of the nine keys handed out opens it.*

![Step 2 of “Keys and doors”: a cleaner’s key lost](assets/en/screenshot4.png)

*Step 2 of “Keys and doors.” If a cleaner’s key is lost, 3 room locks are rekeyed and 4 keys are made again. Bars compare the guest’s, the cleaner’s, and the manager’s keys.*

![Step 3 of “Keys and doors”: 33115 opens 101 and 201](assets/en/screenshot5.png)

*Step 3. 33115, a key nobody was given, still opens the doors of 101 and 201. It checks, step by step, from the breaks of the pins in the lock to the cut heights that fit them.*

![Step 4 of “Keys and doors”: the table of 243 keys](assets/en/screenshot6.png)

*Step 4. The 243 keys made only of 1, 3, and 5, colored by how many room doors each opens.*

![“Count the keys”](assets/en/screenshot7.png)

*“Count the keys.” Step by step, see why master keys leave 3,125, then 1,024, then 32 combinations of cut heights for room keys.*

![“Learn”: the cards on how it is built](assets/en/screenshot8.png)

*“Learn.” Cards with pictures and tables on the breaks of master pins, the levels of keys, and the entrance every key opens.*

![“Quiz”: question 1 answered](assets/en/screenshot9.png)

*“Quiz.” After you choose, you see whether you were right and why. After a wrong answer, you can go to the card with the answer.*

## ✨ Features

| Tab | What you can do and learn |
|---|---|
| Open with a key | Choose a key (building, floor, room, or someone else’s), press a door in the building picture, and the key goes into that lock. Doors the key opens swing open in the picture. The side and front views show which break lines up with the shear line, and whether a master pin ends up on the plug side or the housing side. You can also try a key with cuts you choose |
| Keys and doors | Steps 1 to 4: how many doors each key opens; how many locks are rekeyed and keys made again when a key is lost (three keys compared); a key nobody was given that still opens doors; and a table of every key. There is also a table of every key and door |
| Count the keys | Steps 1 to 5: key differs (3,125); with the manager’s key (1,024); without master pins that are too thin (32); floors and rooms; keys that open one lock (32 for a room, 243 for the entrance) |
| Learn | 25 cards: a quick review of pin tumbler locks (a lock whose pins you can lift, and a link to Pin Tumbler Explorer), how it is built, keys and doors and losses, weak points and measures, information security, and where master keys are used |
| Quiz | 24 questions with three choices each, including questions that ask you to predict. After a wrong answer, you can go to the card with the answer |

Switch between Japanese and English, and light and dark. Only the language, the theme, and the speed are saved in the browser.

## 📖 How to use

### Choose a key, then press a door

1. “Open with a key” starts with the manager’s building key in the lock of room 101.
2. Press a key card under “1 Choose the key to put in,” and the key goes into the lock shown.
3. Press a door under “2 Press the door whose lock you want to see,” and the same key goes into that lock. You can reach a door with the Tab key and press it with Enter or Space.
4. When the breaks of all five pins line up at the shear line, press “Turn the plug.” To change the key, press “Turn it back” first.
5. Press the entrance door last, to see how it opens with every key.

### Reading the diagrams

- Blue is the driver pin, magenta the master pin, orange the key pin, and the purple dashes the shear line.
- Green lines mark the breaks lined up with the shear line.
- Select a numbered circle in the diagram to see that pin from the front.

### Keys and doors, and Count the keys

In “Keys and doors” and “Count the keys,” press the step cards from the top, and you will see the whole idea.
Some steps ask you to guess a number first, before you see the answer.
In the pictures of locks with no key in them, you can pick up a pin and move it up or down (or use the arrow keys), and see that any of its breaks can line up with the shear line. Let it go at the shear line, and, as if a light turning force were on the plug, the parts above it catch on the housing and stay while the parts below fall; do it for all five pins, and the plug turns. Let it go anywhere else, and the spring takes it back down (with the keyboard: arrows move a pin, Enter or Space lets it go, Home puts it back).
In step 4 of “Keys and doors,” switch between “By number of doors” (bars and key tags) and “See the table” to look at the 243 keys. Point at a cell of the table, and a bubble shows the doors that key opens.

### Display and keyboard

The buttons at the top right switch the language (EN/JA), light and dark, and open the help.
The left and right arrow keys also move between the tabs.
On a narrow screen, the tabs show short names (Key, Doors, Count, Learn, Quiz), and you switch between the side and front views.

## 🎯 Use cases

Uses only this tool offers

- Show how far one key reaches, in numbers: people learning building management or security see that the building key opens 7 doors, the floor 1 key 4, and the room 101 key 2, and explain that a handier key reaches further.
- Compare the work after a loss: losing a guest’s key means 1 lock and 1 key, a cleaner’s key 3 locks and 4 keys, the manager’s key 6 locks and 9 keys. The bars show why master keys need careful control.
- Show that unintended keys appear: 33115, never handed out, opens both 101 and 201, and 40 keys nobody was given open two or more rooms. An example of how adding a mechanism opens unexpected gaps.
- Connect it with access in computer systems: the building key is like the administrator’s password, and unintended keys are like permissions spread too wide; the limits of the comparison (a lock cannot stop just one lost key) are included.
- Count combinations: people learning math check 5×5×5×5×5 = 3,125, 4×4×4×4×4 = 1,024, 2×2×2×2×2 = 32, and 3×3×3×3×3 = 243, and how adding conditions changes the count.

It also helps show the inside of a lock at a study group, or explain the keys of a hotel or an office.
Next to [Pin Tumbler Explorer](https://ipusiron.github.io/pin-tumbler-explorer/), it shows the difference between a lock without master pins and one with them.

## 🔬 Teaching model and limits

- The lock is a fictional model with five pins and cut heights in five steps, 1 to 5. Its sizes and cut heights are teaching values, not those of any real product.
- The building key is 33333, the floor 1 key 11333, the floor 2 key 55333. In a room key, the first two digits tell the floor and the last three the room (the room 101 key is 11115).
- The two cut heights that line up one pin are at least 2 apart. A master pin only 1 long is thin: it can slip into the gap between the plug and the housing, and keys whose cuts differ a little open the lock more easily.
- Every pin of the entrance has two master pins, so cut 1, 3, or 5 lines up.
- Real limits such as the maximum difference in depth between neighboring cuts (MACS) are not included.
- Key differs and other numbers belong to the model; they do not measure how secure any real lock or building is.
- How to work out a master key from a room key is not covered.

## 📚 Reference books

- IPUSIRON: Hacker no Gakko: Kagiake no Kyokasho (a book on lock picking, in Japanese)

## 🔗 References

- Matt Blaze: [Rights Amplification in Master-Keyed Mechanical Locks](https://www.mattblaze.org/papers/mk.pdf) (IEEE Security & Privacy, 2003)
- Matt Blaze: [Keep it secret, stupid!](https://www.mattblaze.org/papers/kiss.html)
- [Wikipedia: Master keying](https://en.wikipedia.org/wiki/Master_keying)
- [Lockwiki: Master key](https://lockwiki.com/index.php/Master_Key)
- [LIST Council: The Professional Locksmith Dictionary](https://www.listcouncil.org/wp-content/uploads/2022/12/LIST-Dictionary-UPDATED_12-25-22.html)
- [Locksmith Ledger: Masterkeying by the Numbers](https://www.locksmithledger.com/home/article/21095739/masterkeying-by-the-numbers)
- [ASSA ABLOY: Master Key Systems](https://www.assaabloy.com/id/en/solutions/topics/master-key-systems)

## 🔒 Data handling and security

- The cut heights you enter and your answers are not sent anywhere. No external libraries or CDNs are used.
- A Content Security Policy (in a meta element) limits what the page can load to its own files.
- Only the language, the theme, and the speed are saved in the browser.

## ❓ FAQ

### Why does the lock of room 101 open with 32 keys?

Every pin has two breaks, so two cut heights fit each of the five pins (2×2×2×2×2 = 32). Only 3 of them were handed out (the guest’s, the cleaner’s, and the manager’s).

### Why does a low cut line up the upper break?

With a low cut, the key pin stays low, so the key pin and the master pin together just reach the shear line: the upper break lines up.

### Can rekeying the entrance shut out one lost key?

No. The entrance opens with any of the nine keys, so it cannot shut out just the one lost key. That would mean changing everyone’s key.

### Can I use it to make real keys or to rate locks?

No. It is a teaching tool that follows the numbers and rules of its model.

## 🧪 Tests

Run with Node.js 22 or later, with no packages to install.

```sh
npm test
```

Taking screenshots needs Python, Playwright, and Chromium.

```sh
python scripts/capture-screenshots.py --out assets
```

## 📁 Directory structure

```text
master-keying-explorer/          # Project root
├── index.html                   # Entry page and CSP
├── app.js                       # Page structure, state, controls, and animation
├── core.js                      # The model: doors opened, keys per lock, counts, losses, the blade and pin stacks
├── diagrams.js                  # SVG: side and front views, the building, pin stacks, and the comparison bars
├── content.js                   # Help, learning cards, and quiz in Japanese and English
├── style.css                    # Styles for screen widths, light, and dark
├── favicon.svg                  # Browser icon
├── package.json                 # Node.js test settings
├── README.md                    # Japanese description
├── README.en.md                 # English description
├── LICENSE                      # MIT License
├── CLAUDE.md                    # Rules and checks for development
├── .gitignore                   # Files kept out of Git
├── .gitattributes               # Line endings
├── .nojekyll                    # Static serving on GitHub Pages
├── .github/                     # GitHub settings
│   └── workflows/               # Automated checks
│       └── test.yml             # GitHub Actions tests
├── tests/                       # Node.js built-in tests
│   ├── core.test.cjs            # Model numbers, doors opened, losses, blade and pin stacks
│   ├── building.test.cjs        # Building picture, pin frame, tags, bars, and step texts
│   ├── learn.test.cjs           # Cards, quiz answers against the model, and writing rules
│   ├── interact.test.cjs        # Lifting pins by hand, the two views of step 4, the two-pin lock, and dark colors
│   ├── state.test.cjs           # The whole page run in a stand-in browser: language, notes, falling pins, widths, dragging, the map
│   ├── fake-dom.cjs             # The stand-in browser for state.test.cjs
│   └── structure.test.cjs       # CSP, saved values, external links, and forbidden code
├── scripts/                     # Maintenance scripts
│   └── capture-screenshots.py   # Local screenshots
└── assets/                      # Japanese screenshots
    ├── screenshot1.png          # Open with a key: the building key in 101
    ├── screenshot2.png          # Open with a key: turned with the floor 1 key
    ├── screenshot3.png          # Open with a key: the entrance lock
    ├── screenshot4.png          # Keys and doors: step 2 (a cleaner’s key lost)
    ├── screenshot5.png          # Keys and doors: step 3 (33115)
    ├── screenshot6.png          # Keys and doors: step 4 (the table of 243 keys)
    ├── screenshot7.png          # Count the keys: every step
    ├── screenshot8.png          # Learn: cards on how it is built
    ├── screenshot9.png          # Quiz: question 1 answered
    └── en/                      # English screenshots (the same nine)
```

## 💻 Requirements

- A browser with JavaScript, SVG, Pointer Events, and dialog
- A mouse, touch, or keyboard
- Plain HTML, CSS, and JavaScript with no build. Node.js and Python are not needed to use it
- Node.js 22 or later for the tests. Python, Playwright, and Chromium for screenshots

With reduced motion turned on in the OS, movements are skipped and the end state is shown.

## 📄 License

Released under the MIT License. See [LICENSE](LICENSE).
The app uses no external libraries.
Development tools such as Playwright follow their own licenses.

## 🛠️ About this tool

This tool is part of the Generative AI Security Tools 200 project.
The project creates and publishes security-related tools over 100 days with assistance from generative AI.

Read about the project and its other tools:

🔗 [https://akademeia.info/?page_id=44607](https://akademeia.info/?page_id=44607)

You can mark your progress with this tool on [its card at Hacking Lab Online](https://hackinglab.online/?lang=en#day136).
