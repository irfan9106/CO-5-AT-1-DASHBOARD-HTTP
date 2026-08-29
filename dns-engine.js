/**
 * DNS Name Resolution Engine for univcampus.edu
 * Simulates authoritative zone records, recursive resolution, CNAME aliasing,
 * MX records, resolver caching, and step-by-step packet tracing.
 */

class DNSEngine {
    constructor() {
        this.defaultRecords = [
            {
                type: 'A',
                name: 'www.univcampus.edu',
                value: '192.0.2.10',
                priority: null,
                ttl: 3600,
                description: 'Web server'
            },
            {
                type: 'A',
                name: 'mail.univcampus.edu',
                value: '192.0.2.20',
                priority: null,
                ttl: 3600,
                description: 'Mail server'
            },
            {
                type: 'A',
                name: 'cse.univcampus.edu',
                value: '192.0.2.30',
                priority: null,
                ttl: 3600,
                description: 'CSE departmental server'
            },
            {
                type: 'CNAME',
                name: 'web.univcampus.edu',
                value: 'www.univcampus.edu',
                priority: null,
                ttl: 3600,
                description: 'Alias for web server'
            },
            {
                type: 'MX',
                name: 'univcampus.edu',
                value: 'mail.univcampus.edu',
                priority: 10,
                ttl: 3600,
                description: 'Mail exchanger'
            }
        ];

        this.zoneName = 'univcampus.edu';
        this.zoneServer = 'ns1.univcampus.edu (192.0.2.2)';
        this.localResolver = 'Local DNS Resolver (192.0.2.1)';
        this.clientIp = 'Client Workstation (192.0.2.100)';

        this.records = JSON.parse(JSON.stringify(this.defaultRecords));
        this.cache = new Map();
        this.stats = {
            totalQueries: 0,
            cacheHits: 0,
            cacheMisses: 0,
            nxdomainErrors: 0
        };
    }

    getZoneRecords() {
        return JSON.parse(JSON.stringify(this.records));
    }

    getMinimumRequiredRecords() {
        const webA = this.getRecord('www.univcampus.edu', 'A');
        return [
            { name: 'www.univcampus.edu', type: 'A', value: webA ? webA.value : '192.0.2.10', priority: '-', ttl: 3600, description: 'Web server' },
            { name: 'mail.univcampus.edu', type: 'A', value: '192.0.2.20', priority: '-', ttl: 3600, description: 'Mail server' },
            { name: 'cse.univcampus.edu', type: 'A', value: '192.0.2.30', priority: '-', ttl: 3600, description: 'CSE departmental server' },
            { name: 'web.univcampus.edu', type: 'CNAME', value: 'www.univcampus.edu', priority: '-', ttl: 3600, description: 'Alias for web server' },
            { name: 'univcampus.edu', type: 'MX', value: 'mail.univcampus.edu', priority: 10, ttl: 3600, description: 'Mail exchanger' }
        ];
    }

    getRecord(name, type = null) {
        const normalizedName = (name || '').trim().toLowerCase();
        if (type) {
            return this.records.find(r => r.name.toLowerCase() === normalizedName && r.type.toUpperCase() === type.toUpperCase());
        }
        return this.records.find(r => r.name.toLowerCase() === normalizedName);
    }

    updateWebServerIp(newIp) {
        const cleanIp = (newIp || '').trim();
        const target = this.records.find(r => r.name === 'www.univcampus.edu' && r.type === 'A');
        const oldIp = target ? target.value : '192.0.2.10';
        if (target) {
            target.value = cleanIp;
        }

        // Invalidate cache for www and web
        this.cache.delete('www.univcampus.edu');
        this.cache.delete('web.univcampus.edu');

        return {
            domain: 'www.univcampus.edu',
            oldIp: oldIp,
            newIp: cleanIp,
            cnameUnchanged: 'web.univcampus.edu -> www.univcampus.edu',
            explanation: 'Only the A record for www.univcampus.edu needs to be updated. The CNAME remains unchanged because it points to the hostname www.univcampus.edu, not directly to an IP address.'
        };
    }

    resetSimulation() {
        this.records = JSON.parse(JSON.stringify(this.defaultRecords));
        this.cache.clear();
        this.stats = {
            totalQueries: 0,
            cacheHits: 0,
            cacheMisses: 0,
            nxdomainErrors: 0
        };
        return {
            status: 'success',
            message: 'Simulation reset: Web Server IP restored to 192.0.2.10 and DNS Cache cleared.'
        };
    }

    getCacheEntries() {
        const entries = [];
        for (const [key, item] of this.cache.entries()) {
            entries.push({
                domain: key,
                recordType: item.record.type,
                targetValue: item.record.value,
                priority: item.record.priority !== null ? item.record.priority : '-',
                ttl: item.record.ttl,
                hits: item.hits,
                cachedAt: item.cachedAt
            });
        }
        return entries;
    }

    clearCache() {
        this.cache.clear();
        return {
            status: 'cleared',
            message: 'Local DNS Resolver cache has been cleared.'
        };
    }

    resolve(queryDomain, queryType = 'ANY') {
        this.stats.totalQueries++;
        const rawDomain = (queryDomain || '').trim();
        const domain = rawDomain.toLowerCase();
        const steps = [];
        const timestamp = new Date().toLocaleTimeString();

        // Step 1: Client Request
        steps.push({
            stepNumber: 1,
            phase: 'CLIENT_REQUEST',
            title: 'Step 1 — Client Request',
            sender: 'Client Workstation',
            receiver: 'Local DNS Resolver',
            message: 'Client → Local DNS Resolver\nQuery: ' + domain,
            detail: 'Client initiates DNS resolution for ' + domain + '. Query packet sent to campus Local DNS Resolver (192.0.2.1).',
            status: 'IN_PROGRESS',
            highlightNodes: ['node-client', 'node-resolver'],
            activePath: 'path-client-resolver'
        });

        // Step 2: Resolver Checks Cache
        const cachedItem = this.cache.get(domain);
        if (cachedItem) {
            this.stats.cacheHits++;
            cachedItem.hits++;

            steps.push({
                stepNumber: 2,
                phase: 'CACHE_CHECK',
                title: 'Step 2 — Resolver Checks Cache',
                sender: 'Local DNS Resolver',
                receiver: 'Local DNS Cache',
                message: 'Local Resolver → Checking DNS Cache\nCache HIT',
                detail: 'Local DNS Resolver finds cached record for ' + domain + ' (TTL: ' + cachedItem.record.ttl + 's). Recursive authoritative query is bypassed.',
                status: 'CACHE_HIT',
                highlightNodes: ['node-resolver', 'node-cache'],
                activePath: 'path-resolver-cache'
            });

            let finalResultDesc = '';
            let resolvedIp = null;
            if (cachedItem.record.type === 'CNAME') {
                const targetA = this.cache.get(cachedItem.record.value) || this.getRecord(cachedItem.record.value, 'A');
                resolvedIp = targetA ? targetA.value : '192.0.2.10';
                finalResultDesc = domain + ' → ' + cachedItem.record.value + ' → ' + resolvedIp;
            } else if (cachedItem.record.type === 'MX') {
                finalResultDesc = 'Priority ' + cachedItem.record.priority + ' → ' + cachedItem.record.value;
            } else {
                resolvedIp = cachedItem.record.value;
                finalResultDesc = domain + ' → ' + resolvedIp;
            }

            steps.push({
                stepNumber: 3,
                phase: 'RETURN_RESULT',
                title: 'Step 3 — Return Cached Result',
                sender: 'Local Resolver → Client',
                receiver: 'Client Workstation',
                message: 'Final result (from cache):\n' + finalResultDesc,
                detail: 'Resolver returns cached record directly to client with ultra-low latency (<1ms).',
                status: 'SUCCESS',
                highlightNodes: ['node-resolver', 'node-client'],
                activePath: 'path-resolver-client'
            });

            return {
                query: domain,
                queryType: queryType,
                success: true,
                cacheHit: true,
                steps: steps,
                finalResult: finalResultDesc,
                recordType: cachedItem.record.type,
                ip: resolvedIp,
                rawRecord: cachedItem.record
            };
        }

        // Cache Miss
        this.stats.cacheMisses++;
        steps.push({
            stepNumber: 2,
            phase: 'CACHE_CHECK',
            title: 'Step 2 — Resolver Checks Cache',
            sender: 'Local DNS Resolver',
            receiver: 'Local DNS Cache',
            message: 'Local Resolver → Checking DNS Cache\nCache MISS',
            detail: 'Record for ' + domain + ' is not present in local cache. Local resolver must contact authoritative DNS server for zone univcampus.edu.',
            status: 'CACHE_MISS',
            highlightNodes: ['node-resolver', 'node-cache'],
            activePath: 'path-resolver-cache'
        });

        // Step 3: Resolver Queries DNS
        steps.push({
            stepNumber: 3,
            phase: 'AUTHORITATIVE_QUERY',
            title: 'Step 3 — Resolver Queries DNS',
            sender: 'Local Resolver',
            receiver: 'DNS Server (ns1.univcampus.edu)',
            message: 'Local Resolver → DNS Server\nQuery: ' + domain,
            detail: 'Local Resolver sends standard query for ' + domain + ' to Authoritative DNS server for zone univcampus.edu (192.0.2.2).',
            status: 'QUERYING',
            highlightNodes: ['node-resolver', 'node-server'],
            activePath: 'path-resolver-server'
        });

        // Route: MX query
        if ((queryType === 'MX' || domain === 'univcampus.edu') && this.getRecord('univcampus.edu', 'MX')) {
            const mxRecord = this.getRecord('univcampus.edu', 'MX');
            const targetMailA = this.getRecord(mxRecord.value, 'A');
            const mailIp = targetMailA ? targetMailA.value : '192.0.2.20';

            steps.push({
                stepNumber: 4,
                phase: 'MX_RECORD_FOUND',
                title: 'Step 4 — DNS Server Finds MX Record',
                sender: 'DNS Server (ns1.univcampus.edu)',
                receiver: 'Local DNS Resolver',
                message: 'univcampus.edu\nMX: ' + mxRecord.value + '\nPriority: ' + mxRecord.priority,
                detail: 'DNS Server finds MX record for univcampus.edu with Mail Exchanger hostname ' + mxRecord.value + ' and Priority ' + mxRecord.priority + '.',
                status: 'FOUND',
                highlightNodes: ['node-server', 'node-record-mx'],
                activePath: 'path-server-mx'
            });

            steps.push({
                stepNumber: 5,
                phase: 'RESOLVE_MAIL_HOST',
                title: 'Step 5 — Resolve the Mail Server Target',
                sender: 'DNS Server (ns1.univcampus.edu)',
                receiver: 'Local DNS Resolver',
                message: 'The resolver resolves target:\n' + mxRecord.value + '\nFind: A = ' + mailIp,
                detail: 'Authoritative server supplies glue A record for ' + mxRecord.value + ' mapping to IPv4 ' + mailIp + ' so the mail transfer agent can connect on port 25 (SMTP).',
                status: 'FOUND',
                highlightNodes: ['node-server', 'node-record-mail'],
                activePath: 'path-server-mail'
            });

            const finalDesc = 'Priority ' + mxRecord.priority + ' → ' + mxRecord.value;
            steps.push({
                stepNumber: 6,
                phase: 'RETURN_RESULT',
                title: 'Step 6 — Return Result',
                sender: 'DNS Server → Local Resolver → Client',
                receiver: 'Client Workstation',
                message: 'Final result:\n' + finalDesc,
                detail: 'Client receives MX record response. Cached locally for future mail routing requests.',
                status: 'SUCCESS',
                highlightNodes: ['node-server', 'node-resolver', 'node-client'],
                activePath: 'path-resolver-client'
            });

            this.cache.set(domain, { record: mxRecord, cachedAt: timestamp, hits: 0 });
            if (targetMailA) {
                this.cache.set(mxRecord.value, { record: targetMailA, cachedAt: timestamp, hits: 0 });
            }

            return {
                query: domain,
                queryType: 'MX',
                success: true,
                cacheHit: false,
                steps: steps,
                finalResult: finalDesc,
                recordType: 'MX',
                priority: mxRecord.priority,
                mailHost: mxRecord.value,
                ip: mailIp,
                rawRecord: mxRecord
            };
        }

        // Route: CNAME resolution (e.g. web.univcampus.edu)
        const cnameRecord = this.getRecord(domain, 'CNAME');
        if (cnameRecord) {
            const canonicalTarget = cnameRecord.value;
            const targetARecord = this.getRecord(canonicalTarget, 'A');
            const targetIp = targetARecord ? targetARecord.value : '192.0.2.10';

            // Step 4 — DNS Server Finds CNAME
            steps.push({
                stepNumber: 4,
                phase: 'CNAME_FOUND',
                title: 'Step 4 — DNS Server Finds CNAME',
                sender: 'DNS Server (ns1.univcampus.edu)',
                receiver: 'Local DNS Resolver',
                message: domain + '\nCNAME:\n' + canonicalTarget,
                detail: domain + ' is an alias for ' + canonicalTarget + '.',
                status: 'CNAME_REDIRECT',
                highlightNodes: ['node-server', 'node-record-web', 'node-record-www'],
                activePath: 'path-server-web'
            });

            // Step 5 — Resolve the Target
            steps.push({
                stepNumber: 5,
                phase: 'RESOLVE_TARGET_A',
                title: 'Step 5 — Resolve the Target',
                sender: 'Local DNS Resolver',
                receiver: 'DNS Server (ns1.univcampus.edu)',
                message: 'The resolver then looks up:\n' + canonicalTarget + '\nFind:\nA = ' + targetIp,
                detail: 'Resolver follows canonical alias and queries A record for ' + canonicalTarget + ', yielding IP ' + targetIp + '.',
                status: 'FOUND',
                highlightNodes: ['node-server', 'node-record-www'],
                activePath: 'path-server-www'
            });

            // Step 6 — Return Result
            const finalDesc = domain + ' → ' + canonicalTarget + ' → ' + targetIp;
            steps.push({
                stepNumber: 6,
                phase: 'RETURN_RESULT',
                title: 'Step 6 — Return Result',
                sender: 'DNS Server → Local Resolver → Client',
                receiver: 'Client Workstation',
                message: 'Final result:\n' + finalDesc,
                detail: 'DNS Server returns answer to Local Resolver, which forwards the resolved IP (' + targetIp + ') to the Client. Both records cached with TTL 3600s.',
                status: 'SUCCESS',
                highlightNodes: ['node-server', 'node-resolver', 'node-client'],
                activePath: 'path-resolver-client'
            });

            this.cache.set(domain, { record: cnameRecord, cachedAt: timestamp, hits: 0 });
            if (targetARecord) {
                this.cache.set(canonicalTarget, { record: targetARecord, cachedAt: timestamp, hits: 0 });
            }

            return {
                query: domain,
                queryType: 'CNAME',
                success: true,
                cacheHit: false,
                steps: steps,
                finalResult: finalDesc,
                recordType: 'CNAME',
                canonicalName: canonicalTarget,
                ip: targetIp,
                rawRecord: cnameRecord
            };
        }

        // Route: Direct A Record (www, mail, cse)
        const aRecord = this.getRecord(domain, 'A');
        if (aRecord) {
            const ipAddress = aRecord.value;

            // Step 4 — DNS Server Finds A Record
            steps.push({
                stepNumber: 4,
                phase: 'A_RECORD_FOUND',
                title: 'Step 4 — DNS Server Finds A Record',
                sender: 'DNS Server (ns1.univcampus.edu)',
                receiver: 'Local DNS Resolver',
                message: domain + '\nFind:\nA = ' + ipAddress,
                detail: 'Authoritative DNS server scans zone table and matches ' + domain + ' directly to IPv4 address ' + ipAddress + '.',
                status: 'FOUND',
                highlightNodes: ['node-server', 'node-record-' + domain.split('.')[0]],
                activePath: 'path-server-' + domain.split('.')[0]
            });

            // Step 5 — Resolver Stores in Cache
            steps.push({
                stepNumber: 5,
                phase: 'RESOLVER_CACHING',
                title: 'Step 5 — Resolver Stores in Cache',
                sender: 'Local DNS Resolver',
                receiver: 'Local DNS Cache',
                message: 'Caching record:\n' + domain + ' → ' + ipAddress + '\nTTL: ' + aRecord.ttl + 's',
                detail: 'Local resolver commits the record to memory cache for 3600 seconds to accelerate future queries from campus workstations.',
                status: 'CACHED',
                highlightNodes: ['node-resolver', 'node-cache'],
                activePath: 'path-resolver-cache'
            });

            // Step 6 — Return Result
            const finalDesc = ipAddress;
            steps.push({
                stepNumber: 6,
                phase: 'RETURN_RESULT',
                title: 'Step 6 — Return Result',
                sender: 'DNS Server → Local Resolver → Client',
                receiver: 'Client Workstation',
                message: 'Final result:\n' + domain + ' → ' + finalDesc,
                detail: 'DNS Server transmits answer through Local Resolver to Client. Client web browser/app can now initiate TCP connection.',
                status: 'SUCCESS',
                highlightNodes: ['node-server', 'node-resolver', 'node-client'],
                activePath: 'path-resolver-client'
            });

            this.cache.set(domain, { record: aRecord, cachedAt: timestamp, hits: 0 });

            return {
                query: domain,
                queryType: 'A',
                success: true,
                cacheHit: false,
                steps: steps,
                finalResult: finalDesc,
                recordType: 'A',
                ip: ipAddress,
                rawRecord: aRecord
            };
        }

        // Route: NXDOMAIN Error
        this.stats.nxdomainErrors++;
        steps.push({
            stepNumber: 4,
            phase: 'NXDOMAIN_SCAN',
            title: 'Step 4 — DNS Server Scans Zone Table',
            sender: 'DNS Server (ns1.univcampus.edu)',
            receiver: 'Local DNS Resolver',
            message: 'Searching for: ' + domain + '\nResult: NOT FOUND in zone univcampus.edu',
            detail: 'Authoritative DNS server scanned all resource records in the univcampus.edu zone database but found no entry for ' + domain + '.',
            status: 'NOT_FOUND',
            highlightNodes: ['node-server'],
            activePath: 'path-resolver-server'
        });

        steps.push({
            stepNumber: 5,
            phase: 'NXDOMAIN_RESPONSE',
            title: 'Step 5 — Generate NXDOMAIN Error Header',
            sender: 'DNS Server (ns1.univcampus.edu)',
            receiver: 'Local DNS Resolver',
            message: 'Status: NXDOMAIN (Non-Existent Domain)\nRCODE = 3',
            detail: 'Authoritative server formats DNS response header with RCODE 3 (Name Error / NXDOMAIN).',
            status: 'ERROR',
            highlightNodes: ['node-server', 'node-resolver'],
            activePath: 'path-resolver-server'
        });

        steps.push({
            stepNumber: 6,
            phase: 'NXDOMAIN_FAILURE',
            title: 'Step 6 — DNS Query Failed',
            sender: 'Local DNS Resolver → Client',
            receiver: 'Client Workstation',
            message: 'DNS Query Failed\nStatus: NXDOMAIN\nThe requested hostname does not exist in the configured DNS zone.',
            detail: 'Client receives NXDOMAIN failure. Host resolution aborted. Check domain spelling or DNS zone configuration.',
            status: 'ERROR',
            highlightNodes: ['node-resolver', 'node-client'],
            activePath: 'path-resolver-client'
        });

        return {
            query: domain,
            queryType: queryType,
            success: false,
            cacheHit: false,
            steps: steps,
            status: 'NXDOMAIN',
            errorMessage: 'DNS Query Failed\nStatus: NXDOMAIN\nThe requested hostname does not exist in the configured DNS zone.',
            finalResult: 'NXDOMAIN: Host Not Found',
            ip: null
        };
    }

    simulateNslookup(cmdString) {
        const cmd = (cmdString || '').trim();
        const serverHeader = 'Server:  LocalDNS\nAddress: 192.0.2.1\n\n';

        if (cmd.startsWith('nslookup')) {
            const parts = cmd.split(/\s+/);
            let target = '';
            let type = 'A';

            for (let i = 1; i < parts.length; i++) {
                if (parts[i].startsWith('-type=')) {
                    type = parts[i].split('=')[1].toUpperCase();
                } else if (parts[i].startsWith('-query=')) {
                    type = parts[i].split('=')[1].toUpperCase();
                } else if (!target) {
                    target = parts[i];
                }
            }

            if (!target) {
                return 'Usage: nslookup [-type=TYPE] <hostname>\nExample: nslookup web.univcampus.edu\nExample: nslookup -type=MX univcampus.edu';
            }

            const cleanTarget = target.toLowerCase();

            if (type === 'MX' || cleanTarget === 'univcampus.edu') {
                const mxRec = this.getRecord('univcampus.edu', 'MX');
                if (mxRec) {
                    const mailA = this.getRecord(mxRec.value, 'A');
                    const mailIp = mailA ? mailA.value : '192.0.2.20';
                    return serverHeader + 'univcampus.edu\tmail exchanger = ' + mxRec.priority + ' ' + mxRec.value + '.\n\nAuthoritative answers can be found from:\n' + mxRec.value + '\tinternet address = ' + mailIp;
                }
            }

            const cnameRec = this.getRecord(cleanTarget, 'CNAME');
            if (cnameRec) {
                const targetARec = this.getRecord(cnameRec.value, 'A');
                const targetIp = targetARec ? targetARec.value : '192.0.2.10';
                return serverHeader + cleanTarget + '\n    canonical name = ' + cnameRec.value + '.\nName:    ' + cnameRec.value + '\nAddress: ' + targetIp;
            }

            const aRec = this.getRecord(cleanTarget, 'A');
            if (aRec) {
                return serverHeader + 'Name:    ' + aRec.name + '\nAddress: ' + aRec.value;
            }

            return serverHeader + '*** LocalDNS can\'t find ' + cleanTarget + ': Non-existent domain (NXDOMAIN)';
        }

        if (cmd === 'clear') {
            return '__CLEAR__';
        }

        if (cmd === 'help') {
            return 'Available Simulated DNS Commands:\n' +
                   '  • nslookup www.univcampus.edu       - Query web server A record\n' +
                   '  • nslookup web.univcampus.edu       - Query web server CNAME alias\n' +
                   '  • nslookup mail.univcampus.edu      - Query mail server A record\n' +
                   '  • nslookup cse.univcampus.edu       - Query CSE department A record\n' +
                   '  • nslookup -type=MX univcampus.edu  - Query domain Mail Exchanger\n' +
                   '  • nslookup unknown.univcampus.edu   - Test NXDOMAIN error response\n' +
                   '  • zoneinfo                          - Display all zone records\n' +
                   '  • cacheinfo                         - Display resolver cache\n' +
                   '  • clear                             - Clear terminal screen\n' +
                   '  • help                              - Show this help manual';
        }

        if (cmd === 'zoneinfo') {
            let output = '; <<>> Simulated Zone File: univcampus.edu <<>>\n univcampus.edu.\n 3600\n\n';
            this.records.forEach(r => {
                if (r.type === 'MX') {
                    output += r.name.padEnd(24) + ' IN  MX    ' + r.priority + '  ' + r.value + '.\n';
                } else if (r.type === 'CNAME') {
                    output += r.name.padEnd(24) + ' IN  CNAME ' + r.value + '.\n';
                } else {
                    output += r.name.padEnd(24) + ' IN  A     ' + r.value + '\n';
                }
            });
            return output;
        }

        if (cmd === 'cacheinfo') {
            const entries = this.getCacheEntries();
            if (entries.length === 0) {
                return 'DNS Resolver Cache is currently EMPTY. Run a query in the simulator to populate cache.';
            }
            let out = 'DNS Resolver Cache Contents (' + entries.length + ' active entries):\n' +
                      'Domain                      Type   Target / IP        TTL   Hits\n' +
                      '----------------------------------------------------------------\n';
            entries.forEach(e => {
                out += e.domain.padEnd(28) + ' ' + e.recordType.padEnd(6) + ' ' + String(e.targetValue).padEnd(18) + ' ' + String(e.ttl).padEnd(5) + ' ' + e.hits + '\n';
            });
            return out;
        }

        return 'bash: ' + cmd + ': command not found. Type \'help\' for available simulated commands.';
    }
}

if (typeof window !== 'undefined') {
    window.DNSEngine = DNSEngine;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DNSEngine;
}
