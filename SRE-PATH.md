# SRE and system design path

Goal: take a developer who can already ship an application to someone who can be hired as a
DevOps/SRE engineer and can hold a system design discussion. Track id `sre`, plan in
`docs/tracks.py`, lessons in `docs/src/tracks/sre-N.html`, labs in `docs/lab-sre.js`.

Lesson pages are in Turkish. A lesson exists on the site once its file exists; the rest show as
planned.

## Prerequisites from the existing material

The path builds on the lessons already on the site and does not repeat them.

- **Linux, networking, Docker** (`temel-1..6`): required.
- **System design** (`tasarim-1..6`): required from lesson 6 on.
- **SQL** (`sql-4`, `sql-5`): required for lessons 10, 14 and 15.
- **Days 9, 10, 11, 12** (Prometheus, release gate, Kubernetes, incident drill): used as
  hands-on stacks by several lessons.
- **Algorithm lab** (`budget`, `breaker`, `bucket`, `rolling`): short warm-ups, linked where useful.

Security is out of scope here; it has its own path.

## What employers ask for

Recurring themes in DevOps/SRE role descriptions: Kubernetes, infrastructure as code (mostly
Terraform), a public cloud (mostly AWS), CI/CD, a scripting or systems language (Python, Go),
observability, on-call and incident handling, and SLO/error budget literacy. One vendor analysis of
800+ postings from Q1 2026 ([Jobstrack](https://jobstrack.io/blog/roles/devops-sre)) puts Kubernetes
at 89 %, Terraform/IaC 81 %, AWS 74 %, CI/CD 73 %, Python 67 %. It is a single commercial source:
use it for ordering priorities, not as a market measurement.

## Lessons

| # | Lesson (site title) | Needs | Practical exercise | "You can do this now" proof |
|---|---|---|---|---|
| **A. Measure** | | | | |
| 1 | SLI ve SLO | temel-3 | Compute three SLIs from a generated request log | An SLO sheet for your own service: SLI as good/total, target, window, measurement point |
| 2 | Metrikler ve yüzdelikler | 1, day 9 | Compare averaged and real p95, and bucket choices | Explain why a dashboard p95 is wrong and fix the buckets |
| 3 | Hata bütçesi ve burn rate uyarıları | 1, 2 | Simulate naive and burn-rate alerts on four incidents | A multiwindow alert rule with a stated detection time |
| 4 | Yapılandırılmış log ve dağıtık izleme | 2, temel-6 | Three services passing `traceparent`, JSON logs | Follow one slow request across services by its trace id |
| **B. Operate** | | | | |
| 5 | Olay yönetimi ve postmortem | 3, 4, day 12 | Timed blind drill with roles and an incident document | A blameless postmortem with timeline and owned actions |
| **C. Design for failure** | | | | |
| 6 | Timeout, retry ve yeniden deneme fırtınası | tasarim-4, tasarim-5 | Simulate an outage with and without a retry budget | A timeout and retry policy for a call chain, with the worst-case multiplier |
| 7 | Aşırı yük ve zincirleme arıza | 6, algorithm lab `breaker` | Load a small server past capacity, add load shedding | A service that keeps serving at 2x its capacity |
| 8 | Kapasite hesabı ve yük testi | 2, tasarim-2 | Little's law estimate, then a load test that checks it | A capacity plan with headroom and the first bottleneck |
| **D. Deliver** | | | | |
| 9 | CI/CD hattı | temel-4, temel-5 | A GitHub Actions pipeline: test, build, scan-free publish, tag by commit | One artifact built once and promoted, with a written rollback |
| 10 | Güvenli yayın | 3, 9, sql-5, day 10 | Canary with an automatic gate; expand/contract column rename | A schema change with no downtime and a way back at every step |
| 11 | Terraform ile altyapı kodu | temel-3, 9 | Manage local Docker resources with Terraform; create drift | Read a plan, explain state, recover from drift |
| 12 | Kubernetes’te güvenilirlik | temel-4, day 11 | Probes, requests/limits, PodDisruptionBudget on K3s | A rolling update and a node drain with no failed requests |
| 13 | GitOps ve iç platform | 9, 12 | Argo CD syncing a repository to K3s | Roll back by reverting a commit |
| **E. Data and design** | | | | |
| 14 | Yedek ve felaket kurtarma | tasarim-3, sql-5 | Back up PostgreSQL, destroy, restore, time it | Measured RPO and RTO, not assumed ones |
| 15 | Tutarlılık, çoğunluk ve lider seçimi | tasarim-3, day 4 | Stop members of a three-node cluster | Say what keeps working during a partition and why |
| 16 | Toil ve otomasyon | 5 | Turn a runbook into an idempotent script | A toil log and the one automation worth building first |
| 17 | Bulut temelleri ve maliyet | 8, 11 | Map the course stack to VPC, subnets, IAM, managed services | A monthly cost estimate with the assumptions written down |
| 18 | Sistem tasarımı mülakatı | all, tasarim-6 | Design a notification service: requirements, numbers, failure modes, SLO | A 45 minute design walkthrough out loud, with numbers |

Order: A before B, because incidents are detected by SLOs. 6 to 8 can be read before 5.
D can start after lesson 3 for readers who want delivery work early.

Status: lessons 1 to 10 and 15 are written, 11 to 14 and 16 to 18 are planned (15 was written early because it needs no extra tools).

## References

- Google SRE book: [SLOs](https://sre.google/sre-book/service-level-objectives/),
  [monitoring](https://sre.google/sre-book/monitoring-distributed-systems/),
  [toil](https://sre.google/sre-book/eliminating-toil/),
  [incidents](https://sre.google/sre-book/managing-incidents/),
  [postmortems](https://sre.google/sre-book/postmortem-culture/),
  [overload](https://sre.google/sre-book/handling-overload/),
  [cascading failures](https://sre.google/sre-book/addressing-cascading-failures/)
- SRE workbook: [implementing SLOs](https://sre.google/workbook/implementing-slos/),
  [alerting on SLOs](https://sre.google/workbook/alerting-on-slos/),
  [error budget policy](https://sre.google/workbook/error-budget-policy/)
- [Prometheus: histograms and summaries](https://prometheus.io/docs/practices/histograms/)
- [W3C Trace Context](https://www.w3.org/TR/trace-context/)

## Backlog

- Write lessons 11 to 14 and 16 to 18 (14 on backup and disaster recovery is low priority for the owner). Lessons 11 and 12 need `terraform` and a K3s cluster, which are not installed on this PC: install them or write those lessons as a model plus a clearly marked unrun command list.
- Run the alert rule of lesson 3 through `promtool test rules` and ship the test file with it.
- Add a burn-rate rule to the day 9 stack and use it in the day 12 drill.
- OpenTelemetry collector and a trace viewer in a compose lab for lesson 4.
- A Go or Python "production checklist" exercise: graceful shutdown, readiness, timeouts.
- DNS, load balancer and TLS certificate failure drills.
- Linux performance triage lesson (CPU, memory, IO pressure) as a follow-up to `temel-6`.
- A final self-assessment: per lesson proof collected into one public portfolio checklist.
- Mock interview question bank for troubleshooting scenarios.
