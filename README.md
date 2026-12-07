# Gamechanger

Appka na plochu telefonu, která drží režim, jaký si nastavíš. Každý držený den vytáhne metr o centimetr, tichý den ho zasune.

Všechna data zůstávají v telefonu. V tomhle repu je jen kód a nikdy sem nepatří osobní údaje.

## Jak ji upravit

1. Změna v `js/`, `css/` nebo `js/data/` (režim, recepty, texty).
2. `node --test tests/logic.test.mjs` a `node tests/e2e.mjs` (potřebuje `playwright-core`, cestu k Chromu v `CHROME` a server `python3 -m http.server 8227 --bind 127.0.0.1`).
3. `node tools/stamp.mjs`. Bez toho se nová verze v telefonu neukáže.
4. Nahrát do `main` i do `gh-pages`. Web běží z větve `gh-pages`.

Na stejné doméně běží i jiné appky, proto `sw.js` maže jen vlastní starou verzi.

Písmo Archivo (OFL), Preact (MIT) a htm (Apache 2.0).
