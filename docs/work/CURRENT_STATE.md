# DCUF current situation

## Current execution

- Active plan: Mobile 3.5.9 is published and verified. Retain the public release as the baseline for installed-use feedback. PC remains at 2.0.1.
- Workspace path: `.` (private prompt supplies exact worktree). Preserve debug.log unread/unstaged.
- Active stage: `stable-closeout`; next action `mobile-359-installed-feedback`.
- Source state: Source checkpoint base HEAD `ecf7acf58be42b6961d91236ccf40ee61e2207fb` on `codex/ui-port-boundary`. The `mobile-v3.5.9` tag and `Mobile` reached `643bc79d0d90d928dae211ce12711ba3d222365a`. Official `main` reached `7fa459832741f8eabdfa8eaa7438d170f3b25446` with the mobile version links and unchanged PC script bytes.
- Candidate fingerprint: `810c61f8478e65011f02cafa613cc4f9fba4b0961c3f1b50e6226eb4d5e397ad`
- Current stage receipt: `verification/receipts/2026-12-04-stable-359-publication.json` SHA-256 `6976A611E6F4396A049811E3C3B824F6FF64459B943E85C4754B95CB015248C9`.
- Current artifact: Mobile 3.5.9 C4EF90AB979C73644E28D252C164E19266F96A55268DE4911A66F30719079335 and PC 2.0.1 79496F269741C99D77B7C2581F35EBA16D2769AD59A7091DE965808F0B265954. The guarded Chrome Testbed passed both banner cases. A GET/HEAD-only public gallery probe at 980px injected the exact 3.5.9 bytes using a GM shim and confirmed both ads hidden while paging, search, the article and comments remained visible.
- Historical coverage: The 3.5.8 checkpoint retains prior scroll, popup, preview, shortcut, native drawer and picker evidence. Its installed-extension results bind earlier Mobile bytes.
- Reviewable proposal: Adopted site/index/README and real examples are official. Nickname-fixed writer image is published on main/Mobile and Pages;public hash matches. Latest filename/version policy preserves single-digit components1.9.9→2.0.0.
- Local-only state: `LOCAL_ONLY_EVIDENCE`. `artifacts/mobile-359-public-canary.json` records scoped ad checks and `testbed/artifacts/mobile-359-banner-testbed.json` binds the fixture checks to the published bytes.
- Accepted baseline: Actual adopted memo/current v7 detail,pale paired-ink dark buttons,theme accents,inline services/categories and list-only unified plate/original scroll direction. Writer two independent media/HTML and font/link rows;phone nickname uses2 columns/readonly44px reserve. PC keeps native host layout.
- Last current audit: UNKNOWN for broad formal acceptance. The Mobile 3.5.9 official publication is independently verified.
- Blockers: None for the Mobile 3.5.9 publication.
- Pending live checks: Popup animation timing and preview tracking in the installed user environment remain to be confirmed.

```dcuf-current-artifacts
{"schemaVersion":1,"mobile":{"sha256":"C4EF90AB979C73644E28D252C164E19266F96A55268DE4911A66F30719079335"},"pc":{"sha256":"79496F269741C99D77B7C2581F35EBA16D2769AD59A7091DE965808F0B265954"}}
```

## Pending real-use feedback —2026-11-03

Historical diagnosis below initiated this batch. The user subsequently authorized implementation of every item plus compact shared headers and reply-thread boundaries;ARTICLE_COMMENT_POPUP_REPAIRS.md owns current status. The old hold and unchanged-runtime statements are superseded.

- ADOPTED/implemented,pending final review:compact two-row article header on one very pale theme-tinted surface. Group title/headtext,then author/date and existing scrap/stats. Put the single separator below the complete metadata row;share the body's left baseline and remove stacked native/new top spacing. Long titles wrap;do not freeze a height or add factual content/actions.
- REPAIRED in current candidate,scoped checks:reply nickname moves right. Native reply_info > addbox is not projected as the content stack;its floated800px body displaces the inline author. Native-shaped replay placed body atx91 and author atx913.
- REPAIRED in current candidate,scoped checks:reply textarea stays927px inside a1343px input box because native small-form CSS remains. Previous checks proved containment only,not filling available width. Treat host visual fixed width as replaceable presentation,not an immutable behavior contract.
- ADOPTED/implemented:FAB should use the same pale common-button material as the other current controls. The previous dark-tint/white-ink exception is superseded for the next design;the current candidate uses common pale primary material.
- REPAIRED in current candidate,scoped checks:original900px article content starts at its container's left;development auto inline margins center it318px inward. Restore container positioning while preserving the author's explicit text/image alignment.
- REPAIRED in current candidate,scoped checks:comment last-row border plus native paging top border produce two lines;new row/date stacking,padding and footer spacing overexpand short/image-text comments. Keep one purposeful separator and content-sized height;do not shrink authored sticker art to mask spacing.
- REPAIRED in current candidate,scoped checks:category overflow popup is detached from its moved arrow;related-gallery popup is detached from its trigger. Qualify original popup containing block/anchor,scroll and wide-page changes together.
- REPAIRED in current candidate,scoped checks:comment nickname menu first exposes/flashes the native window and then appears far from its clicked author. Trace native opening coordinates and first-paint/owner timing;do not silently hide it or add a new portal/observer before diagnosis.


## Draft-complete checkpoint — 2026-10-21

- User-requested milestone: **초안 완성 / draft complete**, immediately before the actual UI replacement pilot. Code baseline: `b89f3ae26bb216ad39f1202fcb1c0cc738b3348b`; Mobile478A and PC C14D are the historical milestone artifacts; the broader repair artifact was1677; current follow-up identity is recorded above.
- Completed scope: Initial UI/function source separation, including the header closeout, and the diagnosed UI defect repairs within the recorded evidence scopes. `verification/receipts/2026-10-21-header-source-separation.json` and the progress routes below retain their actual checks and limits.
- Historical milestone: the four bounded header pilot scenarios and the first Concept01 prototype are now closed in their own receipts. Continue only from the current next action; all-child visual completion, six mixed criteria and raw admission remain separate.
- Resume via INDEX → CURRENT/NEXT; this historical draft milestone does not supply another task.

## Meaningful progress retained

These are scoped recorded results with explicit runtime identities. The composition row is478A coverage; palette3BC9 and older FD58 rows retain their historical scopes. Reuse only while direct runtime/oracle/fixture/harness/toolchain inputs are unchanged; global proof/continuity identities need their own qualification.

| Adopted result | Evidence route and limits |
| --- | --- |
| Real header layout trial implemented; native controls remain in place. | HEADER_LAYOUT_REDESIGN.md/current receipt: final144 mobile,8 layout,5 scroll,10 public images and actual-extension4+4. Larger title card costs height; all-child visuals remain separate. |
| Concept01 prototype and direction-aware original toolbar implemented. | CONCEPT01_TRIAL.md/current receipt: final144 mobile,26 PC,5 scroll contexts and actual-extension candidate4; separate readiness/palette prerequisites. Remaining child visuals are not approved. |
| Comment outer frame removed; four header replacement scenarios demonstrated on9889. | HEADER_REPLACEABILITY_PILOT.md + current receipt:12 comment contexts/30 fresh variant contexts, unchanged non-presenter bytes/native input/storage/resources,−80px negative and exact restore. Build-time header scope only. |
| Reported native UI batch and centered paging repaired. | UI_LIVE_REGRESSION_REPAIR.md:1677 broad repair (mobile144,203 focused checks, four semantic comparisons,16 image pairs, actual TM startup4+4);08BC paging follow-up (14/266). Each receipt keeps its own runtime scope. |
| UI/function source separation, including header, closed. | HEADER_SEPARATION_CLOSEOUT.md:38 boundaries, generated CSS/pure factories and body/layout checks;478A source evidence. Six mixed visual criteria/51 priorities remain, with no registry promotion. |
| Historical exact header qualification retains contrary evidence. | HEADER_STAGE_ADMISSION.md / HEADER_EXIT_QUALIFICATION.md / HEADER_CASCADE_FINALIZATION.md adjudicate only their478A raw palette failure. Their false-completion controls and live limits remain historical; no certificate for9889 follows. |
| Native header layout/palette repairs and phase ownership retained. | HEADER_COMPOSITION_REPAIR.md / HEADER_PALETTE_BATCH.md:3BC9→478A scoped CSS changes and preservation/native evidence;980 primary and390 stress stay distinct. No old inherited defect or blocker is silently revived. |
| Earlier15 integrated defects repaired within their scope. | UI_ALL_REPAIRS.md:FD58 mobile143, PC26, host11; published-control semantic comparisons and77 image pairs. These are historical fixture/state scopes, not all128 child states. |
| Early resets and typea applicability are retained for causal reasons. | HEADER_EARLY_RESET_ADMISSION.md rejects removal (142/143); HEADER_TYPEA_APPLICABILITY.md retains tested native context/unsupported paths. Frozen ledgers and phase contracts remain; do not delete them based only on source purity. |
| Actual extension testing works through an isolated reproducible route. | docs/live-site-canary.md: installed Chrome + official pinned TM5.5.0, fresh profiles and replay/cleanup. Parent successful runs are exact-runtime scopes. A missing public comment container is not a global capability/POST blocker. |
| Complete review inventory and chosen unified design remain routed. | UI_REVIEW_CHECKLIST.md has128 children/11 families. UI_DESIGN_REFERENCES.md binds Concept01; UI_REPLACEABILITY_VALIDATION.md governs its integrated trial. The bounded header pilot and first Concept01 prototype are complete; all-child visual approval is not. |
| User phone environment measured and adopted. | PHONE_VIEWPORT_PROFILE.md retains screen412/layout980/scale0.420684/DPR2.625 and proxy/input gaps.390/412 layout is stress. Remeasure only for changed device/settings, contrary evidence or a specific unresolved need. |
| Continuity/checkpoint cost is bounded. | VERIFICATION_EFFICIENCY.md + docs/checkpoint-workflow.md: exact continuity-only diffs use four document checks; unknown/runtime/mixed changes keep all repository validation. Checkpoint/CI scope is not product acceptance. |

## Resume discipline

Read INDEX → CURRENT/NEXT, fresh root/branch/HEAD/status and continuity inspector. Retrieve detail only for the action. VERIFICATION_EFFICIENCY.md owns proportional checks and the short do-not-revive record; historical proposals never become active by age or repetition. Checkpoint CI proves its own narrow scope, not product acceptance.
