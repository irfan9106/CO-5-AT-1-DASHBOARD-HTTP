/**
 * DNS Name Resolution Simulation Controller
 * Coordinates UI, Animations, Terminal, SVG Topology, and 10-Step Demo Tour
 */

document.addEventListener('DOMContentLoaded', () => {
    const dns = new DNSEngine();

    // Application State
    let currentResolution = null;
    let activeStepIndex = 0;
    let autoPlayTimer = null;
    let isAutoPlaying = false;
    let currentDemoStep = 1;
    const terminalHistory = [];
    let historyPointer = -1;

    // DOM Element References
    const recordsTableBody = document.getElementById('recordsTableBody');
    const domainQueryInput = document.getElementById('domainQueryInput');
    const btnResolveDns = document.getElementById('btnResolveDns');
    const btnStepByStep = document.getElementById('btnStepByStep');
    const queryStatusBadge = document.getElementById('queryStatusBadge');
    
    // Stepper Elements
    const stepperContainer = document.getElementById('stepperContainer');
    const btnPrevStep = document.getElementById('btnPrevStep');
    const btnNextStep = document.getElementById('btnNextStep');
    const btnAutoPlay = document.getElementById('btnAutoPlay');
    const btnResetSteps = document.getElementById('btnResetSteps');
    const stepProgressText = document.getElementById('stepProgressText');
    const speedSelector = document.getElementById('speedSelector');
    
    // Final Result Card Elements
    const finalResultCard = document.getElementById('finalResultCard');
    const finalResultHeaderTitle = document.getElementById('finalResultHeaderTitle');
    const finalResultDomainName = document.getElementById('finalResultDomainName');
    const finalResultChainText = document.getElementById('finalResultChainText');
    const finalResultIpBadge = document.getElementById('finalResultIpBadge');

    // Terminal Elements
    const terminalOutputArea = document.getElementById('terminalOutputArea');
    const termCliInput = document.getElementById('termCliInput');

    // Cache Elements
    const cacheTableBody = document.getElementById('cacheTableBody');
    const statTotalQueries = document.getElementById('statTotalQueries');
    const statCacheHits = document.getElementById('statCacheHits');
    const statCacheMisses = document.getElementById('statCacheMisses');
    const statHitRatio = document.getElementById('statHitRatio');
    const btnClearCacheBtn = document.getElementById('btnClearCacheBtn');
    const svgCacheCountText = document.getElementById('svgCacheCountText');

    // IP Change Elements
    const newWebServerIpInput = document.getElementById('newWebServerIpInput');
    const btnUpdateWebServerIp = document.getElementById('btnUpdateWebServerIp');
    const btnSet50Preset = document.getElementById('btnSet50Preset');
    const boxIpBefore = document.getElementById('boxIpBefore');
    const boxIpAfter = document.getElementById('boxIpAfter');
    const svgWwwIpText = document.getElementById('svgWwwIpText');
    const webIpBadgeCurrent = document.getElementById('webIpBadgeCurrent');

    // Guided Demo Elements
    const demoPillsContainer = document.getElementById('demoPillsContainer');
    const demoBadge = document.getElementById('demoBadge');
    const demoTitleText = document.getElementById('demoTitleText');
    const prevDemoBtn = document.getElementById('prevDemoBtn');
    const nextDemoBtn = document.getElementById('nextDemoBtn');
    const runDemoActionBtn = document.getElementById('runDemoActionBtn');

    // SVG Topology Elements
    const svgPacket = document.getElementById('packetPulse');
    const allSvgLinks = document.querySelectorAll('.svg-link');
    const allSvgNodes = document.querySelectorAll('.svg-node-box');

    // Presentation Demo Scripts Catalog (Requirements 18: Demo 1 to 10)
    const demoCatalog = {
        1: {
            title: "Demo 1: Open Dashboard",
            desc: "Explore the main dashboard. Shows active zone 'univcampus.edu', primary NS '192.0.2.2', local resolver '192.0.2.1', and client workstation '192.0.2.100'.",
            action: () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                highlightElement('secZoneRecords');
            }
        },
        2: {
            title: "Demo 2: Show All DNS Records",
            desc: "Inspect the 5 configured DNS zone records: A records (www, mail, cse), CNAME alias (web -> www), and MX record (univcampus.edu -> mail.univcampus.edu with priority 10).",
            action: () => {
                document.getElementById('secZoneRecords').scrollIntoView({ behavior: 'smooth' });
                highlightElement('zoneRecordsTable');
            }
        },
        3: {
            title: "Demo 3: Query www.univcampus.edu",
            desc: "Perform direct A record resolution for www.univcampus.edu. Expected result: IP 192.0.2.10.",
            action: () => {
                domainQueryInput.value = 'www.univcampus.edu';
                executeResolution('www.univcampus.edu', 'A', 'step');
            }
        },
        4: {
            title: "Demo 4: Query web.univcampus.edu (CNAME)",
            desc: "Resolve web alias. Observe 6-step recursive trace: Client -> Resolver -> DNS Server -> CNAME found (www.univcampus.edu) -> Target A resolution -> 192.0.2.10.",
            action: () => {
                domainQueryInput.value = 'web.univcampus.edu';
                executeResolution('web.univcampus.edu', 'ANY', 'step');
            }
        },
        5: {
            title: "Demo 5: Query MX for univcampus.edu",
            desc: "Resolve domain Mail Exchanger. Returns priority 10 -> mail.univcampus.edu and supplies target host A record (192.0.2.20).",
            action: () => {
                domainQueryInput.value = 'univcampus.edu';
                executeResolution('univcampus.edu', 'MX', 'step');
            }
        },
        6: {
            title: "Demo 6: Query cse.univcampus.edu",
            desc: "Resolve Computer Science & Engineering department server. Returns A record IP 192.0.2.30.",
            action: () => {
                domainQueryInput.value = 'cse.univcampus.edu';
                executeResolution('cse.univcampus.edu', 'A', 'step');
            }
        },
        7: {
            title: "Demo 7: Repeat Web Query (Cache HIT)",
            desc: "Query web.univcampus.edu a second time. The resolver checks its memory cache and returns a Cache HIT without querying the authoritative nameserver.",
            action: () => {
                domainQueryInput.value = 'web.univcampus.edu';
                executeResolution('web.univcampus.edu', 'ANY', 'step');
            }
        },
        8: {
            title: "Demo 8: Change Web Server IP",
            desc: "Simulate server migration. Update www.univcampus.edu A record IP from 192.0.2.10 to 192.0.2.50. CNAME record remains completely unchanged.",
            action: () => {
                newWebServerIpInput.value = '192.0.2.50';
                handleWebServerIpUpdate('192.0.2.50');
                document.getElementById('secIpChange').scrollIntoView({ behavior: 'smooth' });
            }
        },
        9: {
            title: "Demo 9: Query web.univcampus.edu Again",
            desc: "Query web.univcampus.edu following the IP update. Shows web -> CNAME www -> updated A record 192.0.2.50.",
            action: () => {
                domainQueryInput.value = 'web.univcampus.edu';
                executeResolution('web.univcampus.edu', 'ANY', 'step');
            }
        },
        10: {
            title: "Demo 10: Verify CNAME Invariance",
            desc: "Review why only the A record was updated: CNAME points to hostname www.univcampus.edu rather than an IP, so alias records never break when infrastructure IP changes.",
            action: () => {
                document.getElementById('secIpChange').scrollIntoView({ behavior: 'smooth' });
                highlightElement('ipChangeExplanationText');
            }
        }
    };

    // -------------------------------------------------------------
    // Core Rendering Functions
    // -------------------------------------------------------------

    function renderZoneRecordsTable(updatedRowName = null) {
        const records = dns.getZoneRecords();
        recordsTableBody.innerHTML = '';

        records.forEach(record => {
            const tr = document.createElement('tr');
            if (updatedRowName && record.name.toLowerCase() === updatedRowName.toLowerCase()) {
                tr.classList.add('record-row-updated');
            }

            let typeBadgeClass = 'type-badge-a';
            if (record.type === 'CNAME') typeBadgeClass = 'type-badge-cname';
            if (record.type === 'MX') typeBadgeClass = 'type-badge-mx';

            const priorityText = record.priority !== null ? `<span class="code-pill">${record.priority}</span>` : '<span style="color: var(--text-muted);">-</span>';
            const valueDisplay = record.type === 'A' 
                ? `<span class="code-pill code-pill-highlight">${record.value}</span>` 
                : `<span class="code-pill">${record.value}</span>`;

            tr.innerHTML = `
                <td><span class="type-badge ${typeBadgeClass}">${record.type}</span></td>
                <td><strong style="color: #f8fafc; font-family: monospace;">${record.name}</strong></td>
                <td>${valueDisplay}</td>
                <td>${priorityText}</td>
                <td><span style="color: var(--text-muted);">${record.ttl}s</span></td>
                <td><span style="color: var(--text-secondary); font-size: 0.85rem;">${record.description}</span></td>
            `;
            recordsTableBody.appendChild(tr);
        });

        // Update web server IP badge
        const webA = dns.getRecord('www.univcampus.edu', 'A');
        if (webA && webIpBadgeCurrent) {
            webIpBadgeCurrent.textContent = `Current: ${webA.value}`;
        }
    }

    function renderCacheTable() {
        const entries = dns.getCacheEntries();
        cacheTableBody.innerHTML = '';

        if (entries.length === 0) {
            cacheTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="cache-empty-state">
                        Cache is currently empty. Run a DNS query to populate the resolver cache.
                    </td>
                </tr>
            `;
            if (svgCacheCountText) svgCacheCountText.textContent = '0 Entries';
        } else {
            entries.forEach(e => {
                const tr = document.createElement('tr');
                let badgeClass = 'type-badge-a';
                if (e.recordType === 'CNAME') badgeClass = 'type-badge-cname';
                if (e.recordType === 'MX') badgeClass = 'type-badge-mx';

                tr.innerHTML = `
                    <td><span class="code-pill">${e.domain}</span></td>
                    <td><span class="type-badge ${badgeClass}">${e.recordType}</span></td>
                    <td><span class="code-pill code-pill-highlight">${e.targetValue}</span></td>
                    <td><span style="color: var(--text-muted);">${e.ttl}s</span></td>
                    <td><strong style="color: #34d399;">${e.hits}</strong></td>
                `;
                cacheTableBody.appendChild(tr);
            });
            if (svgCacheCountText) svgCacheCountText.textContent = `${entries.length} Entries`;
        }

        // Update Cache Statistics Metrics
        statTotalQueries.textContent = dns.stats.totalQueries;
        statCacheHits.textContent = dns.stats.cacheHits;
        statCacheMisses.textContent = dns.stats.cacheMisses;

        const totalCacheLookups = dns.stats.cacheHits + dns.stats.cacheMisses;
        const ratio = totalCacheLookups > 0 ? Math.round((dns.stats.cacheHits / totalCacheLookups) * 100) : 0;
        statHitRatio.textContent = `${ratio}%`;
    }

    function highlightElement(elementId) {
        const el = document.getElementById(elementId);
        if (el) {
            el.style.transition = 'box-shadow 0.4s ease, border-color 0.4s ease';
            el.style.boxShadow = '0 0 25px rgba(56, 189, 248, 0.45)';
            el.style.borderColor = '#38bdf8';
            setTimeout(() => {
                el.style.boxShadow = '';
                el.style.borderColor = '';
            }, 1800);
        }
    }

    // -------------------------------------------------------------
    // Resolution & Stepper Animation Controller
    // -------------------------------------------------------------

    function executeResolution(rawDomain, queryType = 'ANY', mode = 'step') {
        stopAutoPlay();
        const domain = (rawDomain || '').trim();
        if (!domain) return;

        currentResolution = dns.resolve(domain, queryType);
        renderCacheTable();

        // Update status badge
        if (currentResolution.cacheHit) {
            queryStatusBadge.textContent = '⚡ CACHE HIT (<1ms)';
            queryStatusBadge.style.color = '#34d399';
        } else if (!currentResolution.success) {
            queryStatusBadge.textContent = '❌ NXDOMAIN ERROR';
            queryStatusBadge.style.color = '#fb7185';
        } else {
            queryStatusBadge.textContent = '✔ Authoritative Resolved';
            queryStatusBadge.style.color = '#38bdf8';
        }

        // Reset step cards display
        for (let i = 1; i <= 6; i++) {
            const card = document.getElementById(`stepCard${i}`);
            const msg = document.getElementById(`stepMsg${i}`);
            const detail = document.getElementById(`stepDetail${i}`);

            card.className = 'step-card';
            card.style.display = 'none';

            if (currentResolution.steps[i - 1]) {
                const s = currentResolution.steps[i - 1];
                card.style.display = 'block';
                msg.textContent = s.message;
                detail.textContent = s.detail;
            }
        }

        // Hide final result card initially
        finalResultCard.style.display = 'none';

        if (mode === 'instant') {
            // Reveal all steps
            for (let i = 0; i < currentResolution.steps.length; i++) {
                const card = document.getElementById(`stepCard${i + 1}`);
                if (card) {
                    card.classList.add(currentResolution.success ? 'completed-step' : 'error-step');
                }
            }
            activeStepIndex = currentResolution.steps.length - 1;
            renderActiveStep(activeStepIndex, true);
        } else {
            // Start at step 0
            activeStepIndex = 0;
            renderActiveStep(0, false);
            if (mode === 'autoplay') {
                startAutoPlay();
            }
        }
    }

    function renderActiveStep(index, isFinalStep = false) {
        if (!currentResolution || !currentResolution.steps[index]) return;

        const currentStep = currentResolution.steps[index];
        const totalSteps = currentResolution.steps.length;

        stepProgressText.textContent = `Step ${index + 1} of ${totalSteps}`;
        btnPrevStep.disabled = (index === 0);
        btnNextStep.disabled = (index === totalSteps - 1);

        // Update Card states
        for (let i = 0; i < totalSteps; i++) {
            const card = document.getElementById(`stepCard${i + 1}`);
            if (!card) continue;
            card.classList.remove('active-step', 'completed-step', 'error-step');

            if (i < index) {
                card.classList.add('completed-step');
            } else if (i === index) {
                if (currentStep.status === 'ERROR' || currentStep.status === 'NOT_FOUND') {
                    card.classList.add('error-step');
                } else {
                    card.classList.add('active-step');
                }
            }
        }

        // Highlight SVG Topology
        updateSvgTopology(currentStep);

        // If reaching last step, display prominent final result card
        if (index === totalSteps - 1 || isFinalStep) {
            revealFinalResult(currentResolution);
        }
    }

    function revealFinalResult(res) {
        finalResultCard.style.display = 'flex';
        finalResultDomainName.textContent = res.query;

        if (res.success) {
            finalResultCard.classList.remove('result-error');
            finalResultHeaderTitle.textContent = 'FINAL RESOLVED IP ADDRESS';
            finalResultHeaderTitle.style.color = 'var(--accent-cyan)';
            finalResultChainText.textContent = res.finalResult;
            finalResultIpBadge.textContent = res.ip || (res.recordType === 'MX' ? res.mailHost : 'RESOLVED');
            finalResultIpBadge.style.background = '#0284c7';
        } else {
            finalResultCard.classList.add('result-error');
            finalResultHeaderTitle.textContent = 'DNS RESOLUTION FAILED';
            finalResultHeaderTitle.style.color = '#fb7185';
            finalResultChainText.textContent = 'Status: NXDOMAIN — Domain does not exist in zone univcampus.edu';
            finalResultIpBadge.textContent = 'NXDOMAIN';
            finalResultIpBadge.style.background = 'var(--accent-rose)';
        }
    }

    function updateSvgTopology(step) {
        // Reset node & link active classes
        allSvgLinks.forEach(l => l.classList.remove('active-link'));
        allSvgNodes.forEach(n => n.classList.remove('highlight-node', 'highlight-cname', 'highlight-error'));

        if (!step) return;

        // Highlight nodes
        if (step.highlightNodes) {
            step.highlightNodes.forEach(nodeId => {
                const nodeGroup = document.getElementById(nodeId);
                if (nodeGroup) {
                    const rect = nodeGroup.querySelector('.svg-node-box');
                    if (rect) {
                        if (step.status === 'ERROR' || step.status === 'NOT_FOUND') {
                            rect.classList.add('highlight-error');
                        } else if (nodeId === 'node-record-web') {
                            rect.classList.add('highlight-cname');
                        } else {
                            rect.classList.add('highlight-node');
                        }
                    }
                }
            });
        }

        // Highlight active link & animate pulse
        if (step.activePath) {
            const activePathEl = document.getElementById(step.activePath);
            if (activePathEl) {
                activePathEl.classList.add('active-link');
                animatePacket(activePathEl);
            }
        }
    }

    function animatePacket(pathEl) {
        if (!pathEl || !svgPacket) return;
        try {
            const pathLength = pathEl.getTotalLength();
            svgPacket.style.opacity = '1';
            let start = null;
            const duration = parseInt(speedSelector.value, 10) * 0.7;

            function stepAnimation(timestamp) {
                if (!start) start = timestamp;
                const progress = Math.min((timestamp - start) / duration, 1);
                const point = pathEl.getPointAtLength(progress * pathLength);

                svgPacket.setAttribute('cx', point.x);
                svgPacket.setAttribute('cy', point.y);

                if (progress < 1) {
                    requestAnimationFrame(stepAnimation);
                }
            }
            requestAnimationFrame(stepAnimation);
        } catch (err) {
            // SVG fallback
        }
    }

    function startAutoPlay() {
        stopAutoPlay();
        isAutoPlaying = true;
        btnAutoPlay.textContent = '⏸️ Pause';
        btnAutoPlay.classList.add('btn-warning');
        btnAutoPlay.classList.remove('btn-accent');

        const speed = parseInt(speedSelector.value, 10);
        autoPlayTimer = setInterval(() => {
            if (!currentResolution) return;
            if (activeStepIndex < currentResolution.steps.length - 1) {
                activeStepIndex++;
                renderActiveStep(activeStepIndex);
            } else {
                stopAutoPlay();
            }
        }, speed);
    }

    function stopAutoPlay() {
        if (autoPlayTimer) {
            clearInterval(autoPlayTimer);
            autoPlayTimer = null;
        }
        isAutoPlaying = false;
        btnAutoPlay.textContent = '▶ Auto Play';
        btnAutoPlay.classList.remove('btn-warning');
        btnAutoPlay.classList.add('btn-accent');
    }

    // -------------------------------------------------------------
    // Terminal Command Simulator
    // -------------------------------------------------------------

    function executeTerminalCommand(cmdString) {
        const cmd = (cmdString || '').trim();
        if (!cmd) return;

        terminalHistory.push(cmd);
        historyPointer = terminalHistory.length;

        // Output user prompt line
        const promptDiv = document.createElement('div');
        promptDiv.className = 'terminal-output';
        promptDiv.innerHTML = `<span style="color: #4ade80; font-weight: bold;">student@campus-workstation:~$</span> <span style="color: #ffffff;">${cmd}</span>`;
        terminalOutputArea.appendChild(promptDiv);

        // Run simulation
        const result = dns.simulateNslookup(cmd);

        if (result === '__CLEAR__') {
            terminalOutputArea.innerHTML = `
                <div class="terminal-output">DNS Name Resolution Diagnostic Shell (univcampus.edu)
Type 'help' for available commands, or click the quick command buttons above.
--------------------------------------------------------------------------------</div>
                <div class="terminal-prompt-line">
                    <span class="terminal-prompt">student@campus-workstation:~$</span>
                    <input type="text" class="terminal-input" id="termCliInput" placeholder="Type nslookup command and press Enter...">
                </div>
            `;
            reattachTerminalInput();
            return;
        }

        // Output result
        const resultDiv = document.createElement('div');
        resultDiv.className = 'terminal-output';
        resultDiv.textContent = result;
        terminalOutputArea.appendChild(resultDiv);

        // Re-append prompt input line at bottom
        let inputLine = document.querySelector('.terminal-prompt-line');
        if (inputLine) {
            terminalOutputArea.appendChild(inputLine);
        }
        terminalOutputArea.scrollTop = terminalOutputArea.scrollHeight;
    }

    function reattachTerminalInput() {
        const input = document.getElementById('termCliInput');
        if (input) {
            input.addEventListener('keydown', handleTerminalKey);
        }
    }

    function handleTerminalKey(e) {
        if (e.key === 'Enter') {
            const cmd = e.target.value;
            e.target.value = '';
            executeTerminalCommand(cmd);
        } else if (e.key === 'ArrowUp') {
            if (terminalHistory.length > 0 && historyPointer > 0) {
                historyPointer--;
                e.target.value = terminalHistory[historyPointer];
            }
            e.preventDefault();
        } else if (e.key === 'ArrowDown') {
            if (historyPointer < terminalHistory.length - 1) {
                historyPointer++;
                e.target.value = terminalHistory[historyPointer];
            } else {
                historyPointer = terminalHistory.length;
                e.target.value = '';
            }
            e.preventDefault();
        }
    }

    // -------------------------------------------------------------
    // Web Server IP Update Logic
    // -------------------------------------------------------------

    function handleWebServerIpUpdate(newIp) {
        const cleanIp = (newIp || '').trim();
        if (!cleanIp) return;

        const res = dns.updateWebServerIp(cleanIp);
        renderZoneRecordsTable('www.univcampus.edu');
        renderCacheTable();

        // Update flowchart comparison
        if (boxIpBefore) boxIpBefore.textContent = res.oldIp;
        if (boxIpAfter) boxIpAfter.textContent = res.newIp;
        if (svgWwwIpText) svgWwwIpText.textContent = res.newIp;

        highlightElement('boxIpAfter');
        highlightElement('secIpChange');
    }

    function handleResetSimulation() {
        dns.resetSimulation();
        renderZoneRecordsTable();
        renderCacheTable();

        if (boxIpBefore) boxIpBefore.textContent = '192.0.2.10';
        if (boxIpAfter) boxIpAfter.textContent = '192.0.2.50';
        if (svgWwwIpText) svgWwwIpText.textContent = '192.0.2.10';
        if (newWebServerIpInput) newWebServerIpInput.value = '192.0.2.50';

        // Clear stepper and terminal
        domainQueryInput.value = 'web.univcampus.edu';
        queryStatusBadge.textContent = 'Ready for Query';
        queryStatusBadge.style.color = 'var(--text-secondary)';
        finalResultCard.style.display = 'none';

        for (let i = 1; i <= 6; i++) {
            const card = document.getElementById(`stepCard${i}`);
            if (card) {
                card.className = 'step-card';
                card.style.display = 'none';
            }
        }
        allSvgLinks.forEach(l => l.classList.remove('active-link'));
        allSvgNodes.forEach(n => n.classList.remove('highlight-node', 'highlight-cname', 'highlight-error'));
        if (svgPacket) svgPacket.style.opacity = '0';

        setDemoStep(1);
    }

    // -------------------------------------------------------------
    // Guided Demo Tour Controller
    // -------------------------------------------------------------

    function setDemoStep(stepNum) {
        currentDemoStep = stepNum;
        const demo = demoCatalog[stepNum];
        if (!demo) return;

        // Update active pill button
        document.querySelectorAll('.demo-pill-btn').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.demo, 10) === stepNum);
        });

        // Update banner text
        demoBadge.textContent = `DEMO ${stepNum} / 10`;
        demoTitleText.innerHTML = `<strong>${demo.title}:</strong> ${demo.desc}`;

        prevDemoBtn.disabled = (stepNum === 1);
        nextDemoBtn.disabled = (stepNum === 10);
    }

    function runCurrentDemoAction() {
        const demo = demoCatalog[currentDemoStep];
        if (demo && demo.action) {
            demo.action();
        }
    }

    // -------------------------------------------------------------
    // Event Listeners Setup
    // -------------------------------------------------------------

    // Query Simulator Buttons
    btnResolveDns.addEventListener('click', () => {
        executeResolution(domainQueryInput.value, 'ANY', 'instant');
    });

    btnStepByStep.addEventListener('click', () => {
        executeResolution(domainQueryInput.value, 'ANY', 'step');
    });

    domainQueryInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            executeResolution(domainQueryInput.value, 'ANY', 'instant');
        }
    });

    // Preset Pills
    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const q = btn.dataset.query;
            const t = btn.dataset.type || 'ANY';
            domainQueryInput.value = q;
            executeResolution(q, t, 'step');
        });
    });

    // Stepper Navigation
    btnNextStep.addEventListener('click', () => {
        if (currentResolution && activeStepIndex < currentResolution.steps.length - 1) {
            activeStepIndex++;
            renderActiveStep(activeStepIndex);
        }
    });

    btnPrevStep.addEventListener('click', () => {
        if (currentResolution && activeStepIndex > 0) {
            activeStepIndex--;
            renderActiveStep(activeStepIndex);
        }
    });

    btnAutoPlay.addEventListener('click', () => {
        if (isAutoPlaying) {
            stopAutoPlay();
        } else {
            if (!currentResolution) {
                executeResolution(domainQueryInput.value, 'ANY', 'autoplay');
            } else {
                if (activeStepIndex >= currentResolution.steps.length - 1) {
                    activeStepIndex = 0;
                    renderActiveStep(0);
                }
                startAutoPlay();
            }
        }
    });

    btnResetSteps.addEventListener('click', () => {
        stopAutoPlay();
        if (currentResolution) {
            activeStepIndex = 0;
            renderActiveStep(0);
        }
    });

    // Terminal Quick Command Buttons
    document.querySelectorAll('.term-cmd-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const cmd = btn.dataset.cmd;
            executeTerminalCommand(cmd);
        });
    });

    reattachTerminalInput();

    // Cache Controls
    btnClearCacheBtn.addEventListener('click', () => {
        dns.clearCache();
        renderCacheTable();
    });

    const btnClearCacheTop = document.getElementById('btnClearCacheTop');
    if (btnClearCacheTop) {
        btnClearCacheTop.addEventListener('click', () => {
            dns.clearCache();
            renderCacheTable();
        });
    }

    // IP Change Controls
    btnUpdateWebServerIp.addEventListener('click', () => {
        handleWebServerIpUpdate(newWebServerIpInput.value);
    });

    btnSet50Preset.addEventListener('click', () => {
        newWebServerIpInput.value = '192.0.2.50';
        handleWebServerIpUpdate('192.0.2.50');
    });

    // Global Top Controls
    document.getElementById('btnResolveQueryTop').addEventListener('click', () => {
        document.getElementById('secQuerySimulator').scrollIntoView({ behavior: 'smooth' });
        executeResolution(domainQueryInput.value, 'ANY', 'instant');
    });

    document.getElementById('btnStepByStepTop').addEventListener('click', () => {
        document.getElementById('secQuerySimulator').scrollIntoView({ behavior: 'smooth' });
        executeResolution(domainQueryInput.value, 'ANY', 'step');
    });

    document.getElementById('btnShowZoneRecords').addEventListener('click', () => {
        document.getElementById('secZoneRecords').scrollIntoView({ behavior: 'smooth' });
        highlightElement('zoneRecordsTable');
    });

    document.getElementById('btnRunNslookupTop').addEventListener('click', () => {
        document.getElementById('secTerminalSimulator').scrollIntoView({ behavior: 'smooth' });
        executeTerminalCommand(`nslookup ${domainQueryInput.value}`);
    });

    document.getElementById('btnUpdateIpModalTrigger').addEventListener('click', () => {
        document.getElementById('secIpChange').scrollIntoView({ behavior: 'smooth' });
        highlightElement('secIpChange');
    });

    document.getElementById('btnResetSimTop').addEventListener('click', () => {
        handleResetSimulation();
    });

    // Guided Tour Controls
    document.querySelectorAll('.demo-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const stepNum = parseInt(btn.dataset.demo, 10);
            setDemoStep(stepNum);
            runCurrentDemoAction();
        });
    });

    prevDemoBtn.addEventListener('click', () => {
        if (currentDemoStep > 1) {
            setDemoStep(currentDemoStep - 1);
            runCurrentDemoAction();
        }
    });

    nextDemoBtn.addEventListener('click', () => {
        if (currentDemoStep < 10) {
            setDemoStep(currentDemoStep + 1);
            runCurrentDemoAction();
        }
    });

    runDemoActionBtn.addEventListener('click', () => {
        runCurrentDemoAction();
    });

    // Initial Render
    renderZoneRecordsTable();
    renderCacheTable();
    setDemoStep(1);
});
