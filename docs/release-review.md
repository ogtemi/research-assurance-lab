# Release review

**Scope:** Local portfolio demo using synthetic fixtures.

**Gate:** Stop if a draft can be opened, an unauthorized reader receives content, a successful delivery lacks a matching SQL event, or an AI fixture cites unavailable evidence. Any failed browser check also blocks this demo gate.

**Decision:** GO for the local demo. Six Playwright executions passed with retries disabled.

**Evidence:** Six API, SQL, performance and AI checks cover eight requirements together with the browser matrix. The local performance smoke observed 94.5 ms p95 across 40 overlapping catalog reads against a 2,000 ms demo limit. This result measures one local run.

**Risk remaining:** Browser coverage uses Chromium, Firefox and a mobile viewport. Real mobile devices, real subscription service, hosted-model quality, formal UAT and production-scale performance remain outside this demo release evidence. The HTML browser report and traces support independent review.
