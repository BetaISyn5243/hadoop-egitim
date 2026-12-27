# Blue team path (track `mavi`)

Defensive security path for a developer who already has web security basics. Target skills: junior to mid SOC analyst,
detection engineering and DevSecOps work. Defensive only: logs, detection, hardening, incident response,
vulnerability management, container and cloud security.

Prerequisites: the `guvenlik` (application security) track; `temel` and `sql` help. The path does not repeat password
hashing, injection, sessions, XSS/CSRF, secret handling or server hardening; it links to them.

Lesson plan: `docs/tracks.py`. Lessons: `docs/src/tracks/mavi-N.html`. Browser labs: `docs/lab-mavi.js`.
All sample data is synthetic and uses documentation IP ranges.

## What the roles expect (checked December 2026)

Public job postings and career guides are consistent about junior SOC work: alert triage and escalation, a SIEM
(Splunk, Microsoft Sentinel, Elastic, QRadar), MITRE ATT&CK, endpoint and network basics, some scripting and clear
written tickets. Rule writing (Sigma) and detection engineering appear mostly at mid level and above. This is a
reading of a small, non-representative sample, not a market survey.

Consequence for the order: reading and searching logs first, then naming and detecting, then triage and response;
breadth (network, identity, pipeline, container, cloud) after that; detection engineering last.

## Lessons

Status: 1-10 written, 11-16 planned. "Proof" is an artifact the learner keeps.

| # | Lesson | Practical exercise | Proof | Status |
|---|---|---|---|---|
| 1 | Reading logs | Generate synthetic SSH, sudo and web logs; parse them to one JSON schema in UTC | `olaylar.jsonl` and who logged in from where, when | written |
| 2 | Collection and search | Load events into SQLite; filter, group and correlate (SPL and KQL equivalents shown) | Own query: sudo within 10 minutes of a successful login | written |
| 3 | MITRE ATT&CK | Map observed behaviour to techniques; export a Navigator layer | Technique, evidence, data source table and one blind spot | written |
| 4 | Sigma rules | Write a rule, `sigma check`, convert to SQLite, run positive and negative cases | A second rule with a matching and a non-matching sample | written |
| 5 | Alert triage | Compare count and distinct-user thresholds; triage a noisy source | Two triage notes | written |
| 6 | Incident response | Build a timeline, hash evidence, contain on an own VM | One-page incident report | written |
| 7 | Linux host investigation | `auditd` watches, journal, processes, cron, systemd units, SSH keys | Persistence checklist run on an own VM with findings | written |
| 8 | Network monitoring | Beacon and DNS exfiltration detection from synthetic flow and DNS records (Python, standard library) | Query that lists regular connections and long high-entropy DNS names, with known-good exclusions | written |
| 9 | Web attacks in logs | Injection, scanning and web shell indicators in synthetic access logs; WAF trade-offs | Detection rule plus false positive analysis | written |
| 10 | Identity attacks | SSO sign-in logs, MFA fatigue, token theft, impossible travel and its limits | Triage of a synthetic sign-in set | written |
| 11 | Vulnerability management | CVE, CVSS, EPSS, CISA KEV, asset context, VEX | Prioritised remediation list with deadlines and reasons | planned |
| 12 | Pipeline security | Secret, dependency and image scanning, SBOM, pinned actions, least-privilege CI tokens | CI run that fails on a planted fake secret and passes after the fix | planned |
| 13 | Container and Kubernetes security | Non-root, read-only rootfs, capabilities, RBAC, NetworkPolicy, runtime detection | Before and after manifest with a scanner report | planned |
| 14 | Cloud security | IAM least privilege, public storage, audit logs (synthetic CloudTrail events; no paid account) | Policy diff and two detections | planned |
| 15 | Detection engineering | Rules in git, unit tests in CI, correlation rules, coverage and tuning | Rule repository with passing tests | planned |
| 16 | Capstone | Unknown synthetic data set, several behaviours mixed with noise | Timeline, rules, report and a short walkthrough | planned |

## Free practice

Free tiers and terms change; check each site before relying on one. Use attack tooling only against systems you own.

| Resource | Use it after | For |
|---|---|---|
| [TryHackMe](https://tryhackme.com/) (SOC paths, partly free) | 2 | Guided triage and SIEM rooms |
| [LetsDefend](https://letsdefend.io/) (limited free plan; now owned by Hack The Box) | 5 | Alert queue practice |
| [CyberDefenders](https://cyberdefenders.org/blue-team-labs) (some free labs) | 6 | Investigation challenges |
| [Blue Team Labs Online](https://blueteamlabs.online/) (some free) | 6 | Short forensic and log challenges |
| [KC7](https://kc7cyber.com/) | 2 | KQL investigation game |
| [Splunk BOTS v3 data set](https://github.com/splunk/botsv3) (free, about 320 MB, needs Splunk) | 6 | Realistic hunting data |
| [malware-traffic-analysis.net](https://www.malware-traffic-analysis.net/) | 8 | Pcap exercises; contains real malware artifacts, use an isolated VM |
| [SigmaHQ rules](https://github.com/SigmaHQ/sigma) | 4 | Reading production rules |
| [Elastic detection rules](https://github.com/elastic/detection-rules) | 15 | Detection-as-code layout |
| [Atomic Red Team](https://github.com/redcanaryco/atomic-red-team) | 15 | Testing own detections in an isolated lab |

## References

- [MITRE ATT&CK](https://attack.mitre.org/) (Enterprise has 15 tactics; Defense Evasion is split into Stealth and Defense Impairment)
- [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final) (April 2025, CSF 2.0 community profile)
- [Sigma specification](https://github.com/SigmaHQ/sigma-specification) (rules 2.1.0, plus correlation rules)
- [CISA Known Exploited Vulnerabilities](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) and [FIRST EPSS](https://www.first.org/epss/)

## Backlog

- Write lessons 11-16, one at a time, with every command run before publishing.
- Lesson 8 as planned with `tshark` and a Suricata rule on a self-made pcap, once the tools can be installed and run (they were not available when lesson 8 was written).
- Download link or script for the shared sample data, so later lessons do not depend on copying lesson 1.
- Windows and Sysmon events (most SOC queues are Windows heavy); decide whether it is part of lesson 7 or its own lesson.
- EDR concepts and phishing analysis: not covered by the 16 lessons yet, both are common junior tasks.
- Optional Wazuh single-node lab under Compose with a memory limit, to see a real SIEM end to end.
- Sigma correlation rule example for password spraying (lesson 15).
- Interview-style question bank per lesson.
- Link `guvenlik-6` forward to this track.
