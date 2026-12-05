#!/usr/bin/env python3
"""Builds index.html from the parts in src/.

Usage:  python3 build.py
No dependencies beyond Python 3. Edit the files in src/ and run this again;
index.html is generated and should not be edited by hand.
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
JS = ['01-data.js', '02-sources.js', '03-panel.js', '04-cards.js',
      '05-scene.js', '06-layers.js', '07-inventory.js', '08-actions.js']
FONTS = ('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600'
         '&family=JetBrains+Mono:wght@400;500;700'
         '&family=Montserrat:ital,wght@0,500;0,600;0,700;0,800;1,600&display=swap')

HEAD = '''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>VISOR · Verified Infrastructure Standards, Oversight &amp; Reporting</title>
<meta name="description" content="VISOR is a pilot 3D monitor for data-centre oversight in Brazil: water, energy, environment and community. The 21 monitored sites are simulated; the context layers marked real use public data.">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#050b16">
<meta property="og:title" content="VISOR · Making the invisible visible">
<meta property="og:description" content="Pilot 3D monitor for data-centre oversight in Brazil. Simulated sites on real public context data.">
<meta property="og:type" content="website">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="%s">
<style>
/* Base reset. The rest of the sheet assumes it. */
:root { padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); }
html { box-sizing: border-box; scroll-padding-top: env(safe-area-inset-top, 0px); }
body { margin: 0; padding: 0; }
img { max-width: 100%%; }
[hidden]:not([hidden="until-found" i]) { display: none !important; }
''' % FONTS.replace('&', '&amp;')


def read(name):
    return (SRC / name).read_text(encoding='utf-8')


def page():
    script = "(() => {\n'use strict';\n" + ''.join(read('js/' + n) for n in JS) + "})();\n"
    return (HEAD + read('styles.css') + '</style>\n</head>\n<body>\n' + read('body.html')
            + '<noscript><p style="padding:16px">VISOR needs JavaScript to draw the map.</p></noscript>\n'
            + '<script>\n' + script + '</script>\n</body>\n</html>\n')


if __name__ == '__main__':
    out = ROOT / 'index.html'
    out.write_text(page(), encoding='utf-8')
    print('index.html written:', out.stat().st_size, 'bytes')
