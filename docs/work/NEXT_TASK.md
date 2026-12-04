# Next: review installed-use feedback for Mobile 3.5.9 if reported

- Task ID: `stable-closeout`
- Bounded slice: `mobile-359-installed-feedback`
- Objective: Reproduce a reported banner regression against the exact installed Mobile release.
- Why next: Publication readback and injected public-page checks passed. Installed-device behavior remains unverified.
- Scope: The native list headline and article reply ad slots.
- Expected transition: If feedback arrives, identify the installed version, page state and affected slot before changing source.
- Stop/replan: Start only if there is new feedback or a separately requested check.

```dcuf-next-action
{"id":"mobile-359-installed-feedback","stageId":"stable-closeout","requiredDependencies":[{"id":"governing-policy","path":"AGENTS.md","mode":"LIVE","sha256":null},{"id":"current-state","path":"docs/work/CURRENT_STATE.md","mode":"LIVE","sha256":null},{"id":"publication-receipt","path":"verification/receipts/2026-12-04-stable-359-publication.json","mode":"FROZEN","sha256":"6976a611e6f4396a049811e3c3b824f6ff64459b943e85c4754b95cb015248c9"}],"requiredDecisions":["published-baseline"],"decisions":[{"id":"published-baseline","status":"ADOPTED","source":"docs/work/CURRENT_STATE.md","boundary":"Use the verified Mobile 3.5.9 bytes as the reference for banner feedback."}],"hazards":[{"id":"installed-environment-variation","effect":"The public Chrome probe uses a GM shim. Recheck the actual installed script and slot when following up on device feedback.","status":"ACTIVE"}],"localEvidence":[],"qualificationScope":"CONTINUITY_ONLY","workSuccessCertified":false}
```
