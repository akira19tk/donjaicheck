"""Final Delivery (Part A / D): backend evidence on the deployed service.

    OWNER_PASSWORD=... CUSTOMER_PASSWORD=... python3 deploy/acceptance_evidence.py SERVICE_URL [--out evidence.json]

Signs in with the seeded synthetic accounts (manager@, manager2@, customer1@, customer2@donjai.test; passwords
from the environment, never printed), creates two new surveys titled "EVIDENCE <time>" and checks persisted
retrieval, business-rule rejections, role / ownership / unauthenticated protection on old and new endpoints,
and F-11 / F-12 behaviour. Prints one line per check with the HTTP status and error code. Exit 1 if any check fails.
Python standard library only.
"""
import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request

CSRF = {'X-Requested-With': 'Donjaicheck'}


class Client:
    def __init__(self, base, cookie=None):
        self.base, self.cookie = base, cookie

    def call(self, method, path, body=None):
        headers = {}
        if method != 'GET':
            headers.update(CSRF)
        if body is not None:
            headers['Content-Type'] = 'application/json'
        if self.cookie:
            headers['Cookie'] = self.cookie
        req = urllib.request.Request(self.base + path, method=method, headers=headers,
                                     data=json.dumps(body).encode() if body is not None else None)
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                status, raw, sc = r.status, r.read(), r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:
            status, raw, sc = e.code, e.read(), None
        text = raw.decode('utf-8', 'replace')
        try:
            data = json.loads(text)
        except ValueError:
            data = None
        return status, data, text, sc


def login(base, email, password):
    status, _, _, sc = Client(base).call('POST', '/api/auth/login', {'email': email, 'password': password})
    if status != 200 or not sc:
        raise SystemExit(f'login failed for {email}: HTTP {status}')
    return Client(base, sc.split(';', 1)[0])


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('url')
    ap.add_argument('--out', default='acceptance-evidence.json')
    args = ap.parse_args(argv)
    base = args.url.rstrip('/')
    owner_pw, cust_pw = os.getenv('OWNER_PASSWORD'), os.getenv('CUSTOMER_PASSWORD')
    if not owner_pw or not cust_pw:
        print('Set OWNER_PASSWORD and CUSTOMER_PASSWORD.', file=sys.stderr)
        return 2

    results = []

    def check(cid, ref, who, method, path, expect_status, expect_code=None, predicate=None, note=''):
        status, data, text, _ = who.call(method, path, *([] if method == 'GET' else [CHECK_BODY.pop(cid, None)]))
        code = data.get('code') if isinstance(data, dict) else None
        ok = status == expect_status and (expect_code is None or code == expect_code)
        if ok and predicate is not None:
            ok = bool(predicate(data, text))
        results.append({'id': cid, 'ref': ref, 'request': f'{method} {path}', 'expected': f'{expect_status}{" " + expect_code if expect_code else ""}',
                        'actual': f'{status}{" " + code if code else ""}', 'note': note, 'result': 'PASS' if ok else 'FAIL'})
        print(f"{'PASS' if ok else 'FAIL'}  {cid:<6} {ref:<22} {method:<4} {path:<52} -> {status}{' ' + code if code else ''}  {note}")
        return status, data, text

    global CHECK_BODY
    CHECK_BODY = {}
    stamp = time.strftime('%Y-%m-%d %H:%M:%S %z')
    print(f'Service {base} · run at {stamp}')
    anon = Client(base)
    s, d, _, _ = anon.call('GET', '/api/health')
    print(f'/api/health -> {s} {d}')

    owner_a = login(base, 'manager@donjai.test', owner_pw)
    owner_b = login(base, 'manager2@donjai.test', owner_pw)
    c1 = login(base, 'customer1@donjai.test', cust_pw)
    c2 = login(base, 'customer2@donjai.test', cust_pw)
    title = f'EVIDENCE {time.strftime("%m%d-%H%M%S")}'

    # Setup: owner A creates and publishes an identified survey (F-03, F-04)
    s, d, _, _ = owner_a.call('POST', '/api/owner/surveys', {'title': title, 'questions': [
        {'text': 'Food taste', 'type': 'RATING'}, {'text': 'Comment', 'type': 'TEXT', 'required': False}]})
    sid = d['survey']['id']
    q1, q2 = [q['id'] for q in d['survey']['questions']]
    owner_a.call('POST', f'/api/owner/surveys/{sid}/publish', {})
    print(f'Setup: survey {sid} "{title}" created and published by manager@')

    check('A-01', 'F-02 401 unauthenticated', anon, 'GET', f'/api/owner/surveys/{sid}/summary', 401, 'UNAUTHENTICATED')
    CHECK_BODY['A-02'] = {'answers': [{'questionId': q1, 'rating': 4}, {'questionId': q2, 'text': 'Evidence answer'}]}
    st, dd, _ = check('A-02', 'F-05 submit (FR-10)', c1, 'POST', f'/api/surveys/{sid}/responses', 201)
    rid = dd['response']['id'] if st == 201 else 0
    CHECK_BODY['A-03'] = {'answers': [{'questionId': q1, 'rating': 1}]}
    check('A-03', 'BR-01 second answer', c1, 'POST', f'/api/surveys/{sid}/responses', 409, 'ALREADY_RESPONDED')
    CHECK_BODY['A-04'] = {'answers': [{'questionId': q1, 'rating': 7}]}
    check('A-04', 'BR-03 rating 7', c2, 'POST', f'/api/surveys/{sid}/responses', 400, 'VALIDATION_FAILED', note='nothing stored')
    check('A-05', 'FR-11 persisted own answer', c1, 'GET', f'/api/responses/{rid}', 200,
          predicate=lambda x, t: x['response']['answers'][0]['rating'] == 4, note='rating 4 read back from the database')
    check('A-06', 'FR-12 summary', owner_a, 'GET', f'/api/owner/surveys/{sid}/summary', 200,
          predicate=lambda x, t: x['responseCount'] == 1 and x['questions'][0]['average'] == 4, note='1 response, average 4 (A-04 not stored)')
    check('A-07', 'BR-06 other owner', owner_b, 'GET', f'/api/owner/surveys/{sid}/summary', 404, 'NOT_FOUND', predicate=lambda x, t: 'Evidence answer' not in t)
    check('A-08', 'BR-06 other owner CSV', owner_b, 'GET', f'/api/owner/surveys/{sid}/export.csv', 404, 'NOT_FOUND', predicate=lambda x, t: 'Evidence answer' not in t)
    check('A-09', 'BR-06 other owner dup', owner_b, 'POST', f'/api/owner/surveys/{sid}/duplicate', 404, 'NOT_FOUND')
    check('A-10', 'F-02 403 role', c2, 'GET', f'/api/owner/surveys/{sid}/summary?from=2026-12-01&to=2026-12-31', 403, 'FORBIDDEN', predicate=lambda x, t: 'responseCount' not in t)
    check('A-11', 'BR-07 other customer', c2, 'GET', f'/api/responses/{rid}', 404, 'NOT_FOUND', predicate=lambda x, t: 'Evidence answer' not in t)
    CHECK_BODY['A-12'] = {'answers': [{'questionId': q1, 'rating': 2}]}
    check('A-12', 'BR-15 other customer edit', c2, 'PUT', f'/api/responses/{rid}', 404, 'NOT_FOUND')
    check('A-13', 'F-12 invalid range', owner_a, 'GET', f'/api/owner/surveys/{sid}/summary?from=2026-12-10&to=2026-12-01', 400, 'VALIDATION_FAILED')
    check('A-14', 'F-12 range today', owner_a, 'GET', f'/api/owner/surveys/{sid}/summary?from={time.strftime("%Y-%m-%d", time.gmtime(time.time() + 7 * 3600))}', 200,
          predicate=lambda x, t: x['responseCount'] == 1 and x['range']['from'] is not None, note='range echoed, 1 response')
    owner_a.call('POST', f'/api/owner/surveys/{sid}/close', {})
    CHECK_BODY['A-15'] = {'answers': [{'questionId': q1, 'rating': 5}]}
    check('A-15', 'BR-02 closed survey', c2, 'POST', f'/api/surveys/{sid}/responses', 409, 'SURVEY_NOT_OPEN', note='after owner closed it')
    CHECK_BODY['A-16'] = {'title': 'changed', 'questions': [{'text': 'x', 'type': 'RATING'}]}
    check('A-16', 'BR-05 edit after publish', owner_a, 'PUT', f'/api/owner/surveys/{sid}', 409, 'SURVEY_NOT_EDITABLE')

    # F-11 anonymous survey
    s, d, _, _ = owner_a.call('POST', '/api/owner/surveys', {'title': title + ' anonymous', 'anonymous': True,
                                                             'questions': [{'text': 'Service', 'type': 'RATING'}]})
    aid, aq = d['survey']['id'], d['survey']['questions'][0]['id']
    owner_a.call('POST', f'/api/owner/surveys/{aid}/publish', {})
    CHECK_BODY['A-17'] = {'answers': [{'questionId': aq, 'rating': 5}]}
    check('A-17', 'F-11 anonymous submit', c1, 'POST', f'/api/surveys/{aid}/responses', 201, predicate=lambda x, t: 'id' not in x['response'], note='no response id returned')
    CHECK_BODY['A-18'] = {'answers': [{'questionId': aq, 'rating': 3}]}
    check('A-18', 'BR-01 anonymous twice', c1, 'POST', f'/api/surveys/{aid}/responses', 409, 'ALREADY_RESPONDED', note='via Participation')
    check('A-19', 'BR-10 hidden below 3', owner_a, 'GET', f'/api/owner/surveys/{aid}/summary', 200,
          predicate=lambda x, t: x['hidden'] is True and 'questions' not in x and 'customer1' not in t, note='hidden: true, no identity')
    check('A-20', 'BR-10 CSV below 3', owner_a, 'GET', f'/api/owner/surveys/{aid}/export.csv', 409, 'NOT_ENOUGH_RESPONSES')
    owner_a.call('POST', f'/api/owner/surveys/{aid}/close', {})

    passed = sum(r['result'] == 'PASS' for r in results)
    print(f'{passed}/{len(results)} checks passed · surveys {sid} and {aid} closed after the run')
    with open(args.out, 'w') as f:
        json.dump({'service': base, 'run_at': stamp, 'surveys': [sid, aid], 'results': results}, f, indent=2)
    return 0 if passed == len(results) else 1


CHECK_BODY = {}

if __name__ == '__main__':
    sys.exit(main())
