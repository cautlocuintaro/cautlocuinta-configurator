# Fișa proprietății · Cautlocuinta.ro

Fișa completă a unei proprietăți, scoasă din configuratorul Cautlocuinta.ro ca pagină de sine stătătoare.
Arată și funcționează la fel ca pe site, dar fără configuratorul de căutare.

## Cum o pornești

E o pagină statică, dar încarcă datele prin `fetch`, așa că trebuie servită de un server, nu deschisă direct din fișier:

```bash
cd fisa-proprietate
python3 -m http.server 8000
```

Apoi deschizi `http://localhost:8000/#CLC-6012`. Proprietatea se alege din linkul de după `#` sau din butonul „☰ Alte proprietăți”. Merge și `?id=CLC-6012`.

## Ce conține

| Fișier | Rol |
|---|---|
| `index.html` | Pagina: containerul fișei, galeria foto pe tot ecranul și mesajele scurte (toast). |
| `assets/fisa.js` | Tot codul fișei: construcția HTML, istoricul prețului, releveul, încălzirea, costurile, randamentul, harta, galeria și linkul de WhatsApp. |
| `assets/game.css`, `assets/home.css` | Stilurile site-ului. Fișa folosește clasele `.sheet`, `.sh-*`, `.box`, `.kv2`, `.ct-*`, `.lb*` și altele. |
| `assets/fisa.css` | Ajustări pentru varianta independentă: fără buton de închidere, cu alegerea proprietății. |
| `data/listings.json` | Proprietățile (101). Câmpurile folosite: `id, tx, type, title, zone, sector, price, area, rooms, floor, floors, baths, year, condition, lat, lng, metro, metroName, scores, seismic, heating, maint, plan, photos, priceHistory, drop, estRent, estSale, verified`. |
| `data/catalog.json` | Catalogul de amenajare. Din el se calculează costul de reamenajare din secțiunea „Costuri”. |
| `media/` | Doar fotografiile și releveele folosite de fișă. |

## Ce depinde de internet

- Leaflet (hartă) și fontul Inter, de pe CDN.
- Tile-urile hărții, de la OpenStreetMap.
- Linkurile „Design și reamenajare” și „Configurator căutare” duc la site-ul live, `cautlocuinta.solutions/configurator/`.
- WhatsApp (`wa.me/40733355359`) primește un mesaj deja scris, cu proprietatea și linkul ei.

## Ce e demonstrativ

- „Programează vizionare”, inimioara de favorite și „Urgentează verificarea” arată doar un mesaj; nu trimit nimic.
- Unele proprietăți sunt marcate „demo”: au fotografii generate, iar câteva valori sunt estimate. Fișa le arată ca atare.
- Adresa exactă nu apare nicăieri; pe hartă e doar zona aproximativă.
