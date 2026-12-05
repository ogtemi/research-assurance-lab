# Risk-based test strategy

## Decision record

A reader can discover published titles. Public content is readable by anyone. Premium content requires an active subscription. Drafts stay absent from the catalog and direct reads. A successful body delivery requires a usage event. Product should confirm whether a failure in usage recording should block delivery. This demo chooses to block delivery and return a retryable 503 so successful delivery and recording can be reconciled.

The usage event records an authorized delivery attempt before the response is written. It cannot prove that a reader received the response or read the article. Retries after a lost response may create distinct delivery events. Define analytics semantics with product before choosing any deduplication key.

The AI evaluation policy permits exact quotes from accessible sources. An unavailable required source must produce an abstention. Multiple valid excerpts can support the same answer. Semantic correctness, retrieval ranking, language coverage and model drift need separate evaluation.

## Requirements and coverage

| ID | Business risk | Expected result | Verification |
|---|---|---|---|
| R-01 | Draft content appears before publication | Only published metadata enters catalog. A draft cannot open even for subscribers. | API |
| R-02 | Reader gets content outside entitlement or usage is attributed incorrectly | Active reader sees subscriber content. Anonymous and expired readers get 403. SQL rows reconcile to successful reads and response IDs. | API and SQL |
| R-03 | Usage storage fails during protected delivery | 503 without the article body. Recovery produces one successful read and one event. | Fault injection and SQL |
| R-04 | Slow catalog disrupts discovery | 40 overlapping reads return correct data and meet the local p95 budget of 2 s. | Local performance smoke |
| R-05 | Browser shows gated article after access changes | Preview clears and only eligible readers can reopen it. | Playwright on Chromium, Firefox and mobile viewport |
| R-06 | Late response restores content from a prior persona | A delayed response cannot overwrite the current view. | Controlled browser network delay |
| AI-01 | AI proposes fabricated or irrelevant support | Accept supported quote variants and reject invented, irrelevant or empty evidence. | Fixture evaluation |
| AI-02 | AI uses gated research without entitlement | Unavailable required evidence produces abstention. | API and fixture evaluation |

## How the team would use it

- In refinement, ask product whether expired subscribers should see catalog metadata and agree on what a usage event counts. Have developers and QA agree on a stable request ID and deterministic fixture before coding.
- Run API, SQL and AI checks before merging. Run the browser matrix for UI and entitlement changes. Keep fixtures isolated and retain traces on failure.
- For manual UAT, ask a product owner to browse as a public reader, active subscriber and expired subscriber. Check keyboard focus, denial-message clarity and the small-screen layout. Record the build, browser, outcome and defect ID.
- Triage failed runs by layer. Compare request IDs with structured logs and SQLite rows before classifying a UI, access, data or environment defect. Resolve issues with the relevant developer and verify the original failure alongside regression coverage.
- Mentor a junior tester by asking them to pair on R-06. Have them explain why a successful API response can still be wrong for the current UI state and how they would control the response order.
- Review first-attempt pass rate, requirement coverage, defect reopen rate and defect escapes over several releases. Use failures by requirement and layer to choose the next automation investment.
