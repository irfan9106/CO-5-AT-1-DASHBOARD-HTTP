# Design and Implementation of a DNS Name Resolution Solution for univcampus.edu

An interactive, modern educational DNS Name Resolution Simulation built for computer networks coursework, lab demonstrations, and interactive learning.

---

## 📖 Project Overview
This project simulates the DNS zone and resolution mechanics for the university campus domain `univcampus.edu`. It demonstrates how clients resolve hostnames to IP addresses, how different resource record types (`A`, `CNAME`, `MX`) operate, how local resolver caching accelerates queries, and how the abstraction of CNAME aliases protects services during IP migrations.

---

## 🛠️ DNS Zone Configuration (`univcampus.edu`)

| Record Type | Hostname / Name | Value / Target | Priority | TTL | Purpose / Description |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **`A`** | `www.univcampus.edu` | `192.0.2.10` | - | 3600s | Web server host |
| **`A`** | `mail.univcampus.edu` | `192.0.2.20` | - | 3600s | Mail server host |
| **`A`** | `cse.univcampus.edu` | `192.0.2.30` | - | 3600s | CSE departmental server |
| **`CNAME`** | `web.univcampus.edu` | `www.univcampus.edu` | - | 3600s | Canonical alias for web server |
| **`MX`** | `univcampus.edu` | `mail.univcampus.edu` | 10 | 3600s | Mail exchanger with priority preference 10 |

---

## 🚀 Key Features & Capabilities

1. **Zone Records Explorer**:
   - Visualized table with distinct color badges (`A`, `CNAME`, `MX`), TTL indicators, and real-time update animation.
   - Includes **Minimum Required DNS Records** reference snippet.

2. **Step-by-Step Animated Resolution Flow**:
   - **Step 1 — Client Request**: Client $\rightarrow$ Local DNS Resolver (`Query: web.univcampus.edu`).
   - **Step 2 — Resolver Checks Cache**: Local Resolver $\rightarrow$ Checking DNS Cache (`Cache MISS` or `Cache HIT`).
   - **Step 3 — Resolver Queries DNS**: Local Resolver $\rightarrow$ Authoritative Server (`ns1.univcampus.edu`).
   - **Step 4 — DNS Server Finds CNAME**: `web.univcampus.edu CNAME: www.univcampus.edu` (Alias explanation).
   - **Step 5 — Resolve the Target**: Looks up `www.univcampus.edu` $\rightarrow$ `A = 192.0.2.10`.
   - **Step 6 — Return Result**: `DNS Server → Local Resolver → Client` $\rightarrow$ Final IP `192.0.2.10`.
   - Complete with interactive step controls: *Previous*, *Next*, *Auto Play*, *Speed multiplier*, and *Reset*.

3. **Interactive Network Architecture Topology (SVG)**:
   - Dynamic vector canvas mapping the Client (`192.0.2.100`), Local Resolver (`192.0.2.1`), Cache, Authoritative Zone Server (`192.0.2.2`), and Host records.
   - Glowing packet pulse animation tracking the exact query path in real time.

4. **DNS Command Simulator (Terminal)**:
   - Linux/UNIX-style terminal shell emulator supporting `nslookup`, `zoneinfo`, `cacheinfo`, `help`, and `clear`.
   - One-click quick launcher buttons for standard demo queries.

5. **Web Server IP Address Change Laboratory**:
   - Side-by-side **Before vs. After** interactive flowchart.
   - Demonstrates changing `www.univcampus.edu` from `192.0.2.10` to `192.0.2.50`.
   - Explains why `web.univcampus.edu CNAME www.univcampus.edu` remains unchanged because aliases target hostnames, not direct IP addresses.

6. **Resolver Cache Simulator**:
   - Live cache table with hit counters, TTL countdowns, cache ratio metrics, and instant cache clearance.

7. **Error Handling (NXDOMAIN)**:
   - Queries for non-existent domains (e.g. `unknown.univcampus.edu`) correctly return standard RCODE 3 `NXDOMAIN` failure responses.

8. **Guided 10-Step Assignment Presentation Tour**:
   - Dedicated stepper bar enabling presenters to advance smoothly through Demo 1 to Demo 10 with presentation notes.

---

## 🎯 10-Step Demonstration Flow

| Demo Step | Action | Expected Output / Concept |
| :---: | :--- | :--- |
| **Demo 1** | Open Dashboard | Zone `univcampus.edu` active, Resolver `192.0.2.1`, Client `192.0.2.100`. |
| **Demo 2** | Show Zone Records | View 5 configured resource records in zone table. |
| **Demo 3** | Query `www.univcampus.edu` | Direct `A` record resolved $\rightarrow$ `192.0.2.10`. |
| **Demo 4** | Query `web.univcampus.edu` | `CNAME` followed $\rightarrow$ `www.univcampus.edu` $\rightarrow$ `192.0.2.10`. |
| **Demo 5** | Query MX `univcampus.edu` | `MX` Priority 10 $\rightarrow$ `mail.univcampus.edu` (`192.0.2.20`). |
| **Demo 6** | Query `cse.univcampus.edu` | Direct `A` record resolved $\rightarrow$ `192.0.2.30`. |
| **Demo 7** | Repeat `web.univcampus.edu` | **Cache HIT** demonstrated (<1ms, authoritative query bypassed). |
| **Demo 8** | Change Web Server IP | Updated `www.univcampus.edu` to `192.0.2.50`; CNAME unchanged. |
| **Demo 9** | Query `web.univcampus.edu` again | Resolves via CNAME to new IP `192.0.2.50`. |
| **Demo 10** | CNAME Invariance Explanation | Architectural review: alias stability during IP migrations. |

---

## 📁 File Structure
```
dns-simulation-univcampus/
├── index.html       # Semantic HTML5 dashboard interface
├── styles.css       # Modern responsive stylesheet & animations
├── dns-engine.js    # Authoritative DNS engine, resolver, cache, & tracer
├── app.js           # UI event controller, SVG animator, terminal & tour
├── test_dns.py      # Automated Python validation test suite
└── README.md        # Documentation & assignment manual
```

---

## 💻 How to Run

### Method 1: Direct Browser Launch
Simply open `index.html` in any modern web browser (Chrome, Edge, Firefox, Safari).
No installation, backend server, or build step is required — the application is 100% self-contained and offline-ready.

### Method 2: Local HTTP Server (Optional)
```powershell
python -m http.server 8000
# Open http://localhost:8000 in your browser
```

### Run Automated Validation Tests
```powershell
python test_dns.py
```

---
*DNS Name Resolution Simulation | Applied Computer Networks*
