# Next: version the mobile banner fix for official publication

- Task ID: `stable-closeout`
- Bounded slice: `mobile-banner-release-version`
- Objective: Obtain authorization for the next mobile version and bind its exact build for publication.
- Why next: The current banner fix was built at development version 3.5.8, whose official tag is already published.
- Scope: Mobile only. Follow the trusted main workflow and required environment approval.
- Expected transition: Once the version is authorized, fresh-check source and official refs, then build and validate that exact artifact.
- Stop/replan: A version change requires explicit authorization.

```dcuf-next-action
{"id":"mobile-banner-release-version","stageId":"stable-closeout","requiredDependencies":[{"id":"governing-policy","path":"AGENTS.md","mode":"LIVE","sha256":null},{"id":"current-authorization","path":"docs/work/CURRENT_STATE.md","mode":"LIVE","sha256":null},{"id":"versions","path":"build/targets.json","mode":"LIVE","sha256":null}],"requiredDecisions":["fresh-version"],"decisions":[{"id":"fresh-version","status":"ADOPTED","source":"docs/work/CURRENT_STATE.md","boundary":"The existing published version is immutable. A new version requires explicit authorization."}],"hazards":[{"id":"stale-release-evidence","effect":"Earlier extension evidence names the pre-fix artifact; bind release validation to the exact new artifact.","status":"ACTIVE"}],"localEvidence":[],"qualificationScope":"CONTINUITY_ONLY","workSuccessCertified":false}
```
