# Next: publish Mobile 3.5.9

- Task ID: `stable-closeout`
- Bounded slice: `mobile-359-official-publication`
- Objective: Publish the authorized Mobile 3.5.9 banner fix and verify the canonical userscript and Release checksum.
- Why next: The 3.5.9 build passed the scoped Testbed and public-page ad checks.
- Scope: Mobile only. Preserve the published PC 2.0.1 bytes. Use the trusted main workflow and its environment approval.
- Expected transition: Qualify the exact checkpoint CI, recheck official refs and dispatch the source-bound workflow.
- Stop/replan: Ref drift, a changed artifact or a failed check invalidates publication preparation.

```dcuf-next-action
{"id":"mobile-359-official-publication","stageId":"stable-closeout","requiredDependencies":[{"id":"governing-policy","path":"AGENTS.md","mode":"LIVE","sha256":null},{"id":"current-authorization","path":"docs/work/CURRENT_STATE.md","mode":"LIVE","sha256":null},{"id":"versions","path":"build/targets.json","mode":"LIVE","sha256":null}],"requiredDecisions":["mobile-359-only"],"decisions":[{"id":"mobile-359-only","status":"ADOPTED","source":"docs/work/CURRENT_STATE.md","boundary":"Publish Mobile 3.5.9 and retain PC 2.0.1."}],"hazards":[{"id":"stale-release-evidence","effect":"Use the exact 3.5.9 evidence and recheck the expected official ref heads before dispatch.","status":"ACTIVE"}],"localEvidence":[],"qualificationScope":"CONTINUITY_ONLY","workSuccessCertified":false}
```
