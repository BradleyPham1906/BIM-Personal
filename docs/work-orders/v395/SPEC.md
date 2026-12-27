# V395 spec: a time zone that does not depend on one busy service

Rank 10 of `docs/research/research-giraffe-snaptrude.md`. Asked for by the owner, 2026-12-27. Written and built by Claude, 2026-12-27.

## 1. What it does for the user

The sun, the shadows and Analyze need the site's hours from UTC. They came from one address of one free service, and when that was busy
Analyze stopped and asked the user to type them. Now:

- **In a country that keeps one time all over**, the hours are there as soon as the address is found, with nothing asked of anyone.
- **Elsewhere**, a second and a third service stand behind the first. The user waits about 2 seconds more, not for ever.
- **When none answers**, the card names each and the hours can be typed, as before. Hours typed by hand are never replaced, as before.

## 2. What was measured (2026-12-27, `docs/research/experiments/v395/zone_services.py`, 40 public places)

| Source | Answered | Median | Key | Terms read | Used |
|---|---|---|---|---|---|
| Open-Meteo, `api.open-meteo.com` | 33 of 40, and none at all minutes earlier | 0.15 s | no | free for non-commercial use, 600 a minute; CC BY 4.0 | first |
| Open-Meteo, `air-quality-api.open-meteo.com` | 40 of 40 | 0.49 s | no | the same company and terms, another address | second |
| US National Weather Service, `api.weather.gov` | 20 of 20 in the United States | 0.24 s | no | public domain, any lawful use | third, United States only |
| TimeAPI, `timeapi.io` | 39 of 40 | 0.43 s | no | no terms and no operator named | no: a site's place is not sent to a stranger |
| IANA's `zone.tab` and `zone1970.tab` | in the app | at once | no | public domain | before any service |

- All send the header that lets a page read them. The three used were also read from a page here (part `live` of the check).
- They agree but at two borders. Window Rock, Arizona: the National Weather Service says Phoenix time, while the Navajo Nation keeps
  daylight saving, as Open-Meteo has it. So it is asked last. Phenix City, Alabama: Open-Meteo gives Eastern time, the Weather Service Central.
- The packages that look a zone up from a place with no service (`tz-lookup` and its like, about 70 to 150 kB, CC0) were left alone: their
  licence is not on the owner's list, and the address and the map need the internet anyway.

## 3. The pieces

| File | What it holds |
|---|---|
| `tools/zone_table.py` | writes the table from IANA's two files; run again when a country changes its clock |
| `src/js/engine/site/zone-table.js` | 223 countries with one time all over, 2.8 kB. Never edited by hand |
| `src/js/engine/site/site-zone.js` | the rules, pure: `bimSzHome`, `bimSzAsks`, `bimSzReadGov`, `bimSzFirst` |
| `src/js/engine/map/site-setup.js` | `bimStuZone` uses them; `bimStuCountry`; `bimStuList` names together those that failed alike |

## 4. The rules

- **The country** is the one the address search found, while the site is within 0.02 degrees of it (2 km at most). A country chosen by hand, or a
  place typed as numbers, asks a service.
- **`bimSzHome(cc, lon, std)`**: the country's zone, or `''` when it is not in the table, when this browser does not know the zone, or when
  the zone's standard hours are more than 1.9 from the longitude's (longitude / 15, round the date line). The address service calls
  Reunion and Guadeloupe France: they go to a service.
- **`bimSzAsks(lat, lon, cc)`**: Open-Meteo, its second address, then the Weather Service when the country is the United States, or is not
  known and the place is within its bounds. The Weather Service gets the place to 0.001 degrees with no last zero, else it redirects.
- **`bimSzFirst(L, ask, wait)`**: the next is asked when the newest fails, or after 2 seconds of silence. The first good answer wins, a late
  one from an earlier service included. The first service's dropped line is still tried once more.
- What is found is kept as V373 keeps it: standard hours, marked as the app's own, gone when the site moves.

## 5. Not in this phase

- Outside the United States, in a country of several times, both services are Open-Meteo's. If the whole company is down, the hours are typed.
- The climate, the weather and the air quality still come from Open-Meteo alone.
