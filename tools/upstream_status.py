"""Summarize one daily update run for Actions and the existing tracking issue."""
import datetime as dt
import json
import pathlib
import sys

import upstream_check

STALE_DAYS = 2


def summarize(rows, prs, attempts, now, run_url):
    """Age comes from PR creation, never the bot's daily edit or force push."""
    lines = [upstream_check.markdown(rows).rstrip(), '', '## Last run', '',
             '[%s UTC](%s)' % (now.strftime('%Y-%m-%d %H:%M'), run_url), '']
    problems = [r['what'] for r in rows if r['state'].startswith('unreachable')]
    if problems:
        lines += ['Could not check ' + ', '.join(problems) + '. Retrying on the next run.', '']
    pending = any(r['state'] == 'behind' for r in rows)
    open_prs = {p['headRefName'][9:]: p for p in prs if p['headRefName'].startswith('upstream/')
                and not p.get('isCrossRepository')}
    for uid in sorted(set(attempts) | set(open_prs)):
        pr = open_prs.get(uid)
        result = attempts.get(uid, 'no result this run')
        if result == 'merged' and not pr:
            lines.append('- %s merged' % uid)
            continue
        problems.append(uid)
        label = uid
        if pr:
            age = (now - dt.datetime.fromisoformat(pr['createdAt'].replace('Z', '+00:00'))).days
            label += ' #%d (%d days open)' % (pr['number'], age)
            if age >= STALE_DAYS:
                label = '**Needs attention** ' + label
        lines.append('- %s - %s' % (label, result))
    if pending and not problems:
        lines += ['', 'A newer release is still waiting. Check the run log for skipped updates.']
    return '\n'.join(lines) + '\n', bool(problems or pending)


def main():
    path, pulls, report, url = sys.argv[1:]
    attempts = {}
    for line in pathlib.Path(path).read_text(encoding='utf-8').splitlines():
        uid, result = line.split('\t', 1)
        attempts[uid] = result
    text, attention = summarize(upstream_check.check(), json.loads(pathlib.Path(pulls).read_text()),
                                attempts, dt.datetime.now(dt.timezone.utc), url)
    pathlib.Path(report).write_text(text, encoding='utf-8')
    print('attention' if attention else 'current')


if __name__ == '__main__':
    main()
