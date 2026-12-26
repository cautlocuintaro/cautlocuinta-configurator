# Listing Cautlocuinta.ro: structura datelor din pro.CLC

Pagina `site/listing.html?id=CLC-XXXX` se construiește **integral** dintr-un singur JSON.
Același cod servește închirieri (`"transaction": "rent"`) și vânzări (`"transaction": "sale"`).
**Orice secțiune fără date dispare automat**, deci un anunț incomplet nu arată „găuri”.

Exemple complete: `site/data/CLC-5127.json` (închiriere, din demo) și `site/data/CLC-6012.json` (vânzare, date fictive).

## Legătura cu pro.CLC (în `site/listing.html`)

| Setare | Ce face | Ce trebuie în pro.CLC |
|---|---|---|
| `dataUrl(id)` | de unde vine JSON-ul anunțului | endpoint public `GET /public/listings/{id}` care întoarce formatul de mai jos |
| `leadEndpoint` | formularul de vizionare creează lead | `POST /public/leads` (payload mai jos) |
| `commuteEndpoint` | timpi până la orice adresă, din adresa exactă | `GET /public/commute?listing=ID&to=...` → `{km, walk, car:[min,max], transit, transit_note, bike}` |
| `chatEndpoint` | asistent AI peste datele anunțului | `POST /public/listing-chat {listing_id, question}` → `{answer}` |

Cât timp sunt `null`, pagina merge în mod demo: datele vin din `site/data/`, lead-ul apare doar în consola browserului, iar asistentul răspunde din FAQ și din câmpurile anunțului.

**Adresa exactă și coordonatele reale nu pleacă niciodată spre browser.** `location.lat/lng` trebuie să fie centrul zonei (sau un punct deplasat aleator în raza `privacy_radius_m`); timpii de navetă se calculează pe server.

## Payload lead (pagina → pro.CLC)

```json
{ "listing_id": "CLC-5127", "crm_listing_id": 5127, "transaction": "rent",
  "name": "...", "phone": "...", "email": null,
  "slots": ["Mâine 10:00–12:00"], "financing": null, "message": null,
  "consent": true, "source": "cautlocuinta.ro", "page": "https://...", "created_at": "ISO-8601" }
```
`financing` apare doar la vânzare (integral / credit aprobat / în analiză / vreau ajutor), ca agentul să știe cât de cald e lead-ul.

## Câmpuri

Legendă: **O** = obligatoriu, **R** = recomandat, restul opțional.

### Identitate și stare
| Câmp | | Note |
|---|---|---|
| `id` | O | referința publică, ex. `CLC-5127` |
| `source.listing_id`, `source.updated_at` | R | ID intern pro.CLC și data ultimei sincronizări (afișată pe pagină) |
| `transaction` | O | `rent` sau `sale` |
| `status` | O | `available` · `reserved` · `rented` · `sold` |
| `available_from` | R | text liber: „Imediat”, „1 martie” |
| `demo` | | `true` afișează banda „date fictive” |

### Texte
| Câmp | | Note |
|---|---|---|
| `title` | O | titlu SEO + `<title>` |
| `headline.lines[]`, `headline.muted` | R | titlul mare din hero (2–3 rânduri scurte + unul gri) |
| `summary` | O | 1–2 fraze, apare în hero și în meta description |
| `description`, `description_title[2]` | R | textul lung din secțiunea „Proprietatea” |
| `badges[] {text, tone}` | | primul pe poza mare, al doilea pe poza a doua |
| `hero_facts[] {b, t}` | R | rândul „de ce” de pe poza mare |
| `highlights[] {icon, title, text}` | R | 3–4 argumente principale |

### Locație
`location {city, sector, zone, lat, lng, privacy_radius_m, address_public}`. Cu `address_public: false` harta arată un cerc, nu un punct.

### Preț
`price {amount, currency, period, negotiable, note, history[] {date, price, event}}`. Istoricul de preț se afișează public; reducerea apare ca etichetă verde lângă preț.

### Caracteristici
- `specs {rooms, bathrooms, usable_area, built_area, balcony_area, layout, floor, floors_total, year_built, furnished, max_people}`: din ele se calculează rândul de cifre din hero, prețul/m² și răspunsurile asistentului.
- `features[] {label, value, source, note}`: grila „Clădirea și dotări”. **`source` e obligatoriu** și e diferențiatorul principal:
  - `verified`: verificat de agent la fața locului
  - `document`: din acte (CF, certificat energetic, adeverință asociație)
  - `owner`: declarat de proprietar, neverificat
  - `computed`: calculat de noi (impozit, distanțe, estimări)
  
  Din aceste surse se calculează scorul „Transparența anunțului”.
- `energy {class, kwh_m2_year, certificate}`

### Plan
`rooms[] {id, name, area, x, y, w, h, outdoor}`: dreptunghiuri în orice unitate (scara se ajustează singură). Din ele se desenează planul 2D interactiv și volumetria 3D. Pe termen lung: un editor simplu în pro.CLC în care agentul trasează camerele peste schița din releveu.

`media {photos[] {src, caption}, video, tour_360}`: `video` și `tour_360` sunt URL-uri embed (YouTube/Vimeo, Matterport/Kuula).

### Zonă
- `poi.essential[] {icon, category, name, distance, time, lat, lng, metro}` și `poi.more[]`: ideal generate automat în pro.CLC din adresa exactă (OpenStreetMap/Overpass + rutare pietonală), nu introduse manual.
- `scores[] {label, value 0–100, note}`
- `commute {default, presets[]}`: destinațiile sugerate, precalculate.

### Costuri
- Închiriere: `costs.monthly.seasons[] {key, label, items[] {label, value, approx}}`, `costs.upfront {items[], total_label, note}`, `perks[]`.
- Vânzare: `sale.mortgage {down_payment_pct, rate_pct, years, eur_ron, note}`, `sale.acquisition_costs[] {label, value | pct}` (pct = procent din preț), `sale.owning_costs[]`, `sale.rental_estimate {monthly, range, note}` pentru calculul de randament.

Totalurile se calculează în pagină, nu se trimit (nu pot ieși inconsecvente).

### Piață
`market {title, segment, range, min, max, value, value_unit, comparables_count, months, verdict, per_sqm, zone_per_sqm, per_sqm_unit, kpis[], comparables_title, comparables[] {type, area, floor, furnished, price, distance}, source}`. Sursa ideală: tranzacțiile închise din pro.CLC pe 1,5 km / 12 luni (+ ANCPI la vânzări).

### Condiții, acte, pași, FAQ, agent
- `conditions[] {label, value, tone: ok|warn}`
- `documents[] {label, status: ok|pending|missing, note}`, doar la vânzare
- `steps[] {title, text}`
- `faq[] {q, a, keywords}`: `keywords` e un regex simplu folosit de asistent pentru a găsi răspunsul
- `agent {name, initials, photo, role, bio, phone, phone_e164, email, office, response_time}`
- `viewing_slots[]`: intervalele propuse în formular (ideal din calendarul agentului)

## Ce trebuie construit în pro.CLC, în ordinea impactului
1. Endpoint public read-only pentru anunț, în acest format (fără adresă exactă, fără date ale proprietarului).
2. Câmpul `source` pe fiecare caracteristică + bifa „verificat” pentru agent.
3. Webhook de lead → lead nou în pro.CLC, legat de anunț și de agent.
4. Generare automată POI + scoruri + navetă din adresa exactă (job pe server).
5. Comparabile din tranzacțiile închise + istoricul de preț.
6. Randare pe server (SSR) a paginii, pentru SEO; JSON-LD `RealEstateListing` e deja inclus.

## Adăugat în v2 (configurator)

- `photos`: listă de căi/URL-uri în ordinea afișării. Numele fișierului dă eticheta camerei (`living`, `dormitor`, `bucatarie`, `baie`, `copil`, `ext-*`). Din pro.CLC trebuie trimise **originalele la minim 1600px lățime** (CLC-5127 are acum doar 720px în sursa demo, de aceea apare blurat). Pentru carduri se folosește varianta mică `sm-*`.
- `condition`: `de-renovat | renovat | mobilat | nou`. Decide costul lucrărilor din `data/catalog.json → works` (lei/m² util).
- Calificare client (salvată în configurator, de trimis la lead): `finance` (`credit | preaprobat | cash`), `when` (termenul de mutare), `heard` (textul dictat).

## Catalog mobilier (`data/catalog.json`)

Demo cu denumiri generice și prețuri orientative. Feed-ul real IKEA / Mobexpert se încarcă din fișa proprietății (buton „Încarcă catalog”) sau se pune direct în fișier.
Coloane acceptate (JSON sau CSV): `sku, brand, name, price (lei), dims, room (living|dormitor|bucatarie), slot, url, image`.
Un produs cu `slot` existent înlocuiește opțiunea mărcii respective (IKEA = prima, Mobexpert = a doua).
Sloturi: canapea, masuta, comoda_tv, covor, lampadar, biblioteca, perdele, plante, pat, saltea, noptiera, dulap, covor_dorm, lustra, oglinda, corpuri, blat, electro, chiuveta, masa, scaune, lustre_buc.
Randările „după” stau în `media/design/` și sunt legate de fotografia „înainte” din `designs[].rooms`.
