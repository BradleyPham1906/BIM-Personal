#!/usr/bin/env python3
"""zone_table.py -- V395: the countries that keep one time all over, as src/js/engine/site/zone-table.js.

  python3 tools/zone_table.py          read IANA's zone.tab and zone1970.tab, write the table
  python3 tools/zone_table.py DIR      the same from DIR/zone.tab and DIR/zone1970.tab

Both files are in the public domain (https://data.iana.org/time-zones/tzdb/). A country is in the table when every zone the two
files give it reads the same clock through this year and the next two, by this computer's own time zone database; its zone is the first
that zone.tab names. The United States, Canada, Brazil, Spain and the like are not in it: their sites ask a service."""
import datetime, pathlib, sys, urllib.request
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/js/engine/site/zone-table.js'
URL = 'https://data.iana.org/time-zones/tzdb/'


def text(name):
    if len(sys.argv) > 1:
        return (pathlib.Path(sys.argv[1]) / name).read_text(encoding='utf-8')
    with urllib.request.urlopen(URL + name, timeout=30) as f:
        return f.read().decode('utf-8')


def clock(zone, year):
    z, t = ZoneInfo(zone), datetime.datetime(year, 1, 1, 12)
    return tuple((t + datetime.timedelta(days=d)).replace(tzinfo=z).utcoffset() for d in range(0, 1096, 3))


def main():
    year, zones = datetime.date.today().year, {}
    for name in ('zone.tab', 'zone1970.tab'):
        for line in text(name).splitlines():
            if line and line[0] != '#':
                cc, _, z = line.split('\t')[:3]
                for c in cc.split(','):
                    zones.setdefault(c.lower(), []).append(z)
    seen, one = {}, {}
    for c, zs in sorted(zones.items()):
        for z in zs:
            seen.setdefault(z, clock(z, year))
        if len({seen[z] for z in zs}) == 1:
            one[c] = zs[0]
    assert len(zones) > 240 and one['fr'] == 'Europe/Paris' and 'us' not in one, 'the files do not read as they did'
    # by continent: AF Kabul for af and Asia/Kabul, so a name's first part is written once
    parts = {}
    for c, z in one.items():
        a, b = z.split('/', 1)
        parts.setdefault(a, []).append(c + b)
    rows = ["  '%s/%s'" % (a, ' '.join(v)) for a, v in sorted(parts.items())]
    OUT.write_text('''/* zone-table.js -- V395 (docs/work-orders/v395/SPEC.md): the %d countries that keep one time all over, written by tools/zone_table.py from
   the IANA time zone database's zone.tab and zone1970.tab (public domain), %s. Never edited by hand. A row is a continent, then each
   country's two letters (ISO 3166) with its zone's place: Asia/vnHo_Chi_Minh is vn, Asia/Ho_Chi_Minh. */
var BIM_SZ_ONE=[
%s
];
''' % (len(one), datetime.date.today().isoformat(), ',\n'.join(rows)), encoding='utf-8')
    print(len(one), 'countries;', OUT.stat().st_size, 'bytes')


main()
