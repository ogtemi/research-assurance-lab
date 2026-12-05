# Research Assurance Lab

A senior QA portfolio project for a subscription research platform. A reader browses research, opens content based on subscription status, and generates an auditable usage event. A separate fixture suite evaluates whether a proposed AI answer can cite research the reader is entitled to see.

| Review first | Evidence |
|---|---|
| Release decision | [Release review](docs/release-review.md) |
| QA strategy and traceability | [Test strategy](docs/test-strategy.md) |
| Defect investigation and fix verification | [RA-04 defect report](docs/defect-RA-04.md) |
| API, SQL and AI fixtures | [Quality tests](tests/quality.test.mjs) |
| Chromium, Firefox and mobile viewport | [Playwright tests](tests/research.spec.ts) |
| Hosted verification | [GitHub Actions workflow](.github/workflows/quality.yml) |

## Run

Node.js 24 is required. Keep port 3200 free while running Playwright. On a Linux host that needs system browser libraries, add `--with-deps` to the browser install.

```sh
npm ci
npm test
npx playwright install chromium firefox
npm run test:ui
npm start
```

Open http://127.0.0.1:3200. The demo uses a plain browser UI, Node.js HTTP and in-memory SQLite. Personas, research and AI outputs are synthetic. The AI evaluation checks extractive citations against accessible sources. Hosted models, billing and production identity are outside the demo scope.
