#!/usr/bin/env python3
"""V395: do the free time zone services agree, how fast do they answer, and may a page read them?
40 public places (city halls, border towns, half-hour zones). Run: python3 zone_services.py . About a minute."""
import json, sys, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
P = [  # name, lat, lon, the zone by the IANA database
 ('Philadelphia',39.9526,-75.1652,'America/New_York'),('Austin',30.2672,-97.7431,'America/Chicago'),('Denver',39.7392,-104.9903,'America/Denver'),
 ('Phoenix',33.4484,-112.074,'America/Phoenix'),('Los Angeles',34.0522,-118.2437,'America/Los_Angeles'),('Anchorage',61.2181,-149.9003,'America/Anchorage'),
 ('Honolulu',21.3069,-157.8583,'Pacific/Honolulu'),('San Juan',18.4655,-66.1057,'America/Puerto_Rico'),('Indianapolis',39.7684,-86.1581,'America/Indiana/Indianapolis'),
 ('Gary IN',41.5934,-87.3464,'America/Chicago'),('Louisville',38.2527,-85.7585,'America/Kentucky/Louisville'),('Pensacola',30.4213,-87.2169,'America/Chicago'),
 ('Tallahassee',30.4383,-84.2807,'America/New_York'),('El Paso',31.7619,-106.485,'America/Denver'),('Phenix City AL',32.4710,-85.0008,'America/Chicago'),
 ('Columbus GA',32.4610,-84.9877,'America/New_York'),('Window Rock AZ',35.6806,-109.0526,'America/Denver'),('Chattanooga',35.0456,-85.3097,'America/New_York'),
 ('Boise',43.6150,-116.2023,'America/Boise'),('Detroit',42.3314,-83.0458,'America/Detroit'),
 ('Toronto',43.6532,-79.3832,'America/Toronto'),('London',51.5074,-0.1278,'Europe/London'),('Paris',48.8566,2.3522,'Europe/Paris'),('Madrid',40.4168,-3.7038,'Europe/Madrid'),
 ('Hanoi',21.0278,105.8342,'Asia/Bangkok'),('Ho Chi Minh City',10.8231,106.6297,'Asia/Ho_Chi_Minh'),('Tokyo',35.6762,139.6503,'Asia/Tokyo'),('Delhi',28.6139,77.2090,'Asia/Kolkata'),
 ('Kathmandu',27.7172,85.3240,'Asia/Kathmandu'),('Adelaide',-34.9285,138.6007,'Australia/Adelaide'),('Sydney',-33.8688,151.2093,'Australia/Sydney'),('Auckland',-36.8509,174.7645,'Pacific/Auckland'),
 ('Sao Paulo',-23.5505,-46.6333,'America/Sao_Paulo'),('Lagos',6.5244,3.3792,'Africa/Lagos'),('Cairo',30.0444,31.2357,'Africa/Cairo'),('Dubai',25.2048,55.2708,'Asia/Dubai'),
 ('Singapore',1.3521,103.8198,'Asia/Singapore'),('Lisbon',38.7223,-9.1393,'Europe/Lisbon'),('Badajoz',38.8794,-6.9707,'Europe/Madrid'),('Elvas',38.8810,-7.1630,'Europe/Lisbon')]
S = {
 'open-meteo': (lambda a,o:f'https://api.open-meteo.com/v1/forecast?latitude={a:.3f}&longitude={o:.3f}&timezone=auto', lambda j:(j['timezone'],j['utc_offset_seconds'])),
 'open-meteo air': (lambda a,o:f'https://air-quality-api.open-meteo.com/v1/air-quality?latitude={a:.3f}&longitude={o:.3f}&timezone=auto', lambda j:(j['timezone'],j['utc_offset_seconds'])),
 'weather.gov': (lambda a,o:f'https://api.weather.gov/points/{a:.3f},{o:.3f}', lambda j:(j['properties']['timeZone'],None)),
 'timeapi.io': (lambda a,o:f'https://timeapi.io/api/TimeZone/coordinate?latitude={a:.3f}&longitude={o:.3f}', lambda j:(j['timeZone'],j['currentUtcOffset']['seconds'])),
}
def off(z):
    from zoneinfo import ZoneInfo; import datetime as d
    return [int(d.datetime(2026,m,15,12,tzinfo=ZoneInfo(z)).utcoffset().total_seconds()) for m in (1,7)]
def ask(name):
    url, read = S[name]; R = []
    for n,a,o,z in P:
        if name=='weather.gov' and P.index((n,a,o,z))>=20: continue
        t = time.time(); r = None
        try:
            q = urllib.request.Request(url(a,o), headers={'User-Agent':'Mozilla/5.0','Origin':'https://example.org'})
            with urllib.request.urlopen(q, timeout=8) as f:
                cors = f.headers.get('Access-Control-Allow-Origin'); r = read(json.load(f))
        except urllib.error.HTTPError as e: r = 'HTTP %d' % e.code
        except Exception as e: r = type(e).__name__
        R.append((n, z, r, time.time()-t))
        if isinstance(r, str) and len(R)>=4 and all(isinstance(x[2],str) for x in R): break
    return name, R
with ThreadPoolExecutor(4) as ex:
    for name, R in ex.map(ask, S):
        T = sorted(x[3] for x in R); ok = [x for x in R if not isinstance(x[2],str)]
        bad = [(x[0], x[1], x[2]) for x in ok if off(x[2][0]) != off(x[1])]
        named = [(x[0], x[1], x[2][0]) for x in ok if x[2][0] != x[1] and off(x[2][0]) == off(x[1])]
        print(f'{name}: {len(ok)} of {len(R)} answered; median {T[len(T)//2]:.2f} s, worst {T[-1]:.2f} s')
        print('  other hours:', bad or 'none'); print('  same hours, another name:', named or 'none')
        print('  failures:', [(x[0], x[2]) for x in R if isinstance(x[2],str)] or 'none')
