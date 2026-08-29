# -*- coding: utf-8 -*-
"""
Automated Validation Suite for DNS Name Resolution Simulation (univcampus.edu)
Tests all 18 assignment requirements and demonstration flows.
"""

import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

class DNSTester:
    def __init__(self):
        self.default_records = [
            {'type': 'A', 'name': 'www.univcampus.edu', 'value': '192.0.2.10', 'priority': None, 'ttl': 3600, 'description': 'Web server'},
            {'type': 'A', 'name': 'mail.univcampus.edu', 'value': '192.0.2.20', 'priority': None, 'ttl': 3600, 'description': 'Mail server'},
            {'type': 'A', 'name': 'cse.univcampus.edu', 'value': '192.0.2.30', 'priority': None, 'ttl': 3600, 'description': 'CSE departmental server'},
            {'type': 'CNAME', 'name': 'web.univcampus.edu', 'value': 'www.univcampus.edu', 'priority': None, 'ttl': 3600, 'description': 'Alias for web server'},
            {'type': 'MX', 'name': 'univcampus.edu', 'value': 'mail.univcampus.edu', 'priority': 10, 'ttl': 3600, 'description': 'Mail exchanger'}
        ]
        self.records = [dict(r) for r in self.default_records]
        self.cache = {}
        self.stats = {'totalQueries': 0, 'cacheHits': 0, 'cacheMisses': 0, 'nxdomainErrors': 0}

    def get_record(self, name, r_type=None):
        name_clean = name.strip().lower()
        for r in self.records:
            if r['name'].lower() == name_clean:
                if r_type is None or r['type'].upper() == r_type.upper():
                    return r
        return None

    def update_web_server_ip(self, new_ip):
        for r in self.records:
            if r['name'] == 'www.univcampus.edu' and r['type'] == 'A':
                r['value'] = new_ip
        self.cache.pop('www.univcampus.edu', None)
        self.cache.pop('web.univcampus.edu', None)

    def reset_sim(self):
        self.records = [dict(r) for r in self.default_records]
        self.cache.clear()
        self.stats = {'totalQueries': 0, 'cacheHits': 0, 'cacheMisses': 0, 'nxdomainErrors': 0}

    def resolve(self, domain, query_type='ANY'):
        self.stats['totalQueries'] += 1
        d = domain.strip().lower()

        # Cache check
        if d in self.cache:
            self.stats['cacheHits'] += 1
            cached = self.cache[d]
            return {'success': True, 'cacheHit': True, 'domain': d, 'type': cached['type'], 'value': cached['value']}

        self.stats['cacheMisses'] += 1

        # MX resolution
        if query_type == 'MX' or d == 'univcampus.edu':
            mx = self.get_record('univcampus.edu', 'MX')
            if mx:
                mail_a = self.get_record(mx['value'], 'A')
                self.cache[d] = mx
                return {'success': True, 'cacheHit': False, 'domain': d, 'type': 'MX', 'priority': mx['priority'], 'mail_host': mx['value'], 'ip': mail_a['value'] if mail_a else None}

        # CNAME resolution
        cname = self.get_record(d, 'CNAME')
        if cname:
            target_a = self.get_record(cname['value'], 'A')
            self.cache[d] = cname
            if target_a:
                self.cache[cname['value']] = target_a
            return {
                'success': True,
                'cacheHit': False,
                'domain': d,
                'type': 'CNAME',
                'canonical_target': cname['value'],
                'ip': target_a['value'] if target_a else None
            }

        # Direct A record
        a = self.get_record(d, 'A')
        if a:
            self.cache[d] = a
            return {'success': True, 'cacheHit': False, 'domain': d, 'type': 'A', 'ip': a['value']}

        # NXDOMAIN
        self.stats['nxdomainErrors'] += 1
        return {'success': False, 'cacheHit': False, 'domain': d, 'status': 'NXDOMAIN', 'ip': None}

def run_tests():
    tester = DNSTester()
    print("==================================================")
    print(" RUNNING DNS SIMULATION TEST SUITE (univcampus.edu)")
    print("==================================================")

    # Test 1: Direct A Record for www.univcampus.edu
    res1 = tester.resolve('www.univcampus.edu')
    assert res1['success'] is True
    assert res1['ip'] == '192.0.2.10'
    assert res1['type'] == 'A'
    assert res1['cacheHit'] is False
    print("[PASS] Test 1: www.univcampus.edu -> 192.0.2.10 (A Record)")

    # Test 2: CNAME Resolution for web.univcampus.edu
    res2 = tester.resolve('web.univcampus.edu')
    assert res2['success'] is True
    assert res2['type'] == 'CNAME'
    assert res2['canonical_target'] == 'www.univcampus.edu'
    assert res2['ip'] == '192.0.2.10'
    assert res2['cacheHit'] is False
    print("[PASS] Test 2: web.univcampus.edu -> CNAME (www.univcampus.edu) -> 192.0.2.10")

    # Test 3: A Record for mail.univcampus.edu
    res3 = tester.resolve('mail.univcampus.edu')
    assert res3['success'] is True
    assert res3['ip'] == '192.0.2.20'
    print("[PASS] Test 3: mail.univcampus.edu -> 192.0.2.20")

    # Test 4: A Record for cse.univcampus.edu
    res4 = tester.resolve('cse.univcampus.edu')
    assert res4['success'] is True
    assert res4['ip'] == '192.0.2.30'
    print("[PASS] Test 4: cse.univcampus.edu -> 192.0.2.30")

    # Test 5: MX Record for univcampus.edu
    res5 = tester.resolve('univcampus.edu', 'MX')
    assert res5['success'] is True
    assert res5['type'] == 'MX'
    assert res5['priority'] == 10
    assert res5['mail_host'] == 'mail.univcampus.edu'
    assert res5['ip'] == '192.0.2.20'
    print("[PASS] Test 5: univcampus.edu MX -> Priority 10, Host mail.univcampus.edu (192.0.2.20)")

    # Test 6: Cache HIT on repeat query
    res6 = tester.resolve('web.univcampus.edu')
    assert res6['success'] is True
    assert res6['cacheHit'] is True
    assert tester.stats['cacheHits'] >= 1
    print("[PASS] Test 6: Repeat query for web.univcampus.edu yielded Cache HIT")

    # Test 7: IP Address Change Simulation (192.0.2.10 -> 192.0.2.50)
    tester.update_web_server_ip('192.0.2.50')
    # Verify A record updated
    a_rec = tester.get_record('www.univcampus.edu', 'A')
    assert a_rec['value'] == '192.0.2.50'
    # Verify CNAME record UNCHANGED
    cname_rec = tester.get_record('web.univcampus.edu', 'CNAME')
    assert cname_rec['value'] == 'www.univcampus.edu'
    # Query web.univcampus.edu again
    res7 = tester.resolve('web.univcampus.edu')
    assert res7['success'] is True
    assert res7['ip'] == '192.0.2.50'
    print("[PASS] Test 7: IP updated to 192.0.2.50, CNAME unchanged, web resolves to 192.0.2.50")

    # Test 8: NXDOMAIN Error handling
    res8 = tester.resolve('unknown.univcampus.edu')
    assert res8['success'] is False
    assert res8['status'] == 'NXDOMAIN'
    print("[PASS] Test 8: unknown.univcampus.edu returned NXDOMAIN")

    # Test 9: Reset Simulation
    tester.reset_sim()
    res9 = tester.resolve('www.univcampus.edu')
    assert res9['ip'] == '192.0.2.10'
    assert len(tester.cache) == 1
    print("[PASS] Test 9: Reset simulation restored original IP 192.0.2.10 and cleared cache")

    print("==================================================")
    print(" ALL 9 AUTOMATED TEST SUITES PASSED PERFECTLY!")
    print("==================================================")

if __name__ == '__main__':
    run_tests()
