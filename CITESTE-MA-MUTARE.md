# Proiect Cautlocuinta – configurator, Ana, video promo

Arhivă făcută pe 26.12.2026. Conține tot proiectul, mai puțin cheia ElevenLabs (vezi mai jos).

## Ce e în fiecare folder

| Folder | Ce conține |
|---|---|
| `site/` | Site-ul static (configuratorul): pagini HTML, `assets/` (JS/CSS), `data/` (anunțuri JSON), `media/` (poze, logo, favicon). Asta se publică. |
| `deploy/worker/` | Worker-ul Cloudflare `cautlocuinta-configurator` (`wrangler.jsonc`) + `public/configurator/` = copia site-ului care se publică. |
| `deploy/ana/` | Agenții ElevenLabs ai Anei: prompturi (`*-prompt.md`), scripturi de actualizare (`*-agent.mjs`), stări (`*-state.json`, conțin id-urile agenților și vocii). |
| `deploy/configurator.zip`, `deploy/configurator/` | Versiune mai veche a pachetului publicat (arhivă). |
| `assets-src/` | Surse grafice brute (Ana, randări, design, obiecte). Nu se publică. |
| `video/ana-promo/` | Video-ul promo: `script.json` (replici), `voce/` (MP3 ElevenLabs), `storyboard/` (storyboard.html + capturi). |
| `docs/` | Schema datelor pentru anunțuri. |
| `tools/` | `tts.mjs` (generează vocile video din `script.json`), `transp.py` (scoate fundalul alb din logo/favicon). |
| `predare-danilo/` | Fișa proprietății ca pagină de sine stătătoare (vezi `CITESTE-MA.md` din folder). |
| `.claude/launch.json` | Serverul local de previzualizare (portul 8137). |

## Ce trebuie refăcut după mutare

1. **Cheia ElevenLabs** NU e inclusă, din motive de siguranță. Creează din nou fișierul
   `deploy/ana/elevenlabs-key.txt` și pune în el cheia ta (din contul ElevenLabs → API Keys).
2. **Căile**: scripturile din `tools/` și `deploy/README.md` folosesc calea veche
   `/Users/stefanbira/AI WORK/LISTING CLC`. Dacă muți folderul în alt loc, înlocuiește calea în
   `tools/tts.mjs` și în comenzile de publicare.
3. **Node.js + Wrangler**: publicarea folosește Node (`~/.local/node/bin`) și `wrangler`.
   Pe alt calculator: instalează Node, apoi `npm i -g wrangler` și `wrangler login` (contul Cloudflare).

## Comenzi utile

Previzualizare locală (din folderul `site/`):

```bash
python3 -m http.server 8137
```

Publicare (după modificări în `site/`):

```bash
cd deploy/worker
rsync -a --delete --exclude 'index-v1.html' --exclude '.DS_Store' ../../site/ public/configurator/
wrangler deploy
```

Actualizare agent Ana (după ce modifici un prompt):

```bash
node deploy/ana/ana-agent.mjs
```

(la fel pentru `ana-owner-agent.mjs`, `ana-live-owner-agent.mjs`, `ana-studio-agent.mjs`)

## Live

- Configurator: https://cautlocuinta.solutions/configurator/
- Worker-ul principal `cautlocuinta-sedinte` e separat și nu face parte din acest proiect.

## Ce e în arhivă

Un singur zip cu tot proiectul, inclusiv `assets-src/` și `deploy/worker/public/`.
Nu sunt incluse: cheia ElevenLabs, cache-ul `.wrangler/`, folderul `arhiva/` (zip-urile vechi pe bucăți) și arhivele mai vechi `Cautlocuinta-proiect-*.zip`.

## Legarea la API (pro.cautlocuinta.ro)

Acum totul rulează static, fără server propriu. De înlocuit cu apeluri la API:

| Ce | Unde e acum | Ce trebuie |
|---|---|---|
| Anunțurile | `site/data/listings.json` (101 demo), citit în `assets/game.js` și `assets/portof.js` | endpoint cu anunțurile reale, același format (vezi `docs/`) |
| Catalogul de amenajare | `site/data/catalog.json` | poate rămâne static sau din API |
| Contul, favoritele, vizionările | `localStorage` (`clc_user`, `clc_saved`, `clc_visits`, `clc_contract`, `clc_prefs`), în `assets/account.js` | autentificare și salvare pe server |
| Căutarea configurată | `localStorage` `clc_game` | salvare în profilul clientului |
| Cererile de vizionare, acordul proprietarului | doar mesaj demo sau WhatsApp (40733355359) | trimise în platformă, la agent |
| Ana (ElevenLabs) | agenți publici, id-urile în `site/data/ana.json`; `tokenUrl` gol | token semnat de pe server, ca agenții să nu fie publici |

Ana a primit pe 26.12.2026 modul „răbdare și pauză”: așteaptă 15 secunde, verifică o singură dată, tace la cerere și închide singură după 3 minute de liniște.
