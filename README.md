# QueuePilot

An inspectable queue-recovery agent lab. A small trained text classifier routes failed-job incidents to evidence-gathering tools. An explicit policy gates repairs; a receipt ledger prevents repeat sandbox effects. Auth failures, unknown incidents and unhealthy dependencies remain blocked for review.

## Run

Serve this directory with `python -m http.server 8773`, then open `http://localhost:8773`. No dependencies or API key. A modern browser with Web Locks and localStorage on a secure context (HTTPS or localhost) is required for mutations. Run `node --test test.mjs` and `node evaluate.mjs` to reproduce checks.

Run recovery processes the local queue. Pause, reload the page and resume from the saved checkpoint. Single step exposes each state transition. Reset replaces only the explicitly synthetic sandbox. Enable the timeout option before resetting to exercise bounded retry and logical backoff. Export downloads the real run state and trace.

## Architecture

`corpus.mjs` → TF-IDF class centroids in `classifier.mjs` → observe/inspect/plan/validate/apply/verify state machine in `engine.mjs` → one JSON checkpoint in localStorage through `app.mjs`.

Thirty-two original synthetic explanations train four class centroids. Twelve separate authored examples evaluate the classifier; these small, related fixtures do not establish generalization. Cosine similarity and margin thresholds are heuristics, not probabilities. There is no LLM or cloud inference. The model selects a hypothesis; deterministic policy checks actual schema, dependency state and receipt identity before acting. A learned prediction alone never grants tool permission.

Tools inspect local queue data, migrate the exact legacy item_id shape, deliver a sandbox outbox record, acknowledge matching receipts and verify effect invariants. No shell, remote network, production queue, credential refresh or real delivery service is connected. The six queue scenarios are synthetic, including an outage and unfamiliar incident; they are not production telemetry.

## Persistence and failures

The pure transition function returns a new state document. An outbox effect and its receipt live in the same document and are saved together. Web Locks serialize mutation across this app's same-origin tabs. A page interruption before saving leaves the previous checkpoint; interruption after saving resumes verification. Replaying the apply tool does not create a second receipt/effect. This is local sandbox idempotency, not a distributed exactly-once guarantee. Browser storage may fail or be cleared; write failures stop execution and are displayed. Local storage is user-editable and must not be treated as a trusted production store.

Inspection failure retries at most three times. Backoff advances logical ticks, not measured network time. A global step budget stops runaway work. Authorization is rechecked immediately before applying a repair; stale healthy inspection cannot override a current outage. Existing operation IDs must match payload identity to be acknowledged.

## Validation and limits

The engine tests check all checkpoint resumptions, replay idempotency, stale proof, receipt conflicts, invalid payloads, blocked auth/unknown incidents, bounded retries and budget exhaustion. They are separate from browser QA. `evaluate.mjs` prints actual classifier fixture results and executed workflow summaries. No commercial deployment, real-world reliability, novel ML algorithm or external performance benchmark is claimed.

All implementation and fixtures in this directory were created on 29 December 2026. No external runtime dependencies or third-party code are included. Established TF-IDF and nearest-centroid methods are used. Scope for future work: a transactional queue adapter, independently collected incident corpus and human-reviewed policies before any production connection.

## Command-line walkthrough

Run node cli.mjs --checkpoint ./run.json --fault --steps 7 to execute seven transitions and save a new synthetic checkpoint. Then run node cli.mjs --checkpoint ./run.json --resume to continue. Existing files are not overwritten unless --resume is explicit. Each transition saves a temporary document and renames it before printing its trace. This local-file runner is inspectable without a browser and is separate from browser persistence QA.

