"""PERF-01 / NFR-05: response time of the owner summary on the deployed service.

WHAT THIS SCRIPT DOES
    python3 deploy/perf_summary.py SERVICE_URL [--requests 50] [--out perf-01.json]
    Signs in as a survey owner (PERF_EMAIL / PERF_PASSWORD environment variables, never printed),
    finds the survey "PERF-01 load survey (500 responses)" (created once by the migrate job with
    SEED_PERF_DATA=true), sends 3 warm-up requests and then N sequential
    GET /api/owner/surveys/:id/summary requests, and reports p50 / p95 / max in milliseconds.
    Exit code 0 when p95 <= 1000 ms (AC-12-04), 1 otherwise. The session is always logged out.

    Python standard library only. Offline unit tests: deploy/tests/test_perf.py
"""
import argparse
import json
import math
import os
import sys
import time
import urllib.request

PERF_TITLE = 'PERF-01 load survey (500 responses)'
TARGET_P95_MS = 1000.0
CSRF = {'X-Requested-With': 'Donjaicheck'}


def percentile(values, pct):
    """Nearest-rank percentile (pct in 0..100) of a non-empty list."""
    if not values:
        raise ValueError('no values')
    ordered = sorted(values)
    rank = max(1, math.ceil(pct / 100 * len(ordered)))
    return ordered[rank - 1]


def summarize(times_ms):
    return {
        'requests': len(times_ms),
        'p50_ms': round(percentile(times_ms, 50), 1),
        'p95_ms': round(percentile(times_ms, 95), 1),
        'max_ms': round(max(times_ms), 1),
        'target_p95_ms': TARGET_P95_MS,
        'pass': percentile(times_ms, 95) <= TARGET_P95_MS,
    }


def call(base, path, cookie=None, data=None):
    headers = dict(CSRF) if data is not None else {}
    if data is not None:
        headers['Content-Type'] = 'application/json'
    if cookie:
        headers['Cookie'] = cookie
    req = urllib.request.Request(base + path, headers=headers, method='POST' if data is not None else 'GET',
                                 data=json.dumps(data).encode() if data is not None else None)
    with urllib.request.urlopen(req, timeout=30) as res:
        return res.status, res.read(), res.headers.get('Set-Cookie')


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('url')
    ap.add_argument('--requests', type=int, default=50)
    ap.add_argument('--out', default='perf-01.json')
    args = ap.parse_args(argv)
    base = args.url.rstrip('/')
    email, password = os.getenv('PERF_EMAIL'), os.getenv('PERF_PASSWORD')
    if not email or not password:
        print('Set PERF_EMAIL and PERF_PASSWORD (survey owner account).', file=sys.stderr)
        return 2
    _, _, set_cookie = call(base, '/api/auth/login', data={'email': email, 'password': password})
    cookie = set_cookie.split(';', 1)[0]
    try:
        _, body, _ = call(base, '/api/owner/surveys', cookie)
        match = [s for s in json.loads(body)['surveys'] if s['title'] == PERF_TITLE]
        if not match:
            print('PERF-01 survey not found: run the migrate job once with SEED_PERF_DATA=true.', file=sys.stderr)
            return 2
        sid = match[0]['id']
        path = f'/api/owner/surveys/{sid}/summary'
        for _ in range(3):
            call(base, path, cookie)
        times = []
        for _ in range(args.requests):
            start = time.perf_counter()
            status, body, _ = call(base, path, cookie)
            times.append((time.perf_counter() - start) * 1000)
            if status != 200:
                raise RuntimeError(f'HTTP {status}')
        count = json.loads(body)['responseCount']
        result = {'service': base, 'survey_id': sid, 'response_count': count,
                  'measured_at': time.strftime('%Y-%m-%dT%H:%M:%S%z'), **summarize(times)}
    finally:
        try:
            call(base, '/api/auth/logout', cookie, data={})
        except Exception:
            pass
    with open(args.out, 'w') as f:
        json.dump(result, f, indent=2)
    print(json.dumps(result, indent=2))
    print('PASS' if result['pass'] else 'FAIL', f"PERF-01 p95 {result['p95_ms']} ms (target <= {TARGET_P95_MS:.0f} ms)")
    return 0 if result['pass'] else 1


if __name__ == '__main__':
    sys.exit(main())
