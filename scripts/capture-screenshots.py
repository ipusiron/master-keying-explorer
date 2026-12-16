"""Capture "Open with a key" (the building key in 101; the plug turned; the entrance),
"Keys and doors" (a lost key compared; a key nobody was given; the map), "Count the keys",
Learn (the cards on how it is built) and Quiz (one question answered), in Japanese and English.

Requires an existing Python Playwright installation and Chromium browser.
No dependencies are installed and no external requests are allowed.
Usage: python scripts/capture-screenshots.py --out assets
"""
from argparse import ArgumentParser
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect


def shot(page, locator, path):
    page.evaluate("document.querySelector('.tabs').hidden = true")
    page.mouse.move(0, 0)
    locator.screenshot(path=str(path), caret='initial')
    page.evaluate("document.querySelector('.tabs').hidden = false")


def main():
    root = Path(__file__).resolve().parent.parent
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=root / 'assets', help='Output directory for the PNG files.')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / 'en').mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            for lang in ('ja', 'en'):
                context = browser.new_context(viewport={'width': 1280, 'height': 1200}, color_scheme='light', reduced_motion='reduce')
                context.route('**/*', lambda route: route.continue_() if urlparse(route.request.url).scheme in ('file', 'data') else route.abort())
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
                page.goto((root / 'index.html').as_uri() + '?lang=' + lang)
                expect(page.locator('html')).to_have_attribute('lang', lang)
                destination = args.out / ('en' if lang == 'en' else '')
                card = page.locator('#panel-key > .card')
                # 1: the first screen: the building key in the lock of 101, every door open.
                expect(page.locator('#key-gmk')).to_have_attribute('aria-pressed', 'true')
                shot(page, card, destination / 'screenshot1.png')
                # 2: the plug turned with the floor 1 key; the front view shows pin 3.
                page.locator('#key-floor').click()
                page.locator('#turn-action').click()
                expect(page.locator('#turn-action')).to_have_text('元に戻す' if lang == 'ja' else 'Turn it back')
                shot(page, card, destination / 'screenshot2.png')
                page.locator('#turn-action').click()
                # 3: the entrance: two master pins in every stack.
                page.locator('#building [data-door="entrance"]').click()
                page.locator('#key-room').click()
                shot(page, card, destination / 'screenshot3.png')
                # 4: Keys and doors: the floor key lost, and the three keys compared.
                page.locator('#tab-doors').click()
                page.locator('#step1-mk1').click()
                page.locator('#answer-3').click()
                steps = page.locator('#panel-doors section.step')
                shot(page, steps.nth(1), destination / 'screenshot4.png')
                # 5: a key nobody was given opens 101 and 201.
                page.locator('#try-unintended').click()
                shot(page, steps.nth(2), destination / 'screenshot5.png')
                # 6: step 4 answered: the map of the 243 keys.
                page.locator('#answer4-43').click()
                page.locator('#view4-map').click()
                page.locator('#cell-33115').click()
                shot(page, steps.nth(3), destination / 'screenshot6.png')
                # 7: Count the keys: every step pressed.
                page.locator('#tab-count').click()
                for selector in ('#count-0', '#count-1', '#count-2', '#floors-2', '#count-lock'):
                    page.locator(selector).click()
                shot(page, page.locator('#panel-count > .card'), destination / 'screenshot7.png')
                # 8: Learn: the cards on how it is built.
                page.locator('#tab-learn').click()
                shot(page, page.locator('#panel-learn .theory-group').first, destination / 'screenshot8.png')
                # 9: Quiz: the first question answered right.
                page.locator('#tab-quiz').click()
                right = page.evaluate("MasterContent.quiz('ja')[0].correct")
                page.locator(f'#quiz-opt-0-{right}').click()
                expect(page.locator('#quiz-q-0[data-result="right"]')).to_have_count(1)
                shot(page, page.locator('#panel-quiz .theory-group').first, destination / 'screenshot9.png')
                if errors:
                    raise RuntimeError('\n'.join(errors))
                context.close()
        finally:
            browser.close()
    print('Created screenshot1.png to screenshot9.png, plus their en/ versions.')


if __name__ == '__main__':
    main()
