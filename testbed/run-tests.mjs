import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { startServer } from './server/server.mjs';
import {
    assert,
    assertNoRuntimeErrors,
    createRawPage,
    createTestPage,
    getDiagnostics,
    getMetrics,
    launchBrowser,
    storageKeys,
    testbedDir,
    waitForFiltered,
    waitForHidden,
    waitForSettled
} from './harness/runner-utils.mjs';
import { resolveBuiltUserscript } from './harness/userscript-loader.mjs';
import { captureBodyPhase, validateBodyPhase } from './header-drawer-body-contract.mjs';
import { runCommentRepairContract } from './ui-repair-comment-contract.mjs';
import { runListRepairContract } from './ui-repair-list-contract.mjs';
import { runArticleRepairContract } from './ui-repair-article-contract.mjs';
import { runDialogRepairContract } from './ui-repair-dialog-contract.mjs';
import { runLiveControlContract } from './ui-live-control-contract.mjs';
import { runB1ContentContract } from './ui-b1-content-contract.mjs';
import { runB1ImageCommentsContract, runB1CommentActionsContract } from './ui-b1-image-comments-contract.mjs';
import { runB1ArticleActionsContract } from './ui-b1-article-actions-contract.mjs';
import { runSurfaceObservationContract } from './harness/surface-observation-contract.mjs';
import { runB1GallerySearchContract } from './ui-b1-gallery-search-contract.mjs';
import { runB1PasswordContract } from './ui-b1-password-contract.mjs';
import { runB1FormHeaderContract } from './ui-b1-form-header-contract.mjs';
import { runB1WriteShellContract } from './ui-b1-write-shell-contract.mjs';
import { runControlMaterialContract, renderedLabelContrast } from './ui-control-material-contract.mjs';
import { runGaejukContract } from './ui-gaejuk-contract.mjs';
import { runB1EditorMenuContract } from './ui-b1-editor-menu-contract.mjs';
import { runOwnedGlassContract } from './ui-b1-owned-glass-contract.mjs';
import { runOwnedConditionalContract } from './ui-b1-owned-conditional-contract.mjs';
import { runOwnedInputContract } from './ui-b1-owned-input-contract.mjs';
import {runShortcutFeedbackContract,runPageFeedbackContract,runBadgeFeedbackContract,runPreviewFeedbackContract} from './ui-user-feedback-contract.mjs';
import {runArticleFollowupContract,runHeaderFollowupContract,runHeaderResumeContract,runAuthorPlacementFollowup,runFabMaterialFollowup} from './ui-article-followup-contract.mjs';
import {runPreviewSanitizerContract,runPreviewNativeMovieContract} from './ui-preview-media-contract.mjs';
import {runCategoryPickerContract} from './ui-category-picker-contract.mjs';
import { runLoginEntryContract } from './ui-b1-login-contract.mjs';
import { runConveniencePresentationContract, runRecommendationSpacingContract } from './ui-b1-convenience-contract.mjs';
import { runNativeAuthorContract } from './ui-b1-native-author-contract.mjs';
import { runNativeSettingsContract } from './ui-b1-native-settings-contract.mjs';
import { runMemoWorkbenchContract } from './ui-b1-memo-workbench-contract.mjs';
import { runMemoPaletteContract } from './ui-b1-memo-palette-contract.mjs';
import { runListV7Contract, runListV7PaletteContract } from './ui-b1-list-v7-contract.mjs';
import { runArticleV7Contract, runArticleV7PaletteContract, runArticleV7ContrastOracleContract } from './ui-b1-article-v7-contract.mjs';
import { runArticleAttachmentContract, runRecommendationSeparatorContract } from './ui-article-attachment-contract.mjs';
import {runWriterV7Contract,runWriterV7PaletteContract,runWriterNicknamePhoneContract} from './ui-b1-write-v7-contract.mjs';
import {runManagementV7Contract,runManagementV7PaletteContract} from './ui-owned-management-v7-contract.mjs';
import {runManagementChildrenV7Contract,runManagementChildrenV7PaletteContract} from './ui-owned-management-children-v7-contract.mjs';
import {runMenuSelectionV7Contract,runMenuV7PaletteContract,runMenuV7OriginalActionsContract} from './ui-owned-menu-selection-v7-contract.mjs';
import {runFilterV7Contract,runFilterV7PaletteContract} from './ui-filter-settings-v7-contract.mjs';
import {runPaletteConvenienceV7Contract,runPaletteV7ColorContract} from './ui-palette-convenience-v7-contract.mjs';
import {runPopupBatchHeader,runPopupBatchActions,runPopupBatchEditor} from './ui-popup-batch-v7-contract.mjs';
import {runResidualSettings,runResidualForms,runResidualLogin} from './ui-native-residual-v7-contract.mjs';
import {runDcconLiveShape} from './ui-dccon-live-shape-contract.mjs';
import {runAccountPickerContract} from './ui-account-picker-contract.mjs';
import {runConditionalChildren} from './ui-conditional-children-contract.mjs';
import {runResidualChildren} from './ui-residual-children-contract.mjs';
import {runDarkMaterialFamilyContract,runMemoRowSurfaceContract} from './ui-b1-dark-material-contract.mjs';
import {runPcMaterialPortContract} from './ui-pc-material-port-contract.mjs';

const args = new Set(process.argv.slice(2));
const selectedGroup = process.argv.includes('--group') ? process.argv[process.argv.indexOf('--group') + 1] : null;
const selectedName = process.argv.includes('--filter') ? process.argv[process.argv.indexOf('--filter') + 1] : null;
const excludedName = process.argv.includes('--exclude-filter') ? process.argv[process.argv.indexOf('--exclude-filter') + 1] : null;
const headed = args.has('--headed');
const requestedTarget = String(process.env.DCUF_TESTBED_TARGET || '').trim().toLowerCase();
if (requestedTarget && !['mobile', 'pc'].includes(requestedTarget)) {
    throw new Error(`Unsupported DCUF_TESTBED_TARGET: ${requestedTarget}`);
}
const isPcUserscript = requestedTarget === 'pc'
    || (!requestedTarget && /dcinside_user_filter/i.test(process.env.DCUF_TESTBED_USERSCRIPT || ''));
const activeTarget = isPcUserscript ? 'pc' : 'mobile';
const tests = [];
const performanceReports = [];
const writeLayoutReports = [];
const testResults = [];
const test = (name, group, run, targets = ['mobile', 'pc']) => tests.push({ name, group, run, targets });
test('User feedback: shortcut capture and actual launcher', 'functional', async()=>runShortcutFeedbackContract({browser,server,target:activeTarget}));
test('User feedback: full-width pages category arrow and glass menu', 'functional', async()=>runPageFeedbackContract({browser,server}), ['mobile']);
test('Article followup: native reply geometry title metadata and sticker density', 'functional', async()=>runArticleFollowupContract({browser,server}), ['mobile']);
test('Header followup: exploration utilities anchored categories and scroll reuse', 'functional', async()=>runHeaderFollowupContract({browser,server}), ['mobile']);
test('Header resume: suspended rendering restores rolled-back header owners before ready', 'boot', async()=>runHeaderResumeContract({browser,server}), ['mobile']);
test('Author followup: first-frame material and actual containing-block placement', 'functional', async()=>runAuthorPlacementFollowup({browser,server}), ['mobile']);
test('FAB followup: common paired material and fourteen palettes in both themes', 'functional', async()=>runFabMaterialFollowup({browser,server}), ['mobile']);
test('Preview media: native body lazy images and safe direct controls', 'functional', async()=>runPreviewSanitizerContract({browser,server}), ['mobile']);
test('Preview media: native movie acquisition and read-only fallback', 'functional', async()=>runPreviewNativeMovieContract({browser,server}), ['mobile']);
test('Header category: inline native destinations overflow and refresh', 'functional', async()=>runCategoryPickerContract({browser,server}), ['mobile']);
test('User feedback: native badge sprites and image fallback', 'functional', async()=>runBadgeFeedbackContract({browser,server}), ['mobile']);
test('User feedback: transmitting preview and borderless original link', 'functional', async()=>runPreviewFeedbackContract({browser,server}), ['mobile']);
test('B1 native settings: six native interiors retain glass geometry and actions', 'functional', async()=>runNativeSettingsContract({browser,server}), ['mobile']);
test('B1 memo workbench: selected composition preserves native actions', 'functional', async()=>runMemoWorkbenchContract({browser,server}), ['mobile']);
test('B1 memo palette: all accent roles follow the palette dialog', 'functional', async()=>runMemoPaletteContract({browser,server}), ['mobile']);
test('B1 list v7: plain controls and responsive material', 'functional', async()=>runListV7Contract({browser,server}), ['mobile']);
test('B1 list v7 palette: real dialog drives every primary and underline', 'functional', async()=>runListV7PaletteContract({browser,server}), ['mobile']);
test('B1 article v7: memo finish and contained native composers', 'functional', async()=>runArticleV7Contract({browser,server}), ['mobile']);
test('B1 article v7 palette: actual dialog updates native primary roles', 'functional', async()=>runArticleV7PaletteContract({browser,server}), ['mobile']);
test('B1 article v7 contrast oracle: glyph mask retains mixed-background failures', 'functional', async()=>runArticleV7ContrastOracleContract({browser}), ['mobile']);
test('Article attachments: filenames wrap without reading-font collisions', 'functional', async()=>runArticleAttachmentContract({browser,server}), ['mobile']);
test('Article actions: native dark paint has no repeated separators', 'functional', async()=>runRecommendationSeparatorContract({browser,server}), ['mobile']);
const mobileTest = (name, group, run) => test(name, group, run, ['mobile']);
// Historical quick-write assertions remain unregistered until the related
// workstream closes; the production feature itself has been removed.
const obsoleteMobileTest = () => {};
const pcTest = (name, group, run) => test(name, group, run, ['pc']);
pcTest('PC v7 port: reuse adopted material without native host styling', 'functional', runPcMaterialPortContract);
const statsStorage = {
    [storageKeys.threshold]: 10,
    [storageKeys.ratioEnabled]: false,
    [storageKeys.personalEnabled]: true,
    [storageKeys.personalList]: { uids: [], nicknames: [], ips: [] }
};
const noStatsStorage = { ...statsStorage, [storageKeys.threshold]: 0 };
mobileTest('Gaejuk nuisance: exact native targets, late states, clicks and authored media', 'functional', runGaejukContract);

// Color contracts sample the settled theme, independent of frame scheduling.
async function settleThemeTransitions(page) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.waitForFunction(() => !document.getAnimations().some(animation =>
        animation instanceof CSSTransition && animation.playState === 'running'));
}

mobileTest('live native controls: palette category sprites comment and action ownership', 'functional', runLiveControlContract);
mobileTest('B1 content: native picker isolation glass and original input', 'functional', runB1ContentContract);
mobileTest('B1 glass: ordinary neutral backing through actual scrim', 'functional', runOwnedGlassContract);
mobileTest('B1 management v7: composition and original unsaved controls', 'functional', runManagementV7Contract);
mobileTest('B1 management children v7: material geometry and native controls', 'functional', runManagementChildrenV7Contract);
mobileTest('B1 management children v7: palette preview save and cancel', 'functional', runManagementChildrenV7PaletteContract);
mobileTest('B1 menu v7: selection size material and original controls', 'functional', runMenuSelectionV7Contract);
mobileTest('B1 menu v7: palette preview save and cancel', 'functional', runMenuV7PaletteContract);
mobileTest('B1 menu v7: original block image-author and scale actions', 'functional', runMenuV7OriginalActionsContract);
mobileTest('B1 filter v7: grouped options material and geometry', 'functional', runFilterV7Contract);
mobileTest('B1 filter v7: palette preview save and cancel', 'functional', runFilterV7PaletteContract);
mobileTest('B1 palette convenience v7: material groups clearance and lazy styles', 'functional', runPaletteConvenienceV7Contract);
mobileTest('B1 palette convenience v7: fourteen palettes and readable roles', 'functional', runPaletteV7ColorContract);
mobileTest('B1 popup batch v7: header detail and action-edge clearance', 'functional', runPopupBatchHeader);
mobileTest('B1 popup batch v7: article and picker material', 'functional', runPopupBatchActions);
mobileTest('B1 popup batch v7: editor selection and quiet controls', 'write', runPopupBatchEditor);
mobileTest('B1 residual v7: native settings and author actions', 'functional', runResidualSettings);
mobileTest('B1 DCCon live shape: title pack strip media and original controls', 'functional', runDcconLiveShape);
mobileTest('B1 account picker: toolbar native favorites management and guest password', 'functional', runAccountPickerContract);
mobileTest('B1 conditional children: detail bigcon and image password', 'functional', runConditionalChildren);
mobileTest('B1 residual children: native folders and writer dialogs', 'functional', runResidualChildren);
mobileTest('B1 residual v7: password and leave confirmations', 'write', runResidualForms);
mobileTest('B1 residual v7: login paired primary', 'functional', runResidualLogin);
mobileTest('B1 dark refinement: shared material consumers', 'functional', runDarkMaterialFamilyContract);
mobileTest('B1 dark refinement: memo rows and quiet auxiliaries', 'functional', runMemoRowSurfaceContract);
mobileTest('B1 management v7: palette preview save and cancel', 'functional', runManagementV7PaletteContract);
mobileTest('B1 owned panels: readable conditional feedback and nested state', 'functional', runOwnedConditionalContract);
mobileTest('B1 owned inputs: shortcut headtext author backup and size children', 'functional', runOwnedInputContract);
mobileTest('B1 login: isolated original native form and theme entry', 'functional', runLoginEntryContract);
mobileTest('B1 native author: original menu memo palette and nested pointer paths', 'functional', runNativeAuthorContract);
mobileTest('B1 finish: preview draft material and original controls', 'functional', runConveniencePresentationContract);
mobileTest('B1 finish: recommendation card inset and proportion', 'functional', runRecommendationSpacingContract);
mobileTest('B1 image comments: full native composer parity and lifecycle', 'functional', runB1ImageCommentsContract);
mobileTest('B1 comment actions: native delete and nickname clear finish', 'functional', runB1CommentActionsContract);
mobileTest('B1 article actions: native popup glass and nested forms', 'functional', runB1ArticleActionsContract);
mobileTest('surface observation captures native root and ancestor CSS without mutation', 'functional', runSurfaceObservationContract);
mobileTest('B1 gallery search: native door children and header layers', 'functional', runB1GallerySearchContract);
mobileTest('B1 password pages: glass and original native form actions', 'write', runB1PasswordContract);
mobileTest('B1 form header: reuse list chrome without list runtime', 'write', runB1FormHeaderContract);
mobileTest('B1 write shell: shared header and native editor preservation', 'write', runB1WriteShellContract);
mobileTest('B1 writer v7: adopted composition and native nickname states', 'write', runWriterV7Contract);
mobileTest('B1 writer v7: phone nickname text and password containment', 'write', runWriterNicknamePhoneContract);
mobileTest('B1 writer v7: actual palette preview save and cancel', 'write', runWriterV7PaletteContract);
mobileTest('B1 controls: common material transmission and fixed popup coordinates', 'write', runControlMaterialContract);
mobileTest('B1 editor menus: glass and original reachable controls', 'write', runB1EditorMenuContract);

mobileTest('confirmed UI repair: native comment composer cascade and original input', 'functional', runCommentRepairContract);
mobileTest('confirmed UI repair: list author media search paging and write controls', 'functional', runListRepairContract);
mobileTest('confirmed UI repair: article metadata scrap media and recommendation', 'functional', runArticleRepairContract);
test('confirmed UI repair: shared dialog backdrops widths and headtext row', 'functional', context => runDialogRepairContract({ ...context, target: activeTarget }));

mobileTest('header recommendation final top is stable across mixed resize and replacement', 'functional', async ({ browser, server }) => {
    const cases = [
        { mixed: true }, { mixed: true, dark: true },
        { mixed: true, short: true }, { mixed: true, short: true, dark: true },
        { short: true }, {}, { mixed: true, tall: 350 }, { tall: 650 }
    ];
    for (const scenario of cases) {
        const session = await createTestPage(browser, server.baseUrl, {
            viewport: scenario.short ? { width: 390, height: 480 } : { width: 1280, height: 900 },
            storage: { [storageKeys.threshold]: 0, [storageKeys.ratioEnabled]: false }
        });
        try {
            const page = session.page;
            await session.goto(scenario.mixed ? '/mgallery/board/lists?id=test' : '/board/lists?id=test');
            if (scenario.dark) await page.evaluate(() => window.__dcufFixture.toggleDark(true));
            await page.evaluate(tall => {
                const wrap = document.createElement('div'); wrap.className = 'issue_wrap';
                // Sampled native shape, also used by the owned-shell differential.
                wrap.innerHTML = '<div class="issuebox gallery_box"><section id="gall_top_recom" class="concept_wrap"><div class="pageing_box"><button type="button" class="btn_bluenext">다음</button></div><ul class="concept_txtlist"><li><a href="/board/view?id=test&no=1001">추천글</a></li></ul></section></div>';
                document.querySelector('#container article').prepend(wrap);
                const recom = wrap.querySelector('#gall_top_recom');
                if (tall) recom.style.height = `${tall}px`;
                window.__finalTopCalls = 0;
                recom.querySelector('button').addEventListener('click', () => window.__finalTopCalls++);
                window.__finalTopSaved = {
                    recom, parent: recom.parentNode, next: recom.nextSibling,
                    gm: JSON.stringify(window.__dcufTestbedGM.snapshot().values),
                    writes: window.__dcufTestbedGM.snapshot().writes.length
                };
                window.__dcufHeaderDrawerHostAdapter.refresh();
            }, scenario.tall);
            await page.locator('#dcuf-testbed-controls').evaluate(el => { el.style.display = 'none'; });
            await page.waitForFunction(() => window.__dcufHeaderDrawerHostAdapter?.snapshotResources().mutationSubscribers === 1
                && document.querySelector('.dcuf-header-drawer__toggle'));
            const settle = () => page.waitForFunction(() => {
                const m = window.__dcufTestbedMetrics.snapshot();
                return m.activeTimeouts === 0 && m.activeAnimationFrames === 0 && m.activeIntervals === 0
                    && document.getAnimations().every(a => a.playState !== 'running');
            });
            await settle();
            await page.evaluate(() => {
                ['--dcuf-header-native-door-left', '--dcuf-header-native-door-top', '--dcuf-header-native-recom-top']
                    .forEach((name, i) => document.body.style.setProperty(name, `${17 + i * 6}px`, 'important'));
                window.__traceFinalTopRefresh = () => {
                    const style = document.body.style, recom = document.querySelector('#gall_top_recom');
                    const set = style.setProperty, rect = recom.getBoundingClientRect;
                    const setDescriptor = Object.getOwnPropertyDescriptor(style, 'setProperty');
                    const rectDescriptor = Object.getOwnPropertyDescriptor(recom, 'getBoundingClientRect');
                    const trace = [];
                    Object.defineProperty(style, 'setProperty', { configurable: true, value(name, value, priority = '') {
                        if (name === '--dcuf-header-native-recom-top') trace.push(['write', value]);
                        return set.call(this, name, value, priority);
                    } });
                    Object.defineProperty(recom, 'getBoundingClientRect', { configurable: true, value() {
                        const r = rect.call(this); trace.push(['read', r.height]); return r;
                    } });
                    try { window.__dcufHeaderDrawerHostAdapter.refresh(); }
                    finally {
                        if (setDescriptor) Object.defineProperty(style, 'setProperty', setDescriptor); else delete style.setProperty;
                        if (rectDescriptor) Object.defineProperty(recom, 'getBoundingClientRect', rectDescriptor); else delete recom.getBoundingClientRect;
                    }
                    const r = recom.getBoundingClientRect(), issue = document.querySelector('.issue_contentbox');
                    const body = document.querySelector('.dcuf-header-drawer__body').getBoundingClientRect();
                    return { trace, rect: [r.x, r.y, r.width, r.height], issueBottom: issue?.getBoundingClientRect().bottom ?? null,
                        bodyTop: body.top, viewport: [innerWidth, innerHeight], top: style.getPropertyValue('--dcuf-header-native-recom-top') };
                };
            });
            const check = async () => {
                const observed = await page.evaluate(() => window.__traceFinalTopRefresh());
                const writes = observed.trace.filter(entry => entry[0] === 'write');
                assert.ok(writes.length <= 1, `recommendation top must be written at most once per refresh: ${JSON.stringify(observed)}`);
                const preferred = observed.issueBottom === null ? Math.max(12, Math.round(observed.bodyTop)) : Math.ceil(observed.issueBottom + 8);
                const expected = Math.max(12, Math.min(preferred, observed.viewport[1] - Math.ceil(observed.rect[3]) - 12));
                assert.equal(observed.top, `${expected}px`, 'final recommendation clamp');
                assert.equal(observed.rect[1], expected, 'native final top');
                assert.equal(observed.rect[2], Math.min(640, observed.viewport[0] - 24), 'unchanged native width');
                assert.ok(writes.every(entry => entry[1] === observed.top), 'never write an intermediate recommendation top');
                if (writes.length) assert.equal(observed.trace[0][0], 'read', 'measure native height before final top write');
                validateBodyPhase(await page.evaluate(captureBodyPhase));
                await settle();
            };
            await page.locator('.dcuf-header-drawer__toggle-label').click();
            await check();
            await page.locator('#gall_top_recom button').click();
            assert.equal(await page.evaluate(() => window.__finalTopCalls), 1, 'original recommendation pointer action');
            await page.evaluate(() => {
                const content = document.createElement('div'); content.style.height = '37px';
                document.querySelector('.dcuf-header-drawer__body-inner').append(content);
            });
            await page.setViewportSize({ width: 390, height: 480 });
            await check();
            await page.setViewportSize({ width: 1280, height: 900 });
            await check();
            assert.equal(await page.evaluate(() => {
                const s = window.__finalTopSaved, n = document.querySelector('#gall_top_recom');
                return s.recom === n && s.parent === n.parentNode && s.next === n.nextSibling;
            }), true, 'original native identity and topology');
            await page.evaluate(() => {
                const old = document.querySelector('#gall_top_recom'), next = old.cloneNode(true);
                next.style.height = '260px'; old.replaceWith(next);
            });
            await check();
            await page.locator('.dcuf-header-drawer__toggle').focus();
            await page.keyboard.press('Enter');
            assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('.dcuf-header-drawer__toggle')), true);
            assert.equal(await page.locator('.dcuf-header-drawer').getAttribute('data-open'), '0');
            await page.evaluate(() => window.__dcufHeaderDrawerHostAdapter.dispose());
            await settle();
            const final = await page.evaluate(() => {
                const s = window.__finalTopSaved, gm = window.__dcufTestbedGM.snapshot();
                return { unchanged: s.gm === JSON.stringify(gm.values) && s.writes === gm.writes.length,
                    resources: window.__dcufHeaderDrawerHostAdapter.snapshotResources(),
                    vars: ['--dcuf-header-native-door-left', '--dcuf-header-native-door-top', '--dcuf-header-native-recom-top']
                        .map(name => [document.body.style.getPropertyValue(name), document.body.style.getPropertyPriority(name)]) };
            });
            assert.equal(final.unchanged, true);
            assert.ok(Object.values(final.resources).every(v => v === 0 || v === false));
            assert.deepEqual(final.vars, [['17px', 'important'], ['23px', 'important'], ['29px', 'important']]);
            assertNoRuntimeErrors(await getMetrics(page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('boot: 모바일 UID 통계 캐시는 재로드 시 공개 전에 차단하고 서버를 재조회하지 않는다', 'boot', async ({ browser, server }) => {
    const cachedUid = 'safe-comment-2';
    const storage = {
        ...statsStorage,
        [storageKeys.blockedUids]: JSON.stringify({
            [cachedUid]: { ts: Date.now(), sum: 2, post: 1, comment: 1, ratioBlocked: false }
        })
    };
    const session = await createTestPage(browser, server.baseUrl, {
        storage,
        boot: { protectedUids: [cachedUid] }
    });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const result = await session.page.evaluate((uid) => {
            const target = document.querySelector(`[data-uid="${CSS.escape(uid)}"]`)?.closest('li');
            const gm = window.__dcufTestbedGM.snapshot();
            return {
                state: document.documentElement.getAttribute('data-dcuf-boot-state'),
                display: target instanceof HTMLElement ? target.style.display : 'missing',
                frames: window.__dcufBootProbe.snapshot(),
                cacheReads: gm.reads.filter((entry) => entry.key === 'dcinside_blocked_uids').length
            };
        }, cachedUid);
        assert.equal(result.state, 'ready');
        assert.equal(result.display, 'none');
        assert.equal(result.frames.every((frame) => frame.visibleProtectedTargets === 0), true);
        assert.equal(result.cacheReads, 1);
        assert.equal(server.state.uidRequests.some((entry) => entry.uid === cachedUid), false);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('boot: 댓글 장벽 이후의 새 DOM도 최종 동기 필터 뒤에 공개된다', 'boot', async ({ browser, server }) => {
    const cachedUid = 'safe-comment-2';
    const storage = {
        ...statsStorage,
        [storageKeys.blockedUids]: JSON.stringify({
            [cachedUid]: { ts: Date.now(), sum: 2, post: 1, comment: 1, ratioBlocked: false }
        })
    };
    const session = await createTestPage(browser, server.baseUrl, {
        storage,
        gmBehavior: { delayByKey: { [storageKeys.threshold]: 280 } },
        boot: { protectedUids: [cachedUid] }
    });
    try {
        await session.goto('/board/view?id=test&no=1001', { waitForReady: false });
        const hookState = await session.page.evaluate((uid) => {
            const controller = window.__dcufBootController;
            if (!controller) return { hooked: false };
            const frames = [];
            let readyFrames = 0;
            let injected = false;
            const isPaintVisible = (element) => {
                if (!(element instanceof HTMLElement)) return false;
                const style = getComputedStyle(element);
                const bodyStyle = getComputedStyle(document.body);
                const rect = element.getBoundingClientRect();
                return style.display !== 'none'
                    && style.visibility !== 'hidden'
                    && bodyStyle.visibility !== 'hidden'
                    && Number(bodyStyle.opacity) > 0
                    && rect.width > 0
                    && rect.height > 0;
            };
            const sample = () => {
                const target = document.querySelector(`[data-uid="${CSS.escape(uid)}"]`)?.closest('li');
                const state = document.documentElement.getAttribute('data-dcuf-boot-state') || '';
                frames.push({ state, injected, visible: isPaintVisible(target) });
                if (state === 'ready') readyFrames += 1;
                if (readyFrames < 6) requestAnimationFrame(sample);
            };
            requestAnimationFrame(sample);
            const originalNote = controller.note.bind(controller);
            controller.note = (label, detail) => {
                const result = originalNote(label, detail);
                if (label === 'boot.comment-barrier' && !injected) {
                    injected = window.__dcufFixture.rerenderComments({ fresh: true });
                }
                return result;
            };
            window.__dcufFinalCommentFrames = frames;
            return { hooked: true };
        }, cachedUid);
        assert.equal(hookState.hooked, true);
        await session.page.waitForFunction(() => document.documentElement.getAttribute('data-dcuf-boot-state') === 'ready', null, { timeout: 12000 });
        await session.page.waitForFunction(() => (window.__dcufFinalCommentFrames || []).filter((frame) => frame.state === 'ready').length >= 6);
        const result = await session.page.evaluate(() => ({
            frames: window.__dcufFinalCommentFrames,
            display: document.querySelector('[data-uid="safe-comment-2"]')?.closest('li')?.style.display || ''
        }));
        const injectedFrames = result.frames.filter((frame) => frame.injected && frame.state === 'ready');
        assert.equal(injectedFrames.length > 0, true);
        assert.equal(injectedFrames.every((frame) => frame.visible === false), true, JSON.stringify(injectedFrames));
        assert.equal(result.display, 'none');
        assert.equal(server.state.uidRequests.some((entry) => entry.uid === cachedUid), false);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('boot: unrelated page churn does not extend comment quiet and the embedded list commits before reveal', 'boot', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        gmBehavior: { pendingKeys: [storageKeys.threshold] }
    });
    try {
        await session.goto('/board/view?id=test&no=1001', { waitForReady: false });
        const hooked = await session.page.evaluate(() => {
            const controller = window.__dcufBootController;
            if (!controller) return false;
            const notes = [];
            const revealWaitStarts = [];
            const originalNote = controller.note.bind(controller);
            controller.note = (label, detail) => {
                notes.push({ label, detail, at: performance.now() });
                return originalNote(label, detail);
            };
            const uiModule = window.__dcufUIModule;
            if (uiModule && typeof uiModule.waitForInitialRevealReady === 'function') {
                const originalWaitForReveal = uiModule.waitForInitialRevealReady.bind(uiModule);
                uiModule.waitForInitialRevealReady = (timeoutMs) => {
                    revealWaitStarts.push({ timeoutMs, at: performance.now() });
                    return originalWaitForReveal(timeoutMs);
                };
            }

            let active = true;
            const churn = () => {
                if (!active) return;
                const node = document.createElement('i');
                node.className = 'fixture-unrelated-boot-churn';
                document.body.appendChild(node);
                node.remove();
                requestAnimationFrame(churn);
            };
            window.__dcufScopedRevealResult = { notes, revealWaitStarts, reveal: null };
            window.addEventListener('dcuf:boot-ready', () => {
                active = false;
                const listWrap = document.querySelector('.view_bottom .gall_listwrap');
                const originalTable = listWrap?.querySelector('table.gall_list');
                const originalRows = originalTable?.querySelectorAll('tr.ub-content').length || 0;
                const customItems = listWrap?.querySelectorAll('.custom-mobile-list .custom-post-item').length || 0;
                window.__dcufScopedRevealResult.reveal = {
                    transformed: listWrap?.getAttribute('data-ui-transformed') || '',
                    originalInlineDisplay: originalTable?.style.getPropertyValue('display') || '',
                    originalComputedDisplay: originalTable instanceof HTMLElement ? getComputedStyle(originalTable).display : '',
                    originalRows,
                    customItems
                };
            }, { once: true });
            requestAnimationFrame(churn);
            return true;
        });
        assert.equal(hooked, true);
        await session.page.evaluate((key) => window.__dcufTestbedGM.release(key), storageKeys.threshold);
        await session.page.waitForFunction(() => document.documentElement.getAttribute('data-dcuf-boot-state') === 'ready', null, { timeout: 6000 });
        const result = await session.page.evaluate(() => window.__dcufScopedRevealResult);
        const barrier = result.notes.find((entry) => entry.label === 'boot.comment-barrier');
        assert.equal(barrier?.detail?.reason, 'mutation-quiet', JSON.stringify(result.notes));
        assert.equal(Number(barrier?.detail?.attempt) >= 1 && Number(barrier?.detail?.attempt) <= 2, true, JSON.stringify(barrier));
        assert.equal(barrier?.detail?.quietFrameCount, 1, JSON.stringify(barrier));
        assert.equal(barrier?.detail?.maxAttempts, 2, JSON.stringify(barrier));
        assert.equal(result.revealWaitStarts.length, 1, JSON.stringify(result.revealWaitStarts));
        assert.equal(result.revealWaitStarts[0].at <= barrier.at, true, JSON.stringify({ revealWaitStarts: result.revealWaitStarts, barrier }));
        assert.equal(result.reveal?.transformed, 'true', JSON.stringify(result.reveal));
        assert.equal(result.reveal?.originalInlineDisplay, 'none', JSON.stringify(result.reveal));
        assert.equal(result.reveal?.originalComputedDisplay, 'none', JSON.stringify(result.reveal));
        assert.equal(result.reveal?.originalRows > 0, true, JSON.stringify(result.reveal));
        assert.equal(result.reveal?.customItems, result.reveal?.originalRows, JSON.stringify(result.reveal));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('모바일 UID 통계 차단 결과는 기존 캐시 형식으로 저장된다', 'functional', async ({ browser, server }) => {
    const blockedUids = ['blocked-related-user', 'blocked-image-user'];
    const session = await createTestPage(browser, server.baseUrl, { storage: statsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await waitForHidden(session.page, '#img_comment_li_2');
        await session.page.waitForFunction((uids) => {
            const raw = window.__dcufTestbedGM.snapshot().values.dcinside_blocked_uids;
            try {
                const cache = JSON.parse(raw || '{}');
                return uids.every((uid) => Boolean(cache[uid]));
            } catch { return false; }
        }, blockedUids);
        const entries = await session.page.evaluate((uids) => {
            const raw = window.__dcufTestbedGM.snapshot().values.dcinside_blocked_uids;
            const cache = JSON.parse(raw || '{}');
            return uids.map((uid) => cache[uid] || null);
        }, blockedUids);
        entries.forEach((entry) => {
            assert.equal(typeof entry?.ts, 'number');
            assert.deepEqual(
                { sum: entry?.sum, post: entry?.post, comment: entry?.comment, ratioBlocked: entry?.ratioBlocked },
                { sum: 2, post: 1, comment: 1, ratioBlocked: false }
            );
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('boot: a delayed view-bottom list replacement is hidden before its first paint', 'boot', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        const routes = [
            '/board/view?id=test&no=1001',
            '/mgallery/board/view?id=test&no=1001',
            '/mini/board/view?id=test&no=1001'
        ];
        for (const pathname of routes) {
            await session.goto(pathname);
            const result = await session.page.evaluate(async () => {
            const currentWrap = document.querySelector('.view_bottom .gall_listwrap');
            const sourceRows = Array.from(currentWrap?.querySelectorAll('tr.ub-content') || []).map((row) => {
                const clone = row.cloneNode(true);
                clone.removeAttribute('data-custom-row-id');
                return clone.outerHTML;
            }).join('');
            const replacement = document.createElement('section');
            replacement.className = 'gall_listwrap fixture-view-list fixture-delayed-view-list';
            replacement.innerHTML = '<table class="gall_list"><tbody class="listwrap2"></tbody></table>';
            currentWrap.replaceWith(replacement);

            const sample = (phase) => {
                const table = replacement.querySelector('table.gall_list');
                return {
                    phase,
                    transformed: replacement.getAttribute('data-ui-transformed') || '',
                    display: getComputedStyle(table).display,
                    inlineDisplay: table.style.getPropertyValue('display'),
                    priority: table.style.getPropertyPriority('display'),
                    rows: table.querySelectorAll('tr.ub-content').length,
                    customItems: replacement.querySelectorAll('.custom-mobile-list .custom-post-item').length
                };
            };

            await new Promise((resolve) => requestAnimationFrame(resolve));
            const frames = [sample('empty-first-frame')];
            window.__dcufDiagnostics.reset();
            replacement.querySelector('tbody').innerHTML = sourceRows;
            await new Promise((resolve) => requestAnimationFrame(resolve));
            frames.push(sample('populated-first-frame'));
            await new Promise((resolve) => requestAnimationFrame(resolve));
            frames.push(sample('settled-frame'));
            await new Promise((resolve) => setTimeout(resolve, 120));
            const diagnostics = window.__dcufDiagnostics.snapshot();
            return {
                frames,
                counters: diagnostics.counters,
                immediateSubscribers: Array.from(window.__dcufRuntimeCoordinator?._immediateMutationSubscribers?.keys?.() || [])
            };
            });

            const message = `${pathname}: ${JSON.stringify(result)}`;
            assert.equal(result.frames.length, 3, message);
            assert.equal(result.frames.every((frame) => frame.display === 'none'), true, message);
            assert.equal(result.frames.every((frame) => frame.inlineDisplay === 'none' && frame.priority === 'important'), true, message);
            assert.equal(result.frames[0].transformed, 'true', message);
            assert.equal(result.frames[0].rows, 0, message);
            assert.equal(result.frames[0].customItems, 0, message);
            assert.equal(result.frames[1].rows > 0, true, message);
            assert.equal(result.frames[1].customItems, result.frames[1].rows, message);
            assert.equal(result.frames[2].customItems, result.frames[2].rows, message);
            assert.equal(result.counters['ui.listImmediate.synced'], 1, message);
            assert.equal(result.counters['ui.listImmediate.suppressedTbodySchedule'], 1, message);
            assert.equal(result.counters['ui.listState.synced'], 1, message);
            assert.equal(Object.entries(result.counters).some(([key, value]) => (
                key.startsWith('scheduler.ui-list-')
                    && (key.endsWith('.raf') || key.endsWith('.delay:90'))
                    && value > 0
            )), false, message);
            assert.equal(result.immediateSubscribers.includes('ui-view-bottom-list-visibility'), true, message);
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        }
    } finally { await session.close(); }
});

mobileTest('mobile blocked UID persistence batches bursts and preserves in-flight updates', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        gmBehavior: { writeDelayByKey: { [storageKeys.blockedUids]: 180 } }
    });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const result = await session.page.evaluate(async (blockedUidsKey) => {
            const filterModule = window.__dcufFilterModule;
            window.__dcufDiagnostics.reset();
            const writesBefore = window.__dcufTestbedGM.snapshot().writes.filter((entry) => entry.key === blockedUidsKey).length;

            await Promise.all([
                filterModule.addBlockedUid('batch-uid-a', 2, 1, 1, false),
                filterModule.addBlockedUid('batch-uid-b', 3, 1, 2, true),
                filterModule.addBlockedUid('batch-uid-c', 4, 2, 2, false)
            ]);

            const firstInFlight = filterModule.addBlockedUid('inflight-uid-a', 5, 2, 3, false);
            await new Promise((resolve) => setTimeout(resolve, 160));
            const secondInFlight = filterModule.addBlockedUid('inflight-uid-b', 6, 3, 3, true);
            await Promise.all([firstInFlight, secondInFlight]);
            await filterModule.flushBlockedUidCache('test-final');

            const snapshot = window.__dcufTestbedGM.snapshot();
            const writes = snapshot.writes.filter((entry) => entry.key === blockedUidsKey).slice(writesBefore);
            return {
                writes,
                cache: JSON.parse(snapshot.values[blockedUidsKey] || '{}'),
                diagnostics: window.__dcufDiagnostics.snapshot()
            };
        }, storageKeys.blockedUids);

        assert.equal(result.writes.length, 3, JSON.stringify(result.writes));
        assert.deepEqual(Object.keys(result.cache).sort(), [
            'batch-uid-a',
            'batch-uid-b',
            'batch-uid-c',
            'inflight-uid-a',
            'inflight-uid-b'
        ]);
        assert.equal(result.cache['inflight-uid-a'].sum, 5);
        assert.equal(result.cache['inflight-uid-b'].ratioBlocked, true);
        assert.equal(result.diagnostics.counters['filter.blockedUidPersist.writes'], 3);
        assert.equal(result.diagnostics.counters['filter.blockedUidPersist.entries'], 5);
        assert.equal(result.diagnostics.gauges['filter.blockedUidPersist.pendingEntries'], 0);
        assert.equal(result.diagnostics.gauges['filter.blockedUidPersist.timerActive'], 0);
        assert.equal(result.diagnostics.gauges['filter.blockedUidPersist.writeActive'], 0);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('mobile blocked UID persistence flushes on hidden and pagehide', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const result = await session.page.evaluate(async (blockedUidsKey) => {
            const filterModule = window.__dcufFilterModule;
            let visibilityState = 'visible';
            Object.defineProperty(document, 'visibilityState', {
                configurable: true,
                get: () => visibilityState
            });
            const writesBefore = window.__dcufTestbedGM.snapshot().writes.filter((entry) => entry.key === blockedUidsKey).length;

            const hiddenWrite = filterModule.addBlockedUid('hidden-flush-uid', 7, 3, 4, false);
            visibilityState = 'hidden';
            document.dispatchEvent(new Event('visibilitychange'));
            await hiddenWrite;
            const hiddenReason = window.__dcufDiagnostics.snapshot().gauges['filter.blockedUidPersist.lastReason'];

            visibilityState = 'visible';
            const pagehideWrite = filterModule.addBlockedUid('pagehide-flush-uid', 8, 4, 4, true);
            window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
            await pagehideWrite;

            const snapshot = window.__dcufTestbedGM.snapshot();
            const writes = snapshot.writes.filter((entry) => entry.key === blockedUidsKey).slice(writesBefore);
            return {
                writes,
                cache: JSON.parse(snapshot.values[blockedUidsKey] || '{}'),
                hiddenReason,
                finalDiagnostics: window.__dcufDiagnostics.snapshot()
            };
        }, storageKeys.blockedUids);

        assert.equal(result.writes.length, 2, JSON.stringify(result.writes));
        assert.equal(Boolean(result.cache['hidden-flush-uid']), true);
        assert.equal(Boolean(result.cache['pagehide-flush-uid']), true);
        assert.equal(result.hiddenReason, 'visibility-hidden');
        assert.equal(result.finalDiagnostics.gauges['filter.blockedUidPersist.lastReason'], 'pagehide');
        assert.equal(result.finalDiagnostics.gauges['filter.blockedUidPersist.pendingEntries'], 0);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

const summarizePasses = (passes = []) => {
    const durations = passes.map((item) => Number(item.durationMs) || 0).sort((left, right) => left - right);
    const percentile = (ratio) => durations.length === 0 ? 0 : durations[Math.min(durations.length - 1, Math.floor(durations.length * ratio))];
    return {
        count: passes.length,
        totalDurationMs: durations.reduce((sum, value) => sum + value, 0),
        maxDurationMs: durations.at(-1) || 0,
        p50DurationMs: percentile(0.5),
        p95DurationMs: percentile(0.95),
        processedTargets: passes.reduce((sum, item) => sum + (Number(item.targetCount) || 0), 0)
    };
};

test('boot: document-start 잠금이 필터 대상의 중간 프레임 노출 없이 ready로 끝난다', 'boot', async ({ browser, server }) => {
    const storage = {
        ...noStatsStorage,
        [storageKeys.personalList]: {
            uids: [
                { id: 'blocked-list-user', name: 'blocked list' },
                { id: 'blocked-related-user', name: 'blocked related' },
                { id: 'blocked-image-user', name: 'blocked image' }
            ],
            nicknames: [],
            ips: []
        }
    };
    const session = await createTestPage(browser, server.baseUrl, {
        storage,
        gmBehavior: { delayByKey: { [storageKeys.threshold]: 120 } }
    });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const result = await session.page.evaluate(() => ({
            state: document.documentElement.getAttribute('data-dcuf-boot-state'),
            frames: window.__dcufBootProbe.snapshot(),
            events: window.__dcufBootProbe.events(),
            storageReads: window.__dcufTestbedGM.snapshot().reads.map((entry) => entry.key),
            visibleProtectedTargets: Array.from(document.querySelectorAll('[data-uid=blocked-list-user], [data-uid=blocked-related-user], [data-uid=blocked-image-user]'))
                .map((writer) => writer.closest('tr, li, .custom-post-item'))
                .filter(Boolean)
                .filter((element) => {
                    const style = getComputedStyle(element);
                    const rect = element.getBoundingClientRect();
                    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
                }).length
        }));
        assert.equal(result.state, 'ready');
        assert.equal(result.events.filter((event) => event.type === 'ready').length, 1);
        assert.equal(result.events.some((event) => event.type === 'degraded'), false);
        assert.equal(String(result.events.find((event) => event.type === 'ready')?.reason || '').includes('timeout'), false);
        const lockedFrames = result.frames.filter((frame) => (frame.state === 'locked' || frame.state === 'preparing') && frame.bodyVisibility);
        assert.equal(lockedFrames.length > 0, true, JSON.stringify(result.frames));
        assert.equal(lockedFrames.every((frame) => frame.bodyOpacity === '0' && frame.bodyVisibility === 'hidden' && frame.bodyPointerEvents === 'none'), true);
        assert.equal(lockedFrames.every((frame) => frame.visibleProtectedTargets === 0), true);
        assert.equal(Math.max(0, ...result.frames.map((frame) => frame.overlayCount)) <= 1, true);
        assert.equal(result.visibleProtectedTargets, 0);
        [storageKeys.threshold, storageKeys.personalList, storageKeys.personalEnabled, storageKeys.blockedGuests].forEach((key) => {
            assert.equal(result.storageReads.filter((readKey) => readKey === key).length, 1, `boot read count for ${key}`);
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('boot: 레거시 차단 설정 마이그레이션은 백업·새 설정·완료 순서를 유지한다', 'boot', async ({ browser, server }) => {
    const legacyIp = Array.from({ length: 100 }, (_, index) => `10.${index}`).join('||');
    const storage = {
        ...noStatsStorage,
        dcinside_block_config_migration_v275_done: false,
        dcinside_block_config: { ip: legacyIp }
    };
    const session = await createTestPage(browser, server.baseUrl, { storage });
    try {
        await session.goto('/board/lists?id=test');
        const writes = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().writes.filter((entry) => [
            'dcinside_block_config_migration_v275_backup',
            'dcinside_block_config',
            'dcinside_block_config_migration_v275_done'
        ].includes(entry.key)));
        assert.deepEqual(writes.map((entry) => entry.key), [
            'dcinside_block_config_migration_v275_backup',
            'dcinside_block_config',
            'dcinside_block_config_migration_v275_done'
        ]);
        assert.equal(writes[0].value, legacyIp);
        assert.deepEqual(writes[1].value, { ip: '' });
        assert.equal(writes[2].value, true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('boot: 영구 대기 저장소는 degraded 부분 공개 후 수동 해제 시 ready로 복구된다', 'boot', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        gmBehavior: { pendingKeys: [storageKeys.threshold] },
        boot: { criticalDeadlineMs: 180, absoluteDeadlineMs: 900 }
    });
    try {
        await session.goto('/board/view?id=test&no=1001', { waitForReady: false });
        await session.page.waitForFunction(() => document.documentElement.getAttribute('data-dcuf-boot-state') === 'degraded', null, { timeout: 3000 });
        const degraded = await session.page.evaluate(() => {
            const article = document.querySelector('.writing_view_box');
            const comments = document.querySelector('#focus_cmt .comment_box');
            const bodyStyle = getComputedStyle(document.body);
            const articleStyle = getComputedStyle(article);
            const commentStyle = getComputedStyle(comments);
            return {
                bannerCount: document.querySelectorAll('#dcuf-degraded-banner').length,
                overlayCount: document.querySelectorAll('#dcuf-boot-overlay').length,
                bodyVisible: bodyStyle.visibility !== 'hidden' && bodyStyle.pointerEvents !== 'none',
                articleVisible: articleStyle.visibility !== 'hidden' && Number(articleStyle.opacity) > 0,
                commentsBlocked: commentStyle.visibility === 'hidden' || Number(commentStyle.opacity) === 0
            };
        });
        assert.deepEqual(degraded, {
            bannerCount: 1,
            overlayCount: 0,
            bodyVisible: true,
            articleVisible: true,
            commentsBlocked: true
        });
        await session.page.evaluate((key) => window.__dcufTestbedGM.release(key), storageKeys.threshold);
        await session.page.waitForFunction(() => document.documentElement.getAttribute('data-dcuf-boot-state') === 'ready', null, { timeout: 6000 });
        const recovered = await session.page.evaluate(() => ({
            events: window.__dcufBootProbe.events(),
            bannerCount: document.querySelectorAll('#dcuf-degraded-banner').length,
            degradedStyleCount: document.querySelectorAll('#dcuf-degraded-filter-style').length
        }));
        assert.deepEqual(recovered.events.map((event) => event.type), ['degraded', 'ready']);
        assert.equal(recovered.events[1].recovered, true);
        assert.equal(recovered.bannerCount, 0);
        assert.equal(recovered.degradedStyleCount, 0);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('boot: 1회 저장소 거부는 degraded 후 제한 재시도로 복구된다', 'boot', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        gmBehavior: { rejectOnceKeys: [storageKeys.threshold] },
        boot: { criticalDeadlineMs: 500, absoluteDeadlineMs: 1200 }
    });
    try {
        await session.goto('/board/lists?id=test', { waitForReady: false });
        await session.page.waitForFunction(() => document.documentElement.getAttribute('data-dcuf-boot-state') === 'ready', null, { timeout: 6000 });
        const result = await session.page.evaluate(() => ({
            events: window.__dcufBootProbe.events(),
            state: document.documentElement.getAttribute('data-dcuf-boot-state'),
            overlays: document.querySelectorAll('#dcuf-boot-overlay').length,
            banners: document.querySelectorAll('#dcuf-degraded-banner').length,
            mirrorCount: document.querySelectorAll('.custom-post-item').length
        }));
        assert.equal(result.state, 'ready');
        assert.deepEqual(result.events.map((event) => event.type), ['degraded', 'ready']);
        assert.equal(result.events[1].recovered, true);
        assert.equal(result.overlays, 0);
        assert.equal(result.banners, 0);
        assert.equal(result.mirrorCount, isPcUserscript ? 0 : 51);
        const unexpectedConsoleErrors = session.consoleErrors.filter((message) => !message.includes('GM_getValue rejected once') && !message.includes('A critical error occurred during main execution'));
        assertNoRuntimeErrors(await getMetrics(session.page), unexpectedConsoleErrors);
    } finally { await session.close(); }
});

test('boot: 댓글이 0·140·420ms에 들어와도 초기 장벽 뒤 한 번만 공개된다', 'boot', async ({ browser, server }) => {
    const storage = {
        ...noStatsStorage,
        [storageKeys.personalList]: { uids: [{ id: 'blocked-comment-user', name: 'blocked comment' }], nicknames: [], ips: [] }
    };
    const session = await createTestPage(browser, server.baseUrl, {
        storage,
        gmBehavior: { pendingKeys: [storageKeys.threshold] },
        boot: { criticalDeadlineMs: 1600, absoluteDeadlineMs: 2400 }
    });
    try {
        await session.goto('/board/view?id=test&no=1001', { waitForReady: false });
        await session.page.evaluate(() => {
            [0, 140, 420].forEach((delay) => {
                window.setTimeout(() => window.__dcufFixture.addComments(1, { uid: 'blocked-comment-user' }), delay);
            });
        });
        await session.page.waitForTimeout(500);
        await session.page.evaluate((key) => window.__dcufTestbedGM.release(key), storageKeys.threshold);
        await session.page.waitForFunction(() => document.documentElement.getAttribute('data-dcuf-boot-state') === 'ready', null, { timeout: 6000 });
        const result = await session.page.evaluate(() => {
            const writers = Array.from(document.querySelectorAll('[data-uid=blocked-comment-user]'));
            const targets = writers.map((writer) => writer.closest('li')).filter(Boolean);
            const visible = targets.filter((item) => {
                const style = getComputedStyle(item);
                const rect = item.getBoundingClientRect();
                return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
            });
            return {
                count: writers.length,
                visibleCount: visible.length,
                events: window.__dcufBootProbe.events(),
                leakedFrameDetails: window.__dcufBootProbe.snapshot().filter((frame) => frame.state !== 'ready' && frame.visibleProtectedTargets > 0)
            };
        });
        assert.equal(result.count, 3);
        assert.equal(result.visibleCount, 0);
        assert.equal(result.leakedFrameDetails.length, 0, JSON.stringify(result));
        assert.deepEqual(result.events.map((event) => event.type), ['ready']);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('boot: 야간모드의 시각 테마 판정 실패는 필터 완료 뒤 댓글과 하단 목록을 가리지 않는다', 'boot', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        boot: { revealTimeoutMs: 120, criticalDeadlineMs: 320, absoluteDeadlineMs: 1200, recoveryMaxMs: 300 }
    });
    try {
        await session.goto('/board/view?id=test&no=1001&dark-start=1&broken-theme=1');
        const result = await session.page.evaluate(() => {
            const isVisible = (selector) => {
                const element = document.querySelector(selector);
                if (!(element instanceof HTMLElement)) return false;
                const style = getComputedStyle(element);
                const rect = element.getBoundingClientRect();
                return style.display !== 'none'
                    && style.visibility !== 'hidden'
                    && Number(style.opacity) > 0
                    && rect.width > 0
                    && rect.height > 0;
            };
            return {
                bootState: document.documentElement.getAttribute('data-dcuf-boot-state'),
                filterReady: document.documentElement.getAttribute('data-dcuf-filter-ready'),
                darkStylesheet: Boolean(document.getElementById('css-darkmode')),
                darkClass: document.documentElement.classList.contains('dc-filter-dark-mode')
                    && document.body.classList.contains('dc-filter-dark-mode'),
                commentVisible: isVisible('#comment_wrap_1 .comment_box'),
                listVisible: isVisible('.view_bottom .gall_listwrap'),
                degradedBannerCount: document.querySelectorAll('#dcuf-degraded-banner').length,
                degradedStyleCount: document.querySelectorAll('#dcuf-degraded-filter-style').length,
                events: window.__dcufBootProbe.events(),
                revealDebug: window.__dcufRevealDebug || null,
                viewThemeDebug: window.__dcufPhase1ViewTheme?.getDebugState?.() || null
            };
        });
        assert.equal(result.bootState, 'ready', JSON.stringify(result));
        assert.equal(result.filterReady, 'true', JSON.stringify(result));
        assert.equal(result.darkStylesheet, true);
        assert.equal(result.darkClass, true);
        assert.equal(result.commentVisible, true, JSON.stringify(result));
        assert.equal(result.listVisible, true, JSON.stringify(result));
        assert.equal(result.degradedBannerCount, 0);
        assert.equal(result.degradedStyleCount, 0);
        assert.deepEqual(result.events.map((event) => event.type), ['ready'], JSON.stringify(result.events));
        assert.equal(result.events[0]?.reason, 'ready:filtered-native-style-fallback', JSON.stringify(result.events));
        assert.equal(result.revealDebug?.initial?.reason, 'waiting-style', JSON.stringify(result.revealDebug));
        assert.equal(result.revealDebug?.initial?.fallback, 'filtered-native-style', JSON.stringify(result.revealDebug));
        assert.equal(result.viewThemeDebug?.lastFailureReason, 'transparent-head-background', JSON.stringify(result.viewThemeDebug));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('boot: 목록 준비 실패는 의미 표식과 host style을 롤백한 뒤 제자리 DOM으로 복구한다', 'boot', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        boot: { failListPrepareOnce: true, recoveryRetryDelayMs: 1400, recoveryWatchDelayMs: 1200, criticalDeadlineMs: 1600, absoluteDeadlineMs: 3000 }
    });
    try {
        await session.goto('/board/lists?id=test', { waitForReady: false });
        await session.page.waitForFunction(() => document.documentElement.getAttribute('data-dcuf-boot-state') === 'degraded');
        const rolledBack = await session.page.evaluate(() => {
            const listWrap = document.querySelector('.gall_listwrap.list');
            const table = listWrap?.querySelector('table.gall_list');
            const paging = document.querySelector('.bottom_paging_box');
            const search = document.querySelector('form[name=frmSearch]');
            return {
                customLists: document.querySelectorAll('.custom-mobile-list').length,
                bottomControls: document.querySelectorAll('.custom-bottom-controls').length,
                transformed: listWrap?.hasAttribute('data-ui-transformed') || false,
                tableInlineDisplay: table?.style.getPropertyValue('display') || '',
                pagingRestored: paging?.parentElement?.classList.contains('bottom_paging_wrap') || false,
                searchInCustomControls: Boolean(search?.closest('.custom-bottom-controls')),
                searchBound: search?.hasAttribute('data-dcuf-search-layer-bound') || false,
                paginationBound: paging?.hasAttribute('data-dcuf-force-refresh-bound') || false,
                searchStyleRestored: search?.getAttribute('style') === window.__fixtureListControlBaseline?.topology?.searchForm?.style,
                searchStyleEvidence: {
                    actual: search?.getAttribute('style') ?? null,
                    baseline: window.__fixtureListControlBaseline?.topology?.searchForm?.style ?? null,
                },
                adapterResources: window.__dcufListHostAdapter?.snapshotResources?.(),
                semanticControls: document.querySelectorAll('[data-dcuf-surface="list-toolbar"], [data-dcuf-surface="list-actions"], [data-dcuf-surface="list-pagination"], [data-dcuf-surface="list-search"]').length,
            };
        });
        assert.equal(rolledBack.searchStyleRestored, true, JSON.stringify(rolledBack.searchStyleEvidence));
        assert.deepEqual(rolledBack, {
            customLists: 0,
            bottomControls: 0,
            transformed: false,
            tableInlineDisplay: '',
            pagingRestored: true,
            searchInCustomControls: false,
            searchBound: false,
            paginationBound: false,
            searchStyleRestored: true,
            searchStyleEvidence: rolledBack.searchStyleEvidence,
            adapterResources: {
                scrollToolbars: 0,
                scrollListeners: 0,
                scrollFrameActive: false,
                searchDrawerRoots: 0,
                searchDrawerGlobalHandlersBound: false,
                searchDrawerRafActive: false,
                searchDrawerTimerActive: false,
            },
            semanticControls: 0,
        });
        await session.page.waitForFunction(() => document.documentElement.getAttribute('data-dcuf-boot-state') === 'ready', null, { timeout: 6000 });
        assert.equal(await session.page.locator('.custom-mobile-list').count(), 1);
        assert.equal(await session.page.locator('.custom-bottom-controls').count(), 0);
        assert.equal(await session.page.locator('[data-dcuf-surface="list-toolbar"], [data-dcuf-surface="list-actions"], [data-dcuf-surface="list-pagination"], [data-dcuf-surface="list-search"]').count(), 4);
        const unexpectedConsoleErrors = session.consoleErrors.filter((message) => !message.includes('testbed list prepare failure') && !message.includes('A critical error occurred during main execution'));
        assertNoRuntimeErrors(await getMetrics(session.page), unexpectedConsoleErrors);
    } finally { await session.close(); }
});

mobileTest('boot: body 교체 후 mutation bus가 새 body에 재연결되고 필터 구독자를 보존한다', 'boot', async ({ browser, server }) => {
    const storage = {
        ...noStatsStorage,
        [storageKeys.personalList]: { uids: [{ id: 'blocked-list-user', name: 'blocked list' }], nicknames: [], ips: [] }
    };
    const session = await createTestPage(browser, server.baseUrl, { storage });
    try {
        await session.goto('/board/lists?id=test');
        const before = await getMetrics(session.page);
        const beforeSubscribers = before.dcuf.subscribers || [];
        await session.page.evaluate(() => {
            const replacement = document.createElement('body');
            replacement.dataset.fixturePage = 'list';
            replacement.innerHTML = `<div class='list_wrap'><main id='container'><article><section class='gall_listwrap list'><table class='gall_list'><tbody class='listwrap2'><tr class='ub-content us-post' data-no='9999' data-type='icon_txt'><td class='gall_num'>9999</td><td class='gall_tit'><a href='#'>replacement</a></td><td><span class='gall_writer ub-writer' data-uid='blocked-list-user' data-nick='blocked'></span></td><td class='gall_date'>now</td><td class='gall_count'>0</td><td class='gall_recommend'>0</td></tr></tbody></table></section></article></main></div>`;
            document.documentElement.replaceChild(replacement, document.body);
        });
        await session.page.waitForFunction(() => window.__dcufRuntimeCoordinator?._mutationObserverTarget === document.body && document.querySelector('.custom-mobile-list'));
        await session.page.waitForFunction(() => {
            const writer = document.querySelector('[data-uid=blocked-list-user]');
            const item = writer?.closest('tr, .custom-post-item');
            return item && getComputedStyle(item).display === 'none';
        });
        const after = await getMetrics(session.page);
        // Keep the gauge and subscriber keys from one diagnostics snapshot. A
        // short-lived subscriber may legitimately unsubscribe between two
        // separate page.evaluate calls on a slower hosted runner.
        const afterSubscribers = after.dcuf.subscribers || [];
        assert.equal(beforeSubscribers.includes('filter-universal-observer'), true, JSON.stringify(beforeSubscribers));
        assert.equal(afterSubscribers.includes('filter-universal-observer'), true, JSON.stringify(afterSubscribers));
        assert.equal(afterSubscribers.includes('ui-list-runtime'), true, JSON.stringify(afterSubscribers));
        assert.equal(after.dcuf.gauges['mutation.subscribers'], afterSubscribers.length);
        const observerDelta = after.mutationObserversCreated - before.mutationObserversCreated;
        const newObserverStacks = after.mutationObserverCreationStacks.slice(before.mutationObserverCreationStacks.length);
        assert.equal(observerDelta <= 2, true, `mutation observer delta=${observerDelta}; stacks=${newObserverStacks.join('\n---\n')}`);
        assert.equal(await session.page.locator('#dcuf-boot-overlay').count(), 0);
        assert.equal(await session.page.locator('.custom-mobile-list').count(), isPcUserscript ? 0 : 1);
        assertNoRuntimeErrors(after, session.consoleErrors);
    } finally { await session.close(); }
});

test('boot: iframe 재주입은 런타임과 오버레이를 만들지 않는다', 'boot', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        await session.page.evaluate(() => {
            const frame = document.createElement('iframe');
            frame.id = 'dcuf-runtime-frame';
            frame.srcdoc = '<!doctype html><html><head></head><body><main>frame</main></body></html>';
            document.body.appendChild(frame);
        });
        await session.page.waitForFunction(() => document.querySelector('#dcuf-runtime-frame')?.contentDocument?.readyState === 'complete');
        const childFrame = session.page.frames().find((frame) => frame !== session.page.mainFrame());
        assert.equal(Boolean(childFrame), true);
        const userscript = (await readFile(await resolveBuiltUserscript(), 'utf8')).replace(/^\uFEFF/, '');
        await childFrame.addScriptTag({ content: userscript });
        const childState = await childFrame.evaluate(() => ({
            controller: Boolean(window.__dcufBootController),
            overlayCount: document.querySelectorAll('#dcuf-boot-overlay').length,
            readyClass: document.documentElement.classList.contains('script-ui-ready'),
            postMainState: window.__dcufPostMainFixesState || ''
        }));
        assert.deepEqual(childState, { controller: false, overlayCount: 0, readyClass: false, postMainState: '' });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('smoke: 목록과 본문에서 실제 사용자 스크립트가 초기화된다', 'smoke', async ({ browser, server }) => {
    const list = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await list.goto('/board/lists?id=test');
        assert.equal(await list.page.locator('.custom-post-item').count(), isPcUserscript ? 0 : 51);
        const tableDisplay = await list.page.locator('table.gall_list').evaluate((element) => getComputedStyle(element).display);
        assert.equal(tableDisplay, isPcUserscript ? 'table' : 'none');
        assert.equal(await list.page.locator('#dc-personal-block-fab').count(), 1);
        const metrics = await getMetrics(list.page);
        if (isPcUserscript) {
            assert.equal(await list.page.evaluate(() => Boolean(window.__dcufFilterModule)), true);
        } else {
            assert.equal(metrics.dcuf.gauges['mutation.subscribers'] > 0, true);
        }
        assertNoRuntimeErrors(metrics, list.consoleErrors);
    } finally { await list.close(); }

    const view = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await view.goto('/board/view?id=test&no=1001');
        assert.equal(await view.page.locator('#comment_wrap_1 .cmt_list > li').count(), 4);
        assert.equal(await view.page.locator('.img_comment.fold.getMoreComment .view_comment.image_comment .comment_box.img_comment_box[data-imgno] .cmt_list.add > li').count(), 2);
        assert.equal(await view.page.locator('.gall_exposure_list > ul > li').count(), 2);
        assert.equal(await view.page.locator('.fixture-view-list tr.ub-content').count(), 51);
        assert.equal(await view.page.locator('.fixture-view-list .custom-post-item').count(), isPcUserscript ? 0 : 51);
        assertNoRuntimeErrors(await getMetrics(view.page), view.consoleErrors);
    } finally { await view.close(); }

    const minorList = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await minorList.goto('/mgallery/board/lists?id=test');
        assert.equal(await minorList.page.locator('table.gall_list tr.ub-content').count(), 53);
        assert.equal(await minorList.page.locator('.custom-post-item').count(), isPcUserscript ? 0 : 53);
        assert.equal(await minorList.page.locator('table.gall_list tr.ub-content[data-fixture-host-hidden="1"], table.gall_list tr.ub-content[data-fixture-host-css-hidden="1"]').count(), 3);
        const ordinaryCellCount = await minorList.page.evaluate(() => document.querySelector('table.gall_list tr.us-post')?.children.length || 0);
        assert.equal(ordinaryCellCount, 7);
    } finally { await minorList.close(); }

    const minorView = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await minorView.goto('/mgallery/board/view?id=test&no=1001');
        assert.equal(await minorView.page.locator('#container.minor_view').count(), 1);
        assert.equal(await minorView.page.locator('#comment_wrap_1 .cmt_list.add').count(), 1);
        assert.equal(await minorView.page.locator('#comment_wrap_1 li[id^="comment_li_"], #comment_wrap_1 li[id^="reply_li_"]').count(), 4);
        assert.equal(await minorView.page.locator('#comment_wrap_1 li[id^="reply_li_"] .reply_info').count(), 1);
        assert.equal(await minorView.page.locator('#comment_wrap_1 li.dory').count(), 0);
        assert.equal(await minorView.page.locator('#comment_wrap_1 img').count(), 4);
        assert.equal(await minorView.page.locator('.fixture-view-list tr.ub-content').count(), 53);
    } finally { await minorView.close(); }
});

mobileTest('page context registers only the runtime subscribers owned by each surface', 'functional', async ({ browser, server }) => {
    const cases = [
        {
            pathname: '/board/lists?id=test',
            type: 'lists',
            subscribers: ['filter-universal-observer', 'ui-list-runtime', 'header-drawer', 'list-memo-popup'],
            excluded: ['reply-merge', 'comment-typography', 'runtime-article-ad-cleanup', 'ui-write-headtext-tip-position'],
            immediate: []
        },
        {
            pathname: '/board/view?id=test&no=1001',
            type: 'view',
            subscribers: ['filter-universal-observer', 'ui-list-runtime', 'reply-merge', 'comment-typography', 'runtime-article-ad-cleanup', 'list-memo-popup'],
            excluded: ['header-drawer', 'ui-write-headtext-tip-position'],
            immediate: ['filter-immediate-comment-visibility', 'ui-comment-surface-state', 'ui-view-bottom-list-visibility']
        },
        {
            pathname: '/board/write/?id=test',
            type: 'write',
            subscribers: ['write-editor-host-adapter', 'ui-native-write-surface'],
            excluded: ['ui-write-editor-layer-position', 'filter-universal-observer', 'ui-list-runtime', 'reply-merge', 'header-drawer', 'list-memo-popup'],
            immediate: []
        },
        {
            pathname: '/unrelated',
            type: 'other',
            subscribers: [],
            excluded: ['filter-universal-observer', 'ui-list-runtime', 'reply-merge', 'header-drawer', 'list-memo-popup', 'ui-write-headtext-tip-position'],
            immediate: []
        }
    ];

    for (const expected of cases) {
        const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
        try {
            await session.goto(expected.pathname, { waitForReady: expected.type !== 'other' });
            const state = await session.page.evaluate(() => ({
                context: window.__dcufPageContext,
                subscribers: Array.from(window.__dcufRuntimeCoordinator?._mutationSubscribers?.keys?.() || []),
                immediate: Array.from(window.__dcufRuntimeCoordinator?._immediateMutationSubscribers?.keys?.() || []),
                contextAttr: document.documentElement.getAttribute('data-dcuf-page-context'),
                phase1ListStyles: document.querySelectorAll('#dcuf-phase1-list-theme').length,
                paletteStyles: document.querySelectorAll('#dcuf-mobile-palette-style').length,
                bootState: document.documentElement.getAttribute('data-dcuf-boot-state')
            }));
            assert.equal(state.context?.type, expected.type, JSON.stringify(state));
            assert.equal(state.contextAttr, expected.type, JSON.stringify(state));
            expected.subscribers.forEach((key) => assert.equal(state.subscribers.includes(key), true, `${expected.type}: missing ${key}; ${JSON.stringify(state.subscribers)}`));
            expected.excluded.forEach((key) => assert.equal(state.subscribers.includes(key), false, `${expected.type}: unexpected ${key}; ${JSON.stringify(state.subscribers)}`));
            assert.deepEqual(state.immediate.sort(), expected.immediate.slice().sort(), `${expected.type}: ${JSON.stringify(state.immediate)}`);
            if (expected.type === 'other') {
                assert.equal(state.phase1ListStyles, 0, JSON.stringify(state));
                assert.equal(state.paletteStyles, 0, JSON.stringify(state));
                assert.equal(state.bootState, null, JSON.stringify(state));
            }
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

test('UiPort snapshots intents subscriptions and disposable scopes preserve their boundary contract', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        const result = await session.page.evaluate(async () => {
            const port = window.__dcufUiPort;
            const debug = window.__dcufUiPortDebug;
            if (!port || !debug) return { missing: true };

            const initial = port.getSnapshot();
            const notifications = [];
            const unsubscribe = port.subscribe((snapshot, metadata) => {
                notifications.push({ revision: snapshot.revision, reason: metadata.reason });
            });
            const opened = await port.dispatch({ type: 'surface/open', surface: 'contract-test' });
            const afterOpen = port.getSnapshot();
            const repeated = await port.dispatch({ type: 'surface/open', surface: 'contract-test' });
            const invalidSurface = await port.dispatch({ type: 'surface/open', surface: '' });
            const invalidIntent = await port.dispatch({ type: 'not-a-real-intent' });
            const unsupportedIntent = await port.dispatch({ type: 'filter-settings/commit', value: {} });
            const afterNoops = port.getSnapshot();
            unsubscribe();
            unsubscribe();
            const closed = await port.dispatch({ type: 'surface/close', surface: 'contract-test' });
            const afterClose = port.getSnapshot();

            const revisionBeforeFilter = afterClose.revision;
            window.__dcufFilterModule?.runSyncRefilterPass?.('all');
            await Promise.resolve();
            const revisionAfterFilter = port.getSnapshot().revision;

            const root = document.createElement('div');
            const button = document.createElement('button');
            root.appendChild(button);
            document.body.appendChild(root);
            const scope = debug.createDisposableScope('contract-test');
            let eventCalls = 0;
            let mutationCalls = 0;
            let timerCalls = 0;
            let manualDisposeCalls = 0;
            scope.listen(button, 'click', () => { eventCalls += 1; });
            scope.timeout(() => { timerCalls += 1; }, 5000);
            scope.observeOwnedRoot(root, () => { mutationCalls += 1; }, { childList: true });
            const releaseManual = scope.own(() => { manualDisposeCalls += 1; });
            releaseManual();
            releaseManual();
            button.click();
            root.appendChild(document.createElement('i'));
            await new Promise((resolve) => setTimeout(resolve, 0));
            const beforeDispose = { eventCalls, mutationCalls, timerCalls, manualDisposeCalls, size: scope.size };
            scope.dispose();
            scope.dispose();
            button.click();
            root.appendChild(document.createElement('b'));
            await new Promise((resolve) => setTimeout(resolve, 20));
            const afterDispose = {
                eventCalls,
                mutationCalls,
                timerCalls,
                manualDisposeCalls,
                size: scope.size,
                disposed: scope.disposed,
            };
            root.remove();

            const surface = debug.createUiSurface({ mount() {}, render() {}, unmount() {} });
            let invalidSurfaceFactory = '';
            try { debug.createUiSurface({ mount() {}, render() {} }); }
            catch (error) { invalidSurfaceFactory = error?.name || 'error'; }

            return {
                missing: false,
                methods: ['getSnapshot', 'subscribe', 'dispatch'].map((key) => typeof port[key]),
                frozen: {
                    initial: Object.isFrozen(initial),
                    palette: Object.isFrozen(initial.palette),
                    surfaces: Object.isFrozen(initial.surfaces),
                    committed: Object.isFrozen(opened.committedSnapshot),
                    committedSurfaces: Object.isFrozen(opened.committedSnapshot?.surfaces),
                    surface: Object.isFrozen(surface),
                },
                revisions: {
                    initial: initial.revision,
                    afterOpen: afterOpen.revision,
                    afterNoops: afterNoops.revision,
                    afterClose: afterClose.revision,
                    beforeFilter: revisionBeforeFilter,
                    afterFilter: revisionAfterFilter,
                },
                notifications,
                results: {
                    opened: { ok: opened.ok, code: opened.code },
                    repeated: { ok: repeated.ok, code: repeated.code, hasSnapshot: Boolean(repeated.committedSnapshot) },
                    invalidSurface: { ok: invalidSurface.ok, code: invalidSurface.code },
                    invalidIntent: { ok: invalidIntent.ok, code: invalidIntent.code },
                    unsupportedIntent: { ok: unsupportedIntent.ok, code: unsupportedIntent.code },
                    closed: { ok: closed.ok, code: closed.code },
                },
                beforeDispose,
                afterDispose,
                invalidSurfaceFactory,
                debugCounts: { listeners: debug.listenerCount(), handlers: debug.handlerCount() },
            };
        });

        assert.equal(result.missing, false, JSON.stringify(result));
        assert.deepEqual(result.methods, ['function', 'function', 'function']);
        assert.deepEqual(result.frozen, {
            initial: true,
            palette: true,
            surfaces: true,
            committed: true,
            committedSurfaces: true,
            surface: true,
        });
        assert.equal(result.revisions.afterOpen, result.revisions.initial + 1, JSON.stringify(result.revisions));
        assert.equal(result.revisions.afterNoops, result.revisions.afterOpen, JSON.stringify(result.revisions));
        assert.equal(result.revisions.afterClose, result.revisions.afterOpen + 1, JSON.stringify(result.revisions));
        assert.equal(result.revisions.beforeFilter, result.revisions.afterFilter, JSON.stringify(result.revisions));
        assert.deepEqual(result.notifications, [{ revision: result.revisions.afterOpen, reason: 'surface-open:contract-test' }]);
        assert.deepEqual(result.results, {
            opened: { ok: true, code: 'surface-opened' },
            repeated: { ok: true, code: 'surface-opened', hasSnapshot: false },
            invalidSurface: { ok: false, code: 'invalid-surface' },
            invalidIntent: { ok: false, code: 'invalid-intent' },
            unsupportedIntent: { ok: false, code: 'unsupported-intent' },
            closed: { ok: true, code: 'surface-closed' },
        });
        assert.deepEqual(result.beforeDispose, {
            eventCalls: 1,
            mutationCalls: 1,
            timerCalls: 0,
            manualDisposeCalls: 1,
            size: 3,
        });
        assert.deepEqual(result.afterDispose, {
            eventCalls: 1,
            mutationCalls: 1,
            timerCalls: 0,
            manualDisposeCalls: 1,
            size: 0,
            disposed: true,
        });
        assert.equal(result.invalidSurfaceFactory, 'TypeError');
        assert.deepEqual(result.debugCounts, { listeners: 0, handlers: 4 });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('filter UI CSS stays lazy until the first interactive surface opens', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const before = await session.page.evaluate(() => ({
            loaded: window.__dcufFilterUiStylesLoaded,
            styleCount: window.__dcufTestbedGM.snapshot().styleCount,
            hasSettingsCss: Array.from(document.querySelectorAll('style[data-dcuf-testbed-gm-style="1"]'))
                .some((style) => style.textContent.includes('[data-dcuf-surface="filter-settings"]')),
            lazyLoads: window.__dcufDiagnostics?.snapshot?.().counters?.['style.filterUi.lazyLoads'] || 0
        }));
        assert.deepEqual({ loaded: before.loaded, hasSettingsCss: before.hasSettingsCss, lazyLoads: before.lazyLoads }, {
            loaded: false,
            hasSettingsCss: false,
            lazyLoads: 0
        });

        await session.page.locator('#dc-personal-block-fab').click();
        const afterOpen = await session.page.evaluate(() => ({
            loaded: window.__dcufFilterUiStylesLoaded,
            styleCount: window.__dcufTestbedGM.snapshot().styleCount,
            hasSettingsCss: Array.from(document.querySelectorAll('style[data-dcuf-testbed-gm-style="1"]'))
                .some((style) => style.textContent.includes('[data-dcuf-surface="filter-settings"]')),
            lazyLoads: window.__dcufDiagnostics?.snapshot?.().counters?.['style.filterUi.lazyLoads'] || 0
        }));
        assert.equal(afterOpen.loaded, true);
        assert.equal(afterOpen.hasSettingsCss, true);
        assert.equal(afterOpen.lazyLoads, 1);
        assert.equal(afterOpen.styleCount, before.styleCount + 1);

        await session.page.locator('#dc-personal-block-fab').click();
        await session.page.locator('#dc-personal-block-fab').click();
        const afterRepeat = await session.page.evaluate(() => ({
            styleCount: window.__dcufTestbedGM.snapshot().styleCount,
            lazyLoads: window.__dcufDiagnostics?.snapshot?.().counters?.['style.filterUi.lazyLoads'] || 0
        }));
        assert.deepEqual(afterRepeat, { styleCount: afterOpen.styleCount, lazyLoads: 1 });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('mutation bus skips irrelevant attributes and caches repeated payload searches', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.evaluate(() => {
            const noise = document.createElement('aside');
            noise.id = 'dcuf-fixture-irrelevant-churn';
            document.body.appendChild(noise);
        });
        await waitForSettled(session.page, 120);
        await session.page.evaluate(() => {
            window.__dcufDiagnostics.reset();
            const noise = document.getElementById('dcuf-fixture-irrelevant-churn');
            for (let index = 0; index < 80; index += 1) {
                const child = document.createElement('span');
                child.textContent = `irrelevant-${index}`;
                noise.appendChild(child);
                child.remove();
            }
            for (let index = 0; index < 120; index += 1) {
                noise.className = `noise-${index}`;
                noise.style.width = `${index}px`;
            }
        });
        await waitForSettled(session.page, 120);
        const churn = await getDiagnostics(session.page);
        assert.equal((churn.counters['mutation.rawRecords'] || 0) >= 200, true, JSON.stringify(churn.counters));
        assert.equal(churn.counters['mutation.skippedRecords'], churn.counters['mutation.rawRecords']);
        assert.equal(churn.counters['mutation.records'] || 0, 0);
        assert.equal(churn.counters['mutation.dispatches'] || 0, 0);
        assert.equal(churn.counters['mutation.immediateDispatches'] || 0, 0);

        const payloadContract = await session.page.evaluate(() => {
            window.__dcufDiagnostics.reset();
            const coordinator = window.__dcufRuntimeCoordinator;
            const target = document.querySelector('#comment_wrap_1 .comment_box');
            const payload = coordinator.buildMutationPayload([{
                type: 'childList',
                target,
                addedNodes: [],
                removedNodes: []
            }]);
            const first = payload.collectMatches('.comment_box', { includeRoots: true });
            const second = payload.collectMatches('.comment_box', { includeRoots: true });
            const identityRecord = { type: 'attributes', attributeName: 'data-uid', target: target.querySelector('.ub-writer') };
            const classRecord = { type: 'attributes', attributeName: 'class', target };
            const listTarget = document.querySelector('.view_bottom table.gall_list tbody');
            const listRecord = { type: 'childList', target: listTarget, addedNodes: [document.createElement('tr')], removedNodes: [] };
            const identityClassification = coordinator.classifyImmediateMutationRecords([identityRecord]);
            const classClassification = coordinator.classifyImmediateMutationRecords([classRecord]);
            const listClassification = coordinator.classifyImmediateMutationRecords([listRecord]);
            return {
                firstCount: first.length,
                secondCount: second.length,
                sameElement: first[0] === second[0],
                cacheCounters: window.__dcufDiagnostics.snapshot().counters,
                immediateIdentityCount: identityClassification.comments.length,
                immediateIdentityListCount: identityClassification.viewBottomList.length,
                immediateClassCount: classClassification.all.length,
                immediateListCount: listClassification.viewBottomList.length,
                immediateListCommentCount: listClassification.comments.length
            };
        });
        assert.deepEqual({
            firstCount: payloadContract.firstCount,
            secondCount: payloadContract.secondCount,
            sameElement: payloadContract.sameElement,
            immediateIdentityCount: payloadContract.immediateIdentityCount,
            immediateIdentityListCount: payloadContract.immediateIdentityListCount,
            immediateClassCount: payloadContract.immediateClassCount,
            immediateListCount: payloadContract.immediateListCount,
            immediateListCommentCount: payloadContract.immediateListCommentCount
        }, {
            firstCount: 1,
            secondCount: 1,
            sameElement: true,
            immediateIdentityCount: 1,
            immediateIdentityListCount: 0,
            immediateClassCount: 0,
            immediateListCount: 1,
            immediateListCommentCount: 0
        });
        assert.equal(payloadContract.cacheCounters['mutation.collectMatches.cacheMisses'], 1);
        assert.equal(payloadContract.cacheCounters['mutation.collectMatches.cacheHits'], 1);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('mini view bottom buttons remain clickable above article overlays', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width: 1120, height: 900 } });
    try {
        await session.goto('/mini/board/view/?id=test&no=1001');
        const button = session.page.locator('.view_bottom_btnbox .modify');
        const hitContract = await button.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            const hit = document.elementFromPoint(rect.left + (rect.width / 2), rect.top + (rect.height / 2));
            const boxStyle = getComputedStyle(element.closest('.view_bottom_btnbox'));
            return {
                topmost: hit === element || element.contains(hit),
                boxPosition: boxStyle.position,
                boxZIndex: Number(boxStyle.zIndex)
            };
        });
        assert.equal(hitContract.topmost, true, 'the native mini-view button must win hit testing');
        assert.equal(hitContract.boxPosition, 'relative');
        assert.equal(hitContract.boxZIndex >= 1, true);
        await button.click();
        assert.equal(await session.page.evaluate(() => window.__fixtureMiniButtonClicks || 0), 1);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('comment add edit delete and detached replies stay root-scoped and filtered', 'functional', async ({ browser, server }) => {
    const blockedUids = ['blocked-parent-dynamic', 'blocked-edit-dynamic', 'blocked-added-dynamic'];
    const session = await createTestPage(browser, server.baseUrl, {
        storage: {
            ...noStatsStorage,
            [storageKeys.personalList]: {
                uids: blockedUids.map((id) => ({ id, name: id })),
                nicknames: [],
                ips: []
            }
        }
    });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.evaluate(() => window.__dcufDiagnostics.reset());
        await session.page.evaluate(() => {
            const mount = document.createElement('section');
            mount.id = 'fixture-detached-reply-merge';
            mount.innerHTML = `
                <div id="comment_wrap_88001" class="gall_comment comment_wrap show"><div class="comment_box"><ul class="cmt_list add">
                    <li id="comment_li_88001" class="ub-content" data-no="88001">
                        <div class="cmt_info"><div class="cmt_nickbox"><span class="gall_writer ub-writer" data-uid="blocked-parent-dynamic" data-nick="blocked parent"><span class="nickname"><em>blocked parent</em></span></span></div></div>
                        <div class="cmt_txtbox"><p class="usertxt ub-word">blocked parent body</p></div>
                    </li>
                    <li id="reply_empty_last_li_88001" class="ub-content">
                        <div class="reply show"><div class="reply_box"><ul class="reply_list" p-no="88001">
                            <li id="reply_li_88001_1" class="ub-content"><div class="reply_info"><div class="cmt_nickbox"><span class="gall_writer ub-writer" data-uid="safe-root-scoped-reply" data-nick="safe reply"></span></div></div><div class="cmt_txtbox">safe reply body</div></li>
                        </ul></div></div>
                    </li>
                </ul></div></div>
            `;
            document.querySelector('#focus_cmt').after(mount);
            const list = mount.querySelector('.cmt_list');
            const parent = mount.querySelector('#comment_li_88001');
            const wrapper = mount.querySelector('#reply_empty_last_li_88001');
            const reply = mount.querySelector('#reply_li_88001_1');
            window.__dcufDetachedReplyTopology = {
                list,
                parent,
                wrapper,
                reply,
                parentNextSibling: parent.nextSibling,
                wrapperNextSibling: wrapper.nextSibling,
                replyParent: reply.parentNode
            };
        });
        await waitForSettled(session.page, 500);
        const mergedState = await session.page.evaluate(() => {
            const topology = window.__dcufDetachedReplyTopology;
            const parent = topology.parent;
            const wrapper = topology.wrapper;
            const reply = topology.reply;
            return {
                ownInfoDisplay: getComputedStyle(parent.querySelector(':scope > .cmt_info')).display,
                replyDisplay: getComputedStyle(reply).display,
                shell: parent.getAttribute('data-dcuf-comment-shell-blocked'),
                parentDisplay: parent.style.display,
                movedIntoParent: Boolean(parent.querySelector(':scope > .reply.show #reply_li_88001_1')),
                topologyPreserved: parent.isConnected
                    && wrapper.isConnected
                    && reply.isConnected
                    && parent.parentNode === topology.list
                    && wrapper.parentNode === topology.list
                    && parent.nextSibling === topology.parentNextSibling
                    && wrapper.nextSibling === topology.wrapperNextSibling
                    && reply.parentNode === topology.replyParent,
                roles: {
                    parent: parent.getAttribute('data-dcuf-role'),
                    wrapper: wrapper.getAttribute('data-dcuf-role'),
                    reply: reply.getAttribute('data-dcuf-role')
                },
                adapterPresent: Boolean(window.__dcufCommentHostAdapter),
                adapterResources: window.__dcufCommentHostAdapter?.snapshotResources?.() || null,
                initialRootSurface: document.querySelector('#focus_cmt')?.getAttribute('data-dcuf-surface') || null
            };
        });
        const mergeDiagnostics = await getDiagnostics(session.page);
        assert.equal(mergedState.movedIntoParent, false, JSON.stringify({ mergedState, counters: mergeDiagnostics.counters, gauges: mergeDiagnostics.gauges }));
        assert.equal(mergedState.topologyPreserved, true);
        assert.deepEqual(mergedState.roles, { parent: 'comment-item', wrapper: 'detached-reply-item', reply: 'reply-item' }, JSON.stringify(mergedState));
        assert.equal(mergedState.ownInfoDisplay, 'none');
        assert.equal(mergedState.replyDisplay, 'list-item');
        assert.equal(mergedState.shell, '1');
        assert.equal(mergedState.parentDisplay, '');

        const editFrames = await session.page.evaluate(async () => {
            const item = document.getElementById('comment_li_3');
            const writer = item.querySelector('.ub-writer');
            writer.setAttribute('data-uid', 'blocked-edit-dynamic');
            writer.setAttribute('data-nick', 'blocked edit');
            const frames = [];
            for (let index = 0; index < 3; index += 1) {
                await new Promise((resolve) => requestAnimationFrame(resolve));
                frames.push(item.style.display);
            }
            return frames;
        });
        assert.equal(editFrames.every((display) => display === 'none'), true, JSON.stringify(editFrames));
        await session.page.locator('#comment_li_3').evaluate((item) => item.remove());
        await waitForSettled(session.page, 180);
        assert.equal(await session.page.locator('#comment_li_3').count(), 0);

        const addFrames = await session.page.evaluate(async () => {
            window.__dcufFixture.addComments(1, { uid: 'blocked-added-dynamic', nick: 'blocked added' });
            const item = document.querySelector('[data-uid="blocked-added-dynamic"]')?.closest('li');
            const frames = [];
            for (let index = 0; index < 3; index += 1) {
                await new Promise((resolve) => requestAnimationFrame(resolve));
                frames.push(item?.style.display || 'missing');
            }
            return frames;
        });
        assert.equal(addFrames.every((display) => display === 'none'), true, JSON.stringify(addFrames));
        await waitForSettled(session.page, 220);
        const diagnostics = await getDiagnostics(session.page);
        assert.equal(diagnostics.counters['filter.fullRefilter.runs'] || 0, 0);
        assert.equal((diagnostics.counters['filter.syncPass.comments.runs'] || 0) <= 3, true, JSON.stringify(diagnostics.counters));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('focus comment reply composer collapse clears merged card state', 'functional', async ({ browser, server }) => {

    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.evaluate(() => {
            const parent = document.querySelector('#comment_li_3');
            if (!(parent instanceof HTMLElement)) throw new Error('focus comment fixture parent missing');

            const placeholder = document.createElement('li');
            placeholder.id = 'reply_empty_last_li_3';
            placeholder.innerHTML = '<div class="reply show"><div class="reply_box"><ul class="reply_list" p-no="3"><li id="reply_li_3_1" class="ub-content"><div class="reply_info">reply composer fixture</div></li></ul></div></div>';
            parent.after(placeholder);
        });

        await session.page.waitForFunction(() => {
            const parent = document.querySelector('#comment_li_3');
            const placeholder = document.querySelector('#reply_empty_last_li_3');
            return parent?.getAttribute('data-dcuf-focus-group-parent') === '1'
                && Boolean(parent.style.getPropertyValue('--dcuf-focus-group-extend'))
                && placeholder?.getAttribute('data-dcuf-focus-group-reply') === '1';
        });

        await session.page.locator('#reply_empty_last_li_3').evaluate((placeholder) => placeholder.replaceChildren());
        await session.page.waitForFunction(() => {
            const parent = document.querySelector('#comment_li_3');
            const placeholder = document.querySelector('#reply_empty_last_li_3');
            return !parent?.hasAttribute('data-dcuf-focus-group-parent')
                && !parent?.style.getPropertyValue('--dcuf-focus-group-extend')
                && !placeholder?.hasAttribute('data-dcuf-focus-group-reply');
        });

        const closedState = await session.page.locator('#reply_empty_last_li_3').evaluate((placeholder) => ({
            childCount: placeholder.childElementCount,
            text: placeholder.textContent.trim(),
            groupReply: placeholder.hasAttribute('data-dcuf-focus-group-reply')
        }));
        assert.deepEqual(closedState, { childCount: 0, text: '', groupReply: false });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('mobile list presentation preserves native control topology behind semantic surfaces', 'functional', async ({ browser, server }) => {
    const semanticCases = [
        { path: '/board/lists?id=test', viewport: { width: 390, height: 844 }, surfaceCount: 4 },
        { path: '/board/lists?id=test', viewport: { width: 1280, height: 900 }, surfaceCount: 4 },
        { path: '/mgallery/board/lists?id=test', viewport: { width: 1280, height: 900 }, surfaceCount: 4 },
        { path: '/board/view?id=test&no=1001', viewport: { width: 1280, height: 900 }, surfaceCount: 3 },
    ];

    for (const testCase of semanticCases) {
        const session = await createTestPage(browser, server.baseUrl, {
            storage: noStatsStorage,
            viewport: testCase.viewport,
            hasTouch: testCase.viewport.width <= 640,
            isMobile: testCase.viewport.width <= 640,
        });
        try {
            await session.goto(testCase.path);
            await session.page.waitForSelector('[data-dcuf-surface="list-host"][data-dcuf-controls-ready="1"]');
            // Role projection can precede the existing initial visibility transition.
            // Geometry/hit checks describe the usable control, not that transient frame.
            const toolbarPrimary = session.page.locator('[data-dcuf-surface="list-toolbar"] [data-dcuf-role="primary-action"]');
            if (await toolbarPrimary.count()) await toolbarPrimary.waitFor({ state: 'visible' });
            const report = await session.page.evaluate(() => {
                const baseline = window.__fixtureListControlBaseline;
                const topology = Object.fromEntries(Object.entries(baseline?.topology || {}).map(([key, entry]) => [
                    key,
                    entry === null || (
                        entry.element?.parentNode === entry.parent
                        && entry.element?.nextSibling === entry.nextSibling
                    ),
                ]));
                const form = document.querySelector('[data-dcuf-surface="list-search"]');
                const formSignature = form ? Array.from(form.elements).map((field) => ({
                    tag: field.tagName,
                    type: field.getAttribute('type'),
                    name: field.getAttribute('name'),
                    value: field.value,
                })) : [];
                const rect = (element) => {
                    if (!(element instanceof HTMLElement)) return null;
                    const box = element.getBoundingClientRect();
                    const style = getComputedStyle(element);
                    return {
                        x: box.x,
                        right: box.right,
                        width: box.width,
                        height: box.height,
                        display: style.display,
                        radius: Number.parseFloat(style.borderRadius) || 0,
                        background: style.backgroundColor,
                        shadow: style.boxShadow,
                    };
                };
                const list = document.querySelector('[data-dcuf-surface="list-container"]');
                const rows = Array.from(document.querySelectorAll('[data-dcuf-surface="list-item"]'));
                const visibleSearchTypeControls = Array.from(form?.querySelectorAll('[data-dcuf-role="select"], [data-dcuf-role="legacy-select"]') || [])
                    .filter((element) => {
                        const style = getComputedStyle(element);
                        return style.display !== 'none' && style.visibility !== 'hidden';
                    }).length;
                const animatedRows = rows.filter((row) => getComputedStyle(row).animationName !== 'none').length;
                const firstRowStyle = rows[0] ? getComputedStyle(rows[0]) : null;
                const toolbarRight = document.querySelector('[data-dcuf-surface="list-toolbar"] [data-dcuf-role="toolbar-actions"]');
                const toolbar = document.querySelector('[data-dcuf-surface="list-toolbar"]');
                const toolbarPrimary = toolbar?.querySelector('[data-dcuf-role="primary-action"]');
                const pageSize = toolbar?.querySelector('[data-dcuf-role="page-size"]');
                const searchControls = form?.querySelector('[data-dcuf-role="controls"]');
                const searchSelect = form?.querySelector('[data-dcuf-role="select"]');
                const searchButton = form?.querySelector('[data-dcuf-role="submit"]');
                const paging = document.querySelector('[data-dcuf-surface="list-pagination"]');
                const currentPage = paging?.querySelector('[data-dcuf-role="page"][data-dcuf-state="current"]');
                return {
                    topology,
                    formSignature,
                    baselineFormSignature: baseline?.formSignature || [],
                    semanticSurfaceCount: document.querySelectorAll('[data-dcuf-surface="list-toolbar"], [data-dcuf-surface="list-actions"], [data-dcuf-surface="list-pagination"], [data-dcuf-surface="list-search"]').length,
                    customBottomControls: document.querySelectorAll('.custom-bottom-controls').length,
                    originalFormCount: document.querySelectorAll('form[name="frmSearch"]').length,
                    rowCount: rows.length,
                    list: rect(list),
                    firstRow: rect(rows[0]),
                    rowMarginBottom: firstRowStyle ? Number.parseFloat(firstRowStyle.marginBottom) || 0 : -1,
                    rowBorderBottom: firstRowStyle ? Number.parseFloat(firstRowStyle.borderBottomWidth) || 0 : -1,
                    animatedRows,
                    visibleSearchTypeControls,
                    searchControls: rect(searchControls),
                    searchSelect: rect(searchSelect),
                    searchButton: rect(searchButton),
                    pagination: rect(paging),
                    listActions: rect(document.querySelector('[data-dcuf-surface="list-actions"]')),
                    toolbar: rect(toolbar),
                    toolbarPrimary: rect(toolbarPrimary),
                    pageSize: rect(pageSize),
                    toolbarPrimaryHit: toolbarPrimary ? (() => {
                        const box = toolbarPrimary.getBoundingClientRect();
                        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
                        return hit === toolbarPrimary || toolbarPrimary.contains(hit);
                    })() : null,
                    toolbarRightPosition: toolbarRight ? getComputedStyle(toolbarRight).position : null,
                    currentPageAria: currentPage?.getAttribute('aria-current') || '',
                    pageLinkHref: paging?.querySelector('a')?.getAttribute('href') || '',
                    horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                };
            });

            assert.equal(Object.values(report.topology).every(Boolean), true, JSON.stringify(report.topology));
            assert.deepEqual(report.formSignature, report.baselineFormSignature);
            assert.equal(report.semanticSurfaceCount, testCase.surfaceCount, JSON.stringify(report));
            assert.equal(report.customBottomControls, 0, 'presentation must not wrap or reparent host controls');
            assert.equal(report.originalFormCount, 1);
            assert.equal(report.rowCount > 0, true);
            assert.equal(report.list?.display !== 'none', true);
            assert.equal(report.firstRow?.radius <= 1, true, JSON.stringify(report));
            assert.equal(report.rowMarginBottom <= 1, true, JSON.stringify(report));
            assert.equal(report.rowBorderBottom >= 1, true, JSON.stringify(report));
            assert.equal(report.animatedRows <= 8, true, JSON.stringify(report));
            assert.equal(report.visibleSearchTypeControls, 1, JSON.stringify(report));
            assert.equal(report.searchSelect?.height >= 44, true, JSON.stringify(report));
            assert.equal(report.searchButton?.height >= 44, true, JSON.stringify(report));
            assert.equal(report.pagination?.radius >= 10, true, JSON.stringify(report));
            if (testCase.path.includes('/lists')) {
                for (const box of [report.listActions, report.pagination]) {
                    assert.ok(Math.abs(box.x - report.list.x) <= 1 && Math.abs(box.right - report.list.right) <= 1,
                        'B1 bottom controls follow the reading column gutter: ' + JSON.stringify(report));
                }
                assert.ok(report.searchControls.width <= 640, 'Search stays a bounded secondary control: ' + JSON.stringify(report));
                assert.ok(Math.abs((report.searchControls.x + report.searchControls.right) / 2
                    - (report.list.x + report.list.right) / 2) <= 1, 'Search remains centered in the reading column');
            }
            assert.equal(report.pageLinkHref.includes('page='), true);
            assert.equal(report.horizontalOverflow <= 1, true, JSON.stringify(report));
            if (report.toolbarRightPosition !== null) assert.equal(report.toolbarRightPosition, 'static');
            if (report.pageSize !== null) assert.equal(report.pageSize.height >= 40, true, JSON.stringify(report));
            if (report.toolbarPrimaryHit !== null) assert.equal(report.toolbarPrimaryHit, true, JSON.stringify(report));

            if (testCase.path.includes('/lists')) {
                await session.page.locator('#dcuf-testbed-controls').evaluate((controls) => { controls.style.display = 'none'; });
                await session.page.locator('[data-dcuf-surface="list-toolbar"] [data-dcuf-role="primary-action"]').click();
                await session.page.locator('[data-dcuf-surface="list-actions"] [data-dcuf-role="primary-action"]').click();
                await session.page.locator('[data-dcuf-surface="list-search"] [data-dcuf-role="submit"]').click();
                assert.equal(await session.page.evaluate(() => window.__fixtureWriteClicks || 0), 2);
                assert.equal(await session.page.evaluate(() => window.__fixtureSearchClicks || 0), 1);
            }
            // Public dark sheet: its two classes plus the native A beat a two-attribute page rule.
            await session.page.addStyleTag({ content: '.darkmode .bottom_paging_box a { color: #888; }' });
            await session.page.evaluate(() => document.documentElement.classList.add('darkmode'));
            const pageInk = await session.page.evaluate(() => {
                const page = document.querySelector('[data-dcuf-role="page"]:not([data-dcuf-state="current"])');
                const probe = document.createElement('span');
                probe.style.color = 'var(--dcuf-theme-fg)';
                page.append(probe);
                const result = { actual: getComputedStyle(page).color, expected: getComputedStyle(probe).color };
                probe.remove();
                return result;
            });
            assert.equal(pageInk.actual, pageInk.expected, 'Native dark paging cannot override the owned navigation ink');
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('list toolbar never covers the gallery heading search input', 'functional', async ({ browser, server }) => {
    for (const width of [320, 390, 750, 1280]) {
        for (const path of ['/board/lists?id=test', '/mini/board/lists?id=test', '/mgallery/board/lists?id=test']) {
            const session = await createTestPage(browser, server.baseUrl, {
                storage: noStatsStorage, viewport: { width, height: 900 }
            });
            try {
                await session.goto(path);
                await session.page.waitForSelector('[data-dcuf-surface="list-toolbar"] [data-dcuf-role="tablist"]');
                await session.page.locator('#dcuf-testbed-controls').evaluate((element) => { element.style.display = 'none'; });
                const reachability = await session.page.evaluate(() => {
                    const input = document.querySelector('.page_head .gall_search input');
                    const toolbar = document.querySelector('[data-dcuf-surface="list-toolbar"]');
                    const tablist = toolbar?.querySelector('[data-dcuf-role="tablist"]');
                    const inputBox = input?.getBoundingClientRect();
                    const toolbarBox = toolbar?.getBoundingClientRect();
                    const tablistBox = tablist?.getBoundingClientRect();
                    const target = inputBox && document.elementFromPoint(
                        inputBox.left + inputBox.width / 2, inputBox.top + inputBox.height / 2);
                    return {
                        inputHit: Boolean(inputBox?.width && inputBox?.height
                            && (target === input || input?.contains(target))),
                        tablistContained: Boolean(tablistBox && toolbarBox
                            && tablistBox.top >= toolbarBox.top - 1 && tablistBox.bottom <= toolbarBox.bottom + 1),
                        tabHits: Array.from(tablist?.querySelectorAll('a') || [], (link) => {
                            const box = link.getBoundingClientRect();
                            const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
                            return box.width > 0 && box.height > 0 && box.left >= 0 && box.right <= innerWidth
                                && (hit === link || link.contains(hit));
                        }),
                        coveringRole: target?.closest?.('[data-dcuf-role]')?.getAttribute('data-dcuf-role') || null,
                        geometry: {
                            toolbar: toolbarBox && { top: toolbarBox.top, bottom: toolbarBox.bottom },
                            tablist: tablistBox && { top: tablistBox.top, bottom: tablistBox.bottom },
                            list: tablist?.querySelector('ul')?.getBoundingClientRect().toJSON()
                        }
                    };
                });
                assert.equal(reachability.inputHit, true, `${path}@${width}: ${JSON.stringify(reachability)}`);
                assert.equal(reachability.tablistContained, true, `${path}@${width}: ${JSON.stringify(reachability)}`);
                assert.equal(reachability.tabHits.length > 0 && reachability.tabHits.every(Boolean), true,
                    `${path}@${width}: ${JSON.stringify(reachability)}`);
                await session.page.locator('.page_head .gall_search input').click({ timeout: 3000 });
                assert.equal(await session.page.evaluate(() => document.activeElement
                    === document.querySelector('.page_head .gall_search input')), true, `${path}@${width}`);
                assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
                if (width === 390 && path === '/board/lists?id=test') {
                    const rollback = await session.page.evaluate(() => {
                        const toolbar = document.querySelector('.list_array_option');
                        const baseline = window.__fixtureListControlBaseline?.topology?.toolbar?.style;
                        window.__dcufListHostAdapter.dispose(document.querySelector('.gall_listwrap'));
                        return {
                            baseline,
                            restored: toolbar.getAttribute('style'),
                            height: toolbar.style.height,
                            owned: toolbar.hasAttribute('data-dcuf-surface')
                        };
                    });
                    assert.equal(rollback.baseline, 'height:36px');
                    assert.equal(rollback.restored, rollback.baseline, JSON.stringify(rollback));
                    assert.equal(rollback.height, '36px', JSON.stringify(rollback));
                    assert.equal(rollback.owned, false, JSON.stringify(rollback));
                }
            } finally { await session.close(); }
        }
    }
});

mobileTest('native list toolbar contains tabs categories and actions without overlap', 'functional', async ({ browser, server }) => {
    const presenter = await readFile(path.join(testbedDir, '../src/targets/mobile/list-presenter.js'), 'utf8');
    const css = presenter.match(/const CSS = `([\s\S]*?)`;/)?.[1];
    assert.ok(css, 'list presenter CSS must exist');
    const parserPage = await browser.newPage();
    let selectors;
    try {
        selectors = await parserPage.evaluate((source) => {
            const sheet = new CSSStyleSheet();
            sheet.replaceSync(source);
            const walk = (rules) => Array.from(rules).flatMap((rule) => rule.selectorText
                ? [rule.selectorText] : rule.cssRules ? walk(rule.cssRules) : []);
            return walk(sheet.cssRules).join('\n');
        }, css);
    } finally { await parserPage.close(); }
    // Existing B1 category selection retains exactly these two native .on
    // hooks. This geometry repair does not introduce another native selector.
    const scopedSelectors = selectors
        .replaceAll('[data-dcuf-role="category-list"] > li.on > a', '[data-dcuf-role="category-list"] > li > a')
        .replaceAll('[data-dcuf-role="category-list"] > li > a.on', '[data-dcuf-role="category-list"] > li > a');
    assert.doesNotMatch(scopedSelectors, /\.(?!dcuf-)[A-Za-z_][\w-]*/,
        'List presentation uses semantic/owned selectors except the two incumbent category-state hooks');
    for (const width of [980, 320, 390, 412, 750, 1280]) {
        for (const variant of ['major', 'minor', 'mini']) {
            for (const dark of [false, true]) {
                const prefix = variant === 'major' ? '' : variant === 'minor' ? '/mgallery' : '/mini';
                const session = await createTestPage(browser, server.baseUrl, {
                    storage: noStatsStorage, viewport: { width, height: 900 }
                });
                try {
                    await session.goto(`${prefix}/board/lists?id=test&nativeToolbar=1`);
                    await session.page.waitForSelector('[data-dcuf-surface="list-toolbar"] [data-dcuf-role="tablist"]');
                    await session.page.locator('#dcuf-testbed-controls').evaluate(element => { element.style.display = 'none'; });
                    if (dark) await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
                    const report = await session.page.evaluate(() => {
                        const toolbar = document.querySelector('[data-dcuf-surface="list-toolbar"]');
                        const rect = element => element.getBoundingClientRect().toJSON();
                        const box = rect(toolbar);
                        const controls = Array.from(toolbar.querySelectorAll('.array_tab button, .center_box a, select, .btn_write'));
                        // Categories intentionally scroll in their original list. Compare the
                        // painted intersection, then prove every original link is reachable below.
                        const boxes = controls.map(element => {
                            const r = rect(element), list = element.closest('[data-dcuf-role="category-list"]');
                            if (!list) return r;
                            const clip = rect(list), left = Math.max(r.left, clip.left), right = Math.min(r.right, clip.right);
                            return { ...r, x: left, left, right, width: Math.max(0, right - left) };
                        });
                        const contained = r => r.width >= 1 && r.height >= 1 && r.left >= box.left - 1
                            && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
                        return {
                            box, parent: rect(toolbar.parentElement), boxes,
                            tablist: rect(toolbar.querySelector('.array_tab')),
                            allContained: boxes.filter(r => r.width > 0).every(contained),
                            categoryFlow: Array.from(toolbar.querySelectorAll('.center_box a')).every(element => {
                                const r = rect(element), parent = rect(element.closest('ul'));
                                return r.width <= parent.width + 1 && r.top >= parent.top - 1
                                    && r.bottom <= parent.bottom + 1;
                            }),
                            writeLabel: (() => {
                                const link = toolbar.querySelector('.btn_write');
                                const range = document.createRange(); range.selectNodeContents(link);
                                const text = range.getBoundingClientRect(), r = rect(link);
                                return text.width > 0 && text.left >= r.left - 1 && text.right <= r.right + 1
                                    && text.top >= r.top - 1 && text.bottom <= r.bottom + 1;
                            })(),
                            allHit: controls.every((element, i) => {
                                const r = boxes[i];
                                if (r.width <= 0) return true;
                                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                                return hit === element || element.contains(hit);
                            }),
                            overlap: boxes.some((a, i) => boxes.some((b, j) => i < j && a.width > 0 && b.width > 0
                                && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1
                                && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)),
                            identity: window.__fixtureNativeToolbarControls.every(({element, parent, next}) =>
                                element.isConnected && element.parentNode === parent && element.nextSibling === next)
                        };
                    });
                    const label = `${variant}@${width}/${dark ? 'dark' : 'light'}: ${JSON.stringify(report)}`;
                    const inset = width <= 899 ? 16 : 20;
                    assert.equal(Math.abs(report.box.width - (report.parent.width - inset)) <= 1, true, label);
                    assert.equal(Math.abs((report.box.left + report.box.right) / 2 - (report.parent.left + report.parent.right) / 2) <= 1, true, label);
                    assert.equal(report.allContained, true, label);
                    assert.equal(report.categoryFlow, true, label);
                    assert.equal(report.writeLabel, true, label);
                    assert.equal(report.allHit, true, label);
                    assert.equal(report.overlap, false, label);
                    assert.equal(report.identity, true, label);
                    for (const link of await session.page.locator('.center_box a').all()) {
                        await link.scrollIntoViewIfNeeded();
                        await link.click({ trial: true });
                    }
                    // B1 tabs size to their labels; preserve each target rather than a legacy group width.
                    assert.equal(report.tablist.width >= 132, true, label);
                    assert.equal(report.boxes.slice(0, 3).every(r => r.width >= 44 && r.height >= 40), true, label);
                    await session.page.locator('.array_tab button').first().click();
                    await session.page.locator('.array_tab button').nth(1).focus();
                    await session.page.keyboard.press('Enter');
                    assert.equal(await session.page.evaluate(() => window.__fixtureNativeTabClicks), 2, label);
                    if (variant !== 'major') {
                        await session.page.locator('.center_box a').first().click();
                        assert.equal(await session.page.evaluate(() => window.__fixtureNativeCategoryClicks), 1, label);
                    }
                    await session.page.locator('#sarray_numbers').selectOption('30');
                    assert.equal(await session.page.evaluate(() => window.__fixtureNativeCountChanges), 1, label);
                    await session.page.locator('[data-dcuf-surface="list-toolbar"] .btn_write').click();
                    assert.equal(await session.page.evaluate(() => window.__fixtureWriteClicks), 1, label);
                    assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
                    if (width === 980 && variant === 'minor' && dark) {
                        const restored = await session.page.evaluate(() => {
                            const toolbar = document.querySelector('.list_array_option');
                            window.__dcufListHostAdapter.dispose(document.querySelector('.gall_listwrap'));
                            return {
                                roles: toolbar.querySelectorAll('[data-dcuf-role]').length,
                                style: toolbar.getAttribute('style'),
                                identity: window.__fixtureNativeToolbarControls.every(({element,parent,next}) =>
                                    element.isConnected && element.parentNode === parent && element.nextSibling === next)
                            };
                        });
                        assert.deepEqual(restored, {roles:0,style:'height:36px',identity:true}, label);
                    }
                } finally { await session.close(); }
            }
        }
    }
});

mobileTest('gallery door keeps the original hot-rank popup DOM and layout', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width: 1280, height: 900 } });
    try {
        await session.goto('/mgallery/board/lists/?id=test');
        assert.equal(await session.page.locator('#hot_rank_pop2').count(), 1, 'the host popup id must not be cloned');
        assert.equal(await session.page.locator('.issue_wrap .issue_contentbox #hot_rank_pop2').count(), 1, 'the original host rank popup must retain its native parent');
        assert.equal(await session.page.locator('[data-dcuf-host-popup-portal="1"]').count(), 0, 'the native rank popup must not be portaled');
        assert.equal(await session.page.locator('.issue_wrap > [data-fixture-original-door="1"]').count(), 1, 'the original host door must remain in its native issue wrapper');
        assert.equal(await session.page.locator('.dcuf-header-drawer [data-dcuf-drawer-source="issue"][data-dcuf-drawer-clone="1"]').count(), 0, 'the mobile drawer must not clone the interactive issue source');
        assert.equal(await session.page.locator('.issue_wrap .issue_contentbox[data-dcuf-header-native-door="1"]').count(), 1, 'the original issue source must have the reversible visual marker');
        assert.equal(await session.page.locator('.dcuf-header-drawer [data-fixture-original-issue-wrap="1"]').count(), 0, 'the desktop issue wrapper must remain outside the mobile drawer');
        assert.equal(await session.page.locator('.dcuf-header-drawer .pop_wrap').count(), 0, 'host popups must never be cloned into the drawer');
        await session.page.locator('#dcuf-testbed-controls').evaluate((element) => { element.style.display = 'none'; });
        const headerHitContract = await session.page.evaluate(() => {
            const probe = (selector) => {
                const element = document.querySelector(selector);
                if (!(element instanceof HTMLElement)) return null;
                const rect = element.getBoundingClientRect();
                const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
                return {
                    selector,
                    rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                    hit: hit ? `${hit.tagName.toLowerCase()}#${hit.id}.${hit.className}` : null,
                    reachable: hit === element || element.contains(hit),
                };
            };
            return {
                relate: probe('.page_head .relate'),
                guide: probe('.page_head .gall_useinfo'),
                issue: probe('.page_head .fixture-issue-more'),
                toolbar: probe('[data-dcuf-surface="list-toolbar"]'),
                pageSize: probe('[data-dcuf-surface="list-toolbar"] [data-dcuf-role="page-size"]'),
            };
        });
        assert.equal(headerHitContract.relate?.reachable, true, JSON.stringify(headerHitContract));
        assert.equal(headerHitContract.guide?.reachable, true, JSON.stringify(headerHitContract));
        assert.equal(headerHitContract.issue?.reachable, true, JSON.stringify(headerHitContract));
        await session.page.locator('.page_head .relate').click();
        await session.page.locator('.page_head .gall_useinfo').click();
        await session.page.locator('.page_head .fixture-issue-more').click();
        assert.deepEqual(await session.page.evaluate(() => window.__fixtureHostHeaderToggles), { relation: 1, guide: 1, issue: 1 }, 'native header dropdown handlers must remain functional');
        assert.equal(await session.page.locator('#relation_popup').evaluate((element) => getComputedStyle(element).display), 'block');
        assert.equal(await session.page.locator('.issue_wrap').evaluate((element) => element.classList.contains('open')), true);
        await session.page.locator('.dcuf-header-drawer__toggle').evaluate((element) => element.click());
        await session.page.locator('.issue_wrap .btn_hotall_list').click();
        const drawerWidth = await session.page.locator('.dcuf-header-drawer__body').evaluate((element) => Math.round(element.getBoundingClientRect().width));
        assert.equal(drawerWidth >= 600 && drawerWidth <= 640, true, `mobile gallery door width: ${drawerWidth}`);
        const drawerSurface = await session.page.locator('.dcuf-header-drawer__body-inner').evaluate((element) => ({
            drawerBackground: getComputedStyle(element).backgroundColor,
            contentBackground: getComputedStyle(document.querySelector('.issue_wrap .issue_contentbox')).backgroundColor
        }));
        assert.equal(drawerSurface.drawerBackground, 'rgba(0, 0, 0, 0)', 'the retired clone panel must not paint over the native card');
        assert.notEqual(drawerSurface.contentBackground, 'rgba(0, 0, 0, 0)', 'the mobile information card must not expose the list behind it');
        const popupContract = await session.page.locator('#hot_rank_pop2').evaluate((popup) => {
            const content = popup.querySelector('.pop_content.pop_hot_mgall');
            const list = popup.querySelector('.pop_hotmgall_listbox');
            const rect = popup.getBoundingClientRect();
            const contentRect = content.getBoundingClientRect();
            return {
                visible: getComputedStyle(popup).display !== 'none',
                position: getComputedStyle(popup).position,
                insideViewport: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 && rect.bottom <= innerHeight + 1,
                contentWidth: Math.round(contentRect.width),
                popupRect: { width: Math.round(rect.width), height: Math.round(rect.height) },
                parentDisplay: getComputedStyle(popup.parentElement).display,
                parentVisibility: getComputedStyle(popup.parentElement).visibility,
                columns: Array.from(list.children).filter(n=>n.tagName==='LI'&&n.getBoundingClientRect().width>0&&Math.abs(n.getBoundingClientRect().top-list.firstElementChild.getBoundingClientRect().top)<1).length,
                internalMaxWidth: getComputedStyle(content).maxWidth
            };
        });
        assert.equal(popupContract.visible, true);
        assert.equal(popupContract.position, 'fixed');
        assert.equal(popupContract.insideViewport, true);
        assert.equal(popupContract.popupRect.width <= 860 && popupContract.contentWidth >= popupContract.popupRect.width - 2, true, `hot-rank contract: ${JSON.stringify(popupContract)}`);
        assert.equal(popupContract.columns, 5);
        assert.equal(popupContract.internalMaxWidth, 'none');
        assert.equal(await session.page.evaluate(() => window.__fixtureHotRankToggles), 1);
        const originalInternalStyle = await session.page.locator('#hot_rank_pop2 .pop_content.pop_hot_mgall').evaluate((element) => {
            const style = getComputedStyle(element);
            return { background: style.backgroundColor, color: style.color, boxSizing: style.boxSizing, maxWidth: style.maxWidth };
        });
        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        const darkInternalStyle = await session.page.locator('#hot_rank_pop2 .pop_content.pop_hot_mgall').evaluate((element) => {
            const style = getComputedStyle(element);
            return { background: style.backgroundColor, color: style.color, boxSizing: style.boxSizing, maxWidth: style.maxWidth };
        });
        assert.equal(originalInternalStyle.background, 'rgba(0, 0, 0, 0)');
        assert.equal(darkInternalStyle.background, 'rgba(0, 0, 0, 0)');
        assert.notEqual(darkInternalStyle.color, originalInternalStyle.color, 'Authorized B1 rank content follows the current reading theme');
        assert.deepEqual({boxSizing:darkInternalStyle.boxSizing,maxWidth:darkInternalStyle.maxWidth},{boxSizing:originalInternalStyle.boxSizing,maxWidth:originalInternalStyle.maxWidth});
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('통계 차단 항목은 차단 후 다시 표시되지 않는다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: statsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const selector = '#img_comment_li_2';
        await waitForHidden(session.page, selector);
        const transitions = await session.page.evaluate(async (targetSelector) => {
            const target = document.querySelector(targetSelector);
            const values = [];
            const observer = new MutationObserver((records) => records.forEach(() => values.push(target.style.display)));
            observer.observe(target, { attributes: true, attributeFilter: ['style'] });
            await new Promise((resolve) => setTimeout(resolve, 1400));
            observer.disconnect();
            return { values, finalDisplay: target.style.display };
        }, selector);
        assert.equal(transitions.finalDisplay, 'none');
        assert.equal(transitions.values.includes(''), false, `unexpected visible transition: ${transitions.values.join(',')}`);
    } finally { await session.close(); }
});

mobileTest('안정화 후 필터 pass가 유휴 상태에서 과도하게 반복되지 않는다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await waitForSettled(session.page, 1000);
        const before = await getDiagnostics(session.page);
        await waitForSettled(session.page, 1400);
        const after = await getDiagnostics(session.page);
        const beforeRuns = before.counters['filter.syncPass.comments.runs'] || 0;
        const afterRuns = after.counters['filter.syncPass.comments.runs'] || 0;
        assert.equal(afterRuns - beforeRuns <= 4, true, `comment passes increased by ${afterRuns - beforeRuns}; counters=${JSON.stringify(after.counters)}`);
    } finally { await session.close(); }
});

test('통계 필터가 꺼져 있으면 UID API 요청이 없다', 'functional', async ({ browser, server }) => {
    server.reset();
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.evaluate(() => window.__dcufFixture.addComments(5, { uid: 'safe-no-api' }));
        await waitForSettled(session.page, 600);
        assert.equal(server.state.uidRequests.length, 0);
    } finally { await session.close(); }
});

mobileTest('댓글 하나 추가 시 전체 refilter를 실행하지 않는다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const before = await getDiagnostics(session.page);
        await session.page.evaluate(() => window.__dcufFixture.addComments(1));
        await waitForSettled(session.page, 1300);
        const after = await getDiagnostics(session.page);
        assert.equal((after.counters['filter.fullRefilter.runs'] || 0) - (before.counters['filter.fullRefilter.runs'] || 0), 0);
        assert.equal((after.counters['filter.syncPass.all.runs'] || 0) - (before.counters['filter.syncPass.all.runs'] || 0), 0);
    } finally { await session.close(); }
});

test('목록 한 행 변경 시 미러 한 행만 재생성한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        const before = await getMetrics(session.page);
        const initialHandles = await session.page.locator('.custom-post-item').evaluateAll((items) => items.map((item) => item));
        await session.page.evaluate(() => window.__dcufFixture.changeOneListRow());
        await waitForSettled(session.page, 450);
        const after = await getMetrics(session.page);
        assert.equal(after.mirrorAdded - before.mirrorAdded <= 1, true, `created ${after.mirrorAdded - before.mirrorAdded} mirrors`);
        assert.equal(after.mirrorRemoved - before.mirrorRemoved <= 1, true, `removed ${after.mirrorRemoved - before.mirrorRemoved} mirrors`);
        assert.equal(await session.page.locator('.custom-post-item').count(), initialHandles.length);
    } finally { await session.close(); }
});

mobileTest('호스트 숨김 설문·광고 행이 미러 목록에 노출되지 않는다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/mgallery/board/view?id=test&no=1001');
        const visibility = await session.page.evaluate(() => ({
            originalTableVisibility: getComputedStyle(document.querySelector('.fixture-view-list table.gall_list')).visibility,
            hiddenRows: Array.from(document.querySelectorAll('.fixture-view-list tr[data-fixture-host-hidden="1"], .fixture-view-list tr[data-fixture-host-css-hidden="1"]')).map((row) => {
                const rowId = row.getAttribute('data-custom-row-id');
                const mirror = rowId ? document.querySelector(`.fixture-view-list .custom-post-item[data-custom-row-id="${rowId}"]`) : null;
                return { rowId, originalDisplay: getComputedStyle(row).display, mirrorDisplay: mirror ? getComputedStyle(mirror).display : null };
            })
        }));
        assert.equal(visibility.hiddenRows.length, 3);
        assert.equal(visibility.originalTableVisibility, 'hidden');
        assert.equal(visibility.hiddenRows.every((item) => item.mirrorDisplay === 'none'), true, JSON.stringify(visibility.hiddenRows));
    } finally { await session.close(); }
});

mobileTest('숨김 첫 행을 보존해도 목록 테마와 뷰 복구가 완료된다', 'functional', async ({ browser, server }) => {
    for (const pathname of ['/board/view?id=test&no=1001', '/mgallery/board/view?id=test&no=1001', '/board/lists?id=test']) {
        const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
        try {
            await session.goto(pathname);
            await session.page.waitForFunction(() => document.querySelectorAll('.custom-mobile-list .custom-post-item').length > 0);
            const state = await session.page.evaluate(() => {
                const hostFirst = document.querySelector('tr[data-fixture-host-css-hidden="1"]');
                const list = document.querySelector('.custom-mobile-list');
                const items = Array.from(list?.querySelectorAll('.custom-post-item') || []);
                const first = items[0];
                const positiveAreaItems = items.filter((item) => {
                    const rect = item.getBoundingClientRect();
                    return getComputedStyle(item).display !== 'none' && rect.width > 0 && rect.height > 0;
                }).length;
                return {
                    hostId: hostFirst?.getAttribute('data-custom-row-id'),
                    mirrorId: first?.getAttribute('data-custom-row-id'),
                    hostDisplay: hostFirst ? getComputedStyle(hostFirst).display : null,
                    mirrorDisplay: first ? getComputedStyle(first).display : null,
                    itemCount: items.length,
                    positiveAreaItems,
                    verify: window.__dcufPhase1Theme?.verify(list)
                };
            });
            assert.equal(state.hostId && state.hostId === state.mirrorId, true, `${pathname}: ${JSON.stringify(state)}`);
            assert.equal(state.hostDisplay, 'none', `${pathname}: ${JSON.stringify(state)}`);
            assert.equal(state.mirrorDisplay, 'none', `${pathname}: ${JSON.stringify(state)}`);
            assert.equal(state.positiveAreaItems > 0, true, `${pathname}: ${JSON.stringify(state)}`);
            assert.equal(state.verify?.ready, true, `${pathname}: ${JSON.stringify(state)}`);
            if (pathname.includes('/view')) {
                await session.page.waitForFunction(() => ['completed', 'timeout'].includes(window.__dcufRevealDebug?.recovery?.status), null, { timeout: 7000 });
                const recovery = await session.page.evaluate(() => window.__dcufRevealDebug.recovery);
                assert.equal(recovery.status, 'completed', `${pathname}: ${JSON.stringify(recovery)}`);
                assert.equal(recovery.reason, 'ready', `${pathname}: ${JSON.stringify(recovery)}`);
                assert.equal(recovery.active, false, `${pathname}: ${JSON.stringify(recovery)}`);
            }
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('목록 테마 검증은 비어 있거나 전부 숨긴 목록과 스타일 누락을 거부한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.waitForFunction(() => document.querySelectorAll('.custom-mobile-list .custom-post-item').length === 51);
        const result = await session.page.evaluate(() => {
            const verify = window.__dcufPhase1Theme.verify;
            const list = document.querySelector('.custom-mobile-list');
            const items = Array.from(list.querySelectorAll('.custom-post-item'));
            const initialOrder = items.map((item) => item.getAttribute('data-custom-row-id'));
            const absent = verify(document.createElement('section'));
            const emptyList = document.createElement('div');
            emptyList.className = 'custom-mobile-list';
            const empty = verify(emptyList);
            const visibleItem = items.find((item) => getComputedStyle(item).display !== 'none');
            const visibleStyle = visibleItem.style.cssText;
            visibleItem.style.setProperty('border-bottom-width', '0px', 'important');
            const unstyled = verify(list);
            visibleItem.style.cssText = visibleStyle;
            const firstSurface = items[0].getAttribute('data-dcuf-surface');
            items[0].removeAttribute('data-dcuf-surface');
            const missingHiddenOwner = verify(list);
            items[0].setAttribute('data-dcuf-surface', firstSurface);
            const originalStyles = items.map((item) => item.style.cssText);
            items.slice(0, -1).forEach((item) => item.style.setProperty('display', 'none', 'important'));
            const onlyLastVisible = verify(list);
            items.forEach((item, index) => { item.style.cssText = originalStyles[index]; });
            items.forEach((item) => item.style.setProperty('display', 'none', 'important'));
            const allHidden = verify(list);
            items.forEach((item, index) => { item.style.cssText = originalStyles[index]; });
            const restored = verify(list);
            return {
                absent: absent.reason,
                empty: empty.reason,
                unstyled: { reason: unstyled.reason, borderBottom: unstyled.detail?.itemBorderBottom },
                missingHiddenOwner: missingHiddenOwner.reason,
                onlyLastVisible: { reason: onlyLastVisible.reason, borderBottom: onlyLastVisible.detail?.itemBorderBottom },
                allHidden: allHidden.reason,
                restored: restored.reason,
                orderPreserved: items.every((item, index) => item.getAttribute('data-custom-row-id') === initialOrder[index]),
                firstDisplay: getComputedStyle(items[0]).display
            };
        });
        assert.equal(result.absent, 'waiting-list', JSON.stringify(result));
        assert.equal(result.empty, 'waiting-items', JSON.stringify(result));
        assert.equal(result.unstyled.borderBottom < 1, true, JSON.stringify(result));
        assert.equal(result.unstyled.reason, 'missing-row-separator', JSON.stringify(result));
        assert.equal(result.missingHiddenOwner, 'missing-semantic-owner', JSON.stringify(result));
        assert.equal(result.onlyLastVisible.borderBottom < 1, true, JSON.stringify(result));
        assert.equal(result.onlyLastVisible.reason, 'ready', JSON.stringify(result));
        assert.equal(result.allHidden, 'hidden-list-surface', JSON.stringify(result));
        assert.equal(result.restored, 'ready', JSON.stringify(result));
        assert.equal(result.orderPreserved, true, JSON.stringify(result));
        assert.equal(result.firstDisplay, 'none', JSON.stringify(result));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('현재 공개 뷰 형태의 평평한 본문과 하단 목록도 복구를 완료한다', 'functional', async ({ browser, server }) => {
    for (const variant of ['major', 'minor']) {
        const route = variant === 'minor' ? '/mgallery/board/view' : '/board/view';
        for (const { width, dark } of [{ width: 390, dark: false }, { width: 1120, dark: false }, { width: 390, dark: true }]) {
            const session = await createTestPage(browser, server.baseUrl, {
                storage: noStatsStorage, viewport: { width, height: 900 }
            });
            const pathname = `${route}?id=test&no=1001&live-shape=1${dark ? '&dark-start=1' : ''}`;
            try {
                await session.goto(pathname, { waitForReady: false });
                await session.page.waitForFunction(() => ['completed', 'timeout'].includes(window.__dcufRevealDebug?.recovery?.status), null, { timeout: 8000 });
                const state = await session.page.evaluate(() => {
                    const view = document.querySelector('#container > article > div.view_content_wrap');
                    const content = view?.querySelector('.gallview_contents');
                    const listWrap = document.querySelector('#bottom_listwrap .gall_listwrap.list');
                    const host = Array.from(listWrap?.querySelectorAll('table.gall_list tbody tr.ub-content') || []);
                    const mirror = Array.from(listWrap?.querySelectorAll('.custom-mobile-list .custom-post-item') || []);
                    const firstBox = mirror[0]?.getBoundingClientRect();
                    return {
                        hasViewBottom: Boolean(document.querySelector('.view_bottom')),
                        hasView: Boolean(view),
                        contentRole: content?.getAttribute('data-dcuf-role'),
                        contentRadius: content ? getComputedStyle(content).borderRadius : null,
                        hasBottomList: Boolean(listWrap),
                        hostCount: host.length,
                        mirrorCount: mirror.length,
                        firstHostDisplay: host[0] ? getComputedStyle(host[0]).display : null,
                        firstMirrorDisplay: mirror[0] ? getComputedStyle(mirror[0]).display : null,
                        firstMirrorArea: firstBox ? [firstBox.width, firstBox.height] : null,
                        sameOrder: host.length === mirror.length && host.every((row, index) =>
                            row.getAttribute('data-custom-row-id') === mirror[index]?.getAttribute('data-custom-row-id')),
                        positiveMirrors: mirror.filter((item) => {
                            const box = item.getBoundingClientRect();
                            return getComputedStyle(item).display !== 'none' && box.width > 0 && box.height > 0;
                        }).length,
                        listVerify: window.__dcufPhase1Theme?.verify(listWrap)?.reason,
                        viewVerify: window.__dcufPhase1ViewTheme?.verify(document, { mode: 'core' })?.reason,
                        recovery: window.__dcufRevealDebug?.recovery
                    };
                });
                const context = `${pathname} @ ${width} dark=${dark}: ${JSON.stringify(state)}`;
                assert.equal(state.hasViewBottom, false, context);
                assert.equal(state.hasView && state.hasBottomList, true, context);
                assert.equal(state.contentRole, 'article-body', context);
                assert.equal(state.contentRadius, '0px', context);
                assert.equal(state.hostCount, 52, context);
                assert.equal(state.mirrorCount, 52, context);
                assert.equal(state.firstHostDisplay, 'table-row', context);
                assert.equal(state.firstMirrorDisplay, 'block', context);
                assert.equal(state.firstMirrorArea?.every((value) => value > 0), true, context);
                assert.equal(state.sameOrder && state.positiveMirrors > 0, true, context);
                assert.equal(state.listVerify, 'ready', context);
                assert.equal(state.viewVerify, 'ready', context);
                assert.equal(state.recovery?.status, 'completed', context);
                assert.equal(state.recovery?.reason, 'ready', context);
                assert.equal(state.recovery?.active, false, context);
                assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
            } finally { await session.close(); }
        }
    }
});

mobileTest('평평한 뷰 본문 검증은 소유권과 실제 스타일 누락을 거부한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001&live-shape=1', { waitForReady: false });
        await session.page.waitForFunction(() => document.querySelector('.gallview_contents')?.getAttribute('data-dcuf-role') === 'article-body'
            && document.getElementById('dcuf-article-presenter'), null, { timeout: 8000 });
        const results = await session.page.evaluate(() => {
            const verify = () => window.__dcufPhase1ViewTheme.verify(document, { mode: 'core' }).reason;
            const content = document.querySelector('.gallview_contents');
            const ownerStyle = document.getElementById('dcuf-article-presenter');
            const ownerParent = ownerStyle.parentNode;
            const ownerNext = ownerStyle.nextSibling;
            const originalInline = content.style.cssText;
            const ready = verify();
            content.removeAttribute('data-dcuf-role');
            const missingRole = verify();
            content.setAttribute('data-dcuf-role', 'article-body');
            ownerStyle.remove();
            const missingStyle = verify();
            ownerParent.insertBefore(ownerStyle, ownerNext);
            content.style.setProperty('padding-top', '0px', 'important');
            const missingPadding = verify();
            content.style.cssText = originalInline;
            content.style.setProperty('border-radius', '18px', 'important');
            const cardDrift = verify();
            content.style.cssText = originalInline;
            return { ready, missingRole, missingStyle, missingPadding, cardDrift, restored: verify() };
        });
        assert.deepEqual(results, {
            ready: 'ready',
            missingRole: 'missing-content-owner',
            missingStyle: 'missing-content-style-owner',
            missingPadding: 'insufficient-content-padding',
            cardDrift: 'content-card-drift',
            restored: 'ready'
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('observer와 이벤트 리스너는 중복 사용자 스크립트 주입에도 늘지 않는다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        const before = await getMetrics(session.page);
        const userscript = (await readFile(await resolveBuiltUserscript(), 'utf8')).replace(/^\uFEFF/, '');
        await session.page.addScriptTag({ content: userscript });
        await waitForSettled(session.page, 250);
        const after = await getMetrics(session.page);
        const newObserverStacks = after.mutationObserverCreationStacks.slice(before.mutationObserverCreationStacks.length, before.mutationObserverCreationStacks.length + 2);
        assert.equal(after.mutationObserversCreated, before.mutationObserversCreated, `new observer stacks: ${newObserverStacks.join('\n---\n')}`);
        assert.equal(after.listenerUnique, before.listenerUnique);
        assert.equal(await session.page.locator('.custom-mobile-list').count(), isPcUserscript ? 0 : 1);
    } finally { await session.close(); }
});

test('일반 댓글, 답글, 이미지 댓글이 개인 UID 차단된다', 'functional', async ({ browser, server }) => {
    const storage = {
        ...noStatsStorage,
        [storageKeys.personalList]: {
            uids: [
                { id: 'safe-comment-2', name: '댓글' },
                { id: 'safe-reply-1-1', name: '답글' },
                { id: 'safe-image-user', name: '이미지' }
            ],
            nicknames: [],
            ips: []
        }
    };
    const session = await createTestPage(browser, server.baseUrl, { storage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await waitForFiltered(session.page, '#comment_li_2');
        await waitForHidden(session.page, '#reply_li_1_1');
        await waitForHidden(session.page, '#img_comment_li_1');
    } finally { await session.close(); }
});

mobileTest('댓글 닫힘 상태는 접힌 래퍼 밖으로 댓글을 노출하지 않고 다시 열 수 있다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const result = await session.page.evaluate(async () => {
            const wrap = document.querySelector('#focus_cmt > div[id^="comment_wrap_"]');
            const box = wrap?.querySelector(':scope > .comment_box');
            if (!(wrap instanceof HTMLElement) || !(box instanceof HTMLElement)) return { missing: true };
            const visibleWriterCount = () => Array.from(box.querySelectorAll('.ub-writer')).filter((writer) => {
                const style = getComputedStyle(writer);
                const rect = writer.getBoundingClientRect();
                return style.display !== 'none'
                    && style.visibility !== 'hidden'
                    && Number(style.opacity) > 0
                    && rect.width > 0
                    && rect.height > 0;
            }).length;
            const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
            wrap.classList.remove('show');
            await nextFrame();
            const closed = {
                wrapClass: wrap.className,
                matchesClosedSelector: wrap.matches('#focus_cmt > div[id^="comment_wrap_"].comment_wrap:not(.show)'),
                wrapOverflow: getComputedStyle(wrap).overflow,
                boxDisplay: getComputedStyle(box).display,
                visibleWriterCount: visibleWriterCount()
            };

            wrap.classList.add('show');
            await nextFrame();
            const open = {
                boxDisplay: getComputedStyle(box).display,
                visibleWriterCount: visibleWriterCount()
            };
            return { missing: false, closed, open };
        });

        assert.equal(result.missing, false);
        assert.deepEqual(result.closed, {
            wrapClass: 'gall_comment comment_wrap',
            matchesClosedSelector: true,
            wrapOverflow: 'hidden',
            boxDisplay: 'none',
            visibleWriterCount: 0
        });
        assert.equal(result.open.boxDisplay, 'block');
        assert.equal(result.open.visibleWriterCount > 0, true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('간편차단 UI로 개인 차단과 차단 해제가 동작한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const target = '#comment_li_2';
        const uid = await session.page.locator(`${target} .ub-writer`).getAttribute('data-uid');
        await session.page.locator('#dc-personal-block-fab').click();
        await session.page.locator('#dc-personal-block-drawer [data-dcuf-fab-action="quick-block"]').click();
        assert.deepEqual(await session.page.locator(`${target} .ub-writer`).evaluate((element) => ({
            surface: element.getAttribute('data-dcuf-surface'),
            role: element.getAttribute('data-dcuf-role'),
            state: element.getAttribute('data-dcuf-state'),
            commentRole: element.getAttribute('data-dcuf-comment-role')
        })), {
            surface: 'personal-selection-target',
            role: 'writer',
            state: 'active',
            commentRole: activeTarget === 'mobile' ? 'author' : null
        });
        await session.page.locator(`${target} .ub-writer`).dispatchEvent('click');
        assert.equal(await session.page.locator('#dc-selection-popup').count(), 1, 'the fading prompt cannot share an ID with the active chooser');
        await session.page.locator(`#dc-selection-popup button[data-type="uid"][data-value="${uid}"]`).click();
        await waitForHidden(session.page, target);
        assert.deepEqual(await session.page.locator(`${target} .ub-writer`).evaluate((element) => ({
            surface: element.getAttribute('data-dcuf-surface'),
            role: element.getAttribute('data-dcuf-role'),
            state: element.getAttribute('data-dcuf-state'),
            commentRole: element.getAttribute('data-dcuf-comment-role')
        })), {
            surface: null,
            role: null,
            state: null,
            commentRole: activeTarget === 'mobile' ? 'author' : null
        }, 'selection markers must restore their attributes without removing any target-specific comment presentation context');
        let stored = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcinside_personal_block_list);
        assert.equal(stored.uids.some((item) => item.id === uid), true);

        await session.page.locator('#dc-personal-block-fab').click();
        await session.page.locator('#dc-personal-block-drawer [data-dcuf-fab-action="quick-block"]').click();
        await session.page.locator(`${target} .ub-writer`).dispatchEvent('click');
        await session.page.locator(`#dc-selection-popup button.btn-unblock[data-type="uid"][data-value="${uid}"]`).click();
        await session.page.waitForFunction((selector) => document.querySelector(selector)?.style.display !== 'none', target);
        stored = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcinside_personal_block_list);
        assert.equal(stored.uids.some((item) => item.id === uid), false);
    } finally { await session.close(); }
});

mobileTest('직접 차단 입력이 닉네임·식별번호·IP를 저장하고 관리창과 동기화된다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true
    });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const target = '#comment_li_2';
        const nickname = await session.page.locator(`${target} .ub-writer`).getAttribute('data-nick');
        const fab = session.page.locator('#dc-personal-block-fab');
        const drawer = session.page.locator('#dc-personal-block-drawer');

        await fab.click();
        await drawer.locator('[data-dcuf-fab-action="manual-block"]').click();
        const panel = session.page.locator('#dc-manual-block-panel');
        assert.equal(await panel.count(), 1);
        const panelRect = await panel.boundingBox();
        assert.equal(Boolean(panelRect), true);
        assert.equal(panelRect.x >= 0 && panelRect.y >= 0, true);
        assert.equal(panelRect.x + panelRect.width <= 390 + 1 && panelRect.y + panelRect.height <= 844 + 1, true);

        await panel.locator('#dc-manual-block-value').fill(nickname);
        await panel.locator('[data-manual-block-action="add"]').click();
        await waitForHidden(session.page, target);
        let stored = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcinside_personal_block_list);
        assert.equal(stored.nicknames.includes(nickname), true);

        await panel.locator('#dc-manual-block-value').fill(nickname);
        await panel.locator('[data-manual-block-action="add"]').click();
        assert.equal(await panel.locator('.dcuf-manual-status').getAttribute('data-state'), 'info');

        await panel.locator('[data-manual-block-type="uid"]').click();
        await panel.locator('#dc-manual-block-value').fill('manual-uid');
        await panel.locator('#dc-manual-block-display').fill('직접입력');
        await panel.locator('[data-manual-block-action="add"]').click();

        await panel.locator('[data-manual-block-type="ip"]').click();
        await panel.locator('#dc-manual-block-value').fill('203.0.113.7');
        await panel.locator('[data-manual-block-action="add"]').click();
        stored = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcinside_personal_block_list);
        assert.deepEqual(stored.uids.find((item) => item.id === 'manual-uid'), { id: 'manual-uid', name: '직접입력(manual-uid)' });
        assert.equal(stored.ips.includes('203.0.113.7'), true);

        await panel.locator('[data-manual-block-action="close"]').click();
        await session.page.waitForFunction(() => !document.querySelector('#dc-manual-block-panel'));

        await fab.click();
        await drawer.locator('[data-dcuf-fab-action="block-management"]').click();
        const management = session.page.locator('#dc-block-management-panel');
        assert.deepEqual(await management.locator('.panel-tab-count').allTextContents(), ['1', '1', '1']);
        assert.equal(await management.locator('.panel-add-btn').count(), 1);

        await management.locator('.panel-search-input').fill('직접입력');
        assert.equal(await management.locator('.blocked-item').count(), 1);
        assert.equal(await management.locator('.blocked-item .item-name').textContent(), '직접입력(manual-uid)');

        await management.locator('.panel-add-btn').click();
        const nestedPanel = session.page.locator('#dc-manual-block-panel');
        assert.equal(await nestedPanel.locator('[data-manual-block-type="uid"]').getAttribute('aria-pressed'), 'true');
        await nestedPanel.locator('#dc-manual-block-value').fill('manual-uid-2');
        await nestedPanel.locator('[data-manual-block-action="add"]').click();
        assert.equal(await management.locator('.panel-tab-count').first().textContent(), '2');
        await nestedPanel.locator('[data-manual-block-action="close"]').click();

        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('플로팅 메뉴 서랍과 원위치 복구가 안전하게 동작한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: isPcUserscript ? { width: 1280, height: 900 } : { width: 390, height: 844 },
        hasTouch: !isPcUserscript,
        isMobile: !isPcUserscript
    });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const valuesBefore = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values);
        const menuLabels = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().menuLabels);
        assert.deepEqual(menuLabels.slice(0, 4), ['글댓합 설정하기', '차단 유저 관리', '플로팅 버튼 원위치', '메뉴 버튼 크기 조절']);
        assert.equal(await session.page.locator('#dc-personal-block-controls').count(), 1);
        assert.equal(await session.page.locator('#dc-personal-block-fab').textContent(), 'menu');

        const fab = session.page.locator('#dc-personal-block-fab');
        const drawer = session.page.locator('#dc-personal-block-drawer');
        const fabTapTarget = await fab.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return {
                width: Math.round(rect.width),
                height: Math.round(rect.height),
                fontSize: parseFloat(getComputedStyle(element).fontSize)
            };
        });
        assert.equal(fabTapTarget.width >= (isPcUserscript ? 152 : 100), true, `FAB width: ${fabTapTarget.width}`);
        assert.equal(fabTapTarget.height >= (isPcUserscript ? 76 : 47), true, `FAB height: ${fabTapTarget.height}`);
        assert.equal(fabTapTarget.fontSize >= (isPcUserscript ? 32 : 22), true, `FAB font size: ${fabTapTarget.fontSize}`);
        await fab.click();
        assert.equal(await fab.getAttribute('aria-expanded'), 'true');
        assert.equal(await drawer.isVisible(), true);
        assert.deepEqual(await drawer.locator('button:not([hidden]) strong').allTextContents(), ['화면에서 간편차단', '직접 차단', '글댓합 설정', '차단 유저 관리']);

        await fab.click();
        assert.equal(await fab.getAttribute('aria-expanded'), 'false');
        assert.equal(await drawer.isHidden(), true, 'a second launcher click must close the drawer');
        await fab.click();

        const drawerRect = await drawer.boundingBox();
        assert.equal(Boolean(drawerRect), true);
        assert.equal(drawerRect.x >= 8 && drawerRect.y >= 8, true, `drawer origin: ${JSON.stringify(drawerRect)}`);
        assert.equal(drawerRect.x + drawerRect.width <= session.page.viewportSize().width - 8 + 1, true, `drawer right edge: ${JSON.stringify(drawerRect)}`);
        assert.equal(drawerRect.y + drawerRect.height <= session.page.viewportSize().height - 8 + 1, true, `drawer bottom edge: ${JSON.stringify(drawerRect)}`);

        await session.page.keyboard.press('Escape');
        assert.equal(await drawer.isHidden(), true);
        assert.equal(await fab.getAttribute('aria-expanded'), 'false');
        await fab.click();
        await session.page.evaluate(() => document.body.click());
        assert.equal(await drawer.isHidden(), true);

        await fab.click();
        await drawer.locator('[data-dcuf-fab-action="filter-settings"]').click();
        assert.equal(await session.page.locator('#dcinside-filter-setting').count(), 1);
        await session.page.locator('#dcinside-filter-setting').evaluate((element) => element.remove());

        await fab.click();
        await drawer.locator('[data-dcuf-fab-action="block-management"]').click();
        assert.equal(await session.page.locator('#dc-block-management-panel').count(), 1);
        await session.page.locator('#dc-block-management-panel, #dc-block-management-panel-overlay').evaluateAll((elements) => elements.forEach((element) => element.remove()));

        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await fab.click();
        const darkContract = await drawer.evaluate((element) => ({
            background: getComputedStyle(element).backgroundColor,
            color: getComputedStyle(element.querySelector('button')).color
        }));
        assert.notEqual(darkContract.background, 'rgba(0, 0, 0, 0)');
        assert.notEqual(darkContract.color, 'rgba(0, 0, 0, 0)');
        await session.page.keyboard.press('Escape');

        const fabRect = await fab.boundingBox();
        await session.page.mouse.move(fabRect.x + fabRect.width / 2, fabRect.y + fabRect.height / 2);
        await session.page.mouse.down();
        await session.page.mouse.move(fabRect.x - 80, fabRect.y - 80, { steps: 5 });
        await session.page.mouse.up();
        assert.equal(await drawer.isHidden(), true, 'drag release must not open the drawer');
        assert.notEqual(await session.page.locator('#dc-personal-block-controls').evaluate((element) => element.style.left), 'auto');

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('플로팅 버튼 원위치'));
        let resetStyle = await session.page.locator('#dc-personal-block-controls').evaluate((element) => ({
            left: element.style.left,
            top: element.style.top,
            right: element.style.right,
            bottom: element.style.bottom
        }));
        assert.deepEqual(resetStyle, { left: 'auto', top: 'auto', right: '20px', bottom: '20px' });

        await session.page.locator('#dc-personal-block-controls').evaluate((element) => element.remove());
        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('플로팅 버튼 원위치'));
        assert.equal(await session.page.locator('#dc-personal-block-controls').count(), 1);
        resetStyle = await session.page.locator('#dc-personal-block-controls').evaluate((element) => ({
            left: element.style.left,
            top: element.style.top,
            right: element.style.right,
            bottom: element.style.bottom
        }));
        assert.deepEqual(resetStyle, { left: 'auto', top: 'auto', right: '20px', bottom: '20px' });

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('메뉴 버튼 크기 조절'));
        const sizePanel = session.page.locator('#dc-personal-block-size-panel');
        const sizeRange = sizePanel.locator('#dc-personal-block-size-range');
        assert.equal(await sizePanel.count(), 1);
        assert.equal(await sizeRange.inputValue(), '100');
        const panelBackground = await sizePanel.evaluate((element) => getComputedStyle(element).backgroundColor);
        assert.notEqual(panelBackground, 'rgba(0, 0, 0, 0)');
        await sizeRange.evaluate((element) => {
            element.value = '75';
            element.dispatchEvent(new Event('input', { bubbles: true }));
        });
        assert.equal(await sizePanel.locator('.dcuf-fab-size-value').textContent(), '75%');
        const scaledTapTarget = await fab.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return {
                width: Math.round(rect.width),
                height: Math.round(rect.height),
                fontSize: parseFloat(getComputedStyle(element).fontSize)
            };
        });
        assert.equal(Math.abs(scaledTapTarget.width - fabTapTarget.width * .75) <= 1, true, `scaled FAB width: ${scaledTapTarget.width}`);
        assert.equal(Math.abs(scaledTapTarget.height - fabTapTarget.height * .75) <= 1, true, `scaled FAB height: ${scaledTapTarget.height}`);
        assert.equal(Math.abs(scaledTapTarget.fontSize - fabTapTarget.fontSize * .75) <= 0.1, true, `scaled FAB font size: ${scaledTapTarget.fontSize}`);
        await sizePanel.locator('[data-dcuf-fab-size-action="save"]').click();
        assert.equal(await sizePanel.count(), 0);
        assert.equal(await session.page.evaluate((key) => window.__dcufTestbedGM.get(key), storageKeys.fabScalePercent), 75);

        await session.page.locator('#dc-personal-block-controls').evaluate((element) => element.remove());
        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('플로팅 버튼 원위치'));
        const recreatedTapTarget = await session.page.locator('#dc-personal-block-fab').evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return { width: Math.round(rect.width), height: Math.round(rect.height) };
        });
        assert.equal(Math.abs(recreatedTapTarget.width - scaledTapTarget.width) <= 1, true, `recreated FAB width: ${recreatedTapTarget.width}`);
        assert.equal(Math.abs(recreatedTapTarget.height - scaledTapTarget.height) <= 1, true, `recreated FAB height: ${recreatedTapTarget.height}`);
        const valuesAfter = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values);
        assert.equal(valuesAfter[storageKeys.fabScalePercent], 75);
        delete valuesAfter[storageKeys.fabScalePercent];
        assert.deepEqual(valuesAfter, valuesBefore, 'floating controls must preserve all pre-existing stored settings');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('shared popup geometry adapter exclusively owns settings and management pointer geometry', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 844 },
        hasTouch: false,
        isMobile: true
    });
    const drag = async (panelSelector, handleSelector, deltaX, deltaY) => {
        const panel = session.page.locator(panelSelector);
        const before = await panel.boundingBox();
        const handle = await panel.locator(handleSelector).boundingBox();
        await session.page.mouse.move(handle.x + (handle.width / 2), handle.y + (handle.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(handle.x + (handle.width / 2) + deltaX, handle.y + (handle.height / 2) + deltaY, { steps: 5 });
        await session.page.mouse.up();
        return { before, after: await panel.boundingBox() };
    };
    try {
        await session.goto('/board/lists?id=test');
        await session.page.waitForFunction(() => window.__dcufTestbedMetrics.snapshot().activeAnimationFrames === 0);
        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('글댓합 설정하기'));
        const settings = session.page.locator('#dcinside-filter-setting');
        await settings.waitFor({ state: 'visible' });
        assert.equal(await settings.getAttribute('data-dcuf-pointer-geometry-bound'), '1');
        const settingsDrag = await drag('#dcinside-filter-setting', '.dcuf-panel-title', 18, 18);
        assert.equal(settingsDrag.after.x > settingsDrag.before.x || settingsDrag.after.y > settingsDrag.before.y, true, JSON.stringify(settingsDrag));
        await settings.locator('#dcinside-filter-close').click();
        await settings.waitFor({ state: 'detached' });

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('차단 유저 관리'));
        const management = session.page.locator('#dc-block-management-panel');
        await management.waitFor({ state: 'visible' });
        assert.equal(await management.getAttribute('data-dcuf-pointer-geometry-bound'), '1');
        const managementDrag = await drag('#dc-block-management-panel', '.panel-title-group', 18, 18);
        assert.equal(managementDrag.after.x > managementDrag.before.x || managementDrag.after.y > managementDrag.before.y, true, JSON.stringify(managementDrag));
        const managementResize = await drag('#dc-block-management-panel', '.panel-resize-handle', -35, -45);
        assert.equal(managementResize.after.width < managementResize.before.width, true, JSON.stringify(managementResize));
        assert.equal(managementResize.after.height < managementResize.before.height, true, JSON.stringify(managementResize));
        assert.equal(managementResize.after.x >= 4 && managementResize.after.y >= 4, true, JSON.stringify(managementResize));
        assert.equal(managementResize.after.x + managementResize.after.width <= 386, true, JSON.stringify(managementResize));
        assert.equal(managementResize.after.y + managementResize.after.height <= 840, true, JSON.stringify(managementResize));
        await management.locator('.panel-close-btn').click();
        await management.waitFor({ state: 'detached' });
        await session.page.waitForFunction(() => window.__dcufTestbedMetrics.snapshot().activeAnimationFrames === 0);
        const metrics = await getMetrics(session.page);
        assert.equal(metrics.activeAnimationFrames, 0, JSON.stringify(metrics.activeAnimationFrameDetails));
        assertNoRuntimeErrors(metrics, session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('header reset payloads retain one core phase and unmarked host inline collision coverage', 'functional', async ({ browser, server }) => {
    for (const [route, dark] of [['/mgallery/board/lists?id=test', false], ['/board/view?id=test&no=1001&header=1', true]]) {
        const session = await createTestPage(browser, server.baseUrl, {
            storage: noStatsStorage, viewport: { width: 1280, height: 900 },
        });
        try {
            await session.goto(route);
            await session.page.waitForFunction(() => document.querySelector('.dcheader.typea')
                ?.getAttribute('data-dcuf-header-shell-role') === 'root'
                && document.querySelector('.gnb_bar')?.getAttribute('data-dcuf-header-gnb-role') === 'root');
            if (dark) {
                await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
                await session.page.waitForFunction(() => document.body.classList.contains('dc-filter-dark-mode'));
            }
            const state = await session.page.evaluate(() => {
                const builders = [window.__dcufHeaderShellPresenter?.buildResetCss,
                    window.__dcufHeaderGnbPresenter?.buildResetCss];
                if (!builders.every((builder) => typeof builder === 'function')) return { presenterOwned: false };
                const roots = [document.querySelector('.dcheader.typea'), document.querySelector('.gnb_bar')];
                const properties = ['width', 'min-width', 'float', 'position', 'box-sizing', 'margin', 'padding'];
                const matches = (selector) => Array.from(document.styleSheets).flatMap((sheet) => {
                    try {
                        return Array.from(sheet.cssRules).filter((rule) => rule.selectorText?.split(',')
                            .some((part) => part.trim() === selector)).map((rule) => ({ sheet, rule }));
                    } catch { return []; }
                });
                const resetRules = ['.dcheader', '.gnb_bar'].map(matches);
                const coreRule = matches('#top').find(({ rule }) => rule.selectorText.split(',')
                    .some((part) => part.trim() === 'html'));
                const computed = (element) => {
                    const style = getComputedStyle(element);
                    const box = element.getBoundingClientRect();
                    return { positive: box.width > 0 && box.height > 0,
                        minWidth: style.minWidth, float: style.cssFloat, position: style.position,
                        boxSizing: style.boxSizing, margin: style.margin, padding: style.padding };
                };
                // No semantic/typea marker: the inherited raw reset must cover
                // host insertion before projection and non-typea compatibility.
                const probe = document.createElement('div');
                probe.className = 'dcheader';
                probe.style.cssText = 'height:24px;width:250px;min-width:1800px;float:right;position:static;box-sizing:content-box;margin:17px;padding:19px';
                document.body.appendChild(probe);
                const probeState = computed(probe);
                const probeWidth = probe.getBoundingClientRect().width;
                const bodyWidth = document.body.getBoundingClientRect().width;
                const result = {
                    presenterOwned: true,
                    singleCorePhase: resetRules.every((entries) => entries.length === 1 && entries[0].sheet === coreRule?.sheet),
                    inheritedImportant: resetRules.every((entries) => properties.every((property) =>
                        entries[0]?.rule.style.getPropertyPriority(property) === 'important')),
                    roots: roots.map(computed), probe: probeState,
                    rawCoverage: !probe.hasAttribute('data-dcuf-header-shell-role') && Math.abs(probeWidth - bodyWidth) < 1,
                    unchangedRoots: roots[0] === document.querySelector('.dcheader.typea') && roots[1] === document.querySelector('.gnb_bar'),
                };
                probe.remove();
                return result;
            });
            assert.equal(state.presenterOwned, true, 'reset CSS must be exported by the actual presentation owners');
            assert.equal(state.singleCorePhase, true, JSON.stringify(state));
            assert.equal(state.inheritedImportant, true, JSON.stringify(state));
            assert.equal(state.rawCoverage, true, JSON.stringify(state));
            assert.equal(state.unchangedRoots, true);
            for (const entry of [...state.roots, state.probe]) assert.deepEqual(entry, {
                positive: true, minWidth: '0px', float: 'none', position: 'relative',
                boxSizing: 'border-box', margin: '0px', padding: '0px',
            });
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('header native-door visibility stays presenter-owned in the original core phase before projection', 'functional', async ({ browser, server }) => {
    for (const [route, dark] of [['/mgallery/board/lists?id=test', false], ['/mgallery/board/lists?id=test', true],
        ['/board/lists?id=test', false], ['/board/view?id=test&no=1001&header=1', true]]) {
        const session = await createTestPage(browser, server.baseUrl, {
            storage: noStatsStorage, viewport: { width: 1280, height: 900 },
        });
        try {
            await session.goto(route);
            if (dark) {
                await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
                await session.page.waitForFunction(() => document.body.classList.contains('dc-filter-dark-mode'));
            }
            const state = await session.page.evaluate(() => {
                const presenter = window.__dcufHeaderDrawerPresenter;
                if (typeof presenter?.buildVisibilityCss !== 'function') return { presenterOwned: false };
                const selectors = ['.issue_contentbox:not([data-dcuf-header-native-door-open="1"])',
                    '#gall_top_recom.concept_wrap:not([data-dcuf-header-native-recom-open="1"])'];
                const matches = (selector) => Array.from(document.styleSheets).flatMap((sheet) => {
                    try {
                        return Array.from(sheet.cssRules).filter((rule) => rule.selectorText?.split(',')
                            .some((branch) => branch.trim() === selector)).map((rule) => ({ sheet, rule }));
                    } catch { return []; }
                });
                const visibilityRules = selectors.map(matches);
                const core = matches('.adv_area')[0];
                // Synchronous, test-local insertion/removal: no projected roles,
                // drawer ancestry, or native controls are needed for early concealment.
                const probes = ['door', 'recom'].map((kind) => {
                    const probe = document.createElement('section');
                    probe.className = kind === 'door' ? 'issue_contentbox' : 'concept_wrap';
                    if (kind === 'recom') probe.id = 'gall_top_recom';
                    probe.style.cssText = 'display:block;width:140px;height:28px';
                    document.body.appendChild(probe);
                    const attribute = `data-dcuf-header-native-${kind}-open`;
                    const hidden = () => getComputedStyle(probe).display === 'none'
                        && probe.getBoundingClientRect().width === 0 && probe.getBoundingClientRect().height === 0;
                    const initialHidden = hidden();
                    probe.setAttribute(attribute, '0');
                    const zeroHidden = hidden();
                    probe.setAttribute(attribute, 'true');
                    const malformedHidden = hidden();
                    probe.setAttribute(attribute, '1');
                    const box = probe.getBoundingClientRect();
                    const openVisible = getComputedStyle(probe).display === 'block' && box.width > 0 && box.height > 0;
                    probe.removeAttribute(attribute);
                    const reclosedHidden = hidden();
                    probe.remove();
                    return { initialHidden, zeroHidden, malformedHidden, openVisible, reclosedHidden };
                });
                return {
                    presenterOwned: Object.isFrozen(presenter),
                    singleCorePhase: visibilityRules.every((rules) => rules.length === 1 && rules[0].sheet === core?.sheet),
                    exactVisibility: visibilityRules.every((rules) => rules[0]?.rule.style.length === 1
                        && rules[0].rule.style.getPropertyValue('display') === 'none'
                        && rules[0].rule.style.getPropertyPriority('display') === 'important'),
                    probes,
                };
            });
            assert.equal(state.presenterOwned, true, 'native-door concealment must be exported by the drawer presentation owner');
            assert.equal(state.singleCorePhase, true, JSON.stringify(state));
            assert.equal(state.exactVisibility, true, JSON.stringify(state));
            for (const probe of state.probes) assert.deepEqual(probe, {
                initialHidden: true, zeroHidden: true, malformedHidden: true, openVisible: true, reclosedHidden: true,
            });
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('header drawer style has one projected owner and reversible host context', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 1280, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists/?id=test');
        await session.page.waitForFunction(() => document.querySelector('.dcuf-header-drawer__toggle'));
        const initial = await session.page.evaluate(() => {
            const presenter = window.__dcufHeaderDrawerPresenter;
            const style = document.getElementById('dcuf-header-drawer-style');
            const bindings = Object.freeze([
                ['door', '.issue_wrap .issue_contentbox[data-dcuf-header-native-door="1"]'],
                ['recommendation', '.issue_wrap #gall_top_recom.concept_wrap[data-dcuf-header-native-recom="1"]'],
                ['relationPopup', '.issue_wrap #relation_popup[data-dcuf-header-relation-popup="1"]'],
                ['relationStatic', '.issue_wrap #relation_popup[data-dcuf-header-relation-static="1"]'],
                ['fluid', '*:not(#hot_rank_pop2):not(#hot_rank_pop2 *):where(:not(#hot_tip_pop):not(#hot_tip_pop *))'],
                ['intro', '.minor_intro_box'], ['ranking', '.minor_ranking_box'],
                ['buttonDecoration', '.btn_mgall_dcp'], ['closeDecoration', '.under_poply_close'],
                ['rankPopup', '#hot_rank_pop2'], ['tipPopup', '#hot_tip_pop'],
                ['recommendationPaging', '.pageing_box'], ['recommendationText', '.concept_txtlist'],
                ['recommendationImage', '.concept_img'],
                        ...(presenter.nativeStyleSlots.includes('recommendationStack') ? [['recommendationStack', '.issue_wrap:has(#gall_top_recom.concept_wrap[data-dcuf-header-native-recom="1"][data-dcuf-header-native-recom-open="1"])']] : [])
            ].map(([slot, selector]) => Object.freeze({slot, selector})));
            const expectedStyle = presenter.describeNativeStyle(bindings);
            const wrongStyle = presenter.describeNativeStyle(Object.freeze(bindings.map(entry => Object.freeze({
                ...entry, selector: entry.slot === 'closeDecoration' ? '.missing_native_close' : entry.selector
            }))));
            const actions = document.querySelector('.page_head > .fr');
            const popup = document.querySelector('#hot_rank_pop2');
            const relation = document.querySelector('.issue_wrap > #relation_popup');
            const selectors = Array.from(style?.sheet?.cssRules || []).flatMap((rule) =>
                rule.cssRules ? Array.from(rule.cssRules, (nested) => nested.selectorText || '') : [rule.selectorText || '']);
            window.__dcufHeaderStyleContract = { actions, popup, relation };
            return {
                presenter: Boolean(presenter),
                frozen: Object.isFrozen(presenter) && Object.isFrozen(presenter?.style),
                styleCount: document.querySelectorAll('#dcuf-header-drawer-style').length,
                styleOwner: style?.getAttribute('data-dcuf-style-owner'),
                cssIdentity: style?.textContent === expectedStyle.css,
                frozenBound: Object.isFrozen(expectedStyle),
                unboundDescriptorRejected: style?.textContent !== presenter.style.css,
                wrongNativeBindingRejected: style?.textContent !== wrongStyle.css,
                cssScoped: selectors.length > 0 && selectors.every((selector) => selector.split(',')
                    .every((branch) => branch.trim().startsWith('[data-dcuf-header-drawer-scope="1"]'))),
                bodyScope: document.body.getAttribute('data-dcuf-header-drawer-scope'),
                actionsScope: actions?.getAttribute('data-dcuf-header-drawer-actions'),
                popupScope: popup?.getAttribute('data-dcuf-header-drawer-popup'),
                relationScope: relation?.getAttribute('data-dcuf-header-relation-popup'),
                relationStatic: relation?.getAttribute('data-dcuf-header-relation-static'),
                relationPosition: relation ? getComputedStyle(relation).position : null,
                drawerScope: document.querySelector('.dcuf-header-drawer')?.getAttribute('data-dcuf-header-drawer')
            };
        });
        assert.deepEqual(initial, {
            presenter: true, frozen: true, styleCount: 1,
            styleOwner: 'header-drawer-presenter', cssIdentity: true, cssScoped: true,
            frozenBound: true, unboundDescriptorRejected: true, wrongNativeBindingRejected: true,
            bodyScope: '1', actionsScope: '1', popupScope: '1',
            relationScope: '1', relationStatic: '1', relationPosition: 'relative', drawerScope: '1'
        });

        await session.page.evaluate(() => {
            const heading = document.querySelector('.page_head > .fr')?.parentElement;
            heading.replaceWith(heading.cloneNode(true));
        });
        await session.page.waitForFunction(() => {
            const actions = document.querySelector('.page_head > .fr');
            const drawer = document.querySelector('.dcuf-header-drawer');
            return actions?.getAttribute('data-dcuf-header-drawer-actions') === '1'
                && drawer?.parentElement === actions
                && !window.__dcufHeaderStyleContract.actions.hasAttribute('data-dcuf-header-drawer-actions');
        });
        const replaced = await session.page.evaluate(() => ({
            oldActionsRestored: !window.__dcufHeaderStyleContract.actions.hasAttribute('data-dcuf-header-drawer-actions'),
            actionsScopeCount: document.querySelectorAll('[data-dcuf-header-drawer-actions="1"]').length,
            styleCount: document.querySelectorAll('#dcuf-header-drawer-style').length
        }));
        assert.deepEqual(replaced, { oldActionsRestored: true, actionsScopeCount: 1, styleCount: 1 });

        await session.page.evaluate(() => {
            const oldRelation = window.__dcufHeaderStyleContract.relation;
            const newRelation = oldRelation.cloneNode(true);
            oldRelation.replaceWith(newRelation);
            window.__dcufHeaderStyleContract.newRelation = newRelation;
        });
        await session.page.waitForFunction(() => {
            const { relation, newRelation } = window.__dcufHeaderStyleContract;
            return !relation.hasAttribute('data-dcuf-header-relation-popup')
                && !relation.hasAttribute('data-dcuf-header-relation-static')
                && newRelation?.getAttribute('data-dcuf-header-relation-popup') === '1'
                && newRelation?.getAttribute('data-dcuf-header-relation-static') === '1';
        });

        const lifecycle = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderDrawerHostAdapter;
            adapter.dispose();
            const disposed = {
                bodyScope: document.body.hasAttribute('data-dcuf-header-drawer-scope'),
                actionsScopeCount: document.querySelectorAll('[data-dcuf-header-drawer-actions="1"]').length,
                popupScope: window.__dcufHeaderStyleContract.popup.hasAttribute('data-dcuf-header-drawer-popup'),
                relationScope: window.__dcufHeaderStyleContract.newRelation.hasAttribute('data-dcuf-header-relation-popup'),
                relationStatic: window.__dcufHeaderStyleContract.newRelation.hasAttribute('data-dcuf-header-relation-static'),
                styleCount: document.querySelectorAll('#dcuf-header-drawer-style').length
            };
            adapter.connect();
            return { disposed };
        });
        assert.deepEqual(lifecycle.disposed, {
            bodyScope: false, actionsScopeCount: 0, popupScope: false,
            relationScope: false, relationStatic: false, styleCount: 0
        });
        await session.page.waitForFunction(() => document.querySelector('#dcuf-header-drawer-style')
            && document.querySelector('.dcuf-header-drawer')
            && document.body.getAttribute('data-dcuf-header-drawer-scope') === '1');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('gallery door host adapter preserves original controls and reverses its lifecycle', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 1280, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists/?id=test');
        await session.page.waitForFunction(() => document.querySelector('.dcuf-header-drawer__toggle'));
        const initial = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderDrawerHostAdapter;
            if (!adapter) return { missing: true };
            const source = document.querySelector('.issue_wrap > .issue_contentbox');
            const popup = document.querySelector('#hot_rank_pop2');
            const drawer = document.querySelector('.dcuf-header-drawer');
            const originalButton = source?.querySelector('.btn_hotall_list');
            window.__dcufDrawerContract = {
                source, sourceParent: source?.parentNode, popup,
                popupParent: document.querySelector('.issue_wrap > .issue_contentbox'),
                popupNext: null,
                drawer,
                toggle: drawer?.querySelector('.dcuf-header-drawer__toggle')
            };
            adapter.connect();
            adapter.connect();
            return {
                missing: false,
                resources: adapter.snapshotResources(),
                frozen: Object.isFrozen(adapter.snapshot()) && Object.isFrozen(adapter.snapshotResources()),
                originalHandler: originalButton?.getAttribute('onclick'),
                cloneCount: drawer?.querySelectorAll('.btn_hotall_list').length,
                nativeMarker: source?.getAttribute('data-dcuf-header-native-door'),
                popupPortaled: popup?.parentNode === document.body,
                popupMarker: popup?.getAttribute('data-dcuf-host-popup-portal'),
                originalSource: source === document.querySelector('.issue_wrap > .issue_contentbox')
            };
        });
        assert.equal(initial.missing, false, JSON.stringify(initial));
        assert.equal(initial.frozen, true);
        assert.equal(initial.originalSource, true);
        assert.equal(initial.originalHandler, 'toggle_hot_rank_pop()');
        assert.equal(initial.cloneCount, 0);
        assert.equal(initial.nativeMarker, '1');
        assert.equal(initial.popupPortaled, false);
        assert.equal(initial.popupMarker, null);
        assert.equal(initial.originalSource, true);
        assert.deepEqual(initial.resources, {
            connected: true, drawerCount: 1, styleCount: 1, portalCount: 0,
            documentListeners: 1, windowListeners: 1, domReadyListeners: 0,
            mutationSubscribers: 1, fallbackObservers: 0
        });

        await session.page.locator('.dcuf-header-drawer__toggle').click();
        await session.page.locator('.issue_wrap .btn_hotall_list').click();
        assert.equal(await session.page.evaluate(() => window.__fixtureHotRankToggles), 1);
        assert.equal(await session.page.locator('#hot_rank_pop2').evaluate((element) => getComputedStyle(element).display), 'block');
        await session.page.locator('#hot_rank_pop2 .poply_close').click();
        assert.equal(await session.page.evaluate(() => window.__fixtureHotRankToggles), 2);
        await session.page.locator('.issue_wrap .btn_hotall_list').focus();
        await session.page.locator('.issue_wrap .btn_hotall_list').press('Enter');
        assert.equal(await session.page.evaluate(() => window.__fixtureHotRankToggles), 3);
        await session.page.locator('#hot_rank_pop2 .poply_close').click();
        assert.equal(await session.page.evaluate(() => window.__fixtureHotRankToggles), 4);

        await session.page.evaluate(() => {
            const heading = document.querySelector('.page_head > .fr')?.parentElement;
            const replacement = heading.cloneNode(true);
            window.__dcufDrawerContract.detachedHeading = heading;
            heading.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const drawer = document.querySelector('.dcuf-header-drawer');
            return drawer?.isConnected && drawer.parentElement === document.querySelector('.page_head > .fr')
                && window.__dcufHeaderDrawerHostAdapter?.snapshotResources().drawerCount === 1;
        });
        const replaced = await session.page.evaluate(() => ({
            drawerCount: document.querySelectorAll('.dcuf-header-drawer').length,
            styleCount: document.querySelectorAll('#dcuf-header-drawer-style').length,
            popupCount: document.querySelectorAll('#hot_rank_pop2').length,
            popupIdentity: document.querySelector('#hot_rank_pop2') === window.__dcufDrawerContract.popup,
            sourceIdentity: document.querySelector('.issue_wrap > .issue_contentbox') === window.__dcufDrawerContract.source,
            resources: window.__dcufHeaderDrawerHostAdapter.snapshotResources()
        }));
        assert.equal(replaced.drawerCount, 1);
        assert.equal(replaced.styleCount, 1);
        assert.equal(replaced.popupCount, 1);
        assert.equal(replaced.popupIdentity, true);
        assert.equal(replaced.sourceIdentity, true);
        assert.deepEqual(replaced.resources, initial.resources);

        await session.page.evaluate(() => {
            const source = document.querySelector('.issue_wrap > .issue_contentbox');
            const replacement = source.cloneNode(true);
            replacement.querySelector('.minor_intro_box').textContent = '교체된 원본 갤러리 대문';
            window.__dcufDrawerContract.sourceReplacement = replacement;
            window.__dcufDrawerContract.popupReplacement = replacement.querySelector('#hot_rank_pop2');
            source.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => document.querySelector('.issue_wrap .issue_contentbox')
            ?.getAttribute('data-dcuf-header-native-door') === '1'
            && !window.__dcufDrawerContract.source.hasAttribute('data-dcuf-header-native-door'));
        const sourceReplacement = await session.page.evaluate(() => ({
            oldDetached: !window.__dcufDrawerContract.source.isConnected,
            newSource: document.querySelector('.issue_wrap > .issue_contentbox') === window.__dcufDrawerContract.sourceReplacement,
            popupIdentity: document.querySelector('#hot_rank_pop2') === window.__dcufDrawerContract.popupReplacement,
            oldPopupDetached: !window.__dcufDrawerContract.popup.isConnected,
            popupCount: document.querySelectorAll('#hot_rank_pop2').length,
            newSourceOpen: document.querySelector('.issue_wrap > .issue_contentbox')?.getAttribute('data-dcuf-header-native-door-open') === '1',
            oldSourceClean: !window.__dcufDrawerContract.source.hasAttribute('data-dcuf-header-native-door-open'),
            resources: window.__dcufHeaderDrawerHostAdapter.snapshotResources()
        }));
        assert.equal(sourceReplacement.oldDetached, true);
        assert.equal(sourceReplacement.newSource, true);
        assert.equal(sourceReplacement.popupIdentity, true);
        assert.equal(sourceReplacement.oldPopupDetached, true);
        assert.equal(sourceReplacement.popupCount, 1);
        assert.equal(sourceReplacement.newSourceOpen, true);
        assert.equal(sourceReplacement.oldSourceClean, true);
        assert.deepEqual(sourceReplacement.resources, initial.resources);

        const lifecycle = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderDrawerHostAdapter;
            const before = window.__dcufDrawerContract;
            adapter.dispose();
            const disposed = {
                resources: adapter.snapshotResources(),
                sourceIdentity: document.querySelector('.issue_wrap > .issue_contentbox') === before.sourceReplacement,
                popupIdentity: document.querySelector('#hot_rank_pop2') === before.popupReplacement,
                popupParent: before.popupReplacement.parentNode === before.sourceReplacement,
                popupMarker: before.popupReplacement.getAttribute('data-dcuf-host-popup-portal'),
                nativeMarker: before.sourceReplacement.getAttribute('data-dcuf-header-native-door'),
                nativeOpenMarker: before.sourceReplacement.getAttribute('data-dcuf-header-native-door-open'),
                bodyDoorLeft: document.body.style.getPropertyValue('--dcuf-header-native-door-left'),
                drawerCount: document.querySelectorAll('.dcuf-header-drawer').length,
                styleCount: document.querySelectorAll('#dcuf-header-drawer-style').length
            };
            adapter.connect();
            return { disposed, reconnected: adapter.snapshotResources() };
        });
        assert.deepEqual(lifecycle.disposed.resources, {
            connected: false, drawerCount: 0, styleCount: 0, portalCount: 0,
            documentListeners: 0, windowListeners: 0, domReadyListeners: 0,
            mutationSubscribers: 0, fallbackObservers: 0
        });
        assert.equal(lifecycle.disposed.sourceIdentity, true);
        assert.equal(lifecycle.disposed.popupIdentity, true);
        assert.equal(lifecycle.disposed.popupParent, true);
        assert.equal(lifecycle.disposed.popupMarker, null);
        assert.equal(lifecycle.disposed.nativeMarker, null);
        assert.equal(lifecycle.disposed.nativeOpenMarker, null);
        assert.equal(lifecycle.disposed.bodyDoorLeft, '');
        assert.equal(lifecycle.disposed.drawerCount, 0);
        assert.equal(lifecycle.disposed.styleCount, 0);
        await session.page.waitForFunction(() => document.querySelector('.dcuf-header-drawer')
            && document.querySelector('#hot_rank_pop2')?.parentElement === document.querySelector('.issue_wrap .issue_contentbox'));
        assert.deepEqual(await session.page.evaluate(() => window.__dcufHeaderDrawerHostAdapter.snapshotResources()), initial.resources);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('header native rank popup keeps sibling order after source replacement', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists/?id=test');
        await session.page.waitForFunction(() => document.querySelector('.dcuf-header-drawer__toggle'));
        await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderDrawerHostAdapter;
            const popup = document.getElementById('hot_rank_pop2');
            adapter.dispose();
            const sibling = document.createElement('span');
            sibling.setAttribute('data-dcuf-popup-following-sibling', '1');
            popup.after(sibling);
            window.__dcufPopupOrderContract = {
                popup, sibling, descendants: Array.from(popup.querySelectorAll('*'))
            };
            adapter.connect();
        });
        await session.page.waitForFunction(() => document.getElementById('hot_rank_pop2')?.parentElement
            === document.querySelector('.issue_wrap .issue_contentbox'));
        await session.page.evaluate(() => {
            const source = document.querySelector('.issue_wrap > .issue_contentbox');
            const replacement = source.cloneNode(true);
            replacement.querySelector('.minor_intro_box').textContent = '교체된 갤러리 대문';
            source.replaceWith(replacement);
            window.__dcufPopupOrderContract.replacement = replacement;
            window.__dcufPopupOrderContract.replacementPopup = replacement.querySelector('#hot_rank_pop2');
        });
        await session.page.waitForFunction(() => document.querySelector('.issue_wrap .issue_contentbox')
            ?.getAttribute('data-dcuf-header-native-door') === '1'
            && document.querySelector('.issue_wrap .issue_contentbox')?.textContent?.includes('교체된 갤러리 대문'));
        const restored = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderDrawerHostAdapter;
            const before = window.__dcufPopupOrderContract;
            adapter.dispose();
            const actualSibling = before.replacementPopup.nextElementSibling;
            const oldDescendants = Array.from(before.popup.querySelectorAll('*'));
            const result = {
                popupIdentity: document.getElementById('hot_rank_pop2') === before.replacementPopup,
                popupCount: document.querySelectorAll('#hot_rank_pop2').length,
                parent: before.replacementPopup.parentElement === before.replacement,
                nextSibling: actualSibling === before.replacement.querySelector('[data-dcuf-popup-following-sibling="1"]'),
                oldPopupDetached: !before.popup.isConnected,
                oldDescendantIdentity: oldDescendants.length === before.descendants.length
                    && oldDescendants.every((element, index) => element === before.descendants[index]),
                noPortal: !before.replacementPopup.hasAttribute('data-dcuf-host-popup-portal'),
                scopeMarkerRemoved: !before.replacementPopup.hasAttribute('data-dcuf-header-drawer-popup')
            };
            adapter.connect();
            return result;
        });
        assert.deepEqual(restored, {
            popupIdentity: true, popupCount: 1, parent: true, nextSibling: true,
            oldPopupDetached: true, oldDescendantIdentity: true, noPortal: true, scopeMarkerRemoved: true
        });
        await session.page.waitForFunction(() => document.getElementById('hot_rank_pop2')?.parentElement
            === document.querySelector('.issue_wrap .issue_contentbox'));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('gallery door rank-tip popup is positively reachable from the drawer', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists/?id=test');
        await session.page.waitForFunction(() => document.querySelector('.dcuf-header-drawer__toggle'));
        await session.page.locator('#dcuf-testbed-controls').evaluate((element) => { element.style.display = 'none'; });
        await session.page.evaluate(() => {
            const issueWrap = document.querySelector('.issue_wrap');
            document.querySelector('#container article').prepend(issueWrap);
            issueWrap.style.position = 'relative';
            issueWrap.style.zIndex = '13';
            const source = issueWrap.querySelector('.issue_contentbox');
            const wrapper = document.createElement('div');
            wrapper.className = 'issuebox gallery_box';
            source.before(wrapper);
            wrapper.appendChild(source);
            const rankBox = document.createElement('div');
            rankBox.className = 'minor_ranking_box';
            rankBox.innerHTML = '<button type="button" class="btn_mgall_dcp" onclick="toggle_hot_tip_pop()">설명</button>'
                + '<div id="hot_tip_pop" class="pop_tipbox minor_tip" style="display:none">'
                + '<button type="button" class="btn_tipclose" onclick="toggle_hot_tip_pop()">닫기</button></div>'
                + '<button type="button" class="fixture-native-extra" onclick="window.__fixtureExtraCalls++">관리 내역</button>';
            source.appendChild(rankBox);
            const hostStyle = document.createElement('style');
            hostStyle.textContent = '.issue_wrap .minor_ranking_box{position:relative}'
                + '.issue_wrap #hot_tip_pop{position:absolute;top:15px;right:15px;width:220px;min-height:50px;background:#fff;z-index:999}';
            document.head.appendChild(hostStyle);
            window.__fixtureHotTipCalls = 0;
            window.__fixtureExtraCalls = 0;
            window.toggle_hot_tip_pop = () => {
                const popup = document.getElementById('hot_tip_pop');
                popup.style.display = popup.style.display === 'none' ? 'block' : 'none';
                window.__fixtureHotTipCalls += 1;
            };
            window.__dcufHeaderDrawerHostAdapter.refresh();
        });
        await session.page.waitForFunction(() => document.querySelector('.issue_wrap .btn_mgall_dcp')
            && document.querySelector('.dcuf-header-drawer__toggle'));
        await session.page.locator('.dcuf-header-drawer__toggle').click();
        await session.page.locator('.issue_wrap .btn_mgall_dcp').click({ timeout: 3000 });
        const observed = await session.page.evaluate(() => {
            const popup = document.getElementById('hot_tip_pop');
            const source = document.querySelector('.issue_wrap .issue_contentbox');
            const bounds = popup.getBoundingClientRect();
            const center = bounds.width && bounds.height
                ? document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)
                : null;
            return {
                calls: window.__fixtureHotTipCalls,
                display: getComputedStyle(popup).display,
                positiveArea: bounds.width > 0 && bounds.height > 0,
                hit: center === popup || popup.contains(center),
                originalSourceOpen: source?.getAttribute('data-dcuf-header-native-door-open') === '1',
                originalPopupParent: popup.parentElement?.classList.contains('minor_ranking_box'),
                noClonedAction: document.querySelectorAll('.dcuf-header-drawer .btn_mgall_dcp').length === 0
            };
        });
        assert.deepEqual(observed, {
            calls: 1, display: 'block', positiveArea: true, hit: true,
            originalSourceOpen: true, originalPopupParent: true, noClonedAction: true
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('gallery native popups remain reachable after the drawer closes', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage, viewport: { width: 390, height: 500 }
    });
    try {
        await session.goto('/mgallery/board/lists/?id=test');
        await session.page.waitForFunction(() => document.querySelector('.dcuf-header-drawer__toggle')
            && window.__dcufHeaderDrawerHostAdapter?.snapshotResources().mutationSubscribers === 1);
        await session.page.locator('#dcuf-testbed-controls').evaluate((element) => { element.style.display = 'none'; });
        await session.page.evaluate(() => {
            const issueWrap = document.querySelector('.issue_wrap');
            document.querySelector('#container article').prepend(issueWrap);
            issueWrap.style.position = 'relative';
            issueWrap.style.zIndex = '13';
            const source = issueWrap.querySelector('.issue_contentbox');
            const wrapper = document.createElement('div');
            wrapper.className = 'issuebox gallery_box';
            source.before(wrapper);
            wrapper.appendChild(source);
            const rankBox = document.createElement('div');
            rankBox.className = 'minor_ranking_box';
            rankBox.innerHTML = '<button type="button" class="btn_mgall_dcp" onclick="toggle_hot_tip_pop()">설명</button>'
                + '<div id="hot_tip_pop" class="pop_tipbox minor_tip" style="display:none">'
                + '<button type="button" class="btn_tipclose" onclick="toggle_hot_tip_pop()">닫기</button></div>';
            source.appendChild(rankBox);
            const style = document.createElement('style');
            style.textContent = '.issue_wrap .minor_ranking_box{position:relative}'
                + '.issue_wrap #hot_tip_pop{position:absolute;top:15px;right:15px;width:220px;min-height:50px;background:#fff;z-index:999}';
            document.head.appendChild(style);
            window.__fixtureHotTipCalls = 0;
            window.toggle_hot_tip_pop = () => {
                const popup = document.getElementById('hot_tip_pop');
                popup.style.display = popup.style.display === 'none' ? 'block' : 'none';
                window.__fixtureHotTipCalls += 1;
            };
            window.__dcufHeaderDrawerHostAdapter.refresh();
        });
        const toggle = session.page.locator('.dcuf-header-drawer__toggle');
        const assertPopupOnly = async (id) => {
            const state = await session.page.evaluate((popupId) => {
                const source = document.querySelector('.issue_wrap .issue_contentbox');
                const popup = document.getElementById(popupId);
                const rect = popup.getBoundingClientRect();
                const hit = rect.width && rect.height
                    ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
                    : null;
                return {
                    drawerClosed: document.querySelector('.dcuf-header-drawer')?.getAttribute('data-open') === '0',
                    sourceOpen: source?.getAttribute('data-dcuf-header-native-door-open') === '1',
                    popupOnly: source?.getAttribute('data-dcuf-header-native-door-popup-only') === '1',
                    popupParent: source?.contains(popup),
                    popupHit: rect.width > 0 && rect.height > 0 && (hit === popup || popup.contains(hit)),
                    sourceCardHidden: getComputedStyle(source).visibility === 'hidden',
                    inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1
                };
            }, id);
            assert.deepEqual(state, {
                drawerClosed: true, sourceOpen: true, popupOnly: true, popupParent: true,
                popupHit: true, sourceCardHidden: true, inViewport: true
            });
        };
        await toggle.click();
        await session.page.locator('.issue_wrap .btn_hotall_list').click();
        await toggle.focus();
        await toggle.press('Enter');
        await assertPopupOnly('hot_rank_pop2');
        await session.page.locator('#hot_rank_pop2 .poply_close').scrollIntoViewIfNeeded();
        await session.page.locator('#hot_rank_pop2 .poply_close').click();
        await session.page.waitForFunction(() => !document.querySelector('.issue_wrap .issue_contentbox')
            ?.hasAttribute('data-dcuf-header-native-door-popup-only'));
        assert.equal(await session.page.locator('.issue_wrap .issue_contentbox').evaluate((source) =>
            getComputedStyle(source).display), 'none');
        await toggle.click();
        await session.page.locator('.issue_wrap .btn_mgall_dcp').click();
        await toggle.focus();
        await toggle.press('Enter');
        await assertPopupOnly('hot_tip_pop');
        await session.page.locator('#hot_tip_pop .btn_tipclose').focus();
        await session.page.locator('#hot_tip_pop .btn_tipclose').press('Enter');
        await session.page.waitForFunction(() => !document.querySelector('.issue_wrap .issue_contentbox')
            ?.hasAttribute('data-dcuf-header-native-door-popup-only'));
        assert.equal(await session.page.evaluate(() => window.__fixtureHotTipCalls), 2);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('gallery drawer refresh preserves focused native keyboard activation without remounting', 'functional', async ({ browser, server }) => {
    for (const dark of [false, true]) {
        const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width: 1280, height: 900 } });
        try {
            await session.goto('/mgallery/board/lists?id=test');
            if (dark) await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
            await session.page.waitForFunction(() => window.__dcufHeaderDrawerHostAdapter?.snapshotResources().mutationSubscribers === 1
                && document.querySelector('.issue_contentbox[data-dcuf-header-native-door="1"]'));
            await session.page.locator('#dcuf-testbed-controls').evaluate(el => { el.style.display = 'none'; });
            const original = await session.page.evaluateHandle(() => {
                const selectors = ['.dcuf-header-drawer', '.dcuf-header-drawer__toggle', '.issue_contentbox', '#hot_rank_pop2', '.btn_hotall_list', '#hot_rank_pop2 .poply_close'];
                const nodes = selectors.map(selector => document.querySelector(selector));
                return { selectors, nodes, topology: nodes.map(node => [node.parentNode, node.nextSibling, node.getAttribute('onclick')]),
                    resources: window.__dcufHeaderDrawerHostAdapter.snapshotResources(), gm: window.__dcufTestbedGM.snapshot(), events: [] };
            });
            try {
                await session.page.locator('.dcuf-header-drawer__toggle').click();
                await session.page.locator('.btn_hotall_list').click();
                await session.page.locator('.dcuf-header-drawer__toggle').focus();
                const refreshed = await session.page.evaluate(saved => {
                    const [drawer, toggle] = saved.nodes;
                    const parent = drawer.parentNode;
                    const insertBefore = parent.insertBefore;
                    const hadOwn = Object.hasOwn(parent, 'insertBefore');
                    const descriptor = Object.getOwnPropertyDescriptor(parent, 'insertBefore');
                    let mountCalls = 0;
                    parent.insertBefore = function (...args) { if (args[0] === drawer) mountCalls += 1; return insertBefore.apply(this, args); };
                    try {
                        window.__dcufHeaderDrawerHostAdapter.refresh();
                        window.__dcufHeaderDrawerHostAdapter.connect();
                    } finally {
                        if (hadOwn) Object.defineProperty(parent, 'insertBefore', descriptor);
                        else delete parent.insertBefore;
                    }
                    saved.keyListener = e => {
                        if (e.target === toggle || toggle.contains(e.target)) saved.events.push({ type: e.type, trusted: e.isTrusted, key: e.key || null,
                            toggleTarget: e.target === toggle, prevented: e.defaultPrevented });
                    };
                    for (const type of ['keydown', 'keyup', 'click']) document.addEventListener(type, saved.keyListener, true);
                    return { mountCalls, focused: document.activeElement === toggle };
                }, original);
                assert.deepEqual(refreshed, { mountCalls: 0, focused: true }, 'refresh/duplicate connect must not reinsert an already-correct focused mount');
                // Exercise the actual existing RAF/delayed scheduler after focus,
                // then press without a locator silently refocusing the control.
                await session.page.evaluate(() => window.dispatchEvent(new Event('resize')));
                await session.page.waitForFunction(() => {
                    const m = window.__dcufTestbedMetrics.snapshot();
                    return m.activeAnimationFrames === 0 && m.activeTimeouts === 0;
                });
                assert.equal(await session.page.evaluate(saved => document.activeElement === saved.nodes[1], original), true);
                await session.page.keyboard.press('Enter');
                const afterEnter = await session.page.evaluate(saved => ({
                    focused: document.activeElement === saved.nodes[1], open: saved.nodes[0].getAttribute('data-open'),
                    popupOnly: saved.nodes[2].getAttribute('data-dcuf-header-native-door-popup-only'),
                    callbacks: window.__fixtureHotRankToggles, events: saved.events,
                }), original);
                assert.equal(afterEnter.focused, true);
                assert.equal(afterEnter.open, '0');
                assert.equal(afterEnter.popupOnly, '1');
                assert.equal(afterEnter.callbacks, 1);
                assert.deepEqual(afterEnter.events, [
                    { type: 'keydown', trusted: true, key: 'Enter', toggleTarget: true, prevented: false },
                    { type: 'click', trusted: true, key: null, toggleTarget: true, prevented: true },
                    { type: 'keyup', trusted: true, key: 'Enter', toggleTarget: true, prevented: false },
                ]);
                const popupHit = await session.page.locator('#hot_rank_pop2 .poply_close').evaluate(node => {
                    const rect = node.getBoundingClientRect();
                    const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
                    return rect.width > 0 && rect.height > 0 && (hit === node || node.contains(hit));
                });
                assert.equal(popupHit, true);
                await session.page.locator('#hot_rank_pop2 .poply_close').click();
                await session.page.waitForFunction(() => getComputedStyle(document.querySelector('.issue_contentbox')).display === 'none'
                    && window.__dcufTestbedMetrics.snapshot().activeAnimationFrames === 0 && window.__dcufTestbedMetrics.snapshot().activeTimeouts === 0);
                const restored = await session.page.evaluate(saved => {
                    for (const type of ['keydown', 'keyup', 'click']) document.removeEventListener(type, saved.keyListener, true);
                    const gm = window.__dcufTestbedGM.snapshot();
                    return { identity: saved.nodes.every((node, i) => node === document.querySelector(saved.selectors[i])
                        && node.parentNode === saved.topology[i][0] && node.nextSibling === saved.topology[i][1]
                        && node.getAttribute('onclick') === saved.topology[i][2]),
                        callbacks: window.__fixtureHotRankToggles,
                        resources: window.__dcufHeaderDrawerHostAdapter.snapshotResources(),
                        values: gm.values, writes: gm.writes, beforeValues: saved.gm.values, beforeWrites: saved.gm.writes };
                }, original);
                assert.equal(restored.identity, true);
                assert.equal(restored.callbacks, 2);
                assert.deepEqual(restored.resources, await session.page.evaluate(saved => saved.resources, original));
                assert.deepEqual(restored.values, restored.beforeValues);
                assert.deepEqual(restored.writes, restored.beforeWrites);
                // A real slot disturbance is not mistaken for an idempotent mount.
                const slotRepair = await session.page.evaluate(saved => {
                    const drawer = saved.nodes[0];
                    const parent = drawer.parentNode;
                    parent.appendChild(drawer);
                    window.__dcufHeaderDrawerHostAdapter.refresh();
                    return drawer === parent.firstChild && document.querySelector('.dcuf-header-drawer') === drawer;
                }, original);
                assert.equal(slotRepair, true);
                assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
            } finally { await original.dispose(); }
        } finally { await session.close(); }
    }
});

mobileTest('major gallery drawer refresh preserves focus and recommendation native topology', 'functional', async ({ browser, server }) => {
    for (const dark of [false, true]) {
        const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width: 1280, height: 900 } });
        try {
            await session.goto('/board/lists?id=test');
            if (dark) await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
            // Base major-list has no native recommendation door. Reuse the
            // existing carousel test's sampled parent/root/control shape.
            await session.page.evaluate(() => {
                const issueWrap = document.createElement('div');
                issueWrap.className = 'issue_wrap';
                issueWrap.innerHTML = '<div class="issuebox gallery_box"><section id="gall_top_recom" class="concept_wrap">'
                    + '<div class="pageing_box"><button type="button" class="btn_bluenext">다음</button></div>'
                    + '<ul class="concept_txtlist"><li><a href="/board/view?id=test&no=1001">추천글</a></li></ul></section></div>';
                document.querySelector('#container article').prepend(issueWrap);
                window.__dcufHeaderDrawerHostAdapter.refresh();
            });
            await session.page.waitForFunction(() => document.querySelector('#gall_top_recom[data-dcuf-header-native-recom="1"]'));
            await session.page.locator('#dcuf-testbed-controls').evaluate(el => { el.style.display = 'none'; });
            await session.page.locator('.dcuf-header-drawer__toggle').click();
            const before = await session.page.evaluateHandle(() => {
                const root = document.getElementById('gall_top_recom');
                const nodes = [root, ...root.querySelectorAll('a,button')];
                return { nodes, topology: nodes.map(node => [node.parentNode, node.nextSibling, node.getAttribute('onclick')]),
                    resources: window.__dcufHeaderDrawerHostAdapter.snapshotResources(), gm: window.__dcufTestbedGM.snapshot() };
            });
            try {
                await session.page.locator('.dcuf-header-drawer__toggle').focus();
                await session.page.evaluate(() => {
                    window.__dcufHeaderDrawerHostAdapter.refresh();
                    window.__dcufHeaderDrawerHostAdapter.connect();
                    window.dispatchEvent(new Event('resize'));
                });
                await session.page.waitForFunction(() => window.__dcufTestbedMetrics.snapshot().activeTimeouts === 0
                    && window.__dcufTestbedMetrics.snapshot().activeAnimationFrames === 0);
                assert.equal(await session.page.evaluate(() => document.activeElement === document.querySelector('.dcuf-header-drawer__toggle')), true);
                await session.page.keyboard.press('Enter');
                assert.equal(await session.page.locator('#gall_top_recom').evaluate(node => getComputedStyle(node).display), 'none');
                const after = await session.page.evaluate(saved => {
                    const gm = window.__dcufTestbedGM.snapshot();
                    return { identity: saved.nodes[0] === document.getElementById('gall_top_recom') && saved.nodes.every((node, i) =>
                        node.isConnected && node.parentNode === saved.topology[i][0] && node.nextSibling === saved.topology[i][1]
                        && node.getAttribute('onclick') === saved.topology[i][2]),
                        resources: window.__dcufHeaderDrawerHostAdapter.snapshotResources(), beforeResources: saved.resources,
                        values: gm.values, writes: gm.writes, beforeValues: saved.gm.values, beforeWrites: saved.gm.writes };
                }, before);
                assert.equal(after.identity, true);
                assert.deepEqual(after.resources, after.beforeResources);
                assert.deepEqual(after.values, after.beforeValues);
                assert.deepEqual(after.writes, after.beforeWrites);
                assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
            } finally { await before.dispose(); }
        } finally { await session.close(); }
    }
});

mobileTest('gallery native door keeps trusted controls and both popups across viewport and theme', 'functional', async ({ browser, server }) => {
    for (const { width, height, dark } of [
        { width: 390, height: 900, dark: false },
        { width: 390, height: 500, dark: false },
        { width: 750, height: 900, dark: false },
        { width: 1280, height: 900, dark: false },
        { width: 390, height: 900, dark: true }
    ]) {
        const session = await createTestPage(browser, server.baseUrl, {
            storage: noStatsStorage, viewport: { width, height }
        });
        try {
            await session.goto('/mgallery/board/lists/?id=test');
            await session.page.waitForFunction(() => document.querySelector('.dcuf-header-drawer__toggle')
                && window.__dcufHeaderDrawerHostAdapter?.snapshotResources().mutationSubscribers === 1);
            if (dark) await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
            await session.page.locator('#dcuf-testbed-controls').evaluate((element) => { element.style.display = 'none'; });
            await session.page.evaluate(() => {
                const issueWrap = document.querySelector('.issue_wrap');
                document.querySelector('#container article').prepend(issueWrap);
                issueWrap.style.position = 'relative';
                issueWrap.style.zIndex = '13';
                const source = issueWrap.querySelector('.issue_contentbox');
                const wrapper = document.createElement('div');
                wrapper.className = 'issuebox gallery_box';
                source.before(wrapper);
                wrapper.appendChild(source);
                const rankBox = document.createElement('div');
                rankBox.className = 'minor_ranking_box';
                rankBox.innerHTML = '<button type="button" class="btn_mgall_dcp" onclick="toggle_hot_tip_pop()">설명</button>'
                    + '<div id="hot_tip_pop" class="pop_tipbox minor_tip" style="display:none">'
                    + '<button type="button" class="btn_tipclose" onclick="toggle_hot_tip_pop()">닫기</button></div>'
                    + '<button type="button" class="fixture-native-extra" onclick="window.__fixtureExtraCalls++">관리 내역</button>';
                source.appendChild(rankBox);
                const hostStyle = document.createElement('style');
                hostStyle.textContent = '.issue_wrap .minor_ranking_box{position:relative}'
                    + '.issue_wrap #hot_tip_pop{position:absolute;top:15px;right:15px;width:220px;min-height:50px;background:#fff;z-index:999}';
                document.head.appendChild(hostStyle);
                window.__fixtureHotTipCalls = 0;
                window.__fixtureExtraCalls = 0;
                window.__fixtureOriginalEvents = [];
                document.addEventListener('click', (event) => {
                    if (event.target.closest('.issue_wrap .btn_mgall_dcp, .issue_wrap .fixture-native-extra')) {
                        window.__fixtureOriginalEvents.push({ trusted: event.isTrusted, source: event.target.closest('.issue_contentbox') });
                    }
                }, true);
                window.toggle_hot_tip_pop = () => {
                    const popup = document.getElementById('hot_tip_pop');
                    popup.style.display = popup.style.display === 'none' ? 'block' : 'none';
                    window.__fixtureHotTipCalls += 1;
                };
                window.__fixtureNativeDoor = {
                    source, parent: source.parentNode, nextSibling: source.nextSibling,
                    rank: document.getElementById('hot_rank_pop2'), tip: document.getElementById('hot_tip_pop')
                };
                window.__dcufHeaderDrawerHostAdapter.refresh();
            });
            await session.page.locator('.dcuf-header-drawer__toggle').click();
            await session.page.locator('.issue_wrap .btn_mgall_dcp').click();
            const tipOpen = await session.page.evaluate(() => {
                const { source, rank, tip, parent, nextSibling } = window.__fixtureNativeDoor;
                const r = tip.getBoundingClientRect();
                const center = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                const sr = source.getBoundingClientRect();
                const sourceCenter = document.elementFromPoint(sr.left + sr.width / 2, sr.top + sr.height / 2);
                return {
                    calls: window.__fixtureHotTipCalls,
                    sourceParent: source.parentNode === parent && source.nextSibling === nextSibling,
                    popupParents: rank.parentElement === source && tip.parentElement?.classList.contains('minor_ranking_box'),
                    noClone: document.querySelectorAll('.dcuf-header-drawer .btn_mgall_dcp').length === 0,
                    noPortal: !document.querySelector('[data-dcuf-host-popup-portal]'),
                    tipHit: r.width > 0 && r.height > 0 && (center === tip || tip.contains(center)),
                    tipRect: [r.left, r.top, r.width, r.height].map((value) => Math.round(value)),
                    tipHitTarget: center ? `${center.tagName.toLowerCase()}#${center.id}.${center.className}` : null,
                    sourceHit: sr.width > 0 && sr.height > 0 && (sourceCenter === source || source.contains(sourceCenter)),
                    inViewport: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
                    background: getComputedStyle(source).backgroundColor
                };
            });
            assert.equal(tipOpen.calls, 1);
            assert.equal([tipOpen.sourceParent, tipOpen.popupParents, tipOpen.noClone, tipOpen.noPortal,
                tipOpen.tipHit, tipOpen.sourceHit].every(Boolean), true, `${width}x${height} dark=${dark}: ${JSON.stringify(tipOpen)}`);
            assert.equal(tipOpen.inViewport, true, `${width}x${height}: ${JSON.stringify(tipOpen)}`);
            assert.equal(tipOpen.background, dark ? 'color(srgb 0.12549 0.160784 0.172549 / 0.76)' : 'color(srgb 1 1 1 / 0.64)', 'Authorized B1 floating material in this pinned Chrome environment');
            await session.page.locator('#hot_tip_pop .btn_tipclose').click();
            await session.page.locator('.issue_wrap .btn_mgall_dcp').focus();
            await session.page.locator('.issue_wrap .btn_mgall_dcp').press('Enter');
            await session.page.locator('#hot_tip_pop .btn_tipclose').click();
            assert.equal(await session.page.evaluate(() => window.__fixtureHotTipCalls), 4);
            await session.page.locator('.issue_wrap .fixture-native-extra').click();
            await session.page.locator('.issue_wrap .fixture-native-extra').focus();
            await session.page.locator('.issue_wrap .fixture-native-extra').press('Enter');
            assert.equal(await session.page.evaluate(() => window.__fixtureExtraCalls), 2);
            assert.equal(await session.page.evaluate(() => window.__fixtureOriginalEvents.length === 4
                && window.__fixtureOriginalEvents.every((event) => event.trusted)), true);
            await session.page.locator('.issue_wrap .btn_hotall_list').click();
            const rankOpen = await session.page.locator('#hot_rank_pop2').evaluate((popup) => {
                const r = popup.getBoundingClientRect();
                return {
                    parent: popup.parentElement === document.querySelector('.issue_wrap .issue_contentbox'),
                    position: getComputedStyle(popup).position,
                    inViewport: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1
                };
            });
            assert.deepEqual(rankOpen, { parent: true, position: 'fixed', inViewport: true });
            const rankClose = session.page.locator('#hot_rank_pop2 .poply_close');
            await rankClose.scrollIntoViewIfNeeded();
            await rankClose.click();
            assert.equal(await session.page.evaluate(() => window.__fixtureHotRankToggles), 2);
            const fixedOverlayHit = await session.page.evaluate(() => {
                const source = document.querySelector('.issue_wrap .issue_contentbox');
                const r = source.getBoundingClientRect();
                const guard = document.createElement('div');
                guard.style.cssText = 'position:fixed;z-index:2147483647;width:50px;height:50px;background:#f0f';
                guard.style.left = `${Math.max(0, r.left + r.width / 2 - 25)}px`;
                guard.style.top = `${Math.max(0, r.top + r.height / 2 - 25)}px`;
                document.body.appendChild(guard);
                const hit = document.elementFromPoint(guard.getBoundingClientRect().left + 25, guard.getBoundingClientRect().top + 25) === guard;
                guard.remove();
                return hit;
            });
            assert.equal(fixedOverlayHit, true, `${width}x${height}: fixed UI must remain above the original door`);
            if (width === 390 && height === 900 && !dark) {
                await session.page.evaluate(() => {
                    const oldSource = window.__fixtureNativeDoor.source;
                    const replacement = oldSource.cloneNode(true);
                    oldSource.replaceWith(replacement);
                    window.__fixtureNativeDoor.replacement = replacement;
                });
                await session.page.waitForFunction(() => {
                    const { source, replacement } = window.__fixtureNativeDoor;
                    return replacement.getAttribute('data-dcuf-header-native-door-open') === '1'
                        && !source.hasAttribute('data-dcuf-header-native-door');
                });
                await session.page.locator('.issue_wrap .fixture-native-extra').click();
                assert.equal(await session.page.evaluate(() => window.__fixtureExtraCalls), 3);
                const disposed = await session.page.evaluate(() => {
                    const adapter = window.__dcufHeaderDrawerHostAdapter;
                    const { replacement } = window.__fixtureNativeDoor;
                    adapter.dispose();
                    return {
                        marker: replacement.hasAttribute('data-dcuf-header-native-door')
                            || replacement.hasAttribute('data-dcuf-header-native-door-open'),
                        rankParent: replacement.querySelector('#hot_rank_pop2')?.closest('.issue_contentbox') === replacement,
                        tipParent: replacement.querySelector('#hot_tip_pop')?.closest('.issue_contentbox') === replacement,
                        bodyVar: document.body.style.getPropertyValue('--dcuf-header-native-door-left'),
                        resources: adapter.snapshotResources()
                    };
                });
                assert.equal(disposed.marker, false);
                assert.equal(disposed.rankParent && disposed.tipParent, true);
                assert.equal(disposed.bodyVar, '');
                assert.equal(disposed.resources.portalCount, 0);
                assert.equal(disposed.resources.documentListeners, 0);
                assert.equal(disposed.resources.mutationSubscribers, 0);
            }
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('major gallery information and rank retain their original controls at narrow width', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width: 390, height: 560 } });
    try {
        await session.goto('/board/lists?id=test');
        await session.page.evaluate(() => {
            document.getElementById('dcuf-testbed-controls').style.display = 'none';
            const head = document.querySelector('.page_head');
            head.insertAdjacentHTML('beforeend', `
                <button class="fixture-info" type="button">갤러리 정보</button>
                <div class="pop_wrap type3" id="gallery_info" style="left:50%;margin-left:-210px;display:none">
                    <div class="pop_content gall_info">
                        <div class="pop_head"><h3>갤러리 정보</h3></div>
                        <div class="inner"><div class="gallinfo_box"><div class="btnbox">
                            <button class="btn_hotgall_allview" type="button">전체 순위</button>
                            <div class="pop_wrap type2" id="hot_rank_pop" style="left:-564px;display:none">
                                <div class="pop_content pop_hot_gall">
                                    <div class="pop_head"><h3>흥한갤 전체 순위</h3></div>
                                    <ul class="pop_hotmgall_listbox" style="height:600px"><li>합성 갤러리</li></ul>
                                    <div class="btn_box"><button class="heung_gall_next" type="button">다음</button></div>
                                </div>
                                <button class="under poply_close" type="button">닫기</button>
                            </div>
                        </div></div></div>
                    </div>
                    <button class="poply_bgblueclose" type="button">닫기</button>
                </div>`);
            const info = head.querySelector('#gallery_info');
            const rank = info.querySelector('#hot_rank_pop');
            head.querySelector('.fixture-info').onclick = () => { info.style.display = 'block'; };
            info.querySelector('.btn_hotgall_allview').onclick = () => { rank.style.display = 'block'; };
            info.querySelector('.poply_bgblueclose').onclick = () => { info.style.display = 'none'; };
            rank.querySelector('.poply_close').onclick = () => { rank.style.display = 'none'; };
            rank.querySelector('.heung_gall_next').onclick = event => { event.currentTarget.dataset.called = '1'; };
        });
        await session.page.locator('.fixture-info').press('Enter');
        const info = session.page.locator('#gallery_info');
        await info.locator('.btn_hotgall_allview').click();
        const rank = info.locator('#hot_rank_pop');
        const rect = await rank.boundingBox();
        assert.ok(rect.x >= 0 && rect.x + rect.width <= 390 && rect.y >= 0 && rect.y + rect.height <= 560);
        assert.equal(await rank.evaluate(node => getComputedStyle(node).animationName), 'dcuf-gallery-popup-enter');
        const next = rank.locator('.heung_gall_next');
        assert.ok(await next.evaluate(node => {
            const r = node.getBoundingClientRect();
            return node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }), 'Rank controls must be reachable before scrolling the long list');
        await next.click();
        assert.equal(await next.getAttribute('data-called'), '1');
        await rank.locator('.poply_close').click();
        await rank.waitFor({ state: 'hidden' });
        await info.locator('.poply_bgblueclose').click();
        await info.waitFor({ state: 'hidden' });
    } finally { await session.close(); }
});

mobileTest('major gallery recommendation keeps its original carousel controls', 'functional', async ({ browser, server }) => {
    for (const { width, dark, withIssue = false } of [
        { width: 390, dark: false }, { width: 750, dark: false },
        { width: 390, dark: true }, { width: 390, dark: false, withIssue: true }
    ]) {
        const session = await createTestPage(browser, server.baseUrl, {
            storage: noStatsStorage, viewport: { width, height: 900 }
        });
        try {
            await session.goto('/board/lists?id=test');
            await session.page.waitForFunction(() => window.__dcufHeaderDrawerHostAdapter
                ?.snapshotResources().mutationSubscribers === 1);
            if (dark) await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
            await session.page.locator('#dcuf-testbed-controls').evaluate((element) => { element.style.display = 'none'; });
            await session.page.evaluate((includeIssue) => {
                const issueWrap = document.createElement('div');
                issueWrap.className = 'issue_wrap';
                issueWrap.style.cssText = 'position:relative;z-index:13';
                const box = document.createElement('div');
                box.className = 'issuebox gallery_box';
                if (includeIssue) {
                    const issue = document.createElement('section');
                    issue.className = 'issue_contentbox';
                    issue.innerHTML = '<div class="minor_intro_box" style="height:100px">원본 갤러리 대문</div>';
                    box.appendChild(issue);
                }
                const source = document.createElement('section');
                source.id = 'gall_top_recom';
                source.className = 'concept_wrap';
                source.innerHTML = '<h3 class="blind">개념글</h3><div class="pageing_box">'
                    + '<div class="page_num">1/3</div>'
                    + '<button type="button" class="btn_blueprev" data-page="-1">이전</button>'
                    + '<button type="button" class="btn_bluenext" data-page="1">다음</button></div>'
                    + '<ul class="concept_txtlist">'
                    + Array.from({ length: 5 }, (_, index) => `<li><a href="/board/view?id=test&no=${1001 + index}">추천글 ${index + 1}</a></li>`).join('')
                    + '</ul><div class="concept_img"><a class="concept_imgbox" href="/board/view?id=test&no=1001">대표 이미지</a>'
                    + '<div class="concept_txtbox"><a href="/board/view?id=test&no=1001">대표 제목</a></div></div>';
                box.appendChild(source);
                issueWrap.appendChild(box);
                document.querySelector('#container article').prepend(issueWrap);
                const hostStyle = document.createElement('style');
                hostStyle.textContent = '.issue_wrap #gall_top_recom>.pageing_box{width:840px}'
                    + '.issue_wrap #gall_top_recom>.concept_txtlist{float:left;width:420px}'
                    + '.issue_wrap #gall_top_recom>.concept_img{float:right;width:420px}';
                document.head.appendChild(hostStyle);
                window.__fixtureRecomCalls = 0;
                window.__fixtureRecomEvents = [];
                source.querySelector('.btn_bluenext').addEventListener('click', (event) => {
                    window.__fixtureRecomCalls += 1;
                    window.__fixtureRecomEvents.push({ trusted: event.isTrusted, source: source.contains(event.target) });
                });
                window.__fixtureRecom = { source, parent: source.parentNode, nextSibling: source.nextSibling };
                window.__dcufHeaderDrawerHostAdapter.refresh();
            }, withIssue);
            await session.page.waitForFunction(() => document.querySelector('.dcuf-header-drawer__toggle'));
            await session.page.locator('.dcuf-header-drawer__toggle').click();
            const opened = await session.page.evaluate(() => {
                const { source, parent, nextSibling } = window.__fixtureRecom;
                const button = source.querySelector('.btn_bluenext');
                const rect = button.getBoundingClientRect();
                const rootRect = source.getBoundingClientRect();
                const issueRect = document.querySelector('.issue_wrap .issue_contentbox')?.getBoundingClientRect();
                const childWidths = [...source.children].filter((element) => element.getBoundingClientRect().width)
                    .map((element) => element.getBoundingClientRect().width);
                const target = rect.width && rect.height
                    ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
                    : null;
                return {
                    sourceOriginal: document.getElementById('gall_top_recom') === source,
                    sourceParent: source.parentNode === parent && source.nextSibling === nextSibling,
                    sourceOpen: source.getAttribute('data-dcuf-header-native-recom-open') === '1',
                    noClone: document.querySelectorAll('.dcuf-header-drawer [data-dcuf-drawer-source="top-recom"]').length === 0,
                    buttonHit: rect.width > 0 && rect.height > 0 && (target === button || button.contains(target)),
                    inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1,
                    childrenContained: childWidths.every((childWidth) => childWidth <= rootRect.width + 1),
                    noIssueOverlap: !issueRect || rootRect.top >= issueRect.bottom + 7
                };
            });
            assert.deepEqual(opened, {
                sourceOriginal: true, sourceParent: true, sourceOpen: true,
                noClone: true, buttonHit: true, inViewport: true, childrenContained: true, noIssueOverlap: true
            }, `${width} dark=${dark}: ${JSON.stringify(opened)}`);
            await session.page.locator('.issue_wrap #gall_top_recom .btn_bluenext').click();
            await session.page.locator('.issue_wrap #gall_top_recom .btn_bluenext').focus();
            await session.page.locator('.issue_wrap #gall_top_recom .btn_bluenext').press('Enter');
            assert.deepEqual(await session.page.evaluate(() => ({
                calls: window.__fixtureRecomCalls,
                events: window.__fixtureRecomEvents
            })), { calls: 2, events: [{ trusted: true, source: true }, { trusted: true, source: true }] });
            await session.page.locator('.dcuf-header-drawer__toggle').click();
            assert.equal(await session.page.locator('#gall_top_recom').evaluate((source) => getComputedStyle(source).display), 'none');
            await session.page.locator('.dcuf-header-drawer__toggle').click();
            await session.page.evaluate(() => {
                const { source } = window.__fixtureRecom;
                const replacement = source.cloneNode(true);
                source.replaceWith(replacement);
                window.__fixtureRecom.replacement = replacement;
            });
            await session.page.waitForFunction(() => {
                const { source, replacement } = window.__fixtureRecom;
                return replacement.getAttribute('data-dcuf-header-native-recom-open') === '1'
                    && !source.hasAttribute('data-dcuf-header-native-recom');
            });
            const disposed = await session.page.evaluate(() => {
                const adapter = window.__dcufHeaderDrawerHostAdapter;
                adapter.dispose();
                const { replacement } = window.__fixtureRecom;
                return {
                    marker: replacement.hasAttribute('data-dcuf-header-native-recom')
                        || replacement.hasAttribute('data-dcuf-header-native-recom-open'),
                    parent: replacement.parentElement?.classList.contains('issuebox'),
                    resources: adapter.snapshotResources()
                };
            });
            assert.equal(disposed.marker, false);
            assert.equal(disposed.parent, true);
            assert.equal(disposed.resources.documentListeners, 0);
            assert.equal(disposed.resources.mutationSubscribers, 0);
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('header navigation preserves host chrome and drawer lifecycle across routes', 'functional', async ({ browser, server }) => {
    const routes = [
        { path: '/mgallery/board/lists/?id=test', kind: 'list' },
        { path: '/mgallery/board/view?id=test&no=1001&header=1', kind: 'view' },
        { path: '/mgallery/board/write/?id=test', kind: 'write' }
    ];
    for (const route of routes) {
        const session = await createTestPage(browser, server.baseUrl, {
            storage: noStatsStorage,
            viewport: { width: 1280, height: 900 }
        });
        try {
            await session.goto(route.path);
            await session.page.locator('#dcuf-testbed-controls').evaluate((element) => { element.style.display = 'none'; });
            const baseline = await session.page.evaluate(() => {
                const header = document.querySelector('.dcheader.typea');
                const gnb = document.querySelector('.gnb_bar');
                const recent = document.querySelector('.newvisit_history');
                const heading = document.querySelector('.page_head');
                const topForm = header?.querySelector('.wrap_search form');
                const topInput = topForm?.querySelector('input');
                const topButton = topForm?.querySelector('button');
                const navLink = gnb?.querySelector('a');
                const galleryLink = heading?.querySelector('h2 a');
                const galleryForm = heading?.querySelector('.gall_search');
                const galleryInput = galleryForm?.querySelector('input');
                const galleryButton = galleryForm?.querySelector('button');
                const recentList = recent?.querySelector('.newvisit_list');
                const recentPrev = recent?.querySelector('.bnt_visit_prev, .btn_visit_prev');
                const recentNext = recent?.querySelector('.bnt_visit_next, .btn_visit_next');
                window.__fixtureHeaderContract = {
                    nodes: { header, gnb, recent, heading, topForm, topInput, topButton, navLink, galleryLink, galleryForm, galleryInput, galleryButton, recentList, recentPrev, recentNext },
                    parents: [header?.parentElement, gnb?.parentElement, recent?.parentElement, heading?.parentElement],
                    order: [header?.nextElementSibling, gnb?.nextElementSibling, recent?.nextElementSibling],
                    form: topForm ? {
                        action: topForm.getAttribute('action'), method: topForm.getAttribute('method'),
                        buttonType: topButton?.type, inputType: topInput?.type
                    } : null,
                    hrefs: [navLink?.getAttribute('href'), galleryLink?.getAttribute('href')],
                    recentHandlers: [recentPrev?.getAttribute('onclick'), recentNext?.getAttribute('onclick')],
                    submits: [], gallerySubmits: [], navClicks: 0
                };
                topForm?.addEventListener('submit', (event) => {
                    event.preventDefault();
                    window.__fixtureHeaderContract.submits.push(event.submitter === topButton);
                });
                galleryForm?.addEventListener('submit', (event) => {
                    event.preventDefault();
                    window.__fixtureHeaderContract.gallerySubmits.push(event.submitter === galleryButton);
                });
                navLink?.addEventListener('click', () => { window.__fixtureHeaderContract.navClicks += 1; });
                return {
                    hostHeader: Boolean(header), topForm: Boolean(topForm), heading: Boolean(heading),
                    drawerCount: document.querySelectorAll('.dcuf-header-drawer').length,
                    drawerStyleCount: document.querySelectorAll('#dcuf-header-drawer-style').length,
                    headerSubscriberCount: Number(window.__dcufRuntimeCoordinator?._mutationSubscribers?.has?.('header-drawer') || false)
                };
            });
            assert.equal(baseline.heading, route.kind !== 'write', `${route.kind}: unexpected gallery heading`);
            assert.equal(baseline.hostHeader, route.kind !== 'write', `${route.kind}: unexpected host chrome`);
            assert.equal(baseline.topForm, route.kind !== 'write', `${route.kind}: unexpected top search form`);
            assert.equal(baseline.drawerCount, route.kind === 'list' ? 1 : 0, JSON.stringify({ route, baseline }));
            assert.equal(baseline.drawerStyleCount, route.kind === 'list' ? 1 : 0, JSON.stringify({ route, baseline }));
            assert.equal(baseline.headerSubscriberCount, route.kind === 'list' ? 1 : 0, JSON.stringify({ route, baseline }));

            if (route.kind !== 'write') {
                const hit = await session.page.evaluate(() => {
                    const probe = (element) => {
                        const rect = element?.getBoundingClientRect();
                        if (!rect) return { reachable: false };
                        const target = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
                        return {
                            reachable: rect.width > 0 && rect.height > 0 && (target === element || element.contains(target)),
                            rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
                            hit: target?.tagName.toLowerCase() + '.' + target?.className
                        };
                    };
                    const { galleryInput, galleryButton, navLink, galleryLink } = window.__fixtureHeaderContract.nodes;
                    return { galleryInput: probe(galleryInput), galleryButton: probe(galleryButton), navLink: probe(navLink), galleryLink: probe(galleryLink) };
                });
                assert.equal(Object.values(hit).every((item) => item.reachable), true, `${route.kind}: ${JSON.stringify(hit)}`);
                await session.page.evaluate(() => {
                    const { topForm, topInput, topButton } = window.__fixtureHeaderContract.nodes;
                    topInput.value = 'fixture query';
                    topForm.requestSubmit(topButton);
                });
                await session.page.locator('.gall_search input').fill('fixture query');
                await session.page.locator('.gall_search button').click();
                await session.page.locator('.gall_search input').press('Enter');
                await session.page.locator('.gnb_list a').first().click();
                const traces = await session.page.evaluate(() => ({
                    submits: window.__fixtureHeaderContract.submits,
                    gallerySubmits: window.__fixtureHeaderContract.gallerySubmits,
                    navClicks: window.__fixtureHeaderContract.navClicks
                }));
                assert.deepEqual(traces.submits, [true], `${route.kind}: native top-search submit drift`);
                assert.deepEqual(traces.gallerySubmits, [true, true], `${route.kind}: pointer/Enter gallery-search submit drift`);
                assert.equal(traces.navClicks, 1, `${route.kind}: native navigation link listener drift`);
                await session.page.locator('.newvisit_history .bnt_visit_next').click();
                await session.page.waitForFunction(() => document.querySelector('.newvisit_history .newvisit_list')?.scrollLeft > 1);
                await session.page.locator('.newvisit_history .bnt_visit_prev').click();
                await session.page.waitForFunction(() => document.querySelector('.newvisit_history .newvisit_list')?.scrollLeft < 1);
            }

            if (route.kind === 'list') {
                const toggle = session.page.locator('.dcuf-header-drawer__toggle');
                await toggle.focus();
                for (const open of [true, false, true]) {
                    await toggle.click();
                    const state = await session.page.evaluate(() => {
                        const drawer = document.querySelector('.dcuf-header-drawer');
                        const button = drawer?.querySelector('.dcuf-header-drawer__toggle');
                        const body = drawer?.querySelector('.dcuf-header-drawer__body');
                        const rect = body?.getBoundingClientRect();
                        const target = rect ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) : null;
                        const source = document.querySelector('.issue_wrap .issue_contentbox');
                        const sourceRect = source?.getBoundingClientRect();
                        const sourceTarget = sourceRect?.width && sourceRect?.height
                            ? document.elementFromPoint(sourceRect.left + sourceRect.width / 2, sourceRect.top + sourceRect.height / 2)
                            : null;
                        return {
                            sameToggle: button === window.__fixtureHeaderContract.toggle || !window.__fixtureHeaderContract.toggle,
                            open: drawer?.getAttribute('data-open') === '1',
                            expanded: button?.getAttribute('aria-expanded') === 'true',
                            focused: document.activeElement === button,
                            bodyDisplay: body ? getComputedStyle(body).display : null,
                            bodyHit: Boolean(body && rect?.width > 0 && rect?.height > 0 && (target === body || body.contains(target))),
                            sourceHit: Boolean(source && sourceRect?.width > 0 && sourceRect?.height > 0
                                && (sourceTarget === source || source.contains(sourceTarget))),
                            sourceDisplay: source ? getComputedStyle(source).display : null
                        };
                    });
                    assert.equal(state.sameToggle, true, JSON.stringify(state));
                    assert.equal(state.open, open, JSON.stringify(state));
                    assert.equal(state.expanded, open, JSON.stringify(state));
                    assert.equal(state.focused, true, JSON.stringify(state));
                    assert.equal(state.bodyDisplay === 'none', !open, JSON.stringify(state));
                    if (open) assert.equal(state.sourceHit, true, JSON.stringify(state));
                    assert.equal(state.sourceDisplay === 'none', !open, JSON.stringify(state));
                    await session.page.evaluate(() => {
                        window.__fixtureHeaderContract.toggle ||= document.querySelector('.dcuf-header-drawer__toggle');
                    });
                }
                await session.page.evaluate(() => {
                    const actionHead = document.querySelector('.page_head > .fr')?.parentElement;
                    const clone = actionHead.cloneNode(true);
                    actionHead.replaceWith(clone);
                    window.__fixtureHeaderContract.replacedHead = actionHead;
                    window.__fixtureHeaderContract.newHead = clone;
                });
                await session.page.waitForFunction(() => {
                    const drawer = document.querySelector('.dcuf-header-drawer');
                    return drawer?.isConnected && document.querySelector('.issue_wrap .issue_contentbox')
                        ?.getAttribute('data-dcuf-header-native-door') === '1';
                });
                const rerender = await session.page.evaluate(() => ({
                    oldDisconnected: !window.__fixtureHeaderContract.replacedHead.isConnected,
                    newConnected: window.__fixtureHeaderContract.newHead.isConnected,
                    drawerCount: document.querySelectorAll('.dcuf-header-drawer').length,
                    styleCount: document.querySelectorAll('#dcuf-header-drawer-style').length,
                    popupCount: document.querySelectorAll('#hot_rank_pop2').length,
                    popupNative: document.querySelector('#hot_rank_pop2')?.parentElement
                        === document.querySelector('.issue_wrap .issue_contentbox'),
                    subscriberCount: Number(window.__dcufRuntimeCoordinator?._mutationSubscribers?.has?.('header-drawer') || false)
                }));
                assert.deepEqual(rerender, {
                    oldDisconnected: true, newConnected: true, drawerCount: 1, styleCount: 1,
                    popupCount: 1, popupNative: true, subscriberCount: 1
                });
            }

            const preserved = await session.page.evaluate(() => {
                const before = window.__fixtureHeaderContract;
                const { header, gnb, recent, heading, topForm, topInput, topButton, navLink, galleryLink, galleryForm, galleryInput, galleryButton, recentList, recentPrev, recentNext } = before.nodes;
                return {
                    nodes: [header, gnb, recent, heading, topForm, topInput, topButton, navLink, galleryLink, galleryForm, galleryInput, galleryButton, recentList, recentPrev, recentNext]
                        .every((node) => !node || node.isConnected),
                    parents: [header?.parentElement, gnb?.parentElement, recent?.parentElement, heading?.parentElement]
                        .every((parent, index) => parent === before.parents[index]),
                    order: [header?.nextElementSibling, gnb?.nextElementSibling, recent?.nextElementSibling]
                        .every((sibling, index) => sibling === before.order[index]),
                    form: topForm ? {
                        action: topForm.getAttribute('action'), method: topForm.getAttribute('method'),
                        buttonType: topButton?.type, inputType: topInput?.type
                    } : null,
                    hrefs: [navLink?.getAttribute('href'), galleryLink?.getAttribute('href')],
                    recentHandlers: [recentPrev?.getAttribute('onclick'), recentNext?.getAttribute('onclick')]
                };
            });
            assert.equal(preserved.nodes, true, `${route.kind}: host node identity lost`);
            assert.equal(preserved.parents, true, `${route.kind}: host parent drift`);
            assert.equal(preserved.order, true, `${route.kind}: host sibling order drift`);
            assert.deepEqual(preserved.form, await session.page.evaluate(() => window.__fixtureHeaderContract.form));
            assert.deepEqual(preserved.hrefs, await session.page.evaluate(() => window.__fixtureHeaderContract.hrefs));
            assert.deepEqual(preserved.recentHandlers, await session.page.evaluate(() => window.__fixtureHeaderContract.recentHandlers));
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('list presenter consumes only deep-frozen serializable row snapshots without cloning host nodes', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        const contract = await session.page.evaluate(() => {
            const original = document.querySelector('table.gall_list tr.us-post');
            const originalParent = original?.parentElement;
            const originalIndex = original ? Array.from(originalParent.children).indexOf(original) : -1;
            const snapshot = window.__dcufUIModule?.getListSurfaceSnapshot?.(original, 'contract-row');
            const containsRuntimeValue = (value) => {
                if (typeof value === 'function') return true;
                if (!value || typeof value !== 'object') return false;
                if (value instanceof Node) return true;
                return Object.values(value).some(containsRuntimeValue);
            };
            const allFrozen = (value) => !value || typeof value !== 'object'
                || (Object.isFrozen(value) && Object.values(value).every(allFrozen));
            return {
                snapshotSerializable: JSON.parse(JSON.stringify(snapshot)),
                containsRuntimeValue: containsRuntimeValue(snapshot),
                allFrozen: allFrozen(snapshot),
                originalIdentityPreserved: original === originalParent?.children[originalIndex],
                originalParentClass: originalParent?.className || '',
                projectedSurfaceCount: document.querySelectorAll('[data-dcuf-surface="list-item"][data-dcuf-role="row"]').length,
                originalRowCount: document.querySelectorAll('table.gall_list tr.ub-content').length,
            };
        });
        assert.equal(contract.containsRuntimeValue, false, JSON.stringify(contract));
        assert.equal(contract.allFrozen, true, JSON.stringify(contract));
        assert.equal(contract.originalIdentityPreserved, true, JSON.stringify(contract));
        assert.equal(contract.originalParentClass.includes('listwrap2'), true, JSON.stringify(contract));
        assert.equal(contract.projectedSurfaceCount, contract.originalRowCount, JSON.stringify(contract));
        assert.equal(contract.snapshotSerializable.rowId, 'contract-row');
        assert.equal(contract.snapshotSerializable.title.link.href.includes('/board/view'), true, JSON.stringify(contract));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('mobile popup pinch resize preserves an off-center real-touch focal point', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true
    });

    const cdp = await session.context.newCDPSession(session.page);
    const readPopup = async (selector) => session.page.locator(selector).evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
            rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
            transform: style.transform,
            boxSizing: style.boxSizing
        };
    });
    const dispatchPinch = async (selector, startHalfDistance, endHalfDistance) => {
        const before = await readPopup(selector);
        const anchor = {
            x: before.rect.left + (before.rect.width * 0.4),
            y: before.rect.top + (before.rect.height * 0.45)
        };
        const point = (x, id) => ({ x, y: anchor.y, id, radiusX: 2, radiusY: 2, force: 1 });

        await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [point(anchor.x - startHalfDistance, 1), point(anchor.x + startHalfDistance, 2)]
        });
        await session.page.waitForTimeout(20);
        await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [point(anchor.x - endHalfDistance, 1), point(anchor.x + endHalfDistance, 2)]
        });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

        return { before, after: await readPopup(selector), anchor };
    };
    const pinchAndMeasure = async (selector) => {
        await session.page.waitForTimeout(220);
        const before = await readPopup(selector);
        const shrink = await dispatchPinch(selector, 45, 35);
        const expand = await dispatchPinch(selector, 35, 45);
        const after = await readPopup(selector);
        return { before, shrink, expand, after };
    };

    const assertPinchGeometry = (name, report) => {
        const focalPoint = (entry) => ({
            x: entry.after.rect.left + (entry.after.rect.width * 0.4),
            y: entry.after.rect.top + (entry.after.rect.height * 0.45)
        });
        const shrinkFocal = focalPoint(report.shrink);
        const expandFocal = focalPoint(report.expand);
        const shrinkScaleX = report.shrink.after.rect.width / report.shrink.before.rect.width;
        const shrinkScaleY = report.shrink.after.rect.height / report.shrink.before.rect.height;
        const expandScaleX = report.expand.after.rect.width / report.expand.before.rect.width;
        const expandScaleY = report.expand.after.rect.height / report.expand.before.rect.height;

        assert.equal(report.shrink.after.rect.width < report.before.rect.width, true, `${name} width must follow pinch shrink: ${JSON.stringify(report)}`);
        assert.equal(report.shrink.after.rect.height < report.before.rect.height, true, `${name} height must follow pinch shrink: ${JSON.stringify(report)}`);
        assert.equal(report.expand.after.rect.width > report.shrink.after.rect.width, true, `${name} width must follow pinch expansion: ${JSON.stringify(report)}`);
        assert.equal(report.expand.after.rect.height > report.shrink.after.rect.height, true, `${name} height must follow pinch expansion: ${JSON.stringify(report)}`);
        assert.equal(Math.abs(shrinkScaleX - shrinkScaleY) <= 0.01, true, `${name} shrink must preserve popup proportions: ${JSON.stringify(report)}`);
        assert.equal(Math.abs(expandScaleX - expandScaleY) <= 0.01, true, `${name} expansion must preserve popup proportions: ${JSON.stringify(report)}`);
        assert.equal(Math.abs(shrinkFocal.x - report.shrink.anchor.x) <= 3, true, `${name} shrink focal x must stay under the touch midpoint: ${JSON.stringify(report)}`);
        assert.equal(Math.abs(shrinkFocal.y - report.shrink.anchor.y) <= 3, true, `${name} shrink focal y must stay under the touch midpoint: ${JSON.stringify(report)}`);
        assert.equal(Math.abs(expandFocal.x - report.expand.anchor.x) <= 3, true, `${name} expand focal x must stay under the touch midpoint: ${JSON.stringify(report)}`);
        assert.equal(Math.abs(expandFocal.y - report.expand.anchor.y) <= 3, true, `${name} expand focal y must stay under the touch midpoint: ${JSON.stringify(report)}`);
        assert.equal(report.after.rect.left >= 0 && report.after.rect.top >= 0, true, `${name} must remain inside the top-left viewport edge: ${JSON.stringify(report)}`);
        assert.equal(report.after.transform, 'none', `${name} centered transform must be normalized during pinch`);
        assert.equal(report.after.boxSizing, 'border-box', `${name} pinch dimensions must use border-box geometry`);
    };

    try {
        await session.goto('/board/view?id=test&no=1001');
        const fab = session.page.locator('#dc-personal-block-fab');
        const drawer = session.page.locator('#dc-personal-block-drawer');

        await fab.click();
        await drawer.locator('[data-dcuf-fab-action="filter-settings"]').click();
        assertPinchGeometry('settings', await pinchAndMeasure('#dcinside-filter-setting'));
        await session.page.locator('#dcinside-filter-setting').evaluate((element) => element.remove());

        await fab.click();
        await drawer.locator('[data-dcuf-fab-action="block-management"]').click();
        assertPinchGeometry('management', await pinchAndMeasure('#dc-block-management-panel'));

        await session.page.locator('#dc-block-management-panel .panel-backup-btn').click();
        assertPinchGeometry('backup', await pinchAndMeasure('#dc-backup-popup'));
        await session.page.locator('#dc-backup-popup, #dc-backup-popup-overlay, #dc-block-management-panel, #dc-block-management-panel-overlay').evaluateAll((elements) => elements.forEach((element) => element.remove()));

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        assertPinchGeometry('palette', await pinchAndMeasure('#dcuf-palette-panel'));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally {
        await session.close();
    }
});

mobileTest('야간모드 전환 후 DOM과 주요 스타일이 유지된다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        const result = await session.page.evaluate(() => {
            window.__dcufFixture.toggleDark(true);
            const item = document.querySelector('.custom-post-item.us-post');
            return {
                bodyDark: document.body.classList.contains('dc-filter-dark-mode'),
                htmlDark: document.documentElement.classList.contains('dc-filter-dark-mode'),
                itemCount: document.querySelectorAll('.custom-post-item').length,
                background: getComputedStyle(item).backgroundColor,
                display: getComputedStyle(item).display
            };
        });
        assert.equal(result.bodyDark && result.htmlDark, true);
        assert.equal(result.itemCount, 51);
        assert.notEqual(result.display, 'none');
        assert.notEqual(result.background, 'rgba(0, 0, 0, 0)');
    } finally { await session.close(); }
});

mobileTest('광고 DOM 반복 삽입에도 observer subscriber가 폭증하지 않는다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.waitForFunction(() => !window.__dcufRuntimeCoordinator?._mutationSubscribers?.has('ui-post-reveal-recovery'));
        const before = await getMetrics(session.page);
        for (let index = 0; index < 5; index += 1) {
            await session.page.evaluate(() => window.__dcufFixture.insertAds(10));
            await waitForSettled(session.page, 120);
        }
        await waitForSettled(session.page, 500);
        const after = await getMetrics(session.page);
        assert.equal(after.dcuf.gauges['mutation.subscribers'], before.dcuf.gauges['mutation.subscribers']);
        const newObserverStacks = after.mutationObserverCreationStacks.slice(before.mutationObserverCreationStacks.length, before.mutationObserverCreationStacks.length + 2);
        assert.equal(after.mutationObserversCreated, before.mutationObserversCreated, `new observer stacks: ${newObserverStacks.join('\n---\n')}`);
        assert.equal(await session.page.locator('.view_ad_wrap').count(), 50);
    } finally { await session.close(); }
});

mobileTest('본문 Google SafeFrame 광고 host만 제거하고 일반 iframe은 보존한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.page.route('https://googleads.g.doubleclick.net/**', (route) => route.abort());
        await session.goto('/board/view?id=test&no=1001');
        await session.page.evaluate(() => {
            const root = document.querySelector('.writing_view_box');
            const benignFrame = document.createElement('iframe');
            benignFrame.id = 'fixture-benign-article-frame';
            benignFrame.srcdoc = '<!doctype html><html><body>normal embedded content</body></html>';
            root.appendChild(benignFrame);

            const host = document.createElement('div');
            host.id = 'aswift_42_host';
            host.style.width = '876px';
            host.style.height = '280px';
            const frame = document.createElement('iframe');
            frame.id = 'aswift_42';
            frame.name = 'aswift_42';
            frame.title = 'Advertisement';
            frame.src = 'https://googleads.g.doubleclick.net/pagead/ads?client=dcuf-testbed';
            host.appendChild(frame);
            root.appendChild(host);
        });

        await session.page.waitForFunction(() => !document.getElementById('aswift_42_host'));
        assert.equal(await session.page.locator('#aswift_42, #aswift_42_host').count(), 0);
        assert.equal(await session.page.locator('#fixture-benign-article-frame').count(), 1);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('article right_wing ad container is removed', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.evaluate(() => {
            const wrap = document.createElement('div');
            wrap.className = 'wrap_inner';

            const ad = document.createElement('div');
            ad.id = 'fixture-right-wing-ad';
            const adScript = document.createElement('script');
            adScript.type = 'application/json';
            adScript.src = 'https://addc.dcinside.com/NetInsight/js/dcinside/pc/list@right_wing_hobby';
            ad.appendChild(adScript);

            const ordinary = document.createElement('div');
            ordinary.id = 'fixture-right-wing-ordinary';
            const ordinaryScript = document.createElement('script');
            ordinaryScript.type = 'application/json';
            ordinaryScript.src = 'https://addc.dcinside.com/NetInsight/js/dcinside/pc/list@ordinary_widget';
            ordinary.appendChild(ordinaryScript);

            wrap.append(ad, ordinary);
            document.body.appendChild(wrap);
        });

        await session.page.waitForFunction(() => !document.getElementById('fixture-right-wing-ad'));
        assert.equal(await session.page.locator('#fixture-right-wing-ad').count(), 0);
        assert.equal(await session.page.locator('#fixture-right-wing-ordinary').count(), 1);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('native banner slots: late list headline leaves paging and search visible', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width: 980, height: 2306 } });
    try {
        await session.goto('/board/lists?id=test');
        await session.page.evaluate(() => {
            const ad = document.createElement('div');
            ad.id = 'hdline_ban';
            ad.style.cssText = 'display:block;position:absolute;right:0;bottom:8px;width:300px;height:60px';
            document.querySelector('#top').prepend(ad);
        });
        assert.equal(await session.page.locator('#hdline_ban').evaluate(node => getComputedStyle(node).display), 'none');
        assert.equal(await session.page.locator('.bottom_paging_box').isVisible(), true);
        assert.equal(await session.page.locator('form[name="frmSearch"] input[name="search_keyword"]').isVisible(), true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('native banner slots: article footer wrapper collapses while post and comments remain', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width: 980, height: 2306 } });
    try {
        await session.goto('/board/view?id=test&no=1001&live-shape=1');
        await session.page.evaluate(() => {
            const article = document.querySelector('.gallview_contents');
            const ad = document.createElement('div');
            ad.id = 'fixture-reply-banner';
            ad.style.cssText = 'width:100%;overflow:hidden;text-align:center;margin-top:10px';
            // An inert script keeps the production src signature without a network request.
            ad.innerHTML = '<script type="text/plain" src="https://addc.dcinside.com/NetInsight/js/dcinside/pc/body@reply_hobby"></script><a href="#"><img width="640" height="100" alt="ad"></a>';
            article.append(ad);
        });
        assert.equal(await session.page.locator('#fixture-reply-banner').evaluate(node => getComputedStyle(node).display), 'none');
        assert.equal(await session.page.locator('#fixture-reply-banner').boundingBox(), null);
        assert.equal(await session.page.locator('.gallview_contents > .inner').isVisible(), true);
        assert.equal(await session.page.locator('#comment_wrap_1').isVisible(), true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('article adsbygoogle wrapper is removed without a residual gap', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.evaluate(() => {
            const article = document.querySelector('.view_content_wrap');
            const wrapper = document.createElement('div');
            wrapper.id = 'fixture-adsbygoogle-wrapper';
            wrapper.style.cssText = 'width:100%;overflow:hidden;text-align:center;margin-top:10px';
            const slot = document.createElement('ins');
            slot.className = 'adsbygoogle';
            slot.dataset.adClient = 'ca-pub-dcuf-testbed';
            slot.dataset.adSlot = '9779213507';
            slot.style.cssText = 'display:inline-block;width:970px;height:90px';
            wrapper.appendChild(slot);

            const ordinary = document.createElement('div');
            ordinary.id = 'fixture-ordinary-inline-slot';
            ordinary.innerHTML = '<ins class="adsbygoogle">ordinary content</ins>';

            article.append(wrapper, ordinary);
        });

        await session.page.waitForFunction(() => !document.getElementById('fixture-adsbygoogle-wrapper'));
        assert.equal(await session.page.locator('#fixture-adsbygoogle-wrapper').count(), 0);
        assert.equal(await session.page.locator('#fixture-ordinary-inline-slot').count(), 1);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('페이지 이동과 뒤로가기 후 주요 기능이 복원된다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        await Promise.all([session.page.waitForURL('**/board/view**'), session.page.locator('#fixture-to-view').click()]);
        await session.page.waitForFunction(() => document.documentElement.classList.contains('script-ui-ready'));
        assert.equal(await session.page.locator('#comment_wrap_1').count(), 1);
        await session.page.goBack({ waitUntil: 'domcontentloaded' });
        await session.page.waitForFunction(() => document.documentElement.classList.contains('script-ui-ready'));
        await session.page.waitForFunction(() => document.querySelectorAll('.custom-post-item').length === 51);
        assert.equal(await session.page.locator('.custom-mobile-list').count(), 1);
        assert.equal(await session.page.locator('#dc-personal-block-fab').count(), 1);
    } finally { await session.close(); }
});

test('기존 저장 키와 데이터 형식이 유지된다', 'functional', async ({ browser, server }) => {
    const seeded = {
        ...noStatsStorage,
        [storageKeys.masterDisabled]: false,
        [storageKeys.personalList]: { uids: [{ id: 'seed-user', name: 'Seed' }], nicknames: ['seed-nick'], ips: ['1.2.3.4'] },
        [storageKeys.blockedUids]: JSON.stringify({ seed: { ts: Date.now(), sum: 2, post: 1, comment: 1, ratioBlocked: false } }),
        [storageKeys.blockedGuests]: JSON.stringify(['5.6.7.8']),
        [storageKeys.shortcut]: 'Shift+S'
    };
    const session = await createTestPage(browser, server.baseUrl, { storage: seeded });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const values = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values);
        assert.equal(typeof values.dcinside_master_disabled, 'boolean');
        assert.equal(typeof values.dcinside_threshold, 'number');
        assert.equal(typeof values.dcinside_blocked_uids, 'string');
        assert.equal(typeof values.dcinside_blocked_guests, 'string');
        assert.equal(Array.isArray(values.dcinside_personal_block_list.uids), true);
        assert.equal(Array.isArray(values.dcinside_personal_block_list.nicknames), true);
        assert.equal(Array.isArray(values.dcinside_personal_block_list.ips), true);
        assert.equal(values.dcinside_shortcut_key, 'Shift+S');
    } finally { await session.close(); }
});

test('대량 댓글과 장문 DOM의 비교 가능한 성능 지표를 기록한다', 'performance', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        // Measure the steady-state mutation path, after the bounded boot recovery
        // releases its legitimate polling interval and animation frame.
        await session.page.waitForFunction(() => !window.__dcufRuntimeCoordinator
            ? true
            : !window.__dcufRuntimeCoordinator._mutationSubscribers?.has('ui-post-reveal-recovery'));
        await session.page.evaluate(() => window.__dcufDiagnostics?.reset?.());
        const before = await getMetrics(session.page);
        const commentsBefore = await session.page.locator('#comment_wrap_1 .cmt_list > li').count();
        const startedAt = Date.now();
        const heapSamples = [{
            label: 'baseline',
            elapsedMs: 0,
            domNodes: before.domNodes,
            heapUsed: before.heap?.usedJSHeapSize ?? null,
            pendingQueue: before.memory?.runtime?.taskQueues?.['filter-user-sum']?.pendingCount ?? 0
        }];
        await session.page.evaluate(() => window.__dcufFixture.addLongArticleNodes(1500));
        for (let burst = 1; burst <= 5; burst += 1) {
            await session.page.evaluate(() => window.__dcufFixture.addComments(100));
            await waitForSettled(session.page, 300);
            const sample = await getMetrics(session.page);
            heapSamples.push({
                label: `comments-${burst * 100}`,
                elapsedMs: Date.now() - startedAt,
                domNodes: sample.domNodes,
                heapUsed: sample.heap?.usedJSHeapSize ?? null,
                pendingQueue: sample.memory?.runtime?.taskQueues?.['filter-user-sum']?.pendingCount ?? 0
            });
        }
        await waitForSettled(session.page, 1200);
        const after = await getMetrics(session.page);
        heapSamples.push({
            label: 'settled',
            elapsedMs: Date.now() - startedAt,
            domNodes: after.domNodes,
            heapUsed: after.heap?.usedJSHeapSize ?? null,
            pendingQueue: after.memory?.runtime?.taskQueues?.['filter-user-sum']?.pendingCount ?? 0
        });
        const filterPasses = after.filterPasses.slice(before.filterPasses.length);
        const report = {
            scenario: 'append-500-comments-and-1500-article-nodes',
            wallDurationMs: Date.now() - startedAt,
            domNodesBefore: before.domNodes,
            domNodesAfter: after.domNodes,
            mutationCallbacks: after.mutationCallbacks - before.mutationCallbacks,
            mutationRecords: after.mutationRecords - before.mutationRecords,
            uidRequests: after.xhrRequests.length - before.xhrRequests.length,
            mirrorAdded: after.mirrorAdded - before.mirrorAdded,
            mirrorRemoved: after.mirrorRemoved - before.mirrorRemoved,
            processedDomNodes: after.processedDomNodes - before.processedDomNodes,
            documentSelectorCalls: (after.documentQuerySelectorCalls - before.documentQuerySelectorCalls)
                + (after.documentQuerySelectorAllCalls - before.documentQuerySelectorAllCalls),
            documentSelectorAllCalls: after.documentQuerySelectorAllCalls - before.documentQuerySelectorAllCalls,
            documentSelectorAllResults: after.documentQuerySelectorAllResults - before.documentQuerySelectorAllResults,
            elementSelectorCalls: (after.elementQuerySelectorCalls - before.elementQuerySelectorCalls)
                + (after.elementQuerySelectorAllCalls - before.elementQuerySelectorAllCalls),
            layoutReadCount: (after.computedStyleReads - before.computedStyleReads)
                + (after.boundingClientRectReads - before.boundingClientRectReads)
                + (after.clientRectListReads - before.clientRectListReads)
                + (after.layoutPropertyReads - before.layoutPropertyReads),
            geometryReadCount: (after.boundingClientRectReads - before.boundingClientRectReads)
                + (after.clientRectListReads - before.clientRectListReads)
                + (after.layoutPropertyReads - before.layoutPropertyReads),
            timeoutsScheduled: after.timeoutScheduled - before.timeoutScheduled,
            intervalsScheduled: after.intervalScheduled - before.intervalScheduled,
            animationFramesScheduled: after.animationFrameScheduled - before.animationFrameScheduled,
            activeTimeoutsBefore: before.activeTimeouts,
            activeTimeoutsAfter: after.activeTimeouts,
            activeIntervalsBefore: before.activeIntervals,
            activeIntervalsAfter: after.activeIntervals,
            activeAnimationFramesBefore: before.activeAnimationFrames,
            activeAnimationFramesAfter: after.activeAnimationFrames,
            filterPassSummary: summarizePasses(filterPasses),
            filterPasses,
            pendingQueuePeak: Math.max(...heapSamples.map((item) => item.pendingQueue || 0)),
            heapBefore: before.heap,
            heapAfter: after.heap,
            heapUsedDelta: before.heap && after.heap ? after.heap.usedJSHeapSize - before.heap.usedJSHeapSize : null,
            heapTrend: heapSamples,
            diagnostics: after.dcuf,
            memory: after.memory
        };
        performanceReports.push(report);
        assert.equal(await session.page.locator('#comment_wrap_1 .cmt_list > li').count() >= commentsBefore + 500, true);
        assert.equal(report.uidRequests, 0);
        const addedDomNodes = Math.max(1, report.domNodesAfter - report.domNodesBefore);
        assert.equal(report.mutationCallbacks / addedDomNodes < 0.25, true, `mutation callback/node ratio: ${report.mutationCallbacks}/${addedDomNodes}`);
        assert.equal(report.documentSelectorCalls / addedDomNodes < 0.15, true, `document selector/node ratio: ${report.documentSelectorCalls}/${addedDomNodes}`);
        assert.equal(report.documentSelectorAllResults / addedDomNodes < 2.5, true, `document selector result/node ratio: ${report.documentSelectorAllResults}/${addedDomNodes}`);
        assert.equal(report.elementSelectorCalls / addedDomNodes < 25, true, `element selector/node ratio: ${report.elementSelectorCalls}/${addedDomNodes}`);
        assert.equal(report.layoutReadCount / addedDomNodes < 0.5, true, `layout read/node ratio: ${report.layoutReadCount}/${addedDomNodes}`);
        assert.equal(report.geometryReadCount / addedDomNodes < 0.05, true, `geometry read/node ratio: ${report.geometryReadCount}/${addedDomNodes}`);
        assert.equal(report.activeTimeoutsAfter <= report.activeTimeoutsBefore, true, JSON.stringify({ before: report.activeTimeoutsBefore, after: report.activeTimeoutsAfter }));
        assert.equal(report.activeIntervalsAfter <= report.activeIntervalsBefore, true, JSON.stringify({ before: report.activeIntervalsBefore, after: report.activeIntervalsAfter }));
        assert.equal(report.activeAnimationFramesAfter, 0);
        if (after.dcuf) {
            assert.equal((after.dcuf.counters['filter.fullRefilter.runs'] || 0), 0);
            assert.equal((after.dcuf.counters['filter.syncPass.comments.runs'] || 0) <= 10, true, JSON.stringify(report.filterPassSummary));
        }
        assert.equal(report.filterPassSummary.processedTargets <= 3500, true, JSON.stringify(report.filterPassSummary));
    } finally { await session.close(); }
});

mobileTest('UID API 지연과 실패를 큐·캐시 상태와 함께 재현한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        server.state.apiMode = 'delay';
        server.state.apiDelayMs = 350;
        const delayedSelector = await session.page.evaluate(async () => {
            await window.__dcufTestbedGM.set('dcinside_threshold', 10);
            window.__dcufFixture.addComments(1, { uid: 'blocked-delay-user' });
            await window.__dcufFilterModule.refilterAllContent('testbed uid delay', { scheduleFollowups: false });
            const item = document.querySelector('#comment_wrap_1 [data-uid="blocked-delay-user"]')?.closest('li');
            return item?.id ? `#${item.id}` : '#missing-delayed-comment';
        });
        await waitForSettled(session.page, 100);
        const delaySample = await getMetrics(session.page);
        const delayedQueue = delaySample.memory?.runtime?.taskQueues?.['filter-user-sum'];
        assert.equal(server.state.uidRequests.length > 0, true);
        assert.equal((delayedQueue?.activeCount || 0) <= (delayedQueue?.concurrency || 4), true);
        assert.equal((delayedQueue?.pendingCount || 0) > 0, true, JSON.stringify(delayedQueue));
        await waitForHidden(session.page, delayedSelector, 15000);
        await session.page.waitForFunction(() => {
            const queue = window.__dcufMemoryDebug?.sample?.('queue-drain')?.runtime?.taskQueues?.['filter-user-sum'];
            return !queue || (queue.activeCount === 0 && queue.pendingCount === 0);
        }, null, { timeout: 20000 });

        server.state.apiMode = 'fail';
        server.state.apiDelayMs = 0;
        const requestsBeforeFailure = server.state.uidRequests.length;
        await session.page.evaluate(async () => {
            window.__dcufFixture.addComments(1, { uid: 'fail-testbed-user' });
            await window.__dcufFilterModule.refilterAllContent('testbed uid failure', { scheduleFollowups: false });
        });
        await session.page.waitForFunction(() => window.__dcufMemoryDebug?.sample?.('failure')?.filter?.negativeUserSumCache > 0, null, { timeout: 7000 });
        const failureSample = await getMetrics(session.page);
        assert.equal(server.state.uidRequests.slice(requestsBeforeFailure).some((item) => item.uid === 'fail-testbed-user'), true);
        assert.equal(failureSample.memory.filter.negativeUserSumCache > 0, true);
        assert.deepEqual(failureSample.errors, []);
        performanceReports.push({
            scenario: 'uid-api-delay-and-failure',
            delayedQueuePeakSample: delayedQueue,
            uidRequests: server.state.uidRequests.length,
            negativeCacheAfterFailure: failureSample.memory.filter.negativeUserSumCache
        });
    } finally { await session.close(); }
});

mobileTest('UID API 비차단 응답이 개인차단 댓글 셸을 다시 노출하지 않는다', 'functional', async ({ browser, server }) => {
    server.state.apiMode = 'delay';
    server.state.apiDelayMs = 1800;
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const result = await session.page.evaluate(async ({ personalListKey, thresholdKey }) => {
            const targetUid = 'safe-comment-1';
            const item = document.querySelector(`[data-uid="${targetUid}"]`)?.closest('li');
            if (!(item instanceof HTMLElement)) return { missing: true };
            item.insertAdjacentHTML('beforeend', `
                <div class="reply show"><div class="reply_box"><ul class="reply_list" p-no="1">
                    <li id="reply_li_async_race" class="ub-content"><div class="reply_info"><div class="cmt_nickbox">
                        <span class="ub-writer" data-uid="safe-async-race-reply" data-nick="안전 답글"></span>
                    </div></div><div class="cmt_txtbox">안전 답글</div></li>
                </ul></div></div>
            `);
            await window.__dcufTestbedGM.set(thresholdKey, 10);
            await window.__dcufFilterModule.reloadSettings();
            const descriptor = window.__dcufFilterModule.describeFilterTarget(item);
            const pendingAsyncDecision = window.__dcufFilterModule.applyAsyncBlock(descriptor);
            await new Promise((resolve) => setTimeout(resolve, 50));
            await window.__dcufTestbedGM.set(personalListKey, {
                uids: [{ id: targetUid, name: 'async race target' }],
                nicknames: [],
                ips: []
            });
            await window.__dcufFilterModule.refilterAllContent('testbed personal block during uid request', { scheduleFollowups: false });

            const writer = item.querySelector(':scope > .cmt_info .ub-writer');
            const frames = [];
            const attributeRemovals = [];
            const observer = new MutationObserver((records) => {
                records.forEach((record) => {
                    const newValue = item.getAttribute(record.attributeName) || '';
                    if ((record.attributeName === 'data-dcuf-comment-blocked'
                            || record.attributeName === 'data-dcuf-comment-shell-blocked')
                        && record.oldValue === '1' && newValue !== '1') {
                        attributeRemovals.push({ attribute: record.attributeName, oldValue: record.oldValue, newValue });
                    }
                    if (record.attributeName === 'class'
                        && String(record.oldValue || '').includes('dcuf-comment-shell-blocked')
                        && !item.classList.contains('dcuf-comment-shell-blocked')) {
                        attributeRemovals.push({ attribute: 'class', oldValue: record.oldValue, newValue: item.className });
                    }
                });
            });
            observer.observe(item, {
                attributes: true,
                attributeOldValue: true,
                attributeFilter: ['class', 'data-dcuf-comment-blocked', 'data-dcuf-comment-shell-blocked']
            });

            const isPaintVisible = (element) => {
                if (!(element instanceof HTMLElement)) return false;
                const style = getComputedStyle(element);
                const rect = element.getBoundingClientRect();
                return style.display !== 'none'
                    && style.visibility !== 'hidden'
                    && Number(style.opacity) > 0
                    && rect.width > 0
                    && rect.height > 0;
            };
            const deadline = performance.now() + 2300;
            while (performance.now() < deadline) {
                await new Promise((resolve) => requestAnimationFrame(resolve));
                frames.push({
                    visible: isPaintVisible(writer),
                    personal: item.getAttribute('data-dcuf-personal-blocked') || '',
                    blocked: item.getAttribute('data-dcuf-comment-blocked') || '',
                    shell: item.getAttribute('data-dcuf-comment-shell-blocked') || ''
                });
            }
            await pendingAsyncDecision;
            observer.disconnect();
            return {
                missing: false,
                frames,
                attributeRemovals,
                final: frames.at(-1),
                suppressedAllows: window.__dcufDiagnostics?.snapshot?.().counters?.['filter.asyncAllow.suppressedPersonalBlock'] || 0
            };
        }, { personalListKey: storageKeys.personalList, thresholdKey: storageKeys.threshold });

        assert.equal(result.missing, false);
        assert.equal(server.state.uidRequests.some((entry) => entry.uid === 'safe-comment-1'), true);
        assert.equal(result.frames.length > 0, true);
        assert.equal(result.frames.every((frame) => frame.visible === false), true, JSON.stringify(result.frames.filter((frame) => frame.visible)));
        assert.deepEqual(result.attributeRemovals, []);
        assert.deepEqual(result.final, { visible: false, personal: '1', blocked: '1', shell: '1' });
        assert.equal(result.suppressedAllows > 0, true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('댓글 새 DOM 추가와 전체 교체는 로컬 차단 사용자를 페인트하지 않는다', 'functional', async ({ browser, server }) => {
    const cachedUids = ['safe-comment-2', 'cached-late-user'];
    const personalUids = ['safe-comment-3', 'personal-late-user'];
    const storage = {
        ...statsStorage,
        [storageKeys.personalList]: {
            uids: personalUids.map((id) => ({ id, name: id })),
            nicknames: [],
            ips: []
        },
        [storageKeys.blockedUids]: JSON.stringify(Object.fromEntries(cachedUids.map((uid) => [
            uid,
            { ts: Date.now(), sum: 2, post: 1, comment: 1, ratioBlocked: false }
        ])))
    };
    const session = await createTestPage(browser, server.baseUrl, { storage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await waitForFiltered(session.page, '#comment_li_2');
        await waitForFiltered(session.page, '#comment_li_3');

        const sampleMutationFrames = (uids, action) => session.page.evaluate(async ({ protectedUids, mutationAction }) => {
            const frames = [];
            const isPaintVisible = (element) => {
                if (!(element instanceof HTMLElement)) return false;
                const style = getComputedStyle(element);
                const rect = element.getBoundingClientRect();
                return style.display !== 'none'
                    && style.visibility !== 'hidden'
                    && Number(style.opacity) > 0
                    && rect.width > 0
                    && rect.height > 0;
            };
            const framePromise = new Promise((resolve) => {
                let frame = 0;
                const sample = () => {
                    frame += 1;
                    const visibleUids = protectedUids.filter((uid) => {
                        const writer = document.querySelector(`[data-uid="${CSS.escape(uid)}"]`);
                        return isPaintVisible(writer);
                    });
                    frames.push({ frame, visibleUids });
                    if (frame >= 6) resolve(frames);
                    else requestAnimationFrame(sample);
                };
                requestAnimationFrame(sample);
            });

            if (mutationAction === 'rerender') {
                window.__dcufFixture.rerenderComments({ fresh: true });
            } else {
                window.__dcufFixture.addComments(1, { uid: 'cached-late-user', nick: 'cached late' });
                window.__dcufFixture.addComments(1, { uid: 'personal-late-user', nick: 'personal late' });
            }
            return framePromise;
        }, { protectedUids: uids, mutationAction: action });

        const rerenderFrames = await sampleMutationFrames(['safe-comment-2', 'safe-comment-3'], 'rerender');
        const appendFrames = await sampleMutationFrames(['cached-late-user', 'personal-late-user'], 'append');
        assert.equal(rerenderFrames.every((frame) => frame.visibleUids.length === 0), true, JSON.stringify(rerenderFrames));
        assert.equal(appendFrames.every((frame) => frame.visibleUids.length === 0), true, JSON.stringify(appendFrames));
        assert.equal(server.state.uidRequests.some((entry) => [...cachedUids, ...personalUids].includes(entry.uid)), false);
        const metrics = await getMetrics(session.page);
        assert.equal((metrics.dcuf.counters['filter.immediateComment.runs'] || 0) > 0, true);
        assertNoRuntimeErrors(metrics, session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('댓글 전체 재렌더 후 차단 상태와 단일 댓글 목록이 유지된다', 'functional', async ({ browser, server }) => {
    const storage = {
        ...noStatsStorage,
        [storageKeys.personalList]: { uids: [{ id: 'safe-comment-2', name: 'rerender target' }], nicknames: [], ips: [] }
    };
    const session = await createTestPage(browser, server.baseUrl, { storage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await waitForFiltered(session.page, '#comment_li_2');
        const before = await getMetrics(session.page);
        const countBefore = await session.page.locator('#comment_wrap_1 .cmt_list > li').count();
        await session.page.evaluate(() => window.__dcufFixture.rerenderComments());
        await waitForSettled(session.page, 1400);
        await waitForFiltered(session.page, '#comment_li_2');
        const after = await getMetrics(session.page);
        assert.equal(await session.page.locator('#comment_wrap_1 .comment_box > .cmt_list').count(), 1);
        assert.equal(await session.page.locator('#comment_wrap_1 .cmt_list > li').count(), countBefore);
        assert.equal((after.dcuf.counters['filter.fullRefilter.runs'] || 0) - (before.dcuf.counters['filter.fullRefilter.runs'] || 0), 0);
    } finally { await session.close(); }
});

mobileTest('목록 전체 교체는 정확히 한 목록 상태로 재구축된다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        const before = await getMetrics(session.page);
        await session.page.evaluate(() => window.__dcufFixture.replaceList(53));
        await session.page.waitForFunction(() => document.querySelectorAll('.custom-post-item').length === 53, null, { timeout: 7000 });
        await waitForSettled(session.page, 500);
        const after = await getMetrics(session.page);
        assert.equal(await session.page.locator('table.gall_list tbody').count(), 1);
        assert.equal(await session.page.locator('table.gall_list tbody tr.ub-content').count(), 53);
        assert.equal(await session.page.locator('.custom-mobile-list').count(), 1);
        assert.equal(await session.page.locator('.custom-post-item').count(), 53);
        const activeObserverDelta = (after.mutationObserversCreated - after.mutationDisconnectCalls)
            - (before.mutationObserversCreated - before.mutationDisconnectCalls);
        assert.equal(activeObserverDelta <= 0, true, `active observer delta: ${activeObserverDelta}`);
        const subscriberKeys = await session.page.evaluate(() => (
            Array.from(window.__dcufRuntimeCoordinator?._mutationSubscribers?.keys?.() || [])
        ));
        assert.equal(after.dcuf.gauges['mutation.subscribers'] <= before.dcuf.gauges['mutation.subscribers'], true);
        assert.equal(subscriberKeys.includes('ui-list-runtime'), true, JSON.stringify(subscriberKeys));
    } finally { await session.close(); }
});

mobileTest('search drawer replacement keeps one global listener set and prunes detached forms', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        const before = await getMetrics(session.page);
        const result = await session.page.evaluate(async () => {
            const adapter = window.__dcufListHostAdapter;
            const listWrap = document.querySelector('[data-dcuf-surface="list-host"]');
            let searchForm = document.querySelector('[data-dcuf-surface="list-search"]');
            if (!adapter || !(listWrap instanceof HTMLElement) || !(searchForm instanceof HTMLElement)) return { missing: true };
            for (let index = 0; index < 20; index += 1) {
                const replacement = searchForm.cloneNode(true);
                replacement.removeAttribute(adapter.SEARCH_BOUND_ATTR);
                searchForm.replaceWith(replacement);
                adapter.connectSearchDrawer(listWrap, replacement);
                replacement.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
                searchForm = replacement;
            }
            await new Promise((resolve) => setTimeout(resolve, 100));
            return window.__dcufMemoryDebug.sample('search-replacement').ui;
        });
        const after = await getMetrics(session.page);
        assert.equal(result.missing, undefined);
        assert.equal(after.listenerUnique, before.listenerUnique);
        assert.equal(result.searchDrawerRoots, 1);
        assert.equal(result.searchDrawerGlobalHandlersBound, true);
        assert.equal(after.dcuf.gauges['ui.searchDrawer.globalListeners'], 4);
        assert.equal(after.dcuf.gauges['ui.searchDrawer.activeRoots'], 1);
        assertNoRuntimeErrors(after, session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('fixed-size list replacement loops settle without runtime lifecycle growth', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        const cdp = await session.context.newCDPSession(session.page);
        await cdp.send('HeapProfiler.enable');
        await cdp.send('HeapProfiler.collectGarbage');
        const before = await getMetrics(session.page);
        const samples = [];

        for (let index = 0; index < 12; index += 1) {
            await session.page.evaluate(() => window.__dcufFixture.replaceList(53));
            await waitForSettled(session.page, 240);
            if ((index + 1) % 4 !== 0) continue;
            await cdp.send('HeapProfiler.collectGarbage');
            await session.page.waitForTimeout(50);
            const metrics = await getMetrics(session.page);
            samples.push({
                loop: index + 1,
                heapUsed: metrics.heap?.usedJSHeapSize ?? null,
                domNodes: metrics.domNodes,
                originalRows: metrics.memory.dom.originalRows,
                customLists: metrics.memory.dom.customLists,
                customPosts: metrics.memory.dom.customPosts,
                customBottomControls: metrics.memory.dom.customBottomControls,
                subscribers: metrics.memory.runtime.subscriberCount,
                activeObservers: metrics.mutationObserversCreated - metrics.mutationDisconnectCalls,
                pendingMutations: metrics.memory.runtime.pendingMutationRecords,
                pendingMutationRaf: metrics.memory.runtime.pendingMutationRafActive,
                pendingMutationTimer: metrics.memory.runtime.pendingMutationTimerActive,
                taskQueues: metrics.memory.runtime.taskQueueCount,
                searchRoots: metrics.memory.ui.searchDrawerRoots,
                searchRaf: metrics.memory.ui.searchDrawerRafActive,
                searchTimer: metrics.memory.ui.searchDrawerTimerActive,
                uidPending: Number(metrics.dcuf.gauges['filter.blockedUidPersist.pendingEntries']) || 0,
                uidWriteActive: Number(metrics.dcuf.gauges['filter.blockedUidPersist.writeActive']) || 0,
                activeTimeouts: metrics.activeTimeouts,
                activeIntervals: metrics.activeIntervals,
                activeAnimationFrames: metrics.activeAnimationFrames
            });
        }

        const settledSubscribers = samples[0]?.subscribers;
        const settledActiveObservers = samples[0]?.activeObservers;
        samples.forEach((sample) => {
            assert.equal(sample.originalRows, 53, JSON.stringify(samples));
            assert.equal(sample.customLists, 1, JSON.stringify(samples));
            assert.equal(sample.customPosts, 53, JSON.stringify(samples));
            assert.equal(sample.customBottomControls, 0, JSON.stringify(samples));
            assert.equal(sample.subscribers, settledSubscribers, JSON.stringify(samples));
            assert.equal(sample.subscribers <= before.memory.runtime.subscriberCount, true, JSON.stringify(samples));
            assert.equal(sample.activeObservers, settledActiveObservers, JSON.stringify(samples));
            assert.equal(sample.activeObservers <= before.mutationObserversCreated - before.mutationDisconnectCalls, true, JSON.stringify(samples));
            assert.equal(sample.pendingMutations, 0, JSON.stringify(samples));
            assert.equal(sample.pendingMutationRaf, false, JSON.stringify(samples));
            assert.equal(sample.pendingMutationTimer, false, JSON.stringify(samples));
            assert.equal(sample.taskQueues, 0, JSON.stringify(samples));
            assert.equal(sample.searchRoots, 1, JSON.stringify(samples));
            assert.equal(sample.searchRaf, false, JSON.stringify(samples));
            assert.equal(sample.searchTimer, false, JSON.stringify(samples));
            assert.equal(sample.uidPending, 0, JSON.stringify(samples));
            assert.equal(sample.uidWriteActive, 0, JSON.stringify(samples));
            assert.equal(sample.activeTimeouts, samples[0].activeTimeouts, JSON.stringify(samples));
            assert.equal(sample.activeIntervals, samples[0].activeIntervals, JSON.stringify(samples));
            assert.equal(sample.activeAnimationFrames, 0, JSON.stringify(samples));
        });
        assert.equal(samples[0].activeTimeouts <= before.activeTimeouts, true, JSON.stringify(samples));
        assert.equal(samples[0].activeIntervals <= before.activeIntervals, true, JSON.stringify(samples));
        assert.equal(new Set(samples.map((sample) => sample.domNodes)).size, 1, JSON.stringify(samples));
        const heapSamples = samples.map((sample) => sample.heapUsed).filter(Number.isFinite);
        if (heapSamples.length >= 2) {
            assert.equal(heapSamples.at(-1) - heapSamples[0] <= 6 * 1024 * 1024, true, JSON.stringify(samples));
        }
        console.log(`Lifecycle fixed-DOM report: ${JSON.stringify(samples)}`);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('visibility recovery preserves blocked comments and settled runtime state', 'functional', async ({ browser, server }) => {
    const blockedUid = 'visibility-recovery-blocked';
    const storage = {
        ...noStatsStorage,
        [storageKeys.personalList]: { uids: [{ id: blockedUid, name: blockedUid }], nicknames: [], ips: [] }
    };
    const session = await createTestPage(browser, server.baseUrl, { storage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.waitForFunction(() => !window.__dcufRuntimeCoordinator?._mutationSubscribers?.has('ui-post-reveal-recovery'));
        const before = await getMetrics(session.page);
        const frames = await session.page.evaluate(async (uid) => {
            let visibilityState = 'visible';
            Object.defineProperty(document, 'visibilityState', {
                configurable: true,
                get: () => visibilityState
            });
            window.__dcufDiagnostics.reset();
            visibilityState = 'hidden';
            document.dispatchEvent(new Event('visibilitychange'));
            window.__dcufFixture.addComments(1, { uid, nick: uid });
            const item = document.querySelector(`[data-uid="${CSS.escape(uid)}"]`)?.closest('li');
            const sampled = [];
            for (let index = 0; index < 6; index += 1) {
                await new Promise((resolve) => requestAnimationFrame(resolve));
                sampled.push(item?.style.display || 'missing');
            }
            visibilityState = 'visible';
            document.dispatchEvent(new Event('visibilitychange'));
            return sampled;
        }, blockedUid);
        await session.page.waitForFunction(() => (
            (window.__dcufDiagnostics.snapshot().counters['filter.fullRefilter.runs'] || 0) === 1
        ));
        await waitForSettled(session.page, 250);
        const after = await getMetrics(session.page);
        const itemDisplay = await session.page.locator(`[data-uid="${blockedUid}"]`).evaluate((writer) => writer.closest('li')?.style.display || 'missing');

        assert.equal(frames.every((display) => display === 'none'), true, JSON.stringify(frames));
        assert.equal(itemDisplay, 'none');
        assert.equal(after.mutationObserversCreated, before.mutationObserversCreated);
        assert.equal(after.listenerUnique, before.listenerUnique);
        assert.equal(after.memory.runtime.subscriberCount, before.memory.runtime.subscriberCount);
        assert.equal(after.memory.runtime.pendingMutationRecords, 0);
        assert.equal(after.memory.runtime.pendingMutationRafActive, false);
        assert.equal(after.memory.runtime.pendingMutationTimerActive, false);
        assert.equal(after.memory.runtime.taskQueueCount, 0);
        assert.equal(Number(after.dcuf.gauges['filter.blockedUidPersist.pendingEntries']) || 0, 0);
        assert.equal(Number(after.dcuf.gauges['filter.blockedUidPersist.writeActive']) || 0, 0);
        assertNoRuntimeErrors(after, session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('visibility recovery skips clean and shortcut-only resumes but refilters dirty state once', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const phases = await session.page.evaluate(async ({ masterDisabledKey, shortcutKey }) => {
            const filterModule = window.__dcufFilterModule;
            let visibilityState = 'visible';
            Object.defineProperty(document, 'visibilityState', {
                configurable: true,
                get: () => visibilityState
            });
            window.__dcufDiagnostics.enable();

            const hide = async () => {
                const previousCycleId = filterModule._visibilityCycleId;
                visibilityState = 'hidden';
                document.dispatchEvent(new Event('visibilitychange'));
                while (filterModule._visibilityCycleId === previousCycleId) await Promise.resolve();
                await Promise.resolve();
            };
            const show = async ({ duplicate = false, label = 'visibility-cycle' } = {}) => {
                visibilityState = 'visible';
                document.dispatchEvent(new Event('visibilitychange'));
                if (duplicate) document.dispatchEvent(new Event('visibilitychange'));
                const recovery = filterModule._visibilityRecoveryPromise;
                if (recovery) {
                    await Promise.race([
                        recovery,
                        new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} recovery timed out`)), 3000))
                    ]);
                }
                await Promise.resolve();
            };
            const snapshot = () => {
                const diagnostics = window.__dcufDiagnostics.snapshot();
                return {
                    fullRefilters: diagnostics.counters['filter.fullRefilter.runs'] || 0,
                    cleanSkips: diagnostics.counters['lifecycle.visibility.restore.skippedClean'] || 0,
                    bfcacheSkips: diagnostics.counters['lifecycle.visibility.restore.skippedBfcache'] || 0,
                    restoreRuns: diagnostics.counters['lifecycle.visibility.restore.runs'] || 0,
                    lastReason: diagnostics.gauges['lifecycle.visibility.restore.lastReason'] || '',
                    shortcutChanged: Boolean(diagnostics.gauges['lifecycle.visibility.restore.shortcutChanged'])
                };
            };
            const runPhase = async (label, mutate, options) => {
                window.__dcufDiagnostics.reset();
                await hide();
                if (mutate) await mutate();
                await show({ ...options, label });
                return snapshot();
            };

            const clean = await runPhase('clean', null, { duplicate: true });
            const shortcutOnly = await runPhase(
                'shortcut-only',
                () => window.__dcufTestbedGM.set(shortcutKey, 'Alt+K'),
                { duplicate: true }
            );
            const settings = await runPhase(
                'settings',
                () => window.__dcufTestbedGM.set(masterDisabledKey, true),
                { duplicate: true }
            );
            const longSuspend = await runPhase('long-suspend', () => {
                filterModule._hiddenAt -= filterModule.VISIBILITY_LONG_RESTORE_MS + 1;
            }, { duplicate: true });
            const surfaceReplacement = await runPhase('surface-replacement', () => {
                const surface = filterModule.getVisibilityRecoverySurface();
                surface.replaceWith(surface.cloneNode(true));
            }, { duplicate: true });

            return { clean, shortcutOnly, settings, longSuspend, surfaceReplacement };
        }, {
            masterDisabledKey: storageKeys.masterDisabled,
            shortcutKey: storageKeys.shortcut
        });

        assert.deepEqual(phases.clean, {
            fullRefilters: 0,
            cleanSkips: 1,
            bfcacheSkips: 0,
            restoreRuns: 0,
            lastReason: 'clean',
            shortcutChanged: false
        });
        assert.deepEqual(phases.shortcutOnly, {
            fullRefilters: 0,
            cleanSkips: 1,
            bfcacheSkips: 0,
            restoreRuns: 0,
            lastReason: 'clean',
            shortcutChanged: true
        });
        assert.equal(phases.settings.fullRefilters, 1, JSON.stringify(phases.settings));
        assert.equal(phases.settings.restoreRuns, 1, JSON.stringify(phases.settings));
        assert.equal(phases.settings.lastReason.includes('settings'), true, JSON.stringify(phases.settings));
        assert.equal(phases.longSuspend.fullRefilters, 1, JSON.stringify(phases.longSuspend));
        assert.equal(phases.longSuspend.restoreRuns, 1, JSON.stringify(phases.longSuspend));
        assert.equal(phases.longSuspend.lastReason.includes('long-suspend'), true, JSON.stringify(phases.longSuspend));
        assert.equal(phases.surfaceReplacement.fullRefilters, 1, JSON.stringify(phases.surfaceReplacement));
        assert.equal(phases.surfaceReplacement.restoreRuns, 1, JSON.stringify(phases.surfaceReplacement));
        assert.equal(phases.surfaceReplacement.lastReason.includes('surface'), true, JSON.stringify(phases.surfaceReplacement));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('IP datasets stay unallocated at boot and each lazy cache decodes once with stable content', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        const contract = await session.page.evaluate(() => {
            const filterModule = window.__dcufFilterModule;
            const checksum = (values) => {
                let hash = 2166136261;
                for (const character of values.join(' ')) {
                    hash ^= character.charCodeAt(0);
                    hash = Math.imul(hash, 16777619) >>> 0;
                }
                return hash.toString(16).padStart(8, '0');
            };
            const before = {
                telecomCache: filterModule._telecomPrefixSet,
                strictCache: filterModule._proxyStrictPrefixSet,
                aggressiveExtraCache: filterModule._proxyAggressiveExtraPrefixSet,
                aggressiveCache: filterModule._proxyAggressivePrefixSet,
                krCache: filterModule._krPrefixSet,
                telecomSourceType: typeof filterModule.TELECOM,
                strictSourceType: typeof filterModule.PROXY_STRICT_PREFIXES,
                aggressiveSourceType: typeof filterModule.PROXY_AGGRESSIVE_EXTRA_PREFIXES,
                krSourceType: typeof filterModule.KR_IP_RANGES
            };

            window.__dcufDiagnostics?.enable?.();
            window.__dcufDiagnostics?.reset?.();
            const strict = filterModule.getProxyStrictPrefixSet();
            const strictAgain = filterModule.getProxyStrictPrefixSet();
            const aggressive = filterModule.getProxyPrefixSet(filterModule.PROXY_MODE.AGGRESSIVE);
            const aggressiveAgain = filterModule.getProxyPrefixSet(filterModule.PROXY_MODE.AGGRESSIVE);
            const aggressiveExtra = filterModule.getProxyAggressiveExtraPrefixSet();
            const telecom = filterModule.getTelecomPrefixSet();
            const telecomAgain = filterModule.getTelecomPrefixSet();
            const kr = filterModule.getKrPrefixSet();
            const krAgain = filterModule.getKrPrefixSet();
            const diagnostics = window.__dcufDiagnostics?.snapshot?.() || null;

            return {
                before,
                identity: {
                    strict: strict === strictAgain,
                    aggressive: aggressive === aggressiveAgain,
                    telecom: telecom === telecomAgain,
                    kr: kr === krAgain
                },
                sizes: {
                    telecom: telecom.size,
                    strict: strict.size,
                    aggressiveExtra: aggressiveExtra.size,
                    aggressive: aggressive.size,
                    kr: kr.size
                },
                checksums: {
                    telecom: checksum(Array.from(telecom)),
                    strict: checksum(Array.from(strict)),
                    aggressiveExtra: checksum(Array.from(aggressiveExtra)),
                    kr: checksum(Array.from(kr))
                },
                representative: {
                    telecomHit: telecom.has('1.96'),
                    strictHit: strict.has('1.176'),
                    aggressiveOnlyHit: !strict.has('1.209') && aggressive.has('1.209'),
                    domesticHit: kr.has('1.11'),
                    foreignMiss: !kr.has('8.8'),
                    foreignDecision: filterModule.isForeignIpPrefix('8.8')
                },
                decodes: {
                    telecom: diagnostics ? diagnostics.counters['filter.ipData.telecom.decodes'] || 0 : null,
                    strict: diagnostics ? diagnostics.counters['filter.ipData.proxyStrict.decodes'] || 0 : null,
                    aggressive: diagnostics ? diagnostics.counters['filter.ipData.proxyAggressive.decodes'] || 0 : null,
                    kr: diagnostics ? diagnostics.counters['filter.ipData.kr.decodes'] || 0 : null
                }
            };
        });

        assert.deepEqual(contract.before, {
            telecomCache: null,
            strictCache: null,
            aggressiveExtraCache: null,
            aggressiveCache: null,
            krCache: null,
            telecomSourceType: 'function',
            strictSourceType: 'string',
            aggressiveSourceType: 'string',
            krSourceType: 'function'
        });
        assert.deepEqual(contract.identity, { strict: true, aggressive: true, telecom: true, kr: true });
        assert.deepEqual(contract.sizes, { telecom: 204, strict: 1163, aggressiveExtra: 202, aggressive: 1365, kr: 2084 });
        assert.deepEqual(contract.checksums, {
            telecom: 'ff610dad',
            strict: '9fdb204e',
            aggressiveExtra: 'ec798217',
            kr: '3a253dfb'
        });
        assert.deepEqual(contract.representative, {
            telecomHit: true,
            strictHit: true,
            aggressiveOnlyHit: true,
            domesticHit: true,
            foreignMiss: true,
            foreignDecision: true
        });
        assert.deepEqual(contract.decodes, isPcUserscript
            ? { telecom: null, strict: null, aggressive: null, kr: null }
            : { telecom: 1, strict: 1, aggressive: 1, kr: 1 });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('unchanged dark-mode head mutations skip expensive theme normalization', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.evaluate(async () => {
            window.__dcufDiagnostics.reset();
            for (let index = 0; index < 5; index += 1) {
                const marker = document.createElement('meta');
                marker.dataset.dcufUnrelatedHeadMutation = String(index);
                document.head.appendChild(marker);
                await new Promise((resolve) => requestAnimationFrame(resolve));
            }
        });
        await waitForSettled(session.page, 120);
        const unchanged = await getDiagnostics(session.page);
        assert.equal(unchanged.counters['ui.darkMode.synced'] || 0, 0);
        assert.equal((unchanged.counters['ui.darkMode.skippedUnchanged'] || 0) >= 1, true);

        await session.page.evaluate(() => {
            const style = document.createElement('style');
            style.id = 'css-darkmode';
            document.head.appendChild(style);
        });
        await session.page.waitForFunction(() => document.body.classList.contains('dc-filter-dark-mode'));
        await session.page.evaluate(() => document.getElementById('css-darkmode')?.remove());
        await session.page.waitForFunction(() => !document.body.classList.contains('dc-filter-dark-mode'));
        const changed = await getMetrics(session.page);
        assert.equal((changed.dcuf.counters['ui.darkMode.synced'] || 0), 2);
        assertNoRuntimeErrors(changed, session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('negative UID failure cache stays bounded and prunes expired entries', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/view?id=test&no=1001');
        const result = await session.page.evaluate(() => {
            const filter = window.__dcufFilterModule;
            filter.USER_SUM_NEGATIVE_CACHE.clear();
            filter._negativeUserSumCacheWrites = 0;
            for (let index = 0; index < 320; index += 1) {
                filter.setNegativeUserSumCache(`bounded-cache-${index}`, 'test');
            }
            filter.USER_SUM_NEGATIVE_CACHE.set('expired-cache-entry', {
                ts: Date.now() - filter.USER_SUM_NEGATIVE_TTL - 1,
                reason: 'expired-test'
            });
            filter.pruneNegativeUserSumCache();
            return {
                size: filter.USER_SUM_NEGATIVE_CACHE.size,
                limit: filter.USER_SUM_NEGATIVE_MAX_ENTRIES,
                oldestPresent: filter.USER_SUM_NEGATIVE_CACHE.has('bounded-cache-0'),
                newestPresent: filter.USER_SUM_NEGATIVE_CACHE.has('bounded-cache-319'),
                expiredPresent: filter.USER_SUM_NEGATIVE_CACHE.has('expired-cache-entry'),
                memory: window.__dcufMemoryDebug.sample('bounded-negative-cache').filter
            };
        });
        assert.equal(result.size, 256);
        assert.equal(result.limit, 256);
        assert.equal(result.oldestPresent, false);
        assert.equal(result.newestPresent, true);
        assert.equal(result.expiredPresent, false);
        assert.equal(result.memory.negativeUserSumCache, 256);
        assert.equal(result.memory.negativeUserSumCacheLimit, 256);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('펌 게시물 차단은 기본 off이며 설정·동적 목록·모바일 미러·PC에서 동일 적용된다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true
    });
    try {
        await session.goto('/board/lists?id=test');
        const defaultState = await session.page.evaluate(() => {
            const marker = Array.from(document.querySelectorAll('.gall_tit > b.font_blue009'))
                .find((node) => node.textContent.trim() === '(펌)');
            const row = marker?.closest('tr.ub-content');
            return {
                rowDisplay: row?.style.display || '',
                isPumPost: window.__dcufFilterModule.describeFilterTarget(row)?.isPumPost,
                stored: window.__dcufTestbedGM.snapshot().values.dcinside_block_pum_posts
            };
        });
        assert.notEqual(defaultState.rowDisplay, 'none');
        assert.equal(defaultState.isPumPost, true);
        assert.equal(defaultState.stored, undefined);

        await session.page.evaluate(() => window.__dcufFilterModule.showSettings());
        const pumToggle = session.page.locator('#dcinside-block-pum-posts-checkbox');
        assert.equal(await pumToggle.count(), 1);
        assert.equal(await pumToggle.isChecked(), false);
        const mobileLayout = await session.page.locator('label[for="dcinside-block-pum-posts-checkbox"]').evaluate((label) => {
            const rect = label.getBoundingClientRect();
            const panel = label.closest('#dcinside-filter-setting')?.getBoundingClientRect();
            return {
                labelVisible: rect.width > 0 && rect.height > 0,
                panelInsideViewport: Boolean(panel)
                    && panel.left >= -1 && panel.right <= innerWidth + 1
                    && panel.top >= -1 && panel.bottom <= innerHeight + 1
            };
        });
        assert.deepEqual(mobileLayout, { labelVisible: true, panelInsideViewport: true });
        await session.page.locator('label[for="dcinside-block-pum-posts-checkbox"]').click();
        await session.page.waitForFunction(() => {
            const marker = Array.from(document.querySelectorAll('.gall_tit > b.font_blue009'))
                .find((node) => node.textContent.trim() === '(펌)');
            const row = marker?.closest('tr.ub-content');
            const mirrorId = row?.getAttribute('data-custom-row-id');
            const mirror = mirrorId ? document.querySelector(`.custom-post-item[data-custom-row-id="${mirrorId}"]`) : null;
            return row?.style.display === 'none'
                && (!window.__dcufUIModule || (mirror instanceof HTMLElement && getComputedStyle(mirror).display === 'none'));
        });
        assert.equal(await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcinside_block_pum_posts), true);

        const edgeCases = await session.page.evaluate(async () => {
            const tbody = document.querySelector('table.gall_list tbody');
            const source = Array.from(tbody.querySelectorAll('tr.ub-content'))
                .find((row) => row.querySelector('.gall_tit > b.font_blue009')?.textContent.trim() === '(펌)');
            const dynamic = source.cloneNode(true);
            dynamic.style.display = '';
            dynamic.removeAttribute('data-custom-row-id');
            dynamic.dataset.no = 'dynamic-pum';
            dynamic.querySelector('.ub-writer')?.setAttribute('data-uid', 'dynamic-pum-user');
            tbody.appendChild(dynamic);

            const notice = tbody.querySelector('tr.us-post--notice');
            notice.querySelector('.gall_tit')?.insertAdjacentHTML('beforeend', '<b class="font_blue009">(펌)</b>');

            const fake = source.cloneNode(true);
            fake.style.display = '';
            fake.removeAttribute('data-custom-row-id');
            fake.dataset.no = 'fake-pum';
            fake.querySelector('.ub-writer')?.setAttribute('data-uid', 'fake-pum-user');
            fake.querySelector('.gall_tit > b.font_blue009').textContent = '(기타)';
            tbody.appendChild(fake);

            await new Promise((resolve) => setTimeout(resolve, 450));
            await window.__dcufFilterModule.refilterAllContent('pum edge cases', { scheduleFollowups: false });
            return {
                dynamicDisplay: dynamic.style.display,
                noticeDisplay: notice.style.display,
                fakeDisplay: fake.style.display,
                fakeDetected: window.__dcufFilterModule.describeFilterTarget(fake)?.isPumPost
            };
        });
        assert.equal(edgeCases.dynamicDisplay, 'none');
        assert.notEqual(edgeCases.noticeDisplay, 'none');
        assert.notEqual(edgeCases.fakeDisplay, 'none');
        assert.equal(edgeCases.fakeDetected, false);

        await session.goto('/board/lists?id=test');
        await session.page.waitForFunction(() => {
            const marker = Array.from(document.querySelectorAll('.gall_tit > b.font_blue009'))
                .find((node) => node.textContent.trim() === '(펌)');
            return marker?.closest('tr.ub-content')?.style.display === 'none';
        });
        const masterContract = await session.page.evaluate(async () => {
            const marker = Array.from(document.querySelectorAll('.gall_tit > b.font_blue009'))
                .find((node) => node.textContent.trim() === '(펌)');
            const row = marker?.closest('tr.ub-content');
            await GM_setValue('dcinside_master_disabled', true);
            await window.__dcufFilterModule.refilterAllContent('pum master disabled', { scheduleFollowups: false });
            const visibleWhileDisabled = row?.style.display !== 'none';
            await GM_setValue('dcinside_master_disabled', false);
            await window.__dcufFilterModule.refilterAllContent('pum master restored', { scheduleFollowups: false });
            return { visibleWhileDisabled, hiddenAfterRestore: row?.style.display === 'none' };
        });
        assert.deepEqual(masterContract, { visibleWhileDisabled: true, hiddenAfterRestore: true });
        await session.page.evaluate(() => window.__dcufFilterModule.showSettings());
        const persistedToggle = session.page.locator('#dcinside-block-pum-posts-checkbox');
        assert.equal(await persistedToggle.isChecked(), true);
        await session.page.locator('label[for="dcinside-block-pum-posts-checkbox"]').click();
        await session.page.waitForFunction(() => {
            const marker = Array.from(document.querySelectorAll('.gall_tit > b.font_blue009'))
                .find((node) => node.textContent.trim() === '(펌)');
            const row = marker?.closest('tr.ub-content');
            const mirrorId = row?.getAttribute('data-custom-row-id');
            const mirror = mirrorId ? document.querySelector(`.custom-post-item[data-custom-row-id="${mirrorId}"]`) : null;
            return row?.style.display !== 'none'
                && (!window.__dcufUIModule || (mirror instanceof HTMLElement && getComputedStyle(mirror).display !== 'none'));
        });
        assert.equal(await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcinside_block_pum_posts), false);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('갤러리별 말머리 차단은 공지·관련글을 제외하고 UID 조회 전에 모바일·PC에서 동일 적용된다', 'functional', async ({ browser, server }) => {
    const scenarios = [
        ['/board/lists?id=test', 'board:test'],
        ['/mgallery/board/lists?id=test', 'mgallery:test'],
        ['/mini/board/lists?id=test', 'mini:test']
    ];
    for (const [pathname, galleryKey] of scenarios) {
        server.reset();
        const session = await createTestPage(browser, server.baseUrl, {
            storage: { ...statsStorage, [storageKeys.headtextBlocks]: { [galleryKey]: ['질문', '↗토피아'] } }
        });
        try {
            await session.goto(pathname);
            const result = await session.page.evaluate(() => {
                const blockedSubject = document.querySelector('.gall_subject[data-headtext="질문"]');
                const blockedRow = blockedSubject?.closest('tr.ub-content');
                const innerBlockedRow = document.querySelector('[data-uid="headtext-inner-blocked-user"]')?.closest('tr.ub-content');
                const mirrorId = blockedRow?.getAttribute('data-custom-row-id');
                const mirror = mirrorId ? document.querySelector(`.custom-post-item[data-custom-row-id="${mirrorId}"]`) : null;
                return {
                    rowDisplay: blockedRow?.style.display || '',
                    innerRowDisplay: innerBlockedRow?.style.display || '',
                    mirrorDisplay: mirror instanceof HTMLElement ? getComputedStyle(mirror).display : 'pc-no-mirror',
                    normalizedHeadtext: window.__dcufFilterModule.describeFilterTarget(blockedRow)?.headtext,
                    normalizedInnerHeadtext: window.__dcufFilterModule.describeFilterTarget(innerBlockedRow)?.headtext,
                    settings: window.__dcufFilterModule.createSettingsSignature()
                };
            });
            assert.equal(result.rowDisplay, 'none', `${pathname}: exact headtext row`);
            assert.equal(result.innerRowDisplay, 'none', `${pathname}: hidden canonical headtext row`);
            if (!isPcUserscript) assert.equal(result.mirrorDisplay, 'none', `${pathname}: mirrored row`);
            assert.equal(result.normalizedHeadtext, '질문', 'data-headtext must win over visible label text');
            assert.equal(result.normalizedInnerHeadtext, '↗토피아', '.subject_inner must win over the abbreviated visible label');
            assert.equal(server.state.uidRequests.some((entry) => entry.uid === 'headtext-blocked-user'), false, 'headtext block must precede UID lookup');

            const notice = await session.page.evaluate(async () => {
                const row = document.querySelector('tr.us-post--notice');
                const subject = row?.querySelector('.gall_subject');
                if (subject) subject.dataset.headtext = '질문';
                await window.__dcufFilterModule.refilterAllContent('headtext notice contract', { scheduleFollowups: false });
                return row?.style.display || '';
            });
            assert.notEqual(notice, 'none', `${pathname}: notices must be excluded`);

            const dynamic = await session.page.evaluate(async () => {
                const tbody = document.querySelector('table.gall_list tbody');
                const row = document.querySelector('tr.ub-content:not(.us-post--notice)')?.cloneNode(true);
                row.dataset.no = `dynamic-${Date.now()}`;
                row.querySelector('.ub-writer')?.setAttribute('data-uid', 'dynamic-headtext-user');
                const subject = row.querySelector('.gall_subject'); subject.dataset.headtext = '질문'; subject.textContent = '동적 질문';
                tbody.appendChild(row);
                await new Promise((resolve) => setTimeout(resolve, 450));
                return row.style.display;
            });
            assert.equal(dynamic, 'none', `${pathname}: dynamically inserted row`);

            if (pathname.startsWith('/board/')) {
                await session.page.evaluate(() => window.__dcufFilterModule.showHeadtextBlockManager());
                assert.equal(await session.page.locator('#dcinside-headtext-manager-panel input[type="checkbox"]:checked').count() >= 1, true);
            } else if (pathname.startsWith('/mgallery/')) {
                await session.page.evaluate(() => window.__dcufFilterModule.showHeadtextBlockManager());
                const managerText = await session.page.locator('#dcinside-headtext-manager-panel').innerText();
                assert.equal(managerText.includes('↗토피아'), true, 'canonical hidden row label must be discovered');
                assert.equal(managerText.includes('↗토피↗토피아'), false, 'abbreviated and hidden labels must not be concatenated');
                assert.equal(managerText.includes('®️ACT'), true, 'collapsed subject_morelist entries must be discovered');
            }
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }

    const view = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.headtextBlocks]: { 'board:test': ['질문'] } }
    });
    try {
        await view.goto('/board/view?id=test&no=1001');
        const relatedDisplay = await view.page.evaluate(async () => {
            const item = document.querySelector('.fixture-synthetic-related li');
            const subject = document.createElement('span'); subject.className = 'gall_subject'; subject.dataset.headtext = '질문'; subject.textContent = '질문'; item.prepend(subject);
            await window.__dcufFilterModule.refilterAllContent('related headtext exclusion', { scheduleFollowups: false });
            return item.style.display;
        });
        assert.notEqual(relatedDisplay, 'none', 'related posts are outside the headtext contract');
    } finally { await view.close(); }
});

mobileTest('깨진 편의 설정은 기본값으로 정규화되고 필터 master-off와 독립적으로 실행된다', 'functional', async ({ browser, server }) => {
    const corrupted = { listRestore: false, recentHighlight: 'yes', postPreview: 1, unknown: true };
    const session = await createTestPage(browser, server.baseUrl, {
        storage: {
            ...noStatsStorage,
            [storageKeys.masterDisabled]: true,
            [storageKeys.convenience]: corrupted,
            [storageKeys.headtextBlocks]: { 'board:test': ['질문'] }
        },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    try {
        await session.goto('/board/lists?id=test');
        const state = await session.page.evaluate(() => {
            const module = window.__dcufMobileConvenienceModule;
            const row = document.querySelector('.gall_subject[data-headtext="질문"]')?.closest('tr.ub-content');
            return {
                settings: module.settings,
                enabled: ['recentHighlight', 'draftRecovery', 'postPreview'].map((key) => [key, module.isEnabled(key)]),
                rowDisplay: row?.style.display || '',
                quickActionCount: document.querySelectorAll('[data-dcuf-fab-action="quick-write"]').length,
                persisted: window.__dcufTestbedGM.snapshot().values.dcuf_mobile_convenience_settings_v1
            };
        });
        assert.deepEqual(state.settings, { recentHighlight: true, draftRecovery: true, postPreview: false });
        assert.deepEqual(state.enabled, [['recentHighlight', true], ['draftRecovery', true], ['postPreview', false]]);
        assert.notEqual(state.rowDisplay, 'none', 'master disable must suppress headtext filtering');
        assert.equal(state.quickActionCount, 0);
        assert.deepEqual(state.persisted, corrupted, 'normalization must not rewrite the user storage implicitly');
    } finally { await session.close(); }
});

mobileTest('모바일 편의기능 설정은 선택 팔레트와 밝은·어두운 카드 UI를 공유한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'rose' },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    try {
        await session.goto('/board/lists?id=test');
        await session.page.evaluate(() => localStorage.setItem('dcuf:draft-diagnostics:v1', '{"version":1,"entries":[]}'));
        await session.goto('/board/lists?id=test');
        const diagnosticRemoval = await session.page.evaluate(() => ({
            stored: localStorage.getItem('dcuf:draft-diagnostics:v1'),
            reportMethod: typeof window.__dcufMobileConvenienceModule.buildDraftDiagnosticReport,
            menuLabels: window.__dcufTestbedGM.snapshot().menuLabels
        }));
        assert.equal(diagnosticRemoval.stored, null, '안정판은 베타 진단 기록을 정리해야 한다');
        assert.equal(diagnosticRemoval.reportMethod, 'undefined', '안정판 런타임에는 진단 보고서 코드가 없어야 한다');
        assert.equal(diagnosticRemoval.menuLabels.some((label) => label.includes('초안 진단')), false, '안정판 메뉴에는 초안 진단 동작이 없어야 한다');
        await session.page.evaluate(() => window.__dcufMobileConvenienceModule.showSettings());
        await session.page.waitForSelector('#dcuf-mobile-convenience-settings');
        const inspect = await session.page.evaluate(() => {
            const panel = document.querySelector('#dcuf-mobile-convenience-settings');
            const row = panel.querySelector('.dcuf-convenience-row');
            const toggle = panel.querySelector('.dcuf-convenience-toggle');
            const save = panel.querySelector('.dcuf-convenience-save');
            const body = panel.querySelector('.dcuf-convenience-body');
            const rect = panel.getBoundingClientRect();
            const probe = document.createElement('span'); probe.style.color = 'var(--dcuf-control-primary-rim)'; save.appendChild(probe);
            const accent = getComputedStyle(probe).color; probe.remove();
            return {
                inlineStyle: panel.getAttribute('style'),
                backgroundImage: getComputedStyle(panel).backgroundImage,
                color: getComputedStyle(panel).color,
                rowRadius: parseFloat(getComputedStyle(row).borderRadius),
                toggle: { width: toggle.getBoundingClientRect().width, height: toggle.getBoundingClientRect().height },
                saveBorder: getComputedStyle(save).borderColor,
                accent,
                bodyOverflow: getComputedStyle(body).overflowY,
                inViewport: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight,
                rows: panel.querySelectorAll('.dcuf-convenience-row').length,
                actions: panel.querySelectorAll('.dcuf-convenience-actions button').length
            };
        });
        assert.equal(inspect.inlineStyle, null, '편의 설정 레이아웃은 고정 인라인 색상에 의존하면 안 된다');
        assert.ok(inspect.backgroundImage.includes('linear-gradient'), 'B1 settings exterior carries the shared quiet sheen');
        assert.equal(inspect.rowRadius, 0, 'Owned settings use quiet section grouping inside the common glass shell');
        assert.deepEqual(inspect.toggle, { width: 42, height: 24 });
        assert.equal(inspect.saveBorder, inspect.accent, '저장 버튼은 선택한 팔레트의 공통 primary rim을 사용해야 한다');
        assert.equal(inspect.bodyOverflow, 'auto');
        assert.equal(inspect.inViewport, true);
        assert.equal(inspect.rows, 3); assert.equal(inspect.actions, 2);

        const dark = await session.page.evaluate(() => {
            const before = getComputedStyle(document.querySelector('#dcuf-mobile-convenience-settings')).color;
            window.__dcufFixture.toggleDark(true);
            const panel = document.querySelector('#dcuf-mobile-convenience-settings');
            return { before, after: getComputedStyle(panel).color, closeLabel: panel.querySelector('.dcuf-convenience-close').getAttribute('aria-label') };
        });
        assert.notEqual(dark.after, dark.before, '어두운 모드에서는 팔레트의 전경 토큰이 갱신되어야 한다');
        assert.equal(dark.closeLabel, '편의기능 설정 닫기');
        await session.page.locator('.dcuf-convenience-close').click();
        assert.equal(await session.page.locator('#dcuf-mobile-convenience-settings').count(), 0);
    } finally { await session.close(); }
});

mobileTest('모바일 미리보기는 body를 이동하지 않고 설정 중첩만 강한 잠금으로 승격한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: true } },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    try {
        await session.goto('/board/lists?id=test');
        const before = await session.page.evaluate(() => {
            window.scrollTo(0, 900);
            const scrollY = window.scrollY;
            const module = window.__dcufMobileConvenienceModule;
            module.createPreviewPanel('/board/view?id=test&no=1001', '짧은 미리보기', { mobile: true, x: 20, y: 20 });
            return {
                scrollY,
                bodyPositionBefore: module._overlayScrollState?.body?.position?.value || '',
                bodyTopBefore: module._overlayScrollState?.body?.top?.value || '',
                rootOverflowBefore: module._overlayScrollState?.root?.overflow?.value || ''
            };
        });
        await session.page.waitForSelector('#dcuf-post-preview');
        const previewLock = await session.page.evaluate(() => ({
            bodyPosition: document.body.style.position,
            bodyTop: document.body.style.top,
            rootOverflow: getComputedStyle(document.documentElement).overflow,
            panelOverscroll: getComputedStyle(document.querySelector('#dcuf-post-preview')).overscrollBehavior,
            panelBottomGap: Math.abs((window.visualViewport?.height || window.innerHeight) + (window.visualViewport?.offsetTop || 0) - document.querySelector('#dcuf-post-preview').getBoundingClientRect().bottom),
            panelTopStyle: document.querySelector('#dcuf-post-preview').style.top,
            panelBottomStyle: document.querySelector('#dcuf-post-preview').style.bottom,
            shortBody: document.querySelector('.dcuf-preview-body').scrollHeight <= document.querySelector('.dcuf-preview-body').clientHeight,
            lockedScrollY: window.scrollY,
            owners: Array.from(window.__dcufMobileConvenienceModule._overlayScrollOwners)
        }));
        assert.equal(previewLock.bodyPosition, before.bodyPositionBefore, '미리보기만 열렸을 때 body를 fixed로 바꾸면 안 된다');
        assert.equal(previewLock.bodyTop, before.bodyTopBefore, '미리보기만 열렸을 때 body를 음수 top으로 이동하면 안 된다');
        assert.equal(previewLock.rootOverflow, 'hidden');
        assert.equal(previewLock.panelOverscroll, 'contain');
        assert.equal(previewLock.panelBottomGap <= 1, true, JSON.stringify(previewLock));
        assert.equal(previewLock.panelTopStyle, 'auto');
        assert.equal(previewLock.panelBottomStyle, '0px');
        assert.equal(previewLock.shortBody, true, '스크롤할 내용이 없는 미리보기 조건을 재현해야 한다');
        assert.deepEqual(previewLock.owners, ['preview']);
        const previewBox = await session.page.locator('#dcuf-post-preview').boundingBox();
        await session.page.mouse.move(previewBox.x + previewBox.width / 2, previewBox.y + previewBox.height / 2);
        await session.page.mouse.wheel(0, 600);
        await session.page.waitForTimeout(80);
        assert.equal(await session.page.evaluate(() => window.scrollY), previewLock.lockedScrollY, '짧은 미리보기 위 휠/드래그가 목록으로 체인되면 안 된다');

        await session.page.evaluate(() => window.__dcufMobileConvenienceModule.showSettings());
        await session.page.waitForSelector('#dcuf-mobile-convenience-settings');
        const nestedLock = await session.page.evaluate(() => ({
            owners: Array.from(window.__dcufMobileConvenienceModule._overlayScrollOwners).sort(),
            bodyPosition: getComputedStyle(document.body).position,
            bodyTop: parseFloat(getComputedStyle(document.body).top)
        }));
        assert.deepEqual(nestedLock.owners, ['preview', 'settings']);
        assert.equal(nestedLock.bodyPosition, 'fixed');
        assert.equal(Math.abs(nestedLock.bodyTop + before.scrollY) <= 1, true, JSON.stringify({ before, nestedLock }));
        await session.page.evaluate(() => window.__dcufMobileConvenienceModule.closeSettings());
        const previewOnlyAgain = await session.page.evaluate(() => ({
            owners: Array.from(window.__dcufMobileConvenienceModule._overlayScrollOwners),
            bodyPosition: document.body.style.position,
            bodyTop: document.body.style.top,
            rootOverflow: getComputedStyle(document.documentElement).overflow,
            scrollY: window.scrollY
        }));
        assert.deepEqual(previewOnlyAgain.owners, ['preview']);
        assert.equal(previewOnlyAgain.bodyPosition, before.bodyPositionBefore);
        assert.equal(previewOnlyAgain.bodyTop, before.bodyTopBefore);
        assert.equal(previewOnlyAgain.rootOverflow, 'hidden', '미리보기가 남아 있으면 루트 잠금을 유지해야 한다');
        assert.equal(Math.abs(previewOnlyAgain.scrollY - before.scrollY) <= 1, true, JSON.stringify(previewOnlyAgain));
        await session.page.evaluate(() => window.__dcufMobileConvenienceModule.closePreview());
        await session.page.waitForTimeout(50);
        const previewReleased = await session.page.evaluate(() => ({
            scrollY: window.scrollY,
            bodyPosition: document.body.style.position,
            rootOverflow: document.documentElement.style.overflow,
            owners: window.__dcufMobileConvenienceModule._overlayScrollOwners.size
        }));
        assert.equal(Math.abs(previewReleased.scrollY - before.scrollY) <= 1, true, JSON.stringify(previewReleased));
        assert.equal(previewReleased.bodyPosition, before.bodyPositionBefore);
        assert.equal(previewReleased.rootOverflow, before.rootOverflowBefore);
        assert.equal(previewReleased.owners, 0);

        await session.page.evaluate(() => window.__dcufMobileConvenienceModule.showSettings());
        await session.page.waitForSelector('#dcuf-mobile-convenience-settings');
        const settingsOnlyLock = await session.page.evaluate(() => ({
            scrollY: window.scrollY,
            bodyPosition: getComputedStyle(document.body).position,
            bodyTop: parseFloat(getComputedStyle(document.body).top)
        }));
        assert.equal(settingsOnlyLock.bodyPosition, 'fixed');
        assert.equal(Math.abs(settingsOnlyLock.bodyTop + before.scrollY) <= 1, true, JSON.stringify({ before, settingsOnlyLock }));
        const settingsLockedScrollY = settingsOnlyLock.scrollY;
        const settingsBox = await session.page.locator('#dcuf-mobile-convenience-settings').boundingBox();
        await session.page.mouse.move(settingsBox.x + settingsBox.width / 2, settingsBox.y + settingsBox.height / 2);
        await session.page.mouse.wheel(0, 600);
        await session.page.waitForTimeout(80);
        assert.equal(await session.page.evaluate(() => window.scrollY), settingsLockedScrollY, '편의 설정 위 휠/드래그가 목록으로 체인되면 안 된다');
        await session.page.locator('.dcuf-convenience-close').click();
        await session.page.waitForTimeout(50);
        assert.equal(Math.abs((await session.page.evaluate(() => window.scrollY)) - before.scrollY) <= 1, true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('title decorations mirror generically, tooltips pre-place within the viewport, and native action popups stay isolated', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 1100, height: 720 }
    });
    try {
        await session.goto('/board/lists?id=test');
        const decorationContract = await session.page.evaluate(() => {
            const decorations = Array.from(document.querySelectorAll('.custom-mobile-list .dcuf-title-decoration'));
            const pum = decorations.find((item) => item.querySelector('.font_blue009'));
            const autoDelete = decorations.find((item) => item.querySelector('.icon_autodel_tit'));
            const future = decorations.find((item) => item.querySelector('.fixture-future-title-marker'));
            const futureLink = decorations.find((item) => item.querySelector('.fixture-future-linked-title-marker'));
            const style = pum ? getComputedStyle(pum) : null;
            const accentProbe = document.createElement('span');
            accentProbe.style.color = 'var(--dcuf-theme-accent-ink)';
            document.body.appendChild(accentProbe);
            const accent = getComputedStyle(accentProbe).color;
            accentProbe.remove();
            return {
                pumText: pum?.textContent.trim() || '',
                hasAutoDelete: Boolean(autoDelete),
                futureText: future?.textContent.trim() || '',
                futureLinkText: futureLink?.textContent.trim() || '',
                color: style?.color || '',
                accent,
                backgroundColor: style?.backgroundColor || '',
                borderStyle: style?.borderStyle || '',
                paddingLeft: style?.paddingLeft || ''
            };
        });
        assert.equal(decorationContract.pumText, '(펌)', JSON.stringify(decorationContract));
        assert.equal(decorationContract.hasAutoDelete, true, JSON.stringify(decorationContract));
        assert.equal(decorationContract.futureText, 'NEW', JSON.stringify(decorationContract));
        assert.equal(decorationContract.futureLinkText, 'LINK', JSON.stringify(decorationContract));
        assert.equal(decorationContract.color, decorationContract.accent, JSON.stringify(decorationContract));
        assert.equal(decorationContract.backgroundColor, 'rgba(0, 0, 0, 0)', JSON.stringify(decorationContract));
        assert.equal(decorationContract.borderStyle, 'none', JSON.stringify(decorationContract));
        assert.equal(decorationContract.paddingLeft, '0px', JSON.stringify(decorationContract));

        const tooltipContract = await session.page.evaluate(() => {
            const subject = document.querySelector('.custom-mobile-list .gall_subject');
            const tooltip = document.getElementById('custom-instant-tooltip');
            const showAt = (clientY) => {
                subject.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, clientX: 540, clientY }));
                const rect = tooltip.getBoundingClientRect();
                return {
                    top: rect.top,
                    bottom: rect.bottom,
                    display: tooltip.style.display,
                    visibility: tooltip.style.visibility
                };
            };
            return {
                nearBottom: showAt(712),
                nearTop: showAt(4)
            };
        });
        assert.equal(tooltipContract.nearBottom.display, 'block', JSON.stringify(tooltipContract));
        assert.equal(tooltipContract.nearBottom.visibility, 'visible', JSON.stringify(tooltipContract));
        assert.equal(tooltipContract.nearBottom.bottom <= 702, true, JSON.stringify(tooltipContract));
        assert.equal(tooltipContract.nearTop.top >= 14, true, JSON.stringify(tooltipContract));

        await session.goto('/board/view?id=test&no=1001&comments=4');
        const popupContract = async () => session.page.evaluate(() => {
            const popup = document.querySelector('.fixture-original-action-popup');
            const content = popup.querySelector('.pop_content');
            const button = popup.querySelector('.fixture-original-popup-button');
            const popupStyle = getComputedStyle(popup);
            const contentStyle = getComputedStyle(content);
            const buttonStyle = getComputedStyle(button);
            return {
                popupPosition: popupStyle.position,
                popupWidth: popupStyle.width,
                popupPadding: popupStyle.paddingLeft,
                popupBackground: popupStyle.backgroundColor,
                popupColor: popupStyle.color,
                popupLineHeight: popupStyle.lineHeight,
                contentDisplay: contentStyle.display,
                contentPadding: contentStyle.paddingLeft,
                contentBackground: contentStyle.backgroundColor,
                contentColor: contentStyle.color,
                contentLineHeight: contentStyle.lineHeight,
                buttonPosition: buttonStyle.position,
                buttonWidth: buttonStyle.width,
                buttonHeight: buttonStyle.height,
                buttonPadding: buttonStyle.paddingLeft,
                buttonRadius: buttonStyle.borderRadius,
                buttonBackground: buttonStyle.backgroundColor,
                buttonColor: buttonStyle.color
            };
        });
        const lightPopup = await popupContract();
        assert.deepEqual(lightPopup, {
            popupPosition: 'absolute',
            popupWidth: '320px',
            popupPadding: '11px',
            popupBackground: 'rgb(249, 250, 251)',
            popupColor: 'rgb(35, 42, 52)',
            popupLineHeight: '19px',
            contentDisplay: 'block',
            contentPadding: '7px',
            contentBackground: 'rgb(241, 243, 245)',
            contentColor: 'rgb(35, 42, 52)',
            contentLineHeight: '19px',
            buttonPosition: 'absolute',
            buttonWidth: '41px',
            buttonHeight: '19px',
            buttonPadding: '3px',
            buttonRadius: '0px',
            buttonBackground: 'rgb(223, 226, 230)',
            buttonColor: 'rgb(35, 42, 52)'
        });
        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await session.page.waitForTimeout(40);
        assert.deepEqual(await popupContract(), lightPopup, 'native action popup styles must remain unchanged in dark mode');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('최근 글 표시는 커밋 뒤 정확한 카드에 한 번만 적용되고 오래된 스크롤 기록을 무시한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width: 390, height: 844 } });
    try {
        await session.goto('/board/lists?id=test');
        const link = session.page.locator('.custom-post-item:visible a.post-title-link').nth(8);
        const postNo = await link.evaluate((element) => new URL(element.href).searchParams.get('no'));
        const commitContract = await link.evaluate((element) => {
            const card = element.closest('.custom-post-item');
            const record = { listUrl: location.href, postUrl: element.href, postNo: new URL(element.href).searchParams.get('no'), offset: 140, scrollY: 0, savedAt: Date.now() };
            sessionStorage.setItem('dcuf:list-return:v1', JSON.stringify(record));
            card.scrollIntoView();
            const module = window.__dcufMobileConvenienceModule;
            const ui = window.__dcufUIModule;
            const state = Array.from(ui.LIST_STATES || ui.LIST_STATE_MAP?.values?.() || [])[0];
            const list = document.querySelector('.custom-mobile-list');
            const originalScrollTo = window.scrollTo;
            let scrollCalls = 0;
            window.scrollTo = () => { scrollCalls += 1; };
            const before = window.scrollY;
            const result = module.onListCommitted(state || { newListContainer: list }, 'test-return');
            const after = window.scrollY;
            window.scrollTo = originalScrollTo;
            return {
                scrollCalls,
                before,
                after,
                promise: result instanceof Promise,
                settingsHasListRestore: Object.hasOwn(module.settings, 'listRestore'),
                hasRestoreState: '_listRestoreComplete' in module || '_pageShowPersisted' in module,
                navigationHelperType: typeof module.getNavigationType
            };
        });
        await session.page.waitForTimeout(80);
        assert.equal(await session.page.locator('.custom-post-item.dcuf-recent-post').count(), 1);
        assert.equal(await session.page.locator('.custom-post-item.dcuf-recent-post a.post-title-link').evaluate((element) => new URL(element.href).searchParams.get('no')), postNo);
        assert.equal(await session.page.locator('.custom-post-item.dcuf-recent-post .dcuf-recent-label').textContent(), '방금 본 글');
        const recentVisual = await session.page.locator('.custom-post-item.dcuf-recent-post').evaluate((card) => ({
            boxShadow: getComputedStyle(card).boxShadow,
            outlineWidth: getComputedStyle(card).outlineWidth
        }));
        assert.notEqual(recentVisual.boxShadow, 'none', '최근 글 카드는 테마 강조선을 가져야 한다');
        assert.equal(parseFloat(recentVisual.outlineWidth) >= 1, true, '최근 글 카드는 배지 외에도 명확한 외곽선이 있어야 한다');
        assert.deepEqual(commitContract, {
            scrollCalls: 0,
            before: commitContract.before,
            after: commitContract.before,
            promise: false,
            settingsHasListRestore: false,
            hasRestoreState: false,
            navigationHelperType: 'undefined'
        });
    } finally { await session.close(); }
});

mobileTest('글 미리보기는 터치 이동을 취소하고 길게 누른 경우만 클릭을 막으며 정제·캐시한다', 'functional', async ({ browser, server }) => {
    let requests = 0;
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: true } },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    try {
        await session.page.route('**/board/view?id=test&no=*', async (route) => {
            requests += 1;
            await route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><body><div class="writing_view_box"><div class="write_div"><p>정제 본문</p><p>본문에 추천 검색 이야기는 남아야 함</p><div class="fixture-recommend-search">추천 검색</div><div class="fixture-original-attachment">원본 첨부파일 1</div><img src="/images/loading.gif" data-src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="><div class="captcha"><img alt="자동등록방지" src="/dc/w/images/kcap_none.png"><span>0</span></div><span class="gall_writer"><img alt="고정닉" src="/dc/w/images/fix_nik.gif"><span>0</span></span><div class="btn_recommend_box"><div class="up_num_box">0</div><button class="btn_recom_up">개념</button><div class="down_num_box">0</div><button class="btn_recom_down">비추</button></div><script>window.bad=1</script><form><input value="secret"></form><iframe src="/bad"></iframe><video src="/movie"></video><a href="javascript:window.bad=2">위험 링크</a></div></div></body></html>' });
        });
        await session.goto('/board/lists?id=test');
        const selector = '.custom-post-item:visible a.post-title-link';
        const link = session.page.locator(selector).first();
        await link.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 31, clientX: 30, clientY: 30, bubbles: true });
        const pendingContextMenu = await link.evaluate((element) => element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
        assert.equal(pendingContextMenu, false, '미리보기 터치가 시작되면 브라우저 길게 누르기 메뉴를 즉시 선점해야 한다');
        await link.dispatchEvent('pointermove', { pointerType: 'touch', pointerId: 31, clientX: 50, clientY: 30, bubbles: true });
        const movedContextMenu = await link.evaluate((element) => element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
        assert.equal(movedContextMenu, true, '이동으로 미리보기가 취소되면 네이티브 contextmenu 억제도 풀려야 한다');
        await link.dispatchEvent('pointerdown', { pointerType: 'mouse', pointerId: 41, clientX: 30, clientY: 30, bubbles: true });
        const mouseContextMenu = await link.evaluate((element) => element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
        assert.equal(mouseContextMenu, true, '정밀 마우스 우클릭은 미리보기 길게 누르기와 무관하게 유지해야 한다');
        const disabledContextMenu = await session.page.evaluate(() => {
            const module = window.__dcufMobileConvenienceModule;
            const link = document.querySelector('.custom-post-item a.post-title-link');
            module.settings.postPreview = false;
            link.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', pointerId: 42, clientX: 30, clientY: 30, bubbles: true }));
            const allowed = link.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
            module.settings.postPreview = true;
            return allowed;
        });
        assert.equal(disabledContextMenu, true, '미리보기가 꺼져 있으면 터치 contextmenu도 브라우저에 남겨야 한다');
        await session.page.waitForTimeout(560);
        assert.equal(await session.page.locator('#dcuf-post-preview').count(), 0, '12px 초과 이동은 길게 누르기를 취소해야 한다');

        await link.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 32, clientX: 30, clientY: 30, bubbles: true });
        await session.page.waitForTimeout(560);
        const completedContextMenu = await link.evaluate((element) => element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
        assert.equal(completedContextMenu, false, '미리보기로 완료된 길게 누르기는 후발 네이티브 메뉴도 막아야 한다');
        await link.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 32, clientX: 30, clientY: 30, bubbles: true });
        await session.page.waitForSelector('#dcuf-post-preview .dcuf-preview-body');
        await session.page.waitForFunction(() => document.querySelector('#dcuf-post-preview .dcuf-preview-body')?.textContent.includes('정제 본문'));
        const preview = await session.page.evaluate(() => ({
            text: document.querySelector('#dcuf-post-preview .dcuf-preview-body').textContent,
            forbidden: document.querySelectorAll('#dcuf-post-preview script,#dcuf-post-preview form,#dcuf-post-preview iframe').length,
            safeMedia: Array.from(document.querySelectorAll('#dcuf-post-preview video')).every(n=>n.controls&&n.defaultMuted&&n.muted&&!n.autoplay),
            videoCount: document.querySelectorAll('#dcuf-post-preview video').length,
            loading: document.querySelector('#dcuf-post-preview img')?.loading,
            imageSources: Array.from(document.querySelectorAll('#dcuf-post-preview img')).map((image) => image.src),
            unsafeLinks: Array.from(document.querySelectorAll('#dcuf-post-preview a')).filter((anchor) => /^javascript:/i.test(anchor.getAttribute('href') || '')).length,
            recommendationBoxes: document.querySelectorAll('#dcuf-post-preview .btn_recommend_box').length
        }));
        const previewBody = session.page.locator('#dcuf-post-preview .dcuf-preview-body');
        await previewBody.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 51, isPrimary: true, clientX: 180, clientY: 650, bubbles: true });
        await previewBody.dispatchEvent('pointermove', { pointerType: 'touch', pointerId: 51, isPrimary: true, clientX: 180, clientY: 610, bubbles: true });
        await previewBody.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 51, isPrimary: true, clientX: 180, clientY: 610, bubbles: true });
        assert.equal(await session.page.locator('#dcuf-post-preview').count(), 1, '미리보기 내부 드래그는 패널을 닫지 않고 본문 스크롤에 남겨야 한다');

        const listCard = session.page.locator('.custom-post-item:visible').first();
        await listCard.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 52, isPrimary: true, clientX: 180, clientY: 100, bubbles: true });
        await listCard.dispatchEvent('pointermove', { pointerType: 'touch', pointerId: 52, isPrimary: true, clientX: 180, clientY: 125, bubbles: true });
        assert.equal(await session.page.locator('#dcuf-post-preview').count(), 0, '미리보기 밖 목록 드래그는 모바일 시트를 닫아야 한다');
        await session.page.evaluate(() => {
            const link = Array.from(document.querySelectorAll('.custom-post-item a.post-title-link')).find((candidate) => getComputedStyle(candidate.closest('.custom-post-item')).display !== 'none');
            window.__dcufMobileConvenienceModule.openPreview(link.href, link.textContent, { mobile: true, x: 20, y: 20 });
        });
        await session.page.waitForFunction(() => document.querySelector('#dcuf-post-preview .dcuf-preview-body')?.textContent.includes('정제 본문'));

        const clickContract = await link.evaluate((element) => {
            let reachedDocumentAfterGuard = 0;
            const afterGuard = (event) => {
                reachedDocumentAfterGuard += 1;
                event.preventDefault(); event.stopPropagation();
            };
            document.addEventListener('click', afterGuard, true);
            sessionStorage.removeItem('dcuf:list-return:v1');
            const first = element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            const recordedAfterSuppressedClick = sessionStorage.getItem('dcuf:list-return:v1');
            const second = element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            document.removeEventListener('click', afterGuard, true);
            return { first, second, reachedDocumentAfterGuard, recordedAfterSuppressedClick };
        });
        assert.equal(preview.forbidden, 0);
        assert.equal(preview.loading, 'lazy');
        assert.equal(preview.videoCount, 1);
        assert.equal(preview.safeMedia, true, '동영상은 자동 재생 없이 음소거된 네이티브 컨트롤로 표시해야 한다');
        assert.equal(preview.imageSources.some((src) => /kcap_none|fix_nik/i.test(src)), false, 'host captcha and nickname icons must not be previewed');
        assert.equal(preview.unsafeLinks, 0, 'javascript links must not survive preview sanitization');
        assert.equal(preview.recommendationBoxes, 0, 'recommendation controls must not be cloned into the preview');
        assert.equal(preview.text.includes('개념') || preview.text.includes('비추'), false, 'recommendation labels must not leak into preview text');
        assert.equal(preview.text.includes('원본 첨부파일'), false, 'original attachment footer labels must not leak into preview text');
        assert.equal(preview.text.includes('본문에 추천 검색 이야기는 남아야 함'), true, 'ordinary article sentences containing the same words must remain');

        assert.equal(clickContract.first, false, 'the native click produced by a completed long press must be suppressed');
        assert.equal(clickContract.reachedDocumentAfterGuard, 1, 'the next intentional click must pass the preview suppression guard');
        assert.equal(clickContract.recordedAfterSuppressedClick, null, 'a suppressed preview click must not create a list-return record');
        await session.page.evaluate(() => window.__dcufMobileConvenienceModule.closePreview());
        await session.page.evaluate(() => {
            const link = Array.from(document.querySelectorAll('.custom-post-item a.post-title-link')).find((candidate) => getComputedStyle(candidate.closest('.custom-post-item')).display !== 'none');
            window.__dcufMobileConvenienceModule.openPreview(link.href, link.textContent, { mobile: true, x: 20, y: 20 });
        });
        await session.page.waitForFunction(() => document.querySelector('#dcuf-post-preview .dcuf-preview-body')?.textContent.includes('정제 본문'));
        assert.equal(requests, 1, '3분 캐시 안에서는 같은 글을 다시 요청하지 않아야 한다');
    } finally { await session.close(); }
});

mobileTest('최근 방문 화살표는 가변 폭만큼 이동하고 host 고정 오프셋을 차단한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 750, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.waitForFunction(() => document.querySelector('.newvisit_list')?.dataset.dcufRecentNavigationBound === '1');
        const initial = await session.page.evaluate(() => {
            const root = document.querySelector('.newvisit_history');
            const list = root.querySelector('.newvisit_list');
            const box = root.querySelector('.newvisit_box');
            const next = root.querySelector('.bnt_visit_next');
            const more = root.querySelector('.bnt_newvisit_more');
            const rootRect = root.getBoundingClientRect();
            return {
                clientWidth: list.clientWidth,
                scrollWidth: list.scrollWidth,
                boxWidth: box.getBoundingClientRect().width,
                left: getComputedStyle(list).left,
                nextVisible: next.getBoundingClientRect().right <= rootRect.right + 1,
                moreVisible: more.getBoundingClientRect().right <= rootRect.right + 1
            };
        });
        assert.equal(initial.scrollWidth > initial.clientWidth, true);
        assert.equal(initial.boxWidth > 100, true);
        assert.equal(initial.left, '0px');
        assert.equal(initial.nextVisible, true);
        assert.equal(initial.moreVisible, true);

        await session.page.locator('.bnt_visit_next').click();
        await session.page.waitForFunction(() => document.querySelector('.newvisit_list')?.scrollLeft > 1);
        await session.page.waitForTimeout(380);
        const firstMove = await session.page.evaluate(() => {
            const list = document.querySelector('.newvisit_list');
            return { scrollLeft: list.scrollLeft, clientWidth: list.clientWidth, inlineLeft: list.style.left, priority: list.style.getPropertyPriority('left') };
        });
        assert.equal(firstMove.scrollLeft <= firstMove.clientWidth + 2, true, JSON.stringify(firstMove));
        assert.equal(firstMove.inlineLeft, '0px', 'host onclick의 -1445px 이동은 실행되면 안 된다');
        assert.equal(firstMove.priority, 'important');

        await session.page.evaluate(() => {
            const prev = document.querySelector('.bnt_visit_prev');
            const next = document.querySelector('.bnt_visit_next');
            prev.classList.replace('bnt_visit_prev', 'btn_visit_prev');
            next.classList.replace('bnt_visit_next', 'btn_visit_next');
        });
        await session.page.locator('.btn_visit_prev').click();
        await session.page.waitForTimeout(900);
        const prevMove = await session.page.evaluate(() => ({
            scrollLeft: document.querySelector('.newvisit_list').scrollLeft,
            prevDisabled: document.querySelector('.btn_visit_prev')?.getAttribute('aria-disabled'),
            prevClass: document.querySelector('.btn_visit_prev')?.className || ''
        }));
        assert.equal(prevMove.scrollLeft <= 1, true, `btn/bnt 두 host 클래스 변형을 모두 처리해야 한다: ${JSON.stringify({ firstMove, prevMove })}`);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('최근 방문 host adapter는 원본 노드와 교체 lifecycle을 zero-delta로 보존한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 750, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.waitForFunction(() => document.querySelector('.newvisit_list')?.dataset.dcufRecentNavigationBound === '1');
        const initial = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderRecentVisitHostAdapter;
            const root = document.querySelector('.newvisit_history');
            const list = root?.querySelector('.newvisit_list');
            const prev = root?.querySelector('.bnt_visit_prev');
            const next = root?.querySelector('.bnt_visit_next');
            if (!adapter || !(root instanceof HTMLElement) || !(list instanceof HTMLElement)) return { missing: true };
            window.__dcufRecentVisitContract = {
                root,
                list,
                prev,
                next,
                handlers: [prev?.getAttribute('onclick'), next?.getAttribute('onclick')],
                parents: [list.parentElement, prev?.parentElement, next?.parentElement]
            };
            const connected = adapter.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            return {
                missing: false,
                connected,
                resources: adapter.snapshotResources(),
                duplicateResources: adapter.snapshotResources(),
                frozen: Object.isFrozen(adapter.snapshot()) && Object.isFrozen(adapter.snapshotResources()),
                handlers: window.__dcufRecentVisitContract.handlers,
                identities: root === document.querySelector('.newvisit_history')
                    && list === document.querySelector('.newvisit_list')
                    && prev === document.querySelector('.bnt_visit_prev')
                    && next === document.querySelector('.bnt_visit_next')
            };
        });
        assert.equal(initial.missing, false, JSON.stringify(initial));
        assert.equal(initial.frozen, true);
        assert.equal(initial.identities, true);
        assert.equal(initial.handlers.every(Boolean), true, JSON.stringify(initial.handlers));
        assert.deepEqual(initial.resources, initial.duplicateResources);
        assert.deepEqual(initial.resources, {
            activeRoots: 1,
            scrollListeners: 1,
            documentListeners: 1,
            mutationSubscribers: 1,
            timers: 0,
            animationFrames: 0
        });

        await session.page.locator('.bnt_visit_next').click();
        await session.page.waitForFunction(() => document.querySelector('.newvisit_list')?.scrollLeft > 1);
        await session.page.waitForTimeout(380);
        await session.page.emulateMedia({ reducedMotion: 'reduce' });
        await session.page.locator('.bnt_visit_prev').focus();
        await session.page.locator('.bnt_visit_prev').press('Enter');
        await session.page.waitForFunction(() => document.querySelector('.newvisit_list')?.scrollLeft < 1);
        const behavior = await session.page.evaluate(() => {
            const contract = window.__dcufRecentVisitContract;
            const root = document.querySelector('.newvisit_history');
            const list = root.querySelector('.newvisit_list');
            return {
                handlers: [contract.prev?.getAttribute('onclick'), contract.next?.getAttribute('onclick')],
                identities: contract.root === root && contract.list === list
                    && contract.prev === root.querySelector('.bnt_visit_prev')
                    && contract.next === root.querySelector('.bnt_visit_next'),
                parents: [list.parentElement, contract.prev?.parentElement, contract.next?.parentElement]
                    .every((parent, index) => parent === contract.parents[index]),
                left: list.style.left,
                leftPriority: list.style.getPropertyPriority('left'),
                prevDisabled: contract.prev?.getAttribute('aria-disabled'),
                nextDisabled: contract.next?.getAttribute('aria-disabled'),
                resources: window.__dcufHeaderRecentVisitHostAdapter.snapshotResources()
            };
        });
        assert.deepEqual(behavior.handlers, initial.handlers);
        assert.equal(behavior.identities, true);
        assert.equal(behavior.parents, true);
        assert.equal(behavior.left, '0px');
        assert.equal(behavior.leftPriority, 'important');
        assert.equal(behavior.prevDisabled, 'true');
        assert.equal(behavior.nextDisabled, 'false');
        assert.equal(behavior.resources.timers, 0);
        assert.equal(behavior.resources.animationFrames, 0);

        await session.page.evaluate(() => {
            const current = document.querySelector('.newvisit_history');
            const replacement = current.cloneNode(true);
            replacement.dataset.fixtureRecentVisitReplacement = '1';
            window.__dcufDetachedRecentVisitRoot = current;
            current.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const root = document.querySelector('.newvisit_history[data-fixture-recent-visit-replacement="1"]');
            const snapshot = window.__dcufHeaderRecentVisitHostAdapter?.snapshot();
            return root?.querySelector('.newvisit_list')?.dataset.dcufRecentNavigationBound === '1'
                && snapshot?.connected
                && snapshot?.rootReplaced;
        });
        const replacement = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderRecentVisitHostAdapter;
            const root = document.querySelector('.newvisit_history');
            const list = root.querySelector('.newvisit_list');
            return {
                detachedMarker: window.__dcufDetachedRecentVisitRoot.querySelector('.newvisit_list')?.getAttribute('data-dcuf-recent-navigation-bound'),
                currentMarker: list.getAttribute('data-dcuf-recent-navigation-bound'),
                handler: root.querySelector('.bnt_visit_next')?.getAttribute('onclick'),
                resources: adapter.snapshotResources()
            };
        });
        assert.equal(replacement.detachedMarker, null);
        assert.equal(replacement.currentMarker, '1');
        assert.equal(replacement.handler, initial.handlers[1]);
        assert.deepEqual(replacement.resources, initial.resources);

        const lifecycle = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderRecentVisitHostAdapter;
            const root = document.querySelector('.newvisit_history');
            const list = root.querySelector('.newvisit_list');
            const prev = root.querySelector('.bnt_visit_prev');
            const next = root.querySelector('.bnt_visit_next');
            adapter.dispose();
            const disposed = {
                resources: adapter.snapshotResources(),
                marker: list.getAttribute('data-dcuf-recent-navigation-bound'),
                left: list.style.getPropertyValue('left'),
                marginLeft: list.style.getPropertyValue('margin-left')
            };
            adapter.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            return {
                disposed,
                reconnected: adapter.snapshotResources(),
                identities: root === document.querySelector('.newvisit_history')
                    && list === document.querySelector('.newvisit_list')
                    && prev === root.querySelector('.bnt_visit_prev')
                    && next === root.querySelector('.bnt_visit_next')
            };
        });
        assert.deepEqual(lifecycle.disposed.resources, {
            activeRoots: 0,
            scrollListeners: 0,
            documentListeners: 0,
            mutationSubscribers: 0,
            timers: 0,
            animationFrames: 0
        });
        assert.equal(lifecycle.disposed.marker, null);
        assert.equal(lifecycle.disposed.left, '');
        assert.equal(lifecycle.disposed.marginLeft, '');
        assert.deepEqual(lifecycle.reconnected, initial.resources);
        assert.equal(lifecycle.identities, true);

        await session.page.evaluate(() => {
            const root = document.querySelector('.newvisit_history');
            window.__dcufStagedRecentVisit = {
                detached: root,
                replacement: root.cloneNode(true),
                parent: root.parentNode,
                next: root.nextSibling
            };
            root.remove();
        });
        await session.page.waitForFunction(() => window.__dcufHeaderRecentVisitHostAdapter.snapshotResources().activeRoots === 0);
        await session.page.evaluate(() => {
            const { parent, next, replacement } = window.__dcufStagedRecentVisit;
            parent.insertBefore(replacement, next);
        });
        await session.page.waitForFunction(() => {
            const adapter = window.__dcufHeaderRecentVisitHostAdapter;
            return adapter.snapshot().rootReplaced
                && adapter.snapshotResources().activeRoots === 1
                && document.querySelector('.newvisit_history .newvisit_list')?.dataset.dcufRecentNavigationBound === '1';
        });
        const stagedReplacement = await session.page.evaluate(() => ({
            detachedMarker: window.__dcufStagedRecentVisit.detached.querySelector('.newvisit_list')?.getAttribute('data-dcuf-recent-navigation-bound'),
            resources: window.__dcufHeaderRecentVisitHostAdapter.snapshotResources()
        }));
        assert.equal(stagedReplacement.detachedMarker, null);
        assert.deepEqual(stagedReplacement.resources, initial.resources);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('최근 방문 CSS는 단일 presenter 소유와 복제·해제 가능한 host 의미 표식을 유지한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 750, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.waitForFunction(() => document.querySelector('.newvisit_list')?.dataset.dcufRecentNavigationBound === '1');
        const initial = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderRecentVisitHostAdapter;
            const style = document.getElementById('dcuf-header-recent-visit-style');
            const root = document.querySelector('.newvisit_history');
            const role = (selector) => root?.querySelector(selector)?.getAttribute('data-dcuf-header-recent-visit-role');
            const visual = {
                background: getComputedStyle(root).backgroundColor,
                titleColor: getComputedStyle(root.querySelector(':scope > .tit')).color,
                listOverflow: getComputedStyle(root.querySelector('.newvisit_list')).overflowX
            };
            window.__dcufRecentVisitStyleContract = { root, style };
            adapter?.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            return {
                styleCount: document.querySelectorAll('#dcuf-header-recent-visit-style').length,
                styleOwner: style?.getAttribute('data-dcuf-style-owner'),
                cssScoped: Boolean(style?.textContent.includes('[data-dcuf-header-recent-visit-role="root"]'))
                    && !style.textContent.includes('.newvisit_history'),
                rootRole: root?.getAttribute('data-dcuf-header-recent-visit-role'),
                titleRole: role(':scope > .tit'),
                boxRole: role(':scope > .newvisit_box'),
                listRole: role('.newvisit_list'),
                itemRole: role('.newvisit_list li'),
                arrowRole: role(':scope > .bnt_visit_next'),
                controlRole: role(':scope > .bnt_newvisit_more'),
                duplicateStyleIdentity: style === document.getElementById('dcuf-header-recent-visit-style'),
                visual
            };
        });
        assert.deepEqual({ ...initial, visual: undefined }, {
            styleCount: 1, styleOwner: 'header-recent-visit-presenter', cssScoped: true,
            rootRole: 'root', titleRole: 'title', boxRole: 'box', listRole: 'list',
            itemRole: 'item', arrowRole: 'arrow', controlRole: 'control', duplicateStyleIdentity: true,
            visual: undefined
        });

        await session.page.evaluate(() => {
            const item = document.createElement('li');
            item.textContent = '동적 최근 방문';
            window.__dcufRecentVisitDynamicItem = item;
            document.querySelector('.newvisit_history .newvisit_list').appendChild(item);
        });
        await session.page.waitForFunction(() => window.__dcufRecentVisitDynamicItem?.getAttribute('data-dcuf-header-recent-visit-role') === 'item');
        await session.page.evaluate(() => window.__dcufRecentVisitDynamicItem.remove());
        await session.page.waitForFunction(() => !window.__dcufRecentVisitDynamicItem?.hasAttribute('data-dcuf-header-recent-visit-role'));

        await session.page.evaluate(() => {
            const current = document.querySelector('.newvisit_history');
            const replacement = current.cloneNode(true);
            replacement.dataset.fixtureRecentVisitStyleReplacement = '1';
            current.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const current = document.querySelector('.newvisit_history[data-fixture-recent-visit-style-replacement="1"]');
            const detached = window.__dcufRecentVisitStyleContract.root;
            return current?.getAttribute('data-dcuf-header-recent-visit-role') === 'root'
                && detached?.getAttribute('data-dcuf-header-recent-visit-role') === null
                && current.querySelector('.newvisit_list li')?.getAttribute('data-dcuf-header-recent-visit-role') === 'item';
        });
        const lifecycle = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderRecentVisitHostAdapter;
            const root = document.querySelector('.newvisit_history');
            adapter.dispose();
            const disposed = {
                styleCount: document.querySelectorAll('#dcuf-header-recent-visit-style').length,
                ownedMarkers: root.querySelectorAll('[data-dcuf-header-recent-visit-role]').length
                    + Number(root.hasAttribute('data-dcuf-header-recent-visit-role'))
            };
            adapter.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            return {
                disposed,
                reconnectedStyleCount: document.querySelectorAll('#dcuf-header-recent-visit-style').length,
                reconnectedRootRole: root.getAttribute('data-dcuf-header-recent-visit-role'),
                originalRootRestored: !window.__dcufRecentVisitStyleContract.root.hasAttribute('data-dcuf-header-recent-visit-role'),
                visual: {
                    background: getComputedStyle(root).backgroundColor,
                    titleColor: getComputedStyle(root.querySelector(':scope > .tit')).color,
                    listOverflow: getComputedStyle(root.querySelector('.newvisit_list')).overflowX
                }
            };
        });
        assert.deepEqual(lifecycle, {
            disposed: { styleCount: 0, ownedMarkers: 0 },
            reconnectedStyleCount: 1, reconnectedRootRole: 'root', originalRootRestored: true,
            visual: initial.visual
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('GNB CSS는 단일 presenter 소유와 교체·해제 가능한 host 의미 표식을 유지한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 750, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.waitForFunction(() => document.querySelector('.newvisit_list')?.dataset.dcufRecentNavigationBound === '1');
        const initial = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderGnbHostAdapter;
            const style = document.getElementById('dcuf-header-gnb-style');
            const root = document.querySelector('.gnb_bar');
            const nav = root?.querySelector('nav.gnb');
            const list = root?.querySelector('.gnb_list');
            const visual = root && nav && list ? {
                rootDisplay: getComputedStyle(root).display,
                rootBackground: getComputedStyle(root).backgroundColor,
                navDisplay: getComputedStyle(nav).display,
                navJustify: getComputedStyle(nav).justifyContent,
                listDisplay: getComputedStyle(list).display,
                listWrap: getComputedStyle(list).flexWrap
            } : null;
            window.__dcufGnbStyleContract = { root, nav, list, style };
            adapter?.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            return {
                styleCount: document.querySelectorAll('#dcuf-header-gnb-style').length,
                styleOwner: style?.getAttribute('data-dcuf-style-owner') ?? null,
                cssScoped: Boolean(style?.textContent.includes('[data-dcuf-header-gnb-role="root"]'))
                    && !style.textContent.includes('.gnb_bar'),
                rootRole: root?.getAttribute('data-dcuf-header-gnb-role') ?? null,
                navRole: nav?.getAttribute('data-dcuf-header-gnb-role') ?? null,
                listRole: list?.getAttribute('data-dcuf-header-gnb-role') ?? null,
                duplicateStyleIdentity: Boolean(style) && style === document.getElementById('dcuf-header-gnb-style'),
                originalNodes: root === document.querySelector('.gnb_bar') && nav === root?.querySelector('nav.gnb') && list === root?.querySelector('.gnb_list'),
                resources: adapter?.snapshotResources() ?? null,
                visual
            };
        });
        assert.deepEqual({ ...initial, resources: undefined, visual: undefined }, {
            styleCount: 1, styleOwner: 'header-gnb-presenter', cssScoped: true,
            rootRole: 'root', navRole: 'nav', listRole: 'list',
            duplicateStyleIdentity: true, originalNodes: true,
            resources: undefined, visual: undefined
        });
        assert.deepEqual(initial.resources, { activeRoots: 1, mutationSubscribers: 1 });

        await session.page.evaluate(() => {
            const list = document.querySelector('.gnb_bar .gnb_list');
            const replacement = list.cloneNode(true);
            replacement.dataset.fixtureGnbListReplacement = '1';
            window.__dcufGnbOldList = list;
            list.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const list = document.querySelector('.gnb_bar .gnb_list[data-fixture-gnb-list-replacement="1"]');
            return list?.getAttribute('data-dcuf-header-gnb-role') === 'list'
                && !window.__dcufGnbOldList?.hasAttribute('data-dcuf-header-gnb-role');
        });
        await session.page.evaluate(() => {
            const root = document.querySelector('.gnb_bar');
            const replacement = root.cloneNode(true);
            replacement.dataset.fixtureGnbRootReplacement = '1';
            root.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const root = document.querySelector('.gnb_bar[data-fixture-gnb-root-replacement="1"]');
            const old = window.__dcufGnbStyleContract.root;
            return root?.getAttribute('data-dcuf-header-gnb-role') === 'root'
                && root.querySelector('nav.gnb')?.getAttribute('data-dcuf-header-gnb-role') === 'nav'
                && root.querySelector('.gnb_list')?.getAttribute('data-dcuf-header-gnb-role') === 'list'
                && !old?.hasAttribute('data-dcuf-header-gnb-role')
                && !old?.querySelector('nav.gnb')?.hasAttribute('data-dcuf-header-gnb-role');
        });
        const lifecycle = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderGnbHostAdapter;
            const root = document.querySelector('.gnb_bar');
            adapter.dispose();
            const disposed = {
                styleCount: document.querySelectorAll('#dcuf-header-gnb-style').length,
                ownedMarkers: root.querySelectorAll('[data-dcuf-header-gnb-role]').length + Number(root.hasAttribute('data-dcuf-header-gnb-role')),
                resources: adapter.snapshotResources()
            };
            adapter.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            const nav = root.querySelector('nav.gnb');
            const list = root.querySelector('.gnb_list');
            return {
                disposed,
                reconnectedStyleCount: document.querySelectorAll('#dcuf-header-gnb-style').length,
                reconnectedRootRole: root.getAttribute('data-dcuf-header-gnb-role'),
                originalRootRestored: !window.__dcufGnbStyleContract.root.hasAttribute('data-dcuf-header-gnb-role'),
                visual: {
                    rootDisplay: getComputedStyle(root).display,
                    rootBackground: getComputedStyle(root).backgroundColor,
                    navDisplay: getComputedStyle(nav).display,
                    navJustify: getComputedStyle(nav).justifyContent,
                    listDisplay: getComputedStyle(list).display,
                    listWrap: getComputedStyle(list).flexWrap
                }
            };
        });
        assert.deepEqual(lifecycle, {
            disposed: { styleCount: 0, ownedMarkers: 0, resources: { activeRoots: 0, mutationSubscribers: 0 } },
            reconnectedStyleCount: 1, reconnectedRootRole: 'root', originalRootRestored: true,
            visual: initial.visual
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('헤더 셸 CSS는 단일 presenter 소유와 교체·해제 가능한 host 의미 표식을 유지한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 750, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.waitForFunction(() => document.querySelector('.newvisit_list')?.dataset.dcufRecentNavigationBound === '1');
        const initial = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderShellHostAdapter;
            const style = document.getElementById('dcuf-header-shell-style');
            const root = document.querySelector('.dcheader.typea');
            const head = root?.querySelector('.dchead');
            const logo = head?.querySelector('h1.dc_logo');
            const search = head?.querySelector('.wrap_search');
            const topSearch = search?.querySelector('.top_search');
            const links = head?.querySelector('.area_links');
            const form = search?.querySelector('form');
            const input = form?.querySelector('input');
            const submit = form?.querySelector('button[type="submit"]');
            const login = links?.querySelector('a');
            window.__dcufHeaderShellContract = { root, head, logo, search, topSearch, links, form, input, submit, login, style };
            adapter?.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            return {
                styleCount: document.querySelectorAll('#dcuf-header-shell-style').length,
                styleOwner: style?.getAttribute('data-dcuf-style-owner') ?? null,
                cssScoped: Boolean(style?.textContent.includes('[data-dcuf-header-shell-role="root"]')),
                roles: [root, head, logo, search, topSearch, links].map((node) => node?.getAttribute('data-dcuf-header-shell-role') ?? null),
                originalNodes: root === document.querySelector('.dcheader.typea')
                    && form === document.querySelector('.dcheader.typea .wrap_search form')
                    && input === form?.querySelector('input') && submit === form?.querySelector('button[type="submit"]')
                    && login === links?.querySelector('a'),
                resources: adapter?.snapshotResources() ?? null,
                visual: root && head && logo && search && topSearch && links ? {
                    rootBackground: getComputedStyle(root).backgroundColor,
                    headDisplay: getComputedStyle(head).display,
                    logoDisplay: getComputedStyle(logo).display,
                    searchGrow: getComputedStyle(search).flexGrow,
                    topSearchWidth: getComputedStyle(topSearch).width,
                    linksDisplay: getComputedStyle(links).display
                } : null
            };
        });
        assert.deepEqual({ ...initial, resources: undefined, visual: undefined }, {
            styleCount: 1, styleOwner: 'header-shell-presenter', cssScoped: true,
            roles: ['root', 'head', 'logo', 'search-wrap', 'top-search', 'links'],
            originalNodes: true, resources: undefined, visual: undefined
        });
        assert.deepEqual(initial.resources, { activeRoots: 1, mutationSubscribers: 1, utilityToggleListeners: 0 });
        await session.page.evaluate(() => {
            const search = document.querySelector('.dcheader.typea .wrap_search');
            const replacement = search.cloneNode(true);
            replacement.dataset.fixtureHeaderShellSearchReplacement = '1';
            window.__dcufHeaderShellOldSearch = search;
            search.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const search = document.querySelector('[data-fixture-header-shell-search-replacement="1"]');
            return search?.getAttribute('data-dcuf-header-shell-role') === 'search-wrap'
                && search.querySelector('.top_search')?.getAttribute('data-dcuf-header-shell-role') === 'top-search'
                && !window.__dcufHeaderShellOldSearch?.hasAttribute('data-dcuf-header-shell-role');
        });
        await session.page.evaluate(() => {
            const root = document.querySelector('.dcheader.typea');
            const replacement = root.cloneNode(true);
            replacement.dataset.fixtureHeaderShellRootReplacement = '1';
            root.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const root = document.querySelector('[data-fixture-header-shell-root-replacement="1"]');
            const old = window.__dcufHeaderShellContract.root;
            return root?.getAttribute('data-dcuf-header-shell-role') === 'root'
                && root.querySelector('.dchead')?.getAttribute('data-dcuf-header-shell-role') === 'head'
                && root.querySelector('.wrap_search')?.getAttribute('data-dcuf-header-shell-role') === 'search-wrap'
                && !old?.hasAttribute('data-dcuf-header-shell-role')
                && !old?.querySelector('.dchead')?.hasAttribute('data-dcuf-header-shell-role');
        });
        const lifecycle = await session.page.evaluate(() => {
            const adapter = window.__dcufHeaderShellHostAdapter;
            const root = document.querySelector('.dcheader.typea');
            adapter.dispose();
            const disposed = {
                styleCount: document.querySelectorAll('#dcuf-header-shell-style').length,
                ownedMarkers: root.querySelectorAll('[data-dcuf-header-shell-role]').length + Number(root.hasAttribute('data-dcuf-header-shell-role')),
                resources: adapter.snapshotResources()
            };
            adapter.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            return {
                disposed,
                reconnectedStyleCount: document.querySelectorAll('#dcuf-header-shell-style').length,
                reconnectedRootRole: root.getAttribute('data-dcuf-header-shell-role'),
                originalRootRestored: !window.__dcufHeaderShellContract.root.hasAttribute('data-dcuf-header-shell-role'),
                visual: {
                    rootBackground: getComputedStyle(root).backgroundColor,
                    headDisplay: getComputedStyle(root.querySelector('.dchead')).display,
                    logoDisplay: getComputedStyle(root.querySelector('h1.dc_logo')).display,
                    searchGrow: getComputedStyle(root.querySelector('.wrap_search')).flexGrow,
                    topSearchWidth: getComputedStyle(root.querySelector('.top_search')).width,
                    linksDisplay: getComputedStyle(root.querySelector('.area_links')).display
                }
            };
        });
        assert.deepEqual(lifecycle, {
            disposed: { styleCount: 0, ownedMarkers: 0, resources: { activeRoots: 0, mutationSubscribers: 0, utilityToggleListeners: 0 } },
            reconnectedStyleCount: 1, reconnectedRootRole: 'root', originalRootRestored: true,
            visual: initial.visual
        });
        await session.page.evaluate(() => {
            const logo = document.querySelector('.dcheader.typea h1.dc_logo');
            for (const [name, className] of [['primary', 'logo_img'], ['alternate', 'logo_img2'], ['combined', 'logo_img logo_img2']]) {
                const image = document.createElement('img');
                image.className = className;
                image.alt = name;
                image.dataset.fixtureHeaderShellLogo = name;
                image.src = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
                logo.appendChild(image);
            }
        });
        await session.page.waitForFunction(() => document.querySelector('[data-fixture-header-shell-logo="combined"]')?.getAttribute('data-dcuf-header-shell-role') === 'logo-image-both');
        const logoImages = await session.page.evaluate(() => ['primary', 'alternate', 'combined'].map((name) => {
            const image = document.querySelector(`[data-fixture-header-shell-logo="${name}"]`);
            return [image.getAttribute('data-dcuf-header-shell-role'), getComputedStyle(image).height, getComputedStyle(image).display];
        }));
        assert.deepEqual(logoImages, [
            ['logo-image', '22px', 'block'], // Flex brand row blockifies original images.
            ['logo-image-alt', 'auto', 'none'],
            ['logo-image-both', '22px', 'none']
        ]);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('갤러리 page-head CSS는 두 host 헤더의 단일 소유자와 교체·해제 가능한 표식을 유지한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 750, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.waitForFunction(() => document.querySelector('.newvisit_list')?.dataset.dcufRecentNavigationBound === '1');
        const initial = await session.page.evaluate(() => {
            const adapter = window.__dcufGalleryPageHeadHostAdapter;
            const style = document.getElementById('dcuf-gallery-page-head-style');
            const title = document.querySelector('.page_head.fixture-gallery-heading');
            const issue = document.querySelector('.page_head > .fr')?.parentElement;
            const titleLeft = title?.querySelector(':scope > .fl');
            const issueRight = issue?.querySelector(':scope > .fr');
            const form = title?.querySelector('form.gall_search');
            const titleLink = title?.querySelector('h2 a');
            const relation = issueRight?.querySelector('button.relate');
            const guide = issueRight?.querySelector('button.gall_useinfo');
            const more = issueRight?.querySelector('button.fixture-issue-more');
            window.__dcufPageHeadContract = { title, issue, titleLeft, issueRight, form, titleLink, relation, guide, more };
            adapter?.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            const visual = (element) => element ? {
                display: getComputedStyle(element).display,
                justify: getComputedStyle(element).justifyContent,
                align: getComputedStyle(element).alignItems,
                padding: getComputedStyle(element).padding,
                width: getComputedStyle(element).width,
                float: getComputedStyle(element).float,
                marginLeft: getComputedStyle(element).marginLeft,
                afterContent: getComputedStyle(element, '::after').content,
                afterDisplay: getComputedStyle(element, '::after').display,
            } : null;
            return {
                styleCount: document.querySelectorAll('#dcuf-gallery-page-head-style').length,
                styleOwner: style?.getAttribute('data-dcuf-style-owner') ?? null,
                cssScoped: Boolean(style?.textContent.includes('[data-dcuf-gallery-page-head-role="root"]')),
                roles: [title, titleLeft, issue, issueRight].map((element) => element?.getAttribute('data-dcuf-gallery-page-head-role') ?? null),
                originalNodes: title === form?.closest('.page_head') && issue === relation?.closest('.page_head')
                    && titleLink === title?.querySelector('h2 a') && guide === issueRight?.querySelector('.gall_useinfo')
                    && more === issueRight?.querySelector('.fixture-issue-more'),
                resources: adapter?.snapshotResources() ?? null,
                visual: { title: visual(title), titleLeft: visual(titleLeft), issue: visual(issue), issueRight: visual(issueRight) }
            };
        });
        assert.deepEqual({ ...initial, resources: undefined, visual: undefined }, {
            styleCount: 1, styleOwner: 'gallery-page-head-presenter', cssScoped: true,
            roles: ['root', 'left', 'root', 'right'], originalNodes: true,
            resources: undefined, visual: undefined
        });
        assert.deepEqual(initial.resources, { activeRoots: 2, mutationSubscribers: 1 });

        await session.page.evaluate(() => {
            const child = document.createElement('div');
            child.className = 'fl fr';
            child.style.display = 'none';
            child.dataset.fixturePageHeadBothRoles = '1';
            document.querySelector('.page_head.fixture-gallery-heading').appendChild(child);
        });
        await session.page.waitForFunction(() => document.querySelector('[data-fixture-page-head-both-roles="1"]')
            ?.getAttribute('data-dcuf-gallery-page-head-role') === 'both');
        const overlap = await session.page.evaluate(() => {
            const child = document.querySelector('[data-fixture-page-head-both-roles="1"]');
            const computed = getComputedStyle(child);
            const result = {
                role: child.getAttribute('data-dcuf-gallery-page-head-role'),
                display: computed.display,
                float: computed.float,
                marginLeft: computed.marginLeft,
                alignItems: computed.alignItems,
                gap: computed.gap,
            };
            child.remove();
            return result;
        });
        assert.deepEqual(overlap, {
            role: 'both', display: 'none', float: 'none', marginLeft: '0px', alignItems: 'center', gap: '8px'
        });

        await session.page.evaluate(() => {
            const title = document.querySelector('.page_head.fixture-gallery-heading');
            const replacement = title.cloneNode(true);
            replacement.dataset.fixturePageHeadTitleReplacement = '1';
            title.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const title = document.querySelector('[data-fixture-page-head-title-replacement="1"]');
            return title?.getAttribute('data-dcuf-gallery-page-head-role') === 'root'
                && title.querySelector(':scope > .fl')?.getAttribute('data-dcuf-gallery-page-head-role') === 'left'
                && !window.__dcufPageHeadContract.title?.hasAttribute('data-dcuf-gallery-page-head-role');
        });
        await session.page.evaluate(() => {
            const issue = document.querySelector('.page_head > .fr')?.parentElement;
            const replacement = issue.cloneNode(true);
            replacement.dataset.fixturePageHeadIssueReplacement = '1';
            issue.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const issue = document.querySelector('[data-fixture-page-head-issue-replacement="1"]');
            return issue?.getAttribute('data-dcuf-gallery-page-head-role') === 'root'
                && issue.querySelector(':scope > .fr')?.getAttribute('data-dcuf-gallery-page-head-role') === 'right'
                && !window.__dcufPageHeadContract.issue?.hasAttribute('data-dcuf-gallery-page-head-role');
        });
        const lifecycle = await session.page.evaluate(() => {
            const adapter = window.__dcufGalleryPageHeadHostAdapter;
            const title = document.querySelector('.page_head.fixture-gallery-heading');
            const issue = document.querySelector('[data-fixture-page-head-issue-replacement="1"]');
            adapter.dispose();
            const disposed = {
                styleCount: document.querySelectorAll('#dcuf-gallery-page-head-style').length,
                ownedMarkers: document.querySelectorAll('[data-dcuf-gallery-page-head-role]').length,
                resources: adapter.snapshotResources()
            };
            adapter.connect(document, { runtimeCoordinator: window.__dcufRuntimeCoordinator });
            return {
                disposed,
                reconnectedStyleCount: document.querySelectorAll('#dcuf-gallery-page-head-style').length,
                roles: [title, title.querySelector(':scope > .fl'), issue, issue.querySelector(':scope > .fr')]
                    .map((element) => element.getAttribute('data-dcuf-gallery-page-head-role')),
                originalRootsRestored: !window.__dcufPageHeadContract.title.hasAttribute('data-dcuf-gallery-page-head-role')
                    && !window.__dcufPageHeadContract.issue.hasAttribute('data-dcuf-gallery-page-head-role'),
                visual: {
                    title: { display: getComputedStyle(title).display, afterContent: getComputedStyle(title, '::after').content },
                    issue: { display: getComputedStyle(issue).display, afterContent: getComputedStyle(issue, '::after').content }
                }
            };
        });
        assert.deepEqual(lifecycle, {
            disposed: { styleCount: 0, ownedMarkers: 0, resources: { activeRoots: 0, mutationSubscribers: 0 } },
            reconnectedStyleCount: 1, roles: ['root', 'left', 'root', 'right'], originalRootsRestored: true,
            visual: {
                title: { display: initial.visual.title.display, afterContent: initial.visual.title.afterContent },
                issue: { display: initial.visual.issue.display, afterContent: initial.visual.issue.afterContent }
            }
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('글 미리보기는 정밀 마우스 400ms 대기와 단일 요청 취소 계약을 지킨다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: true } },
        viewport: { width: 1280, height: 900 }
    });
    try {
        await session.page.route('**/board/view?id=test&no=*', async (route) => {
            const no = new URL(route.request().url()).searchParams.get('no');
            await new Promise((resolve) => setTimeout(resolve, 700));
            const dataImage = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
            const longBody = Array.from({ length: 80 }, (_, index) => `<p>스크롤 본문 ${index}</p>`).join('');
            const images = Array.from({ length: 5 }, (_, index) => `<img src="/images/loading.gif" data-original="${dataImage}" alt="본문 이미지 ${index}">`).join('');
            await route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><div class="writing_view_box"><div class="write_div">본문-${no}${images}${longBody}</div></div>` });
        });
        await session.goto('/board/lists?id=test');
        const links = session.page.locator('.custom-post-item:visible a.post-title-link');
        await links.nth(0).hover();
        await session.page.waitForTimeout(300);
        assert.equal(await session.page.locator('#dcuf-post-preview').count(), 0, '400ms 전에는 hover 미리보기를 열지 않아야 한다');
        await session.page.waitForTimeout(150);
        assert.equal(await session.page.locator('#dcuf-post-preview').count(), 0, '본문이 준비될 때까지 패널을 표시하지 않는다');
        await session.page.mouse.move(1240, 860);
        await session.page.waitForTimeout(750);
        assert.equal(await session.page.locator('#dcuf-post-preview').count(), 0, '떠난 제목의 늦은 응답은 패널을 열지 않는다');

        await links.nth(0).hover();
        await session.page.waitForSelector('#dcuf-post-preview');
        assert.match(await session.page.locator('#dcuf-post-preview .dcuf-preview-body').textContent(), /본문-/);
        const initialSize = await session.page.locator('#dcuf-post-preview').evaluate(panel => [panel.offsetWidth, panel.offsetHeight]);
        const titleBox = await links.nth(0).boundingBox();
        const gapY = Math.max(12, Math.ceil(titleBox.height) + 4);
        for (const [xPart, yPart] of [[.25, .25], [.75, .75]]) {
            const x = titleBox.x + titleBox.width * xPart;
            const y = titleBox.y + titleBox.height * yPart;
            await session.page.mouse.move(x, y);
            await session.page.waitForFunction(({x, y, gapY}) => {
                const box = document.getElementById('dcuf-post-preview')?.getBoundingClientRect();
                return box && Math.abs(box.left - x - 12) < 2
                    && (Math.abs(box.top - y - gapY) < 2 || Math.abs(y - box.bottom - gapY) < 2);
            }, {x, y, gapY}, {timeout: 1500});
            assert.deepEqual(await session.page.locator('#dcuf-post-preview').evaluate(panel => [panel.offsetWidth, panel.offsetHeight]), initialSize);
        }
        const panelBox = await session.page.locator('#dcuf-post-preview').boundingBox();
        await session.page.mouse.move(panelBox.x + Math.min(80, panelBox.width / 2), panelBox.y + Math.min(80, panelBox.height / 2));
        await session.page.waitForTimeout(380);
        assert.equal(await session.page.locator('#dcuf-post-preview').count(), 1, '제목에서 패널로 이동하는 320ms 통로 안에서는 닫히면 안 된다');
        await session.page.waitForFunction(() => /본문-/.test(document.querySelector('#dcuf-post-preview .dcuf-preview-body')?.textContent || ''));
        const scrollContract = await session.page.evaluate(() => {
            const body = document.querySelector('#dcuf-post-preview .dcuf-preview-body');
            body.scrollTop = body.scrollHeight;
            return { scrollable: body.scrollHeight > body.clientHeight, scrollTop: body.scrollTop, loadingPlaceholders: Array.from(body.querySelectorAll('img')).filter((image) => /loading\.gif/i.test(image.src)).length };
        });
        assert.equal(scrollContract.scrollable, true, '긴 미리보기 본문은 패널 내부에서 스크롤되어야 한다');
        assert.equal(scrollContract.scrollTop > 0, true);
        assert.equal(scrollContract.loadingPlaceholders, 0, '호스트 loading.gif보다 실제 lazy 이미지 주소를 우선해야 한다');
        const originalPanel = await session.page.locator('#dcuf-post-preview').elementHandle();
        const originalUrl = await links.nth(0).evaluate(link => link.href);
        const finalUrl = await links.nth(2).evaluate(link => link.href);
        await links.nth(1).hover({ position: { x: 3, y: 5 } });
        await session.page.waitForFunction(() => Boolean(window.__dcufMobileConvenienceModule._previewRequest));
        assert.equal(await originalPanel.getAttribute('data-source-url'), originalUrl, 'Pending handoff keeps the original preview visible');
        await links.nth(2).hover({ position: { x: 3, y: 5 } });
        await session.page.waitForFunction(url => document.getElementById('dcuf-post-preview')?.dataset.sourceUrl === url, finalUrl);
        assert.deepEqual(await originalPanel.evaluate(panel => {
            const body = panel.querySelector('.dcuf-preview-body');
            return { size: [panel.offsetWidth, panel.offsetHeight], href: panel.querySelector('.dcuf-preview-head a').href, scroll: body.scrollTop };
        }), { size: initialSize, href: finalUrl, scroll: 0 }, 'Only the latest title replaces content in the same panel');
        await session.page.mouse.move(4, 4);
        await session.page.locator('#dcuf-post-preview').waitFor({ state: 'detached' });

        await session.page.evaluate(() => {
            const visible = Array.from(document.querySelectorAll('.custom-post-item a.post-title-link')).filter((link) => getComputedStyle(link.closest('.custom-post-item')).display !== 'none');
            window.__dcufMobileConvenienceModule._previewCache.clear();
            window.__dcufMobileConvenienceModule.openPreview(visible[0].href, '느린 요청', { mobile: false, x: 20, y: 20 });
            window.__dcufMobileConvenienceModule.openPreview(visible[1].href, '최신 요청', { mobile: false, x: 40, y: 40 });
        });
        await session.page.waitForFunction(() => /본문-/.test(document.querySelector('#dcuf-post-preview .dcuf-preview-body')?.textContent || ''));
        const title = await session.page.locator('#dcuf-post-preview .dcuf-preview-head strong').textContent();
        assert.equal(title, '최신 요청', '이전 요청은 취소되고 마지막 요청 패널만 남아야 한다');
    } finally { await session.close(); }
});

mobileTest('글 미리보기 패널은 좁은 visual viewport 안에 고정되고 테마 토큰을 사용한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: true } },
        viewport: { width: 640, height: 480 }
    });
    try {
        await session.goto('/board/lists?id=test');
        await session.page.evaluate(() => {
            const link = Array.from(document.querySelectorAll('.custom-post-item a.post-title-link')).find((item) => getComputedStyle(item.closest('.custom-post-item')).display !== 'none');
            window.__dcufMobileConvenienceModule.openPreview(link.href, link.textContent, { mobile: false, x: innerWidth - 2, y: innerHeight - 2, link });
        });
        await session.page.waitForSelector('#dcuf-post-preview');
        const geometry = await session.page.evaluate(() => {
            const panel = document.querySelector('#dcuf-post-preview');
            const rect = panel.getBoundingClientRect();
            const viewport = window.visualViewport;
            const left = viewport?.offsetLeft || 0;
            const top = viewport?.offsetTop || 0;
            const right = left + (viewport?.width || innerWidth);
            const bottom = top + (viewport?.height || innerHeight);
            const css = getComputedStyle(panel);
            return {
                inViewport: rect.left >= left - 1 && rect.top >= top - 1 && rect.right <= right + 1 && rect.bottom <= bottom + 1,
                maxHeight: parseFloat(css.maxHeight),
                usesThemeSurface: css.backgroundImage !== 'none' || css.backgroundColor !== 'rgba(0, 0, 0, 0)',
                titleFontSize: parseFloat(getComputedStyle(panel.querySelector('.dcuf-preview-head strong')).fontSize),
                bodyFontSize: parseFloat(getComputedStyle(panel.querySelector('.dcuf-preview-body')).fontSize),
                articleTitleFontSize: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dcuf-article-title-font-size')),
                articleBodyFontSize: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dcuf-article-body-font-size')),
                bodyOverflow: getComputedStyle(panel.querySelector('.dcuf-preview-body')).overflowY
            };
        });
        assert.equal(geometry.inViewport, true, JSON.stringify(geometry));
        assert.equal(geometry.maxHeight <= 456, true);
        assert.equal(geometry.usesThemeSurface, true);
        assert.equal(geometry.titleFontSize, geometry.articleTitleFontSize, '미리보기 제목은 본문 페이지 제목 확대값을 공유해야 한다');
        assert.equal(geometry.bodyFontSize, geometry.articleBodyFontSize, '미리보기 본문은 본문 페이지 글자 확대값을 공유해야 한다');
        assert.equal(geometry.bodyOverflow, 'auto');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('글 미리보기는 목록 교체 때 전역 스크롤 취소 리스너를 교체한다', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: true } }
    });
    try {
        await session.goto('/board/lists?id=test');
        const contract = await session.page.evaluate(() => {
            const module = window.__dcufMobileConvenienceModule;
            const previous = module._previewWindowScrollHandler;
            const nativeRemove = window.removeEventListener;
            let removedPrevious = 0;
            window.removeEventListener = function (type, handler, options) {
                if (type === 'scroll' && handler === previous) removedPrevious += 1;
                return nativeRemove.call(this, type, handler, options);
            };
            const replacement = document.createElement('div');
            replacement.className = 'custom-mobile-list';
            document.body.appendChild(replacement);
            module.bindPreview(replacement);
            window.removeEventListener = nativeRemove;
            return { removedPrevious, replaced: previous !== module._previewWindowScrollHandler };
        });
        assert.equal(contract.removedPrevious, 1);
        assert.equal(contract.replaced, true);
    } finally { await session.close(); }
});

mobileTest('초안은 TTL·용량·민감정보 제외·성공 전 보존 계약을 지킨다', 'write', async ({ browser, server }) => {
    server.reset();
    const draftId = 'fixture-draft';
    const initialDraft = { version: 1, galleries: { 'mgallery:test': [{ id: draftId, subject: '복구 제목', bodyHtml: '<p>복구 본문</p>', headtext: '질문', savedAt: Date.now(), pendingSubmit: false }] } };
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.drafts]: initialDraft },
        gmBehavior: { writeDelayByKey: { [storageKeys.drafts]: 150 } },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        await session.page.waitForFunction(() => document.querySelector('#subject')?.value === '복구 제목');
        assert.equal(await session.page.locator('.note-editable').textContent(), '복구 본문');
        await session.page.locator('#name').fill('저장금지닉');
        await session.page.locator('#password').fill('저장금지비밀번호');
        await session.page.locator('#code').fill('저장금지캡차');
        await session.page.locator('#subject').fill('보존 제목');
        await session.page.locator('.note-editable').fill('보존 본문');
        await session.page.waitForTimeout(950);
        const contracts = await session.page.evaluate(async () => {
            const module = window.__dcufMobileConvenienceModule;
            const old = module.normalizeDraftStore({ version: 1, galleries: { 'mgallery:test': [{ id: 'old', subject: 'old', bodyHtml: '', headtext: '', savedAt: Date.now() - module.DRAFT_TTL - 1 }] } });
            const tooLarge = await module.upsertDraft('mgallery:test', { id: 'large', subject: '', bodyHtml: 'x'.repeat(module.DRAFT_MAX_BYTES + 10), headtext: '', savedAt: Date.now(), pendingSubmit: false });
            const stored = window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1;
            return { oldCount: old.galleries['mgallery:test']?.length || 0, tooLarge, serialized: JSON.stringify(stored) };
        });
        assert.equal(contracts.oldCount, 0);
        assert.equal(contracts.tooLarge.reason, 'too-large');
        assert.equal(contracts.serialized.includes('저장금지닉'), false);
        assert.equal(contracts.serialized.includes('저장금지비밀번호'), false);
        assert.equal(contracts.serialized.includes('저장금지캡차'), false);
        await session.page.evaluate(() => {
            window.__dcufSubmitEvents = 0;
            document.addEventListener('submit', (event) => {
                if (event.target?.matches?.('form#write')) window.__dcufSubmitEvents += 1;
            }, true);
        });
        await session.page.locator('#write-submit').click();
        await session.page.waitForFunction(() => document.querySelector('form#write')?.dataset.submitStatus === 'done');
        await session.page.waitForFunction(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1?.galleries?.['mgallery:test']?.[0]?.pendingSubmit === true);
        const pendingState = await session.page.evaluate(() => {
            const snapshot = window.__dcufTestbedGM.snapshot();
            const pendingWrite = [...snapshot.writes].reverse().find((entry) => entry.key === 'dcuf_mobile_write_drafts_v1' && entry.value?.galleries?.['mgallery:test']?.[0]?.pendingSubmit === true);
            return {
                pending: snapshot.values.dcuf_mobile_write_drafts_v1.galleries['mgallery:test'][0].pendingSubmit,
                pendingWriteTs: pendingWrite?.ts || 0,
                submitEvents: window.__dcufSubmitEvents,
                markerVersion: JSON.parse(sessionStorage.getItem('dcuf:pending-submit:v1') || 'null')?.version || 0
            };
        });
        const pending = pendingState.pending;
        assert.equal(pending, true, '성공 이동 전에는 초안을 지우지 않아야 한다');
        assert.equal(pendingState.submitEvents, 1, '한 번의 클릭은 공식 submit 이벤트도 정확히 한 번만 발생시켜야 한다');
        assert.equal(pendingState.markerVersion, 2, '첫 공식 submit 이벤트에서 성공 이동용 표식을 남겨야 한다');
        assert.equal(pendingState.pendingWriteTs > 0, true);
        await session.goto('/mgallery/board/view?id=test&no=9001');
        const remaining = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1.galleries['mgallery:test'] || []);
        assert.equal(remaining.some((draft) => draft.id === draftId), false, '같은 갤러리 본문 성공 이동 뒤에만 제출 초안을 지워야 한다');

        await session.page.evaluate(async () => {
            await GM_setValue('dcuf_mobile_write_drafts_v1', { version: 1, galleries: { 'mgallery:test': [{ id: 'fast-success', subject: '빠른 성공', bodyHtml: '<p>빠른 성공</p>', headtext: '40', savedAt: Date.now(), pendingSubmit: false }] } });
            window.__dcufMobileConvenienceModule._draftStoreCache = null;
            sessionStorage.setItem('dcuf:pending-submit:v1', JSON.stringify({ version: 2, galleryKey: 'mgallery:test', draftId: 'fast-success', submittedAt: Date.now() }));
            await window.__dcufMobileConvenienceModule.confirmPendingDraftOnView();
        });
        const fastSuccess = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1.galleries['mgallery:test'] || []);
        assert.equal(fastSuccess.some((draft) => draft.id === 'fast-success'), false, '성공 이동이 저장 완료보다 빨라도 v2 제출 표식의 초안은 남기지 않아야 한다');

        await session.page.evaluate(async () => {
            await GM_setValue('dcuf_mobile_write_drafts_v1', { version: 1, galleries: {} });
            window.__dcufMobileConvenienceModule._draftStoreCache = null;
            sessionStorage.setItem('dcuf:pending-submit:v1', JSON.stringify({ version: 2, galleryKey: 'mgallery:test', draftId: 'late-success', submittedAt: Date.now() }));
            await window.__dcufMobileConvenienceModule.confirmPendingDraftOnView();
            window.setTimeout(() => void GM_setValue('dcuf_mobile_write_drafts_v1', {
                version: 1,
                galleries: { 'mgallery:test': [{ id: 'late-success', subject: '늦은 저장', bodyHtml: '<p>늦은 저장</p>', headtext: '40', savedAt: Date.now(), pendingSubmit: true }] }
            }), 60);
        });
        await session.page.waitForTimeout(1050);
        const lateSuccess = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1.galleries['mgallery:test'] || []);
        assert.equal(lateSuccess.some((draft) => draft.id === 'late-success'), false, '성공 화면의 초기 삭제 뒤 늦은 저장이 끝나도 제출 초안이 되살아나면 안 된다');
        await session.page.evaluate(async () => {
            await GM_setValue('dcuf_mobile_write_drafts_v1', { version: 1, galleries: { 'mgallery:test': [{ id: 'not-pending', subject: '보존', bodyHtml: '<p>보존</p>', headtext: '40', savedAt: Date.now(), pendingSubmit: false }] } });
            window.__dcufMobileConvenienceModule._draftStoreCache = null;
            sessionStorage.setItem('dcuf:pending-submit:v1', JSON.stringify({ galleryKey: 'mgallery:test', draftId: 'not-pending', submittedAt: Date.now() }));
        });
        await session.page.evaluate(async () => {
            history.pushState({}, '', '/mgallery/board/view?id=test&no=9002');
            await window.__dcufMobileConvenienceModule.confirmPendingDraftOnView();
        });
        const nonPending = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1.galleries['mgallery:test'] || []);
        assert.equal(nonPending.some((draft) => draft.id === 'not-pending'), true, 'a stale marker must not delete a non-pending draft');
    } finally { await session.close(); }
});

mobileTest('공식 제출 뒤 글쓰기에서 목록으로 이동하면 해당 초안만 정리한다', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 844 }
    });
    try {
        const navigateByFixtureLink = async (href) => {
            await session.page.evaluate((target) => {
                const link = document.createElement('a');
                link.id = 'fixture-draft-navigation';
                link.href = target;
                link.textContent = 'fixture navigation';
                document.body.appendChild(link);
            }, href);
            await Promise.all([
                session.page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
                session.page.locator('#fixture-draft-navigation').click()
            ]);
            await session.page.waitForFunction(() => document.documentElement.classList.contains('script-ui-ready'));
            await session.page.waitForTimeout(180);
        };
        await session.goto('/board/write/?id=test');
        await session.page.waitForFunction(() => document.querySelector('form#write')?._dcufDraftController);
        await session.page.evaluate(async () => {
            await GM_setValue('dcuf_mobile_write_drafts_v1', {
                version: 1,
                galleries: { 'board:test': [{ id: 'list-success', subject: '제출 제목', bodyHtml: '<p>제출 본문</p>', headtext: '', savedAt: Date.now(), pendingSubmit: false }] }
            });
            sessionStorage.setItem('dcuf:pending-submit:v1', JSON.stringify({ version: 2, galleryKey: 'board:test', draftId: 'list-success', submittedAt: Date.now() }));
        });
        await navigateByFixtureLink('/board/lists/?id=test');
        const successState = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1?.galleries?.['board:test'] || []);
        assert.equal(successState.some((draft) => draft.id === 'list-success'), false, '글쓰기에서 목록으로 이어진 v2 성공 이동은 제출 초안을 지워야 한다');

        await session.goto('/board/view/?id=test&no=1001');
        await session.page.evaluate(async () => {
            await GM_setValue('dcuf_mobile_write_drafts_v1', {
                version: 1,
                galleries: { 'board:test': [{ id: 'ordinary-list', subject: '보존 제목', bodyHtml: '<p>보존 본문</p>', headtext: '', savedAt: Date.now(), pendingSubmit: false }] }
            });
            sessionStorage.setItem('dcuf:pending-submit:v1', JSON.stringify({ version: 2, galleryKey: 'board:test', draftId: 'ordinary-list', submittedAt: Date.now() }));
        });
        await navigateByFixtureLink('/board/lists/?id=test');
        const ordinaryState = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1?.galleries?.['board:test'] || []);
        assert.equal(ordinaryState.some((draft) => draft.id === 'ordinary-list'), true, '본문에서 목록으로 이동한 경우에는 제출 초안을 임의로 지우면 안 된다');
    } finally { await session.close(); }
});

mobileTest('글쓰기 본문 초안은 동적 에디터 입력 직후 새로고침해도 복구한다', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        await session.page.waitForFunction(() => document.querySelector('form#write')?._dcufDraftController);
        await session.page.locator('[data-action="write-rerender-editor"]').click();
        await session.page.locator('#subject').fill('새로고침 제목');
        await session.page.locator('.note-editable').fill('새로고침 직전 본문');
        await session.page.waitForTimeout(60);
        await session.page.reload({ waitUntil: 'domcontentloaded' });
        await session.page.waitForFunction(() => document.querySelector('#subject')?.value === '새로고침 제목'
            && document.querySelector('.note-editable')?.textContent === '새로고침 직전 본문');
        const restored = await session.page.evaluate(() => ({
            subject: document.querySelector('#subject')?.value || '',
            body: document.querySelector('.note-editable')?.textContent || '',
            stored: window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1?.galleries?.['mgallery:test']?.[0] || null
        }));
        assert.equal(restored.subject, '새로고침 제목');
        assert.equal(restored.body, '새로고침 직전 본문');
        assert.equal(restored.stored?.bodyHtml.includes('새로고침 직전 본문'), true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('site write guide is never stored or restored as draft body', 'write', async ({ browser, server }) => {
    const guideHtml = '<div class="wrt_guide_preview_inn" contenteditable="false">AI guide<br>Read the rules</div>';
    const mixedSession = await createTestPage(browser, server.baseUrl, {
        storage: {
            ...noStatsStorage,
            [storageKeys.drafts]: {
                version: 1,
                galleries: {
                    'board:test': [{
                        id: 'legacy-guide-mixed', subject: 'legacy title',
                        bodyHtml: `${guideHtml}<p>user body</p>`, headtext: '',
                        savedAt: Date.now(), pendingSubmit: false
                    }]
                }
            }
        },
        viewport: { width: 390, height: 844 }
    });
    try {
        await mixedSession.goto('/board/write/?id=test&guide=1');
        await mixedSession.page.waitForFunction(() => document.querySelector('#subject')?.value === 'legacy title');
        const restored = await mixedSession.page.evaluate(() => ({
            body: document.querySelector('.note-editable')?.textContent || '',
            guideCount: document.querySelectorAll('.note-editable .wrt_guide_preview_inn').length,
            editable: document.querySelector('.note-editable')?.getAttribute('contenteditable')
        }));
        assert.equal(restored.body, 'user body', 'legacy draft should retain only user-authored body');
        assert.equal(restored.guideCount, 0, 'site-owned guide must be removed while restoring a legacy draft');
        assert.equal(restored.editable, 'true');

        await mixedSession.page.locator('.note-editable').fill('replacement body');
        await mixedSession.page.waitForTimeout(950);
        const stored = await mixedSession.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1.galleries['board:test'][0]);
        assert.equal(stored.bodyHtml.includes('wrt_guide_preview_inn'), false, 'a subsequent save must clean the persisted legacy draft');
        assert.equal(stored.bodyHtml.includes('replacement body'), true);
    } finally { await mixedSession.close(); }

    const guideOnlySession = await createTestPage(browser, server.baseUrl, {
        storage: {
            ...noStatsStorage,
            [storageKeys.drafts]: {
                version: 1,
                galleries: {
                    'board:test': [{
                        id: 'legacy-guide-only', subject: 'guide-only title',
                        bodyHtml: guideHtml, headtext: '', savedAt: Date.now(), pendingSubmit: false
                    }]
                }
            }
        },
        viewport: { width: 390, height: 844 }
    });
    try {
        await guideOnlySession.goto('/board/write/?id=test&guide=1');
        await guideOnlySession.page.waitForFunction(() => document.querySelector('#subject')?.value === 'guide-only title');
        assert.equal(await guideOnlySession.page.locator('.note-editable').textContent(), '', 'guide-only legacy body should restore as an empty editable body');
        await guideOnlySession.page.locator('.note-editable').fill('new writable body');
        await guideOnlySession.page.waitForTimeout(950);
        const stored = await guideOnlySession.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1.galleries['board:test'][0]);
        assert.equal(stored.bodyHtml.includes('new writable body'), true, 'the cleaned editor must accept and save new body text');
        assert.equal(stored.bodyHtml.includes('wrt_guide_preview_inn'), false);
    } finally { await guideOnlySession.close(); }

    const freshSession = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 844 }
    });
    try {
        await freshSession.goto('/board/write/?id=test&guide=1');
        await freshSession.page.waitForFunction(() => document.querySelector('form#write')?._dcufDraftController);
        await freshSession.page.locator('#subject').fill('fresh title');
        await freshSession.page.waitForTimeout(950);
        const titleOnly = await freshSession.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1.galleries['board:test'][0]);
        assert.equal(titleOnly.bodyHtml.trim(), '', 'the untouched live guide must not become a newly saved body');

        await freshSession.page.evaluate(() => {
            const editor = document.querySelector('.note-editable');
            editor.insertAdjacentHTML('beforeend', '<p>fresh user body</p>');
            editor.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'fresh user body' }));
        });
        await freshSession.page.waitForTimeout(950);
        const withBody = await freshSession.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1.galleries['board:test'][0]);
        assert.equal(withBody.bodyHtml.includes('fresh user body'), true);
        assert.equal(withBody.bodyHtml.includes('wrt_guide_preview_inn'), false, 'mixed live content should retain user text without the guide');
    } finally { await freshSession.close(); }
});

mobileTest('글쓰기: draft host adapter는 중복 연결·해제·폼 교체 자원을 대칭 보존한다', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 430, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const initial = await session.page.evaluate(async () => {
            const adapter = window.__dcufWriteDraftHostAdapter;
            if (!adapter) return { missing: true };
            const form = document.querySelector('form#write');
            await window.__dcufMobileConvenienceModule.attachDraftForm(form);
            const snapshot = adapter.snapshot();
            const resources = adapter.snapshotResources();
            await window.__dcufMobileConvenienceModule.attachDraftForm(form);
            return {
                missing: false,
                snapshot,
                resources,
                duplicateResources: adapter.snapshotResources(),
                frozen: Object.isFrozen(snapshot) && Object.isFrozen(resources),
                serialized: JSON.parse(JSON.stringify(snapshot)),
                marker: form.getAttribute('data-dcuf-write-draft-host'),
                legacyMarker: form.getAttribute('data-dcuf-draft-bound'),
                controller: Boolean(form._dcufDraftController),
            };
        });
        assert.equal(initial.missing, false, 'write draft adapter must be built into the guarded runtime');
        assert.equal(initial.snapshot.surface, 'write-draft-host');
        assert.equal(initial.snapshot.connected, true);
        assert.equal(initial.snapshot.ready, true);
        assert.equal(initial.frozen, true);
        assert.deepEqual(initial.serialized, initial.snapshot);
        assert.deepEqual(initial.duplicateResources, initial.resources, 'duplicate attach must not add lifecycle owners');
        assert.deepEqual(initial.resources, {
            activeForms: 1,
            listeners: 7,
            timers: 0,
            mutationSubscribers: 0,
            observers: 0,
        }, JSON.stringify(initial));
        assert.equal(initial.marker, 'connected');
        assert.equal(initial.legacyMarker, '1');
        assert.equal(initial.controller, true);

        await session.page.locator('#subject').fill('draft lifecycle');
        await session.page.waitForFunction(() => window.__dcufWriteDraftHostAdapter.snapshotResources().timers === 1);
        await session.page.waitForFunction(() => window.__dcufWriteDraftHostAdapter.snapshotResources().timers === 0, null, { timeout: 2500 });

        const roundTrip = await session.page.evaluate(async () => {
            const adapter = window.__dcufWriteDraftHostAdapter;
            const form = document.querySelector('form#write');
            const controller = form._dcufDraftController;
            adapter.dispose();
            const disposed = {
                snapshot: adapter.snapshot(),
                resources: adapter.snapshotResources(),
                marker: form.getAttribute('data-dcuf-write-draft-host'),
                legacyMarker: form.getAttribute('data-dcuf-draft-bound'),
                controller: form._dcufDraftController || null,
            };
            await window.__dcufMobileConvenienceModule.attachDraftForm(form);
            adapter.closeBanner();
            return {
                disposed,
                reconnected: adapter.snapshot(),
                reconnectedResources: adapter.snapshotResources(),
                controllerReplaced: controller !== form._dcufDraftController,
            };
        });
        assert.equal(roundTrip.disposed.snapshot.connected, false);
        assert.deepEqual(roundTrip.disposed.resources, {
            activeForms: 0,
            listeners: 0,
            timers: 0,
            mutationSubscribers: 0,
            observers: 0,
        });
        assert.equal(roundTrip.disposed.marker, null);
        assert.equal(roundTrip.disposed.legacyMarker, null);
        assert.equal(roundTrip.disposed.controller, null);
        assert.equal(roundTrip.reconnected.connected, true);
        assert.equal(roundTrip.reconnected.ready, true);
        assert.deepEqual(roundTrip.reconnectedResources, initial.resources);
        assert.equal(roundTrip.controllerReplaced, true);

        await session.page.evaluate(() => {
            const current = document.querySelector('form#write');
            const replacement = current.cloneNode(true);
            replacement.dataset.fixtureDraftFormReplacement = '1';
            window.__dcufDetachedDraftForm = current;
            current.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => {
            const form = document.querySelector('form#write[data-fixture-draft-form-replacement="1"]');
            const snapshot = window.__dcufWriteDraftHostAdapter?.snapshot();
            return form?._dcufDraftController && snapshot?.connected && snapshot?.ready && snapshot?.rootReplaced;
        });
        const replacement = await session.page.evaluate(() => {
            window.__dcufWriteDraftHostAdapter.closeBanner();
            return {
                currentMarker: document.querySelector('form#write')?.getAttribute('data-dcuf-write-draft-host'),
                currentLegacyMarker: document.querySelector('form#write')?.getAttribute('data-dcuf-draft-bound'),
                detachedMarker: window.__dcufDetachedDraftForm?.getAttribute('data-dcuf-write-draft-host'),
                detachedLegacyMarker: window.__dcufDetachedDraftForm?.getAttribute('data-dcuf-draft-bound'),
                detachedController: window.__dcufDetachedDraftForm?._dcufDraftController || null,
                snapshot: window.__dcufWriteDraftHostAdapter.snapshot(),
                resources: window.__dcufWriteDraftHostAdapter.snapshotResources(),
            };
        });
        assert.equal(replacement.currentMarker, 'connected');
        assert.equal(replacement.currentLegacyMarker, '1');
        assert.equal(replacement.detachedMarker, null);
        assert.equal(replacement.detachedLegacyMarker, null);
        assert.equal(replacement.detachedController, null);
        assert.equal(replacement.snapshot.rootReplaced, true);
        assert.deepEqual(replacement.resources, initial.resources);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('글쓰기: draft GM write 실패 뒤 큐가 복구되고 마지막 사용자 입력이 승리한다', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        gmBehavior: { rejectWriteOnceKeys: [storageKeys.drafts] },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        await session.page.locator('#subject').fill('first rejected title');
        await session.page.locator('.note-editable').fill('first rejected body');
        const first = await session.page.evaluate(async () => {
            const controller = document.querySelector('form#write')?._dcufDraftController;
            try {
                await controller.saveNow(false);
                return { rejected: false, message: '' };
            } catch (error) {
                return { rejected: true, message: String(error?.message || error) };
            }
        });
        assert.equal(first.rejected, true);
        assert.equal(first.message.includes('GM_setValue rejected once'), true);

        await session.page.locator('#subject').fill('latest winning title');
        await session.page.locator('.note-editable').fill('latest winning body');
        const recovered = await session.page.evaluate(async () => {
            const controller = document.querySelector('form#write')?._dcufDraftController;
            const result = await controller.saveNow(false);
            const store = window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1;
            return {
                result,
                draft: store?.galleries?.['mgallery:test']?.[0] || null,
                resources: window.__dcufWriteDraftHostAdapter.snapshotResources(),
            };
        });
        assert.equal(recovered.result.saved, true);
        assert.equal(recovered.draft.subject, 'latest winning title');
        assert.equal(recovered.draft.bodyHtml.includes('latest winning body'), true);
        assert.equal(recovered.draft.bodyHtml.includes('first rejected body'), false);
        assert.equal(recovered.draft.pendingSubmit, false);
        assert.equal(recovered.resources.timers, 0);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('빠른 글쓰기는 설정·플로팅 메뉴·런타임에서 제거되고 기존 저장값만 무시한다', 'functional', async ({ browser, server }) => {
    const staleSettings = { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: false, quickWrite: true };
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: staleSettings },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.locator('#dc-personal-block-fab').click();
        await session.page.evaluate(() => window.__dcufMobileConvenienceModule.showSettings());
        const state = await session.page.evaluate(() => ({
            settings: window.__dcufMobileConvenienceModule.settings,
            quickModuleType: typeof window.__dcufQuickWriteModule,
            quickActionCount: document.querySelectorAll('[data-dcuf-fab-action="quick-write"]').length,
            settingsText: document.querySelector('#dcuf-mobile-convenience-settings')?.textContent || '',
            persisted: window.__dcufTestbedGM.snapshot().values.dcuf_mobile_convenience_settings_v1
        }));
        assert.deepEqual(state.settings, { recentHighlight: true, draftRecovery: true, postPreview: false });
        assert.equal(state.quickModuleType, 'undefined');
        assert.equal(state.quickActionCount, 0);
        assert.equal(state.settingsText.includes('빠른 글쓰기'), false);
        assert.deepEqual(state.persisted, staleSettings, '기존 저장값은 파괴하지 않고 런타임 정규화에서만 무시한다');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

obsoleteMobileTest('빠른 글쓰기는 공식 폼의 비회원·캡차·말머리·이미지·디시콘·중복 제출을 공유한다', 'write', async ({ browser, server }) => {
    server.reset();
    const convenience = { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: false, quickWrite: true };
    const session = await createTestPage(browser, server.baseUrl, { storage: { ...noStatsStorage, [storageKeys.convenience]: convenience }, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.locator('#dc-personal-block-fab').click();
        const quickAction = session.page.locator('[data-dcuf-fab-action="quick-write"]');
        assert.equal(await quickAction.isVisible(), true);
        await quickAction.click();
        await session.page.waitForURL(/\/mgallery\/board\/write/);
        await session.page.waitForFunction(() => window.__dcufQuickWriteModule?._form?.tagName === 'FORM', null, { timeout: 10000 });
        assert.equal(await session.page.locator('#dcuf-quick-write-frame').count(), 0, '빠른 글쓰기는 iframe이 아닌 공식 최상위 글쓰기 문맥을 사용해야 한다');
        assert.equal(await session.page.evaluate(() => window.__dcufQuickWriteModule._topLevel), true);
        assert.equal(await session.page.locator('#dcuf-quick-write .dcuf-qw-guest').isVisible(), true);
        assert.equal(await session.page.locator('#dcuf-quick-write .dcuf-qw-captcha').isVisible(), true);

        const remembered = await session.page.evaluate(() => {
            const quick = window.__dcufQuickWriteModule;
            const fields = quick.findOfficialFields();
            fields.name.value = '공식기억닉'; fields.password.value = 'official-remembered-password';
            quick._credentialTouched.clear(); quick.syncOfficialSurface();
            return {
                name: document.querySelector('.dcuf-qw-name').value,
                password: document.querySelector('.dcuf-qw-password').value,
                events: window.__dcufFixture.snapshot().credentialInputEvents
            };
        });
        assert.equal(remembered.name, '공식기억닉');
        assert.equal(remembered.password, 'official-remembered-password');
        assert.deepEqual(remembered.events, { name: 0, password: 0, code: 0 }, '공식 폼의 기억값을 읽을 때 입력 이벤트를 재발송하면 안 된다');

        const captchaBefore = await session.page.locator('.dcuf-qw-captcha-view .fixture-captcha-image').textContent();
        await session.page.locator('.dcuf-qw-name').fill('퀵닉');
        await session.page.locator('.dcuf-qw-password').fill('quick-password');
        await session.page.locator('.dcuf-qw-code').fill('CAPTCHA');
        const credentialEvents = await session.page.evaluate(() => window.__dcufFixture.snapshot().credentialInputEvents);
        assert.deepEqual(credentialEvents, { name: 1, password: 1, code: 1 }, '한 입력은 대응하는 공식 필드 하나에만 전달되어야 한다');
        assert.equal(await session.page.locator('.dcuf-qw-captcha-view .fixture-captcha-image').textContent(), captchaBefore, '캡차 답 입력만으로 캡차가 바뀌면 안 된다');
        assert.equal(await session.page.evaluate(() => window.__dcufFixture.snapshot().captchaGeneration), 0);
        await session.page.locator('.dcuf-qw-captcha-view button[aria-label="캡차 새로고침"]').evaluate((button) => button.click());
        await session.page.waitForFunction(() => window.__dcufFixture.snapshot().captchaGeneration === 1);
        await session.page.waitForFunction(() => document.querySelector('.dcuf-qw-captcha-view .fixture-captcha-image')?.textContent === '3D8WA-1');
        const overflow = '가'.repeat(105);
        await session.page.locator('.dcuf-qw-input').fill(overflow);
        const splitOverflow = await session.page.evaluate(() => {
            const fields = window.__dcufQuickWriteModule.findOfficialFields();
            return { subjectLength: fields.subject.value.length, bodyText: fields.editor.textContent };
        });
        assert.equal(splitOverflow.subjectLength, 100);
        assert.equal(splitOverflow.bodyText, '가'.repeat(5));
        const overflowWithNewline = `${'나'.repeat(105)}\n둘째 줄`;
        await session.page.locator('.dcuf-qw-input').fill(overflowWithNewline);
        const splitOverflowWithNewline = await session.page.evaluate(() => {
            const fields = window.__dcufQuickWriteModule.findOfficialFields();
            return { subject: fields.subject.value, bodyText: fields.editor.textContent };
        });
        assert.equal(splitOverflowWithNewline.subject, '나'.repeat(100));
        assert.equal(splitOverflowWithNewline.bodyText, `${'나'.repeat(5)}둘째 줄`, 'first-line overflow must be preserved before the remaining body');
        const ime = await session.page.evaluate(() => {
            const input = document.querySelector('.dcuf-qw-input');
            const subject = window.__dcufQuickWriteModule.findOfficialFields().subject;
            input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '조' }));
            input.value = '조합중'; input.dispatchEvent(new InputEvent('input', { bubbles: true, data: '합' }));
            const during = subject.value;
            input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '조합중' }));
            return { duringLength: during.length, after: subject.value };
        });
        assert.equal(ime.duringLength, 100, 'IME 조합 중에는 제목/본문을 다시 분리하지 않아야 한다');
        assert.equal(ime.after, '조합중');
        await session.page.locator('.dcuf-qw-input').fill('퀵 제목\n퀵 본문');
        const official = await session.page.evaluate(() => {
            const fields = window.__dcufQuickWriteModule.findOfficialFields();
            return { subject: fields.subject.value, body: fields.textarea.value, name: fields.name.value, password: fields.password.value, code: fields.code.value };
        });
        assert.equal(official.subject, '퀵 제목');
        assert.equal(official.body.includes('퀵 본문'), true);
        assert.equal(official.name, '퀵닉'); assert.equal(official.password, 'quick-password'); assert.equal(official.code, 'CAPTCHA');

        await session.page.locator('.dcuf-qw-toggle').click();
        assert.equal(await session.page.evaluate(() => window.__dcufQuickWriteModule.findOfficialFields().file?.id), 'fixture-file-input', 'AI 이미지 프롬프트 파일 입력은 첨부 입력으로 선택하면 안 된다');
        const question = session.page.locator('.dcuf-qw-headtexts button').filter({ hasText: '질문' });
        await question.click();
        assert.equal(await session.page.evaluate(() => window.__dcufQuickWriteModule.findOfficialFields().headtext.value), '40', 'visible headtext labels must not overwrite the official numeric value');
        const dccon = session.page.locator('.dcuf-qw-dccon-grid button').filter({ has: session.page.locator('img[alt="테스트 디시콘"]') });
        await dccon.click();
        assert.equal(await session.page.evaluate(() => window.__dcufQuickWriteModule._hasDccon), true);

        await session.page.locator('#fixture-file-input').setInputFiles({ name: 'quick.png', mimeType: 'image/png', buffer: Buffer.from([137, 80, 78, 71]) });
        await session.page.waitForFunction(() => window.__dcufQuickWriteModule._hasAttachment === true);
        assert.equal(await session.page.locator('.dcuf-qw-attachments img[data-fixture-uploaded-media="quick.png"]').count(), 1, 'uploaded media preview must be reflected in the quick panel');
        await session.page.evaluate(() => { const button = document.querySelector('.dcuf-qw-submit'); button.click(); button.click(); });
        await session.page.waitForFunction(() => window.__dcufQuickWriteModule?._form?.dataset.submitStatus === 'done');
        assert.equal(server.state.writeSubmissions.length, 1, '공식 폼 제출은 중복 잠금으로 한 번만 전송되어야 한다');
        assert.equal(server.state.writeSubmissions[0].values.subject, '퀵 제목');
        assert.equal(server.state.writeSubmissions[0].values.memo.includes('퀵 본문'), true);
        assert.equal(server.state.writeSubmissions[0].values.memo.includes('data-fixture-dccon-media'), true, 'DCCon markup must survive final quick-text synchronization');
        assert.equal(server.state.writeSubmissions[0].values.memo.includes('data-fixture-uploaded-media'), true, 'uploaded editor media must survive final quick-text synchronization');
        const draftSerialized = await session.page.evaluate(() => JSON.stringify(window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1 || {}));
        assert.equal(draftSerialized.includes('quick-password'), false);
        assert.equal(draftSerialized.includes('CAPTCHA'), false);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

obsoleteMobileTest('빠른 글쓰기는 로그인 표면·등록 오류·전체 글쓰기 fallback에서 입력과 초안을 보존한다', 'write', async ({ browser, server }) => {
    server.reset();
    const convenience = { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: false, quickWrite: true };
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: convenience },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.locator('#dc-personal-block-fab').click();
        await session.page.locator('[data-dcuf-fab-action="quick-write"]').click();
        await session.page.waitForURL(/\/mgallery\/board\/write/);
        await session.page.waitForFunction(() => window.__dcufQuickWriteModule?._form?.tagName === 'FORM', null, { timeout: 10000 });

        const loggedInSurface = await session.page.evaluate(() => {
            const quick = window.__dcufQuickWriteModule;
            const fields = quick.findOfficialFields();
            fields.name?.remove(); fields.password?.remove(); fields.code?.remove();
            quick.syncOfficialSurface();
            const panel = document.querySelector('#dcuf-quick-write');
            const rect = panel.getBoundingClientRect();
            return {
                guestHidden: panel.querySelector('.dcuf-qw-guest').hidden,
                captchaHidden: panel.querySelector('.dcuf-qw-captcha').hidden,
                parentOwned: panel.parentElement === document.body,
                noFrame: !document.querySelector('#dcuf-quick-write-frame'),
                topLevel: quick._topLevel,
                viewportHandler: typeof quick._viewportHandler === 'function',
                observerActive: Boolean(quick._observer),
                zIndex: Number(getComputedStyle(panel).zIndex),
                inViewport: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1
            };
        });
        assert.equal(loggedInSurface.guestHidden, true);
        assert.equal(loggedInSurface.captchaHidden, true);
        assert.equal(loggedInSurface.parentOwned, true);
        assert.equal(loggedInSurface.noFrame, true);
        assert.equal(loggedInSurface.topLevel, true);
        assert.equal(loggedInSurface.viewportHandler, true);
        assert.equal(loggedInSurface.observerActive, true);
        assert.equal(loggedInSurface.zIndex, 2147483645);
        assert.equal(loggedInSurface.inViewport, true);

        const initialErrorContract = await session.page.evaluate(async () => {
            const quick = window.__dcufQuickWriteModule;
            const error = document.createElement('div');
            error.className = 'write_error'; error.textContent = '초기 공식 오류';
            quick._form.appendChild(error);
            quick.syncOfficialSurface();
            const state = { text: document.querySelector('.dcuf-qw-status').textContent, error: document.querySelector('.dcuf-qw-status').dataset.error };
            error.remove(); quick.setStatus('공식 글쓰기 페이지 연결 완료');
            return state;
        });
        assert.equal(initialErrorContract.text, '초기 공식 오류');
        assert.equal(initialErrorContract.error, '1', 'initial official errors must not be overwritten by the connected status');

        await session.page.locator('.dcuf-qw-input').fill('오류 제목\n오류 본문');
        await session.page.evaluate(async () => {
            const quick = window.__dcufQuickWriteModule;
            quick._submitting = true;
            quick.syncSubmitState();
            await quick.saveDraft(true);
            sessionStorage.setItem('dcuf:pending-submit:v1', JSON.stringify({ galleryKey: quick._galleryKey, draftId: quick._draftId, submittedAt: Date.now() }));
            quick._form.dataset.submitStatus = 'failed';
            quick.syncOfficialSurface();
        });
        await session.page.waitForFunction(() => window.__dcufQuickWriteModule?._form?.dataset.submitStatus === 'failed');
        await session.page.waitForFunction(() => {
            const quick = window.__dcufQuickWriteModule;
            const drafts = window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1?.galleries?.['mgallery:test'] || [];
            return drafts.some((draft) => draft.id === quick._draftId && draft.pendingSubmit === false);
        });
        const failed = await session.page.evaluate(() => {
            const quick = window.__dcufQuickWriteModule;
            const drafts = window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1.galleries['mgallery:test'];
            const draft = drafts.find((item) => item.id === quick._draftId);
            return {
                input: document.querySelector('.dcuf-qw-input').value,
                status: document.querySelector('.dcuf-qw-status').textContent,
                error: document.querySelector('.dcuf-qw-status').dataset.error,
                submitting: quick._submitting,
                pendingSubmit: draft.pendingSubmit,
                bodyHtml: draft.bodyHtml,
                submitMarker: sessionStorage.getItem('dcuf:pending-submit:v1')
            };
        });
        assert.equal(failed.input, '오류 제목\n오류 본문');
        assert.equal(failed.status.includes('거부'), true);
        assert.equal(failed.error, '1'); assert.equal(failed.submitting, false); assert.equal(failed.pendingSubmit, false);
        assert.equal(failed.bodyHtml.includes('오류 본문'), true); assert.equal(failed.submitMarker, null);
        assert.equal(server.state.writeSubmissions.length, 0);

        const closeWhileSubmitting = await session.page.evaluate(async () => {
            const quick = window.__dcufQuickWriteModule;
            quick._submitting = true; quick.syncSubmitState();
            const closed = await quick.close();
            const panelPresent = Boolean(document.querySelector('#dcuf-quick-write'));
            quick._submitting = false; quick.syncSubmitState();
            return { closed, panelPresent };
        });
        assert.deepEqual(closeWhileSubmitting, { closed: false, panelPresent: true }, 'quick write must not close while an official submission is unresolved');

        await session.page.evaluate(() => void window.__dcufQuickWriteModule.close({ force: true }));
        await session.page.waitForURL(/\/mgallery\/board\/lists/);
        await session.page.locator('#dc-personal-block-fab').click();
        await session.page.locator('[data-dcuf-fab-action="quick-write"]').click();
        await session.page.waitForURL(/\/mgallery\/board\/write/);
        await session.page.waitForFunction(() => window.__dcufQuickWriteModule?._form?.tagName === 'FORM', null, { timeout: 10000 });
        const restored = await session.page.evaluate(() => ({
            quick: document.querySelector('.dcuf-qw-input')?.value || '',
            subject: document.querySelector('#subject')?.value || '',
            body: document.querySelector('.note-editable')?.textContent || '',
            draftId: window.__dcufQuickWriteModule._draftId,
            drafts: window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1?.galleries?.['mgallery:test'] || []
        }));
        assert.equal(restored.quick, '오류 제목\n오류 본문', `빠른 글쓰기 재진입 시 제목과 본문을 함께 복구해야 한다: ${JSON.stringify(restored)}`);

        await session.page.evaluate(() => void window.__dcufQuickWriteModule.close({ force: true }));
        await session.page.waitForURL(/\/mgallery\/board\/lists/);
        await session.page.evaluate(() => {
            sessionStorage.setItem('dcuf:quick-write-launch:v2', JSON.stringify({
                galleryKey: 'mgallery:test', returnUrl: location.href,
                writeUrl: new URL('/mgallery/board/write/?id=test', location.href).href,
                openedAt: Date.now() - 5 * 60 * 1000
            }));
        });
        await session.goto('/mgallery/board/write/?id=test');
        await session.page.waitForFunction(() => document.querySelector('form#write')?.dataset.dcufWriteTransformed === '1');
        assert.equal(await session.page.locator('#dcuf-quick-write').count(), 0, '만료되거나 초기화에 실패한 실행 표식은 전체 공식 글쓰기를 막으면 안 된다');
        assert.equal(await session.page.locator('form#write #subject').isEditable(), true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

obsoleteMobileTest('빠른 글쓰기는 빈 패널을 닫아도 빈 초안을 만들지 않는다', 'write', async ({ browser, server }) => {
    const convenience = { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: false, quickWrite: true };
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: convenience },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.evaluate(() => void window.__dcufQuickWriteModule.open());
        await session.page.waitForURL(/\/mgallery\/board\/write/);
        await session.page.waitForFunction(() => window.__dcufQuickWriteModule?._form?.tagName === 'FORM');
        await session.page.evaluate(() => void window.__dcufQuickWriteModule.close({ force: true }));
        await session.page.waitForURL(/\/mgallery\/board\/lists/);
        const drafts = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1?.galleries?.['mgallery:test'] || []);
        assert.equal(drafts.length, 0);
    } finally { await session.close(); }
});

obsoleteMobileTest('빠른 글쓰기는 목록을 유지한 채 공식 백그라운드 폼과 양방향 동기화한다', 'write', async ({ browser, server }) => {
    server.reset();
    const convenience = { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: false, quickWrite: true };
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: convenience },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    let helper = null;
    const helperConsoleErrors = [];
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.locator('#dc-personal-block-fab').click();
        const helperPromise = session.context.waitForEvent('page');
        await session.page.locator('[data-dcuf-fab-action="quick-write"]').click();
        helper = await helperPromise;
        helper.on('console', (message) => { if (message.type() === 'error') helperConsoleErrors.push(message.text()); });
        await helper.waitForSelector('form#write');
        await helper.waitForTimeout(600);
        const helperBoot = await helper.evaluate(() => ({
            url: location.href,
            title: document.title,
            bodyPage: document.body?.dataset.fixturePage || '',
            moduleType: typeof window.__dcufQuickWriteModule,
            readyState: document.readyState,
            role: window.__dcufQuickWriteModule?._role || '',
            hasForm: window.__dcufQuickWriteModule?._form instanceof HTMLFormElement,
            marker: sessionStorage.getItem('dcuf:quick-write-helper:v1'),
            hash: location.hash,
            transformed: document.querySelector('form#write')?.dataset.dcufWriteTransformed || ''
        }));
        assert.equal(helperBoot.role, 'helper', `helper bridge did not start: ${JSON.stringify(helperBoot)}`);
        assert.equal(helperBoot.hasForm, true, `official form was not claimed: ${JSON.stringify(helperBoot)}`);
        await session.page.waitForFunction(() => !document.querySelector('.dcuf-qw-input')?.disabled);

        assert.match(session.page.url(), /\/mgallery\/board\/lists/, '목록 탭은 공식 글쓰기 연결 중에도 이동하면 안 된다');
        assert.match(helper.url(), /\/mgallery\/board\/write/, '공식 폼은 별도 최상위 탭에서 실행되어야 한다');
        assert.equal(await session.page.locator('#dcuf-quick-write-frame').count(), 0);
        assert.deepEqual(await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().openedTabs[0]?.options), {
            active: false, insert: true, setParent: true
        });

        await helper.evaluate(() => {
            const quick = window.__dcufQuickWriteModule;
            const fields = quick.findOfficialFields();
            fields.name.value = '공식기억닉';
            fields.password.value = 'official-remembered-password';
            quick.syncOfficialSurface();
        });
        await session.page.waitForFunction(() => document.querySelector('.dcuf-qw-name')?.value === '공식기억닉');
        assert.equal(await session.page.locator('.dcuf-qw-password').inputValue(), 'official-remembered-password');

        const captchaBefore = await session.page.locator('.dcuf-qw-captcha-view').textContent();
        await session.page.locator('.dcuf-qw-name').fill('퀵닉');
        await session.page.locator('.dcuf-qw-password').fill('quick-password');
        await session.page.locator('.dcuf-qw-code').fill('CAPTCHA');
        await helper.waitForFunction(() => document.querySelector('#name')?.value === '퀵닉'
            && document.querySelector('#password')?.value === 'quick-password'
            && document.querySelector('#code')?.value === 'CAPTCHA');
        assert.equal(await session.page.locator('.dcuf-qw-captcha-view').textContent(), captchaBefore, '캡차 답 입력만으로 캡차를 새로 만들면 안 된다');
        assert.equal(await helper.evaluate(() => window.__dcufFixture.snapshot().captchaGeneration), 0);
        await session.page.locator('.dcuf-qw-captcha-view button[aria-label="캡차 새로고침"]').click();
        await helper.waitForFunction(() => window.__dcufFixture.snapshot().captchaGeneration === 1);
        await session.page.waitForFunction(() => document.querySelector('.dcuf-qw-captcha-view')?.textContent.includes('3D8WA-1'));

        await session.page.locator('.dcuf-qw-input').fill(`${'가'.repeat(105)}\n둘째 줄`);
        await helper.waitForFunction(() => document.querySelector('#subject')?.value.length === 100
            && document.querySelector('.note-editable')?.textContent === `${'가'.repeat(5)}둘째 줄`);
        await session.page.locator('.dcuf-qw-input').fill('퀵 제목\n퀵 본문');
        await session.page.locator('.dcuf-qw-toggle').click();
        await session.page.waitForFunction(() => Array.from(document.querySelectorAll('.dcuf-qw-headtexts button')).some((button) => button.textContent.includes('질문')));
        await session.page.locator('.dcuf-qw-headtexts button').filter({ hasText: '질문' }).click();
        await helper.waitForFunction(() => document.querySelector('input[name="headtext"]')?.value === '40');

        const dcconLoad = session.page.locator('.dcuf-qw-dccon-grid button').filter({ hasText: /공식 디시콘 불러/ });
        if (await dcconLoad.count()) await dcconLoad.click();
        await session.page.waitForFunction(() => document.querySelector('.dcuf-qw-dccon-grid img[alt="테스트 디시콘"]'));
        await session.page.locator('.dcuf-qw-dccon-grid button').filter({ has: session.page.locator('img[alt="테스트 디시콘"]') }).click();
        await helper.waitForFunction(() => window.__dcufQuickWriteModule?._hasDccon === true);

        await session.page.locator('.dcuf-qw-file-proxy').setInputFiles({ name: 'quick.png', mimeType: 'image/png', buffer: Buffer.from([137, 80, 78, 71]) });
        await helper.waitForFunction(() => window.__dcufQuickWriteModule?._hasAttachment === true);
        await session.page.waitForFunction(() => document.querySelector('.dcuf-qw-attachments img[alt="quick.png"]'));
        await helper.waitForTimeout(900);
        const helperDraft = await helper.evaluate(() => JSON.stringify(window.__dcufTestbedGM.snapshot().values.dcuf_mobile_write_drafts_v1 || {}));
        assert.equal(helperDraft.includes('퀵 본문'), true, '공식 폼의 본문까지 초안으로 저장되어야 한다');
        assert.equal(helperDraft.includes('quick-password'), false);
        assert.equal(helperDraft.includes('CAPTCHA'), false);

        await session.page.evaluate(() => {
            const button = document.querySelector('.dcuf-qw-submit');
            button.click(); button.click();
        });
        await session.page.waitForFunction(() => document.querySelector('.dcuf-qw-actions a')?.textContent === '등록한 글 열기');
        assert.equal(server.state.writeSubmissions.length, 1, '공식 제출은 중복 클릭에도 한 번만 실행되어야 한다');
        assert.equal(server.state.writeSubmissions[0].values.subject, '퀵 제목');
        assert.equal(server.state.writeSubmissions[0].values.memo.includes('퀵 본문'), true);
        assert.equal(server.state.writeSubmissions[0].values.memo.includes('data-fixture-dccon-media'), true);
        assert.equal(server.state.writeSubmissions[0].values.memo.includes('data-fixture-uploaded-media'), true);
        assert.match(session.page.url(), /\/mgallery\/board\/lists/, '등록 성공 뒤에도 목록 위치를 유지해야 한다');
        assert.match(await session.page.locator('.dcuf-qw-actions a').getAttribute('href'), /\/mgallery\/board\/view\?id=test&no=9001/);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        if (!helper.isClosed()) assertNoRuntimeErrors(await getMetrics(helper), helperConsoleErrors);
    } finally { await session.close(); }
});

obsoleteMobileTest('빠른 글쓰기는 공식 탭 실패를 목록 안 fallback으로 처리한다', 'write', async ({ browser, server }) => {
    const convenience = { listRestore: true, recentHighlight: true, draftRecovery: true, postPreview: false, quickWrite: true };
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: convenience },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        await session.page.evaluate(() => { globalThis.GM_openInTab = undefined; });
        await session.page.evaluate(() => void window.__dcufQuickWriteModule.open());
        const state = await session.page.evaluate(() => ({
            url: location.href,
            status: document.querySelector('.dcuf-qw-status')?.textContent || '',
            action: document.querySelector('.dcuf-qw-actions button')?.textContent || '',
            panelInBody: document.querySelector('#dcuf-quick-write')?.parentElement === document.body
        }));
        assert.match(state.url, /\/mgallery\/board\/lists/);
        assert.equal(state.status.includes('열 수 없습니다'), true);
        assert.equal(state.action, '공식 글쓰기 탭으로 계속');
        assert.equal(state.panelInBody, true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

obsoleteMobileTest('초안 복구를 끄면 빠른 글쓰기 transfer가 기존 폼을 덮어쓰지 않는다', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.convenience]: { listRestore: true, recentHighlight: true, draftRecovery: false, postPreview: false, quickWrite: true } },
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true
    });
    try {
        await session.context.addInitScript(() => {
            sessionStorage.setItem('dcuf:quick-write-transfer:v1', JSON.stringify({ galleryKey: 'mgallery:test', subject: '옮기면 안 됨', bodyHtml: '<p>옮기면 안 됨</p>', headtext: '40', savedAt: Date.now() }));
        });
        await session.goto('/mgallery/board/write/?id=test');
        const state = await session.page.evaluate(() => ({
            subject: document.querySelector('#subject')?.value || '',
            body: document.querySelector('.note-editable')?.textContent || '',
            markerPresent: Boolean(sessionStorage.getItem('dcuf:quick-write-transfer:v1'))
        }));
        assert.equal(state.subject, '');
        assert.equal(state.body, '');
        assert.equal(state.markerPresent, true, 'disabled recovery must leave the transfer available instead of consuming it');
    } finally { await session.close(); }
});

test('write default: Pumx starts enabled once and remains user-toggleable on every target', 'write', async ({ browser, server }) => {
    for (const pathname of [
        '/board/write/?id=test',
        '/mgallery/board/write/?id=test',
        '/mini/board/write/?id=test'
    ]) {
        const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
        try {
            await session.goto(pathname);
            await session.page.waitForFunction(() => document.querySelector('#btn_pumx')?.classList.contains('on'));
            assert.equal(await session.page.evaluate(() => window.__fixturePumxToggleCount), 1);

            await session.page.locator('#btn_pumx').click();
            assert.equal(await session.page.locator('#btn_pumx.on').count(), 0);
            assert.equal(await session.page.evaluate(() => window.__fixturePumxToggleCount), 2);
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('글쓰기: 메이저·마이너 원본 폼 계약과 모바일 변환이 초기화된다', 'write', async ({ browser, server }) => {
    for (const variant of ['major', 'minor']) {
        const pathname = variant === 'minor' ? '/mgallery/board/write/?id=test' : '/board/write/?id=test';
        const session = await createTestPage(browser, server.baseUrl, {
            storage: noStatsStorage,
            viewport: { width: 390, height: 844 }
        });
        try {
            await session.goto(pathname);
            assert.equal(await session.page.locator('body.is-write-page').count(), 1);
            assert.equal(await session.page.locator(`body.dcuf-write-${variant}`).count(), 1);
            assert.equal(await session.page.locator(`form#write.dcuf-write-form-${variant}`).count(), 1);
            assert.equal(await session.page.locator('style#dcuf-mobile-write-theme').count(), 1);
            assert.equal(await session.page.locator('form#write[name="write"]').count(), 1);
            assert.equal(await session.page.locator('#write_wrap .w_top').count(), 1);
            assert.equal(await session.page.locator('#write_wrap .dcuf-write-subject-row #subject').count(), 1);
            assert.equal(await session.page.locator('#subject[name="subject"]').count(), 1);
            assert.equal(await session.page.locator('#name[name="name"], #password[name="password"]').count(), 2);
            assert.equal(await session.page.locator('.note-editor .note-editable[contenteditable="true"]').count(), 1);
            assert.equal(await session.page.locator('.note-editor .note-codable').count(), 1);
            assert.equal(await session.page.locator('textarea#memo[name="memo"]').count(), 1);
            assert.equal(await session.page.locator('[name="_GALLTYPE_"], [name="r_key"], [name="upload_status"], [name="use_html"]').count(), 4);
            assert.equal(await session.page.locator('.guest_info_row.user_info_box > td.user_info_input').count() >= 2, true);
            const initialVisibility = await session.page.evaluate(() => ({
                editable: getComputedStyle(document.querySelector('.note-editable')).display,
                codable: getComputedStyle(document.querySelector('.note-codable')).display,
                decoys: Array.from(document.querySelectorAll('.fixture-decoy-input')).map((input) => {
                    const rect = input.getBoundingClientRect();
                    return { width: rect.width, height: rect.height };
                })
            }));
            assert.equal(initialVisibility.editable, 'block');
            assert.equal(initialVisibility.codable, 'none');
            assert.equal(initialVisibility.decoys.length, 2);
            assert.equal(initialVisibility.decoys.every((rect) => rect.width <= 1 && rect.height <= 1), true);
            assert.equal(await session.page.locator('.cm_ad').count(), 0, '초기 글쓰기 광고는 제거되어야 한다');
            if (variant === 'minor') {
                assert.equal(await session.page.locator('.write_subject [data-headtext]').count(), 9);
                assert.equal(await session.page.locator('.captcha #code').count(), 1);
                await session.page.waitForTimeout(250);
                const selectedHeadtextVisibility = await session.page.evaluate(() => {
                    const list = document.querySelector('.subject_list');
                    const selected = list.querySelector(':scope > li.active, :scope > li.sel');
                    const listRect = list.getBoundingClientRect();
                    const selectedRect = selected.getBoundingClientRect();
                    return {
                        scrollLeft: list.scrollLeft,
                        fullyVisible: selectedRect.left >= listRect.left - 1 && selectedRect.right <= listRect.right + 1
                    };
                });
                assert.equal(selectedHeadtextVisibility.scrollLeft > 0, true);
                assert.equal(selectedHeadtextVisibility.fullyVisible, true);
                await session.page.evaluate(() => {
                    window.__dcufFixture.toggleWriteCaptcha(false);
                    window.__dcufFixture.toggleWriteCaptcha(true);
                });
                assert.equal(await session.page.locator('.user_info_box > .fixture-captcha-cell.user_info_input .captcha #code').count(), 1);
            } else {
                assert.equal(await session.page.locator('.write_subject').count(), 0);
            }
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('write cancel confirmation remains visible and interactive', 'write', async ({ browser, server }) => {
    const scenarios = [
        { name: 'major-desktop', pathname: '/board/write/?id=test', viewport: { width: 1280, height: 900 } },
        { name: 'minor-desktop', pathname: '/mgallery/board/write/?id=test', viewport: { width: 1280, height: 900 } },
        { name: 'minor-mobile', pathname: '/mgallery/board/write/?id=test', viewport: { width: 390, height: 844 }, dark: true },
        {
            name: 'minor-desktop-site-mobile',
            pathname: '/mgallery/board/write/?id=test',
            viewport: { width: 980, height: 1800 },
            screen: { width: 412, height: 915 },
            deviceScaleFactor: 2.625,
            hasTouch: true
        }
    ];
    for (const scenario of scenarios) {
        const session = await createTestPage(browser, server.baseUrl, {
            storage: noStatsStorage,
            viewport: scenario.viewport,
            screen: scenario.screen,
            deviceScaleFactor: scenario.deviceScaleFactor,
            hasTouch: scenario.hasTouch
        });
        try {
            await session.goto(scenario.pathname);
            if (scenario.dark) await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
            const cancel = session.page.locator('.fixture-write-actions > .btn_grey.cancle');
            await cancel.scrollIntoViewIfNeeded();
            const topology = await session.page.evaluate(() => {
                const form = document.querySelector('form#write');
                const actions = form?.querySelector('.fixture-write-actions');
                const popup = form?.querySelector('#leave_confirm_box');
                const snapshot = window.__dcufNativeFormHostAdapter?.snapshotSurface(form);
                return {
                    inOriginalActionRow: popup?.parentElement === actions,
                    formContainsPopup: Boolean(form?.contains(popup)),
                    bodyDirectChild: popup?.parentElement === document.body,
                    formSurface: form?.getAttribute('data-dcuf-surface'),
                    formState: form?.getAttribute('data-dcuf-state'),
                    popupRole: popup?.getAttribute('data-dcuf-role'),
                    popupState: popup?.getAttribute('data-dcuf-state'),
                    snapshotKind: snapshot?.kind,
                    resourceOwners: window.__dcufNativeFormHostAdapter?.snapshotResources()
                };
            });
            assert.deepEqual({
                inOriginalActionRow: topology.inOriginalActionRow,
                formContainsPopup: topology.formContainsPopup,
                bodyDirectChild: topology.bodyDirectChild,
                formSurface: topology.formSurface,
                formState: topology.formState,
                popupRole: topology.popupRole,
                popupState: topology.popupState,
                snapshotKind: topology.snapshotKind
            }, {
                inOriginalActionRow: true,
                formContainsPopup: true,
                bodyDirectChild: false,
                formSurface: 'write-edit-delete-popup',
                formState: 'write',
                popupRole: 'native-popup',
                popupState: 'closed',
                snapshotKind: 'write'
            }, `${scenario.name}: host popup topology and adapter markers`);
            assert.deepEqual({
                observers: topology.resourceOwners.observers,
                listeners: topology.resourceOwners.listeners,
                timers: topology.resourceOwners.timers,
                animationFrames: topology.resourceOwners.animationFrames,
                presentationStyleOwners: topology.resourceOwners.presentationStyleOwners
            }, { observers: 0, listeners: 0, timers: 0, animationFrames: 0, presentationStyleOwners: 1 });
            await session.page.evaluate(() => {
                const popup = document.querySelector('#leave_confirm_box');
                window.__dcufFixtureLeaveConfirmIdentity = popup;
                window.__dcufFixtureFirstLeaveConfirmRect = null;
                const observer = new MutationObserver(() => {
                    if (window.__dcufFixtureFirstLeaveConfirmRect || getComputedStyle(popup).display === 'none') return;
                    const rect = popup.getBoundingClientRect();
                    window.__dcufFixtureFirstLeaveConfirmRect = {
                        centerX: rect.left + (rect.width / 2),
                        centerY: rect.top + (rect.height / 2)
                    };
                    observer.disconnect();
                });
                observer.observe(popup, { attributes: true, attributeFilter: ['style'] });
            });
            await cancel.click();
            const popupContract = await session.page.locator('#leave_confirm_box').evaluate((popup) => {
                const rect = popup.getBoundingClientRect();
                const centerX = rect.left + (rect.width / 2);
                const centerY = rect.top + (rect.height / 2);
                const sampleX = Math.max(1, Math.min(innerWidth - 1, centerX));
                const sampleY = Math.max(1, Math.min(innerHeight - 1, centerY));
                const competitor = document.createElement('div');
                competitor.setAttribute('data-fixture-competing-layer', 'write-popup');
                Object.assign(competitor.style, {
                    position: 'fixed', inset: '0', zIndex: '2147483000', pointerEvents: 'auto'
                });
                document.body.append(competitor);
                const samples = [
                    [sampleX, Math.max(1, Math.min(innerHeight - 1, rect.top + 12))],
                    [sampleX, sampleY],
                    [sampleX, Math.max(1, Math.min(innerHeight - 1, rect.bottom - 12))]
                ];
                const topmostAtAllSamples = samples.every(([x, y]) => {
                    const hit = document.elementFromPoint(x, y);
                    return hit === popup || popup.contains(hit);
                });
                competitor.remove();
                return {
                    display: getComputedStyle(popup).display,
                    position: getComputedStyle(popup).position,
                    insideViewport: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 && rect.bottom <= innerHeight + 1,
                    centered: Math.abs(centerX - (innerWidth / 2)) <= 2 && Math.abs(centerY - (innerHeight / 2)) <= 2,
                    topmostAtAllSamples,
                    surface: getComputedStyle(popup).backgroundColor,
                    color: getComputedStyle(popup).color,
                    motion: {
                        animationName: getComputedStyle(popup).animationName,
                        transitionDuration: getComputedStyle(popup).transitionDuration
                    },
                    controls: Array.from(popup.querySelectorAll('.write_cont > .btn_box > button, .pop_content.write_ly > .poply_whiteclose')).map((button) => {
                        const buttonRect = button.getBoundingClientRect();
                        return { width: buttonRect.width, height: buttonRect.height, role: button.getAttribute('data-dcuf-native-form-role') };
                    }),
                    firstShownRect: window.__dcufFixtureFirstLeaveConfirmRect
                };
            });
            assert.equal(popupContract.display, 'block', `${scenario.name}: popup display`);
            assert.equal(popupContract.position, 'fixed', `${scenario.name}: popup position`);
            assert.equal(popupContract.insideViewport, true, `${scenario.name}: popup viewport bounds ${JSON.stringify(popupContract)}`);
            assert.equal(popupContract.centered, true, `${scenario.name}: popup viewport centering ${JSON.stringify(popupContract)}`);
            assert.equal(popupContract.topmostAtAllSamples, true, `${scenario.name}: popup multi-point hit testing above competing fixed layer`);
            assert.notEqual(popupContract.surface, 'rgba(0, 0, 0, 0)', `${scenario.name}: popup surface`);
            assert.notEqual(popupContract.color, popupContract.surface, `${scenario.name}: popup contrast`);
            assert.equal(popupContract.motion.animationName, 'none', `${scenario.name}: popup animation`);
            assert.equal(popupContract.motion.transitionDuration, '0s', `${scenario.name}: popup transition`);
            assert.equal(popupContract.controls.length, 3, `${scenario.name}: popup controls`);
            assert.equal(popupContract.controls.every((control) => control.width >= (control.role === 'popup-close' ? 36 : 44) && control.height >= (control.role === 'popup-close' ? 36 : 44)), true, `${scenario.name}: popup role-specific control targets`);
            assert.equal(Boolean(popupContract.firstShownRect), true, `${scenario.name}: first shown frame`);
            assert.equal(Math.abs(popupContract.firstShownRect.centerX - (scenario.viewport.width / 2)) <= 2, true, `${scenario.name}: first shown horizontal center`);
            assert.equal(Math.abs(popupContract.firstShownRect.centerY - (scenario.viewport.height / 2)) <= 2, true, `${scenario.name}: first shown vertical center`);
            await session.page.locator('#leave_confirm_box .poply_whiteclose').click();
            await waitForSettled(session.page, 120);
            const closed = await session.page.evaluate(() => {
                const popup = document.querySelector('#leave_confirm_box');
                return {
                    sameNode: popup === window.__dcufFixtureLeaveConfirmIdentity,
                    display: getComputedStyle(popup).display,
                    genericState: popup.getAttribute('data-dcuf-state'),
                    semanticRole: popup.getAttribute('data-dcuf-native-form-role'),
                    semanticState: popup.getAttribute('data-dcuf-native-form-state')
                };
            });
            assert.deepEqual(closed, {
                sameNode: true,
                display: 'none',
                genericState: 'closed',
                semanticRole: 'popup-shell',
                semanticState: 'write-editor'
            }, `${scenario.name}: close lifecycle`);
            await cancel.click();
            await waitForSettled(session.page, 120);
            const reopened = await session.page.evaluate(() => {
                const popup = document.querySelector('#leave_confirm_box');
                const rect = popup.getBoundingClientRect();
                const samples = [
                    [rect.left + (rect.width / 2), rect.top + 12],
                    [rect.left + (rect.width / 2), rect.top + (rect.height / 2)],
                    [rect.left + (rect.width / 2), rect.bottom - 12]
                ];
                return {
                    sameNode: popup === window.__dcufFixtureLeaveConfirmIdentity,
                    display: getComputedStyle(popup).display,
                    genericState: popup.getAttribute('data-dcuf-state'),
                    semanticRole: popup.getAttribute('data-dcuf-native-form-role'),
                    semanticState: popup.getAttribute('data-dcuf-native-form-state'),
                    topmostAtAllSamples: samples.every(([x, y]) => {
                        const hit = document.elementFromPoint(x, y);
                        return hit === popup || popup.contains(hit);
                    })
                };
            });
            assert.deepEqual(reopened, {
                sameNode: true,
                display: 'block',
                genericState: 'open',
                semanticRole: 'popup-shell',
                semanticState: 'write-editor',
                topmostAtAllSamples: true
            }, `${scenario.name}: reopen lifecycle and multi-point hit test`);
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }
});

mobileTest('글쓰기: editor host adapter가 자원을 대칭 해제하고 원본 DOM으로 재연결된다', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 430, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const contract = await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            const externalLayer = document.querySelector('#div_con');
            const headtextList = form?.querySelector('.write_subject .subject_list');
            const nativeFontOptions = Array.from(form?.querySelectorAll('.dropdown-fontname > [data-dcuf-role="native-font-option"]') || []);
            const adapter = window.__dcufWriteEditorHostAdapter;
            const coordinator = window.__dcufRuntimeCoordinator;
            const initial = adapter.snapshot();
            const initialResources = adapter.snapshotResources();
            const serialized = JSON.parse(JSON.stringify(initial));
            adapter.dispose();
            const nativeOptionsAfterDispose = Array.from(form?.querySelectorAll('.dropdown-fontname > .note-dropdown-item') || []);
            const disposed = {
                resources: adapter.snapshotResources(),
                formMarker: form?.getAttribute('data-dcuf-write-editor-host'),
                legacyMarker: form?.getAttribute('data-dcuf-editor-layers-bound'),
                externalMarker: externalLayer?.getAttribute('data-dcuf-write-external-layer'),
                viewportMarker: document.body.getAttribute('data-dcuf-write-viewport-bound'),
                headtextMarker: headtextList?.getAttribute('data-dcuf-write-headtext-host'),
                subscriber: coordinator?._mutationSubscribers?.has('write-editor-host-adapter') || false,
                legacyHeadtextSubscriber: coordinator?._mutationSubscribers?.has('ui-write-headtext-tip-position') || false,
                ownedFontRoots: form?.querySelectorAll('.dcuf-write-font-menu').length || 0,
                presenterStyle: document.getElementById('dcuf-write-font-presenter') !== null,
            };
            const reconnected = adapter.connect(form, { runtimeCoordinator: coordinator });
            const positioned = adapter.invokeNative('position-layers');
            return {
                initial,
                initialFrozen: Object.isFrozen(initial),
                initialResourcesFrozen: Object.isFrozen(initialResources),
                serialized,
                initialResources,
                disposed,
                reconnected,
                positioned,
                reconnectedResources: adapter.snapshotResources(),
                identitiesPreserved: form === document.querySelector('form#write')
                    && externalLayer === document.querySelector('#div_con'),
                nativeFontOptionsPreserved: nativeFontOptions.length === nativeOptionsAfterDispose.length
                    && nativeFontOptions.every((option, index) => option === nativeOptionsAfterDispose[index]),
            };
        });
        assert.equal(contract.initial.surface, 'write-editor-host');
        assert.equal(contract.initial.connected, true);
        assert.equal(contract.initial.headtextConnected, true);
        assert.equal(contract.initialFrozen, true);
        assert.equal(contract.initialResourcesFrozen, true);
        assert.deepEqual(contract.serialized, contract.initial);
        assert.equal(contract.initialResources.activeForms, 1);
        assert.equal(contract.initialResources.observers, 0);
        assert.equal(contract.initialResources.listeners >= 15, true);
        assert.equal(contract.initialResources.mutationSubscribers, 1);
        assert.equal(contract.initial.fontMenuCount, 1);
        assert.equal(contract.initial.nativeFontOptionCount, 2);
        assert.equal(contract.initial.ownedFontOptionCount, 18);
        assert.equal(contract.initialResources.presentationStyleOwners, 1);
        assert.equal(contract.initialResources.presentationRoots, 1);
        assert.equal(contract.initialResources.presentationListeners, 2);
        assert.deepEqual(contract.disposed.resources, {
            activeForms: 0,
            trackedElements: 0,
            observers: 0,
            listeners: 0,
            mutationSubscribers: 0,
            timers: 0,
            animationFrames: 0,
            presentationStyleOwners: 0,
            presentationRoots: 0,
            presentationListeners: 0,
        });
        assert.equal(contract.disposed.formMarker, null);
        assert.equal(contract.disposed.legacyMarker, null);
        assert.equal(contract.disposed.externalMarker, null);
        assert.equal(contract.disposed.viewportMarker, null);
        assert.equal(contract.disposed.headtextMarker, null);
        assert.equal(contract.disposed.subscriber, false);
        assert.equal(contract.disposed.legacyHeadtextSubscriber, false);
        assert.equal(contract.disposed.ownedFontRoots, 0);
        assert.equal(contract.disposed.presenterStyle, false);
        assert.equal(contract.reconnected.connected, true);
        assert.equal(contract.reconnected.headtextConnected, true);
        assert.equal(contract.positioned, true);
        assert.equal(contract.reconnectedResources.activeForms, 1);
        assert.equal(contract.reconnectedResources.mutationSubscribers, 1);
        assert.equal(contract.reconnectedResources.presentationStyleOwners, 1);
        assert.equal(contract.identitiesPreserved, true);
        assert.equal(contract.nativeFontOptionsPreserved, true);
        await session.page.evaluate(() => {
            const current = document.querySelector('form#write .write_subject .subject_list');
            const replacement = current.cloneNode(true);
            replacement.removeAttribute('data-dcuf-write-headtext-host');
            replacement.removeAttribute('data-dcuf-scroll-bound');
            window.__dcufDetachedHeadtextList = current;
            current.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => (
            document.querySelector('form#write .write_subject .subject_list')?.getAttribute('data-dcuf-write-headtext-host') === 'connected'
        ));
        const replacementContract = await session.page.evaluate(() => ({
            detachedMarker: window.__dcufDetachedHeadtextList?.getAttribute('data-dcuf-write-headtext-host'),
            replacementMarker: document.querySelector('form#write .write_subject .subject_list')?.getAttribute('data-dcuf-write-headtext-host'),
            headtextConnected: window.__dcufWriteEditorHostAdapter.snapshot().headtextConnected,
            subscriberCount: window.__dcufWriteEditorHostAdapter.snapshotResources().mutationSubscribers,
        }));
        assert.equal(replacementContract.detachedMarker, null);
        assert.equal(replacementContract.replacementMarker, 'connected');
        assert.equal(replacementContract.headtextConnected, true);
        assert.equal(replacementContract.subscriberCount, 1);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('글쓰기: 광고 cleanup adapter는 제거 범위와 bounded lifecycle을 보존한다', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 430, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const initial = await session.page.evaluate(() => {
            const adapter = window.__dcufWriteAdHostAdapter;
            if (!adapter) return { missing: true };
            const coordinator = window.__dcufRuntimeCoordinator;
            const writeBox = document.querySelector('.write_box');
            adapter.dispose();

            const nonMatchingScriptBox = document.createElement('div');
            nonMatchingScriptBox.dataset.fixtureWriteAdControl = 'non-matching-script';
            const nonMatchingScript = document.createElement('script');
            nonMatchingScript.type = 'application/json';
            nonMatchingScript.src = '/kas/static/not-ba.js';
            nonMatchingScriptBox.appendChild(nonMatchingScript);
            writeBox.appendChild(nonMatchingScriptBox);

            const nonMatchingInsBox = document.createElement('div');
            nonMatchingInsBox.dataset.fixtureWriteAdControl = 'non-matching-ins';
            const nonMatchingIns = document.createElement('ins');
            nonMatchingIns.className = 'fixture-not-kakao';
            nonMatchingInsBox.appendChild(nonMatchingIns);
            writeBox.appendChild(nonMatchingInsBox);

            const connected = adapter.connect(writeBox, { runtimeCoordinator: coordinator });
            const resources = adapter.snapshotResources();
            const duplicate = adapter.connect(writeBox, { runtimeCoordinator: coordinator });
            const duplicateResources = adapter.snapshotResources();

            const nonDivParent = document.createElement('span');
            nonDivParent.dataset.fixtureWriteAdControl = 'matching-non-div-parent';
            const matchingScript = document.createElement('script');
            matchingScript.type = 'application/json';
            matchingScript.src = '/kas/static/ba.min.js';
            nonDivParent.appendChild(matchingScript);
            writeBox.appendChild(nonDivParent);

            const target = document.createElement('div');
            target.dataset.fixtureWriteAd = 'delayed';
            const targetScript = document.createElement('script');
            targetScript.type = 'application/json';
            targetScript.src = 'https://t1.daumcdn.net/kas/static/ba.min.js';
            target.appendChild(targetScript);
            writeBox.appendChild(target);
            return {
                missing: false,
                connected,
                resources,
                duplicate,
                duplicateResources,
                snapshotFrozen: Object.isFrozen(connected),
                resourcesFrozen: Object.isFrozen(resources),
                serialized: JSON.parse(JSON.stringify(connected)),
            };
        });
        assert.equal(initial.missing, false, 'write ad adapter must be built into the guarded runtime');
        assert.equal(initial.snapshotFrozen, true);
        assert.equal(initial.resourcesFrozen, true);
        assert.deepEqual(initial.serialized, initial.connected);
        assert.deepEqual(initial.duplicateResources, initial.resources, 'duplicate connect must not add lifecycle owners');
        assert.equal(initial.resources.activeRoots, 1);
        assert.equal(initial.resources.mutationSubscribers, 1);
        assert.equal(initial.resources.observers, 0, 'the shared mutation bus must replace an adapter-owned observer');
        assert.equal(initial.resources.intervals, 1);
        assert.equal(initial.resources.listeners, 1);

        await session.page.waitForFunction(() => !document.querySelector('[data-fixture-write-ad="delayed"]'));
        const firstRemoval = await session.page.evaluate(() => ({
            snapshot: window.__dcufWriteAdHostAdapter.snapshot(),
            resources: window.__dcufWriteAdHostAdapter.snapshotResources(),
            nonMatchingScript: Boolean(document.querySelector('[data-fixture-write-ad-control="non-matching-script"]')),
            nonMatchingIns: Boolean(document.querySelector('[data-fixture-write-ad-control="non-matching-ins"]')),
            matchingNonDivParent: Boolean(document.querySelector('[data-fixture-write-ad-control="matching-non-div-parent"]')),
        }));
        assert.equal(firstRemoval.matchingNonDivParent, true, 'a matching signature without a direct div container must be preserved');
        assert.equal(firstRemoval.snapshot.removedContainers, 1);
        assert.equal(firstRemoval.snapshot.status, 'removed');
        assert.deepEqual(firstRemoval.resources, {
            activeRoots: 1,
            mutationSubscribers: 0,
            observers: 0,
            intervals: 0,
            listeners: 0,
        });
        assert.equal(firstRemoval.nonMatchingScript, true);
        assert.equal(firstRemoval.nonMatchingIns, true);

        await session.page.evaluate(() => {
            const current = document.querySelector('.write_box');
            const replacement = current.cloneNode(true);
            replacement.dataset.fixtureWriteBoxReplacement = '1';
            const target = document.createElement('div');
            target.dataset.fixtureWriteAd = 'replacement';
            const targetIns = document.createElement('ins');
            targetIns.className = 'kakao_ad_area';
            target.appendChild(targetIns);
            replacement.appendChild(target);
            current.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => (
            document.querySelector('.write_box[data-fixture-write-box-replacement="1"]')
            && !document.querySelector('[data-fixture-write-ad="replacement"]')
        ));
        const replacement = await session.page.evaluate(() => ({
            connected: window.__dcufWriteAdHostAdapter.snapshot().connected,
            rootReplaced: window.__dcufWriteAdHostAdapter.snapshot().rootReplaced,
            removedContainers: window.__dcufWriteAdHostAdapter.snapshot().removedContainers,
            resources: window.__dcufWriteAdHostAdapter.snapshotResources(),
            coordinatorOwnsSubscriber: window.__dcufRuntimeCoordinator?._mutationSubscribers?.has('write-ad-host-adapter') || false,
        }));
        assert.equal(replacement.connected, true);
        assert.equal(replacement.rootReplaced, true);
        assert.equal(replacement.removedContainers, 1);
        assert.deepEqual(replacement.resources, {
            activeRoots: 1,
            mutationSubscribers: 0,
            observers: 0,
            intervals: 0,
            listeners: 0,
        });
        assert.equal(replacement.coordinatorOwnsSubscriber, false);

        const disposed = await session.page.evaluate(() => {
            window.__dcufWriteAdHostAdapter.dispose();
            return {
                snapshot: window.__dcufWriteAdHostAdapter.snapshot(),
                resources: window.__dcufWriteAdHostAdapter.snapshotResources(),
                coordinatorOwnsSubscriber: window.__dcufRuntimeCoordinator?._mutationSubscribers?.has('write-ad-host-adapter') || false,
            };
        });
        assert.equal(disposed.snapshot.connected, false);
        assert.deepEqual(disposed.resources, {
            activeRoots: 0,
            mutationSubscribers: 0,
            observers: 0,
            intervals: 0,
            listeners: 0,
        });
        assert.equal(disposed.coordinatorOwnsSubscriber, false);

        const fallback = await session.page.evaluate(() => {
            const adapter = window.__dcufWriteAdHostAdapter;
            const writeBox = document.querySelector('.write_box');
            adapter.dispose();
            const connected = adapter.connect(writeBox);
            const resources = adapter.snapshotResources();
            const target = document.createElement('div');
            target.dataset.fixtureWriteAd = 'fallback';
            const targetIns = document.createElement('ins');
            targetIns.className = 'kakao_ad_area';
            target.appendChild(targetIns);
            writeBox.appendChild(target);
            return { connected, resources };
        });
        assert.equal(fallback.connected.status, 'watching');
        assert.deepEqual(fallback.resources, {
            activeRoots: 1,
            mutationSubscribers: 0,
            observers: 1,
            intervals: 1,
            listeners: 1,
        });
        await session.page.waitForFunction(() => !document.querySelector('[data-fixture-write-ad="fallback"]'));
        const fallbackRemoved = await session.page.evaluate(() => ({
            snapshot: window.__dcufWriteAdHostAdapter.snapshot(),
            resources: window.__dcufWriteAdHostAdapter.snapshotResources(),
        }));
        assert.equal(fallbackRemoved.snapshot.status, 'removed');
        assert.deepEqual(fallbackRemoved.resources, {
            activeRoots: 1,
            mutationSubscribers: 0,
            observers: 0,
            intervals: 0,
            listeners: 0,
        });

        await session.page.evaluate(() => {
            const adapter = window.__dcufWriteAdHostAdapter;
            const writeBox = document.querySelector('.write_box');
            adapter.dispose();
            adapter.connect(writeBox);
        });
        await session.page.waitForFunction(() => window.__dcufWriteAdHostAdapter.snapshot().status === 'timed-out', null, { timeout: 4000 });
        const timedOut = await session.page.evaluate(() => ({
            snapshot: window.__dcufWriteAdHostAdapter.snapshot(),
            resources: window.__dcufWriteAdHostAdapter.snapshotResources(),
        }));
        assert.equal(timedOut.snapshot.attempts, 10);
        assert.deepEqual(timedOut.resources, {
            activeRoots: 1,
            mutationSubscribers: 0,
            observers: 0,
            intervals: 0,
            listeners: 0,
        });

        const pagehide = await session.page.evaluate(() => {
            const adapter = window.__dcufWriteAdHostAdapter;
            const writeBox = document.querySelector('.write_box');
            adapter.dispose();
            adapter.connect(writeBox);
            window.dispatchEvent(new Event('pagehide'));
            return {
                snapshot: adapter.snapshot(),
                resources: adapter.snapshotResources(),
            };
        });
        assert.equal(pagehide.snapshot.status, 'pagehide');
        assert.deepEqual(pagehide.resources, {
            activeRoots: 1,
            mutationSubscribers: 0,
            observers: 0,
            intervals: 0,
            listeners: 0,
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('글쓰기: 입력·말머리·에디터 재렌더·HTML 전환에도 작성값이 보존된다', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 430, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const pendingLayerContract = await session.page.evaluate(() => {
            const inspectPending = (selector, positioningClass, positionedClass) => {
                const layer = document.querySelector(selector);
                layer.hidden = false;
                layer.classList.remove(positionedClass);
                layer.classList.add(positioningClass);
                if (positioningClass === 'dcuf-editor-layer-positioning') {
                    layer.setAttribute('data-dcuf-native-form-layer-state', 'positioning');
                }
                const result = {
                    visibility: getComputedStyle(layer).visibility,
                    pointerEvents: getComputedStyle(layer).pointerEvents
                };
                layer.hidden = true;
                return result;
            };
            return {
                editor: inspectPending('.fixture-fontsize-layer', 'dcuf-editor-layer-positioning', 'dcuf-editor-layer-positioned'),
                headtext: inspectPending('.fixture-write-toast', 'dcuf-headtext-tip-positioning', 'dcuf-headtext-tip-positioned')
            };
        });
        for (const [name, layer] of Object.entries(pendingLayerContract)) {
            assert.equal(layer.visibility, 'hidden', `${name} layer must stay hidden while its coordinates are unresolved`);
            assert.equal(layer.pointerEvents, 'none', `${name} layer must not intercept taps while positioning`);
        }
        const delayedEditorOpenLatencyMs = await session.page.evaluate(async () => {
            const layer = document.querySelector('.fixture-fontsize-layer');
            const group = layer.closest('.note-btn-group');
            const trigger = group.querySelector('.note-btn');
            layer.hidden = true;
            group.classList.remove('open');
            trigger.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
            await new Promise((resolve) => window.setTimeout(resolve, 250));
            const openedAt = performance.now();
            layer.hidden = false;
            group.classList.add('open');
            return new Promise((resolve) => {
                const deadline = openedAt + 800;
                const inspect = () => {
                    if (getComputedStyle(layer).visibility === 'visible'
                        && layer.classList.contains('dcuf-editor-layer-positioned')) {
                        const latency = performance.now() - openedAt;
                        layer.hidden = true;
                        group.classList.remove('open');
                        resolve(latency);
                        return;
                    }
                    if (performance.now() >= deadline) {
                        layer.hidden = true;
                        group.classList.remove('open');
                        resolve(800);
                        return;
                    }
                    requestAnimationFrame(inspect);
                };
                requestAnimationFrame(inspect);
            });
        });
        assert.equal(delayedEditorOpenLatencyMs < 120, true, `delayed editor layer positioning latency: ${delayedEditorOpenLatencyMs.toFixed(1)}ms`);
        const delayedHeadtextOpenLatencyMs = await session.page.evaluate(async () => {
            const layer = document.querySelector('.fixture-write-toast');
            const item = layer.closest('li');
            layer.hidden = true;
            item.classList.remove('fixture-delayed-open');
            item.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
            await new Promise((resolve) => window.setTimeout(resolve, 250));
            const openedAt = performance.now();
            layer.hidden = false;
            item.classList.add('fixture-delayed-open');
            return new Promise((resolve) => {
                const deadline = openedAt + 800;
                const inspect = () => {
                    if (getComputedStyle(layer).visibility === 'visible'
                        && layer.classList.contains('dcuf-headtext-tip-positioned')) {
                        const latency = performance.now() - openedAt;
                        layer.hidden = true;
                        item.classList.remove('fixture-delayed-open');
                        resolve(latency);
                        return;
                    }
                    if (performance.now() >= deadline) {
                        layer.hidden = true;
                        item.classList.remove('fixture-delayed-open');
                        resolve(800);
                        return;
                    }
                    requestAnimationFrame(inspect);
                };
                requestAnimationFrame(inspect);
            });
        });
        assert.equal(delayedHeadtextOpenLatencyMs < 120, true, `delayed headtext positioning latency: ${delayedHeadtextOpenLatencyMs.toFixed(1)}ms`);
        writeLayoutReports.push({
            variant: 'delayed-write-layer-positioning',
            editorOpenLatencyMs: Math.round(delayedEditorOpenLatencyMs * 10) / 10,
            headtextOpenLatencyMs: Math.round(delayedHeadtextOpenLatencyMs * 10) / 10
        });
        await session.page.evaluate(() => {
            window.__dcufFixture.toggleWriteLayer('dccon', true);
        });
        await session.page.waitForTimeout(80);
        const baseFloatingLayerContract = await session.page.evaluate(() => {
            const editor = document.querySelector('.note-editor');
            const toolbar = document.querySelector('.note-toolbar');
            const dccon = document.querySelector('.fixture-dccon-layer');
            const subject = document.querySelector('.write_subject');
            const subjectList = document.querySelector('.subject_list');
            const inspect = (layer) => {
                const rect = layer.getBoundingClientRect();
                const hit = document.elementFromPoint(rect.left + Math.min(20, rect.width / 2), rect.top + Math.min(80, rect.height / 2));
                return {
                    position: getComputedStyle(layer).position,
                    visibility: getComputedStyle(layer).visibility,
                    positioned: layer.classList.contains('dcuf-editor-layer-positioned'),
                    zIndex: Number(getComputedStyle(layer).zIndex),
                    width: Math.round(rect.width),
                    overflow: getComputedStyle(layer).overflow,
                    insideViewport: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 && rect.bottom <= innerHeight + 1,
                    topmost: layer === hit || layer.contains(hit)
                };
            };
            const result = {
                editorOverflow: getComputedStyle(editor).overflow,
                toolbarOverflowX: getComputedStyle(toolbar).overflowX,
                toolbarOverflowY: getComputedStyle(toolbar).overflowY,
                dcconGroupPosition: getComputedStyle(document.querySelector('button[aria-label="디시콘"]').closest('.note-btn-group')).position,
                subjectOverflow: getComputedStyle(subject).overflow,
                subjectListOverflowX: getComputedStyle(subjectList).overflowX,
                dccon: inspect(dccon)
            };
            return result;
        });
        await session.page.evaluate(() => {
            window.__dcufFixture.toggleWriteLayer('dccon', false);
            window.__dcufFixture.toggleWriteLayer('fontsize', true);
        });
        await session.page.waitForTimeout(80);
        const fontsizeContract = await session.page.locator('.fixture-fontsize-layer').evaluate((layer) => {
            const rect = layer.getBoundingClientRect();
            const hit = document.elementFromPoint(rect.left + Math.min(20, rect.width / 2), rect.top + Math.min(80, rect.height / 2));
            return {
                position: getComputedStyle(layer).position,
                visibility: getComputedStyle(layer).visibility,
                positioned: layer.classList.contains('dcuf-editor-layer-positioned'),
                zIndex: Number(getComputedStyle(layer).zIndex),
                width: Math.round(rect.width),
                rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
                overflow: getComputedStyle(layer).overflow,
                insideViewport: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 && rect.bottom <= innerHeight + 1,
                topmost: layer === hit || layer.contains(hit),
                hit: hit ? `${hit.tagName}#${hit.id}.${hit.className}:${hit.textContent?.trim()}:${hit.getAttribute('data-action') || ''}` : null
            };
        });
        await session.page.evaluate(() => {
            window.__dcufFixture.toggleWriteLayer('fontsize', false);
            window.__dcufFixture.toggleWriteLayer('headtext', true);
        });
        await session.page.waitForTimeout(80);
        const toastContract = await session.page.locator('.fixture-write-toast').evaluate((layer) => {
            const rect = layer.getBoundingClientRect();
            const hit = document.elementFromPoint(rect.left + Math.min(20, rect.width / 2), rect.top + Math.min(80, rect.height / 2));
            return {
                position: getComputedStyle(layer).position,
                visibility: getComputedStyle(layer).visibility,
                positioned: layer.classList.contains('dcuf-headtext-tip-positioned'),
                zIndex: Number(getComputedStyle(layer).zIndex),
                width: Math.round(rect.width),
                overflow: getComputedStyle(layer).overflow,
                insideViewport: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 && rect.bottom <= innerHeight + 1,
                topmost: layer === hit || layer.contains(hit)
            };
        });
        const floatingLayerContract = { ...baseFloatingLayerContract, fontsize: fontsizeContract, toast: toastContract };
        assert.equal(floatingLayerContract.editorOverflow, 'visible');
        assert.equal(floatingLayerContract.toolbarOverflowX, 'auto');
        assert.equal(floatingLayerContract.toolbarOverflowY, 'hidden');
        assert.equal(floatingLayerContract.dcconGroupPosition, 'relative');
        assert.equal(floatingLayerContract.subjectOverflow, 'visible');
        assert.equal(floatingLayerContract.subjectListOverflowX, 'auto');
        for (const [name, layer] of Object.entries({ dccon: floatingLayerContract.dccon, fontsize: floatingLayerContract.fontsize, toast: floatingLayerContract.toast })) {
            assert.equal(layer.visibility, 'visible', `${name} must only become visible after positioning`);
            assert.equal(layer.positioned, true, `${name} must expose a completed-position marker`);
        }
        for (const [name, layer] of Object.entries({ dccon: floatingLayerContract.dccon, toast: floatingLayerContract.toast })) {
            assert.equal(layer.position, 'fixed', `${name} must escape its scrolling ancestor`);
            assert.equal(layer.zIndex >= 1000, true, `${name} z-index`);
            assert.equal(layer.topmost, true, `${name} must be hit-testable above the card; hit=${layer.hit}; rect=${JSON.stringify(layer.rect)}`);
        }
        assert.equal(floatingLayerContract.fontsize.position, 'fixed', 'editor dropdowns must escape the horizontal toolbar scroller');
        assert.equal(floatingLayerContract.fontsize.zIndex >= 1000, true, 'fontsize z-index');
        assert.equal(floatingLayerContract.fontsize.topmost, true, `fontsize must remain hit-testable; hit=${floatingLayerContract.fontsize.hit}`);
        assert.equal(floatingLayerContract.dccon.width, 640, 'DCCon popup must keep the host width');
        assert.equal(floatingLayerContract.fontsize.width, 172, 'font-size popup must keep the host width');
        assert.equal(floatingLayerContract.dccon.overflow, 'visible', 'DCCon popup must keep host overflow styling');
        assert.equal(floatingLayerContract.fontsize.insideViewport, true);
        assert.equal(floatingLayerContract.toast.insideViewport, true);
        await session.page.evaluate(() => {
            window.__dcufFixture.toggleWriteLayer('dccon', false);
            window.__dcufFixture.toggleWriteLayer('fontsize', false);
            window.__dcufFixture.toggleWriteLayer('headtext', false);
        });
        await session.page.locator('#name').fill('fixture-user');
        await session.page.locator('#password').fill('fixture-password');
        await session.page.locator('#subject').fill('fixture subject');
        await session.page.evaluate(() => {
            window.__dcufFixture.selectWriteHeadtext('연재');
            window.__dcufFixture.setWriteEditor('fixture body');
            window.__dcufFixture.addWriteAttachment('fixture.png');
            window.__dcufFixture.rerenderWriteEditor();
        });
        await session.page.evaluate(() => window.__dcufFixture.toggleWriteHtml(true));
        assert.equal(await session.page.locator('.note-editor.fixture-html-mode .note-codable').evaluate((element) => getComputedStyle(element).display), 'block');
        assert.equal(await session.page.locator('.note-editor.fixture-html-mode .note-editable').evaluate((element) => getComputedStyle(element).display), 'none');
        await session.page.evaluate(() => window.__dcufFixture.toggleWriteHtml(false));
        assert.equal(await session.page.locator('.note-editor .note-codable').evaluate((element) => getComputedStyle(element).display), 'none');
        assert.equal(await session.page.locator('.note-editor .note-editable').evaluate((element) => getComputedStyle(element).display), 'block');
        const snapshot = await session.page.evaluate(() => window.__dcufFixture.snapshot().write);
        assert.equal(await session.page.locator('#name').inputValue(), 'fixture-user');
        assert.equal(await session.page.locator('#password').inputValue(), 'fixture-password');
        assert.equal(snapshot.subject, 'fixture subject');
        assert.equal(snapshot.headtext, '30');
        assert.equal(snapshot.memo.includes('fixture body'), true);
        assert.equal(snapshot.htmlMode, 'N');
        assert.equal(snapshot.attachments, 1);
        assert.equal(await session.page.locator('.note-editor[data-rerendered]').count(), 1);
        assert.equal(await session.page.locator('[data-headtext="연재"].active').count(), 1);
        const toolbarContract = await session.page.evaluate(() => {
            const toolbar = document.querySelector('.note-editor[data-rerendered] .note-toolbar');
            const label = toolbar.querySelector('.note-current-fontname');
            label.textContent = '';
            const style = getComputedStyle(toolbar);
            const labelStyle = getComputedStyle(label);
            const labelBeforeStyle = getComputedStyle(label, '::before');
            const rowTops = Array.from(toolbar.children)
                .filter((element) => element.getClientRects().length > 0)
                .map((element) => Math.round(element.getBoundingClientRect().top));
            return {
                overflowX: style.overflowX,
                overflowY: style.overflowY,
                touchAction: style.touchAction,
                scrollable: toolbar.scrollWidth > toolbar.clientWidth,
                rowSpread: Math.max(...rowTops) - Math.min(...rowTops),
                labelPlaceholder: labelBeforeStyle.content,
                labelColor: labelStyle.color,
                labelOpacity: labelStyle.opacity,
                labelVisibility: labelStyle.visibility
            };
        });
        assert.equal(toolbarContract.overflowX, 'auto');
        assert.equal(toolbarContract.overflowY, 'hidden');
        assert.equal(toolbarContract.touchAction.includes('pan-x'), true, 'native touch drag must scroll the editor toolbar');
        assert.equal(toolbarContract.scrollable, true, 'the single-row editor toolbar must scroll horizontally');
        assert.equal(toolbarContract.rowSpread <= 1, true, `editor toolbar rows must stay aligned; spread=${toolbarContract.rowSpread}`);
        assert.equal(toolbarContract.labelPlaceholder, '"글꼴"');
        assert.notEqual(toolbarContract.labelColor, 'rgba(0, 0, 0, 0)');
        assert.equal(toolbarContract.labelOpacity, '1');
        assert.equal(toolbarContract.labelVisibility, 'visible');

        await session.page.evaluate(() => { document.querySelector('.note-editor[data-rerendered] .note-toolbar').scrollLeft = 0; });
        const toolbarBox = await session.page.locator('.note-editor[data-rerendered] .note-toolbar').boundingBox();
        await session.page.mouse.move(toolbarBox.x + toolbarBox.width - 24, toolbarBox.y + (toolbarBox.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(toolbarBox.x + 40, toolbarBox.y + (toolbarBox.height / 2), { steps: 6 });
        await session.page.mouse.up();
        const toolbarDragContract = await session.page.evaluate(() => ({
            scrollLeft: document.querySelector('.note-editor[data-rerendered] .note-toolbar').scrollLeft,
            openDropdowns: Array.from(document.querySelectorAll('.note-editor[data-rerendered] .note-dropdown-menu'))
                .filter((layer) => getComputedStyle(layer).display !== 'none').length
        }));
        assert.equal(toolbarDragContract.scrollLeft > 0, true, 'mouse drag must scroll the editor toolbar');
        assert.equal(toolbarDragContract.openDropdowns, 0, 'toolbar drag must not activate the button beneath the pointer');
        await session.page.locator('.note-editor[data-rerendered] .note-fontname button.dropdown-toggle').click();
        assert.equal(await session.page.locator('.note-editor[data-rerendered] .dropdown-fontname > .dcuf-write-font-menu > .note-dropdown-item').count(), 18, 'the full owned mobile font menu must survive editor rerender');
        assert.equal(await session.page.locator('.note-editor[data-rerendered] .dropdown-fontname > [data-dcuf-role="native-font-option"]').count(), 2, 'host font options must remain in place after editor rerender');
        const fontMenuTopology = await session.page.locator('.note-editor[data-rerendered] .dropdown-fontname').evaluate((menu) => ({
            directRoles: Array.from(menu.children).map((child) => child.getAttribute('data-dcuf-role') || child.getAttribute('data-dcuf-owned-root') || ''),
            nativeHidden: Array.from(menu.querySelectorAll(':scope > [data-dcuf-role="native-font-option"]'))
                .every((item) => getComputedStyle(item).display === 'none'),
            visibleOwned: Array.from(menu.querySelectorAll(':scope > .dcuf-write-font-menu > [data-dcuf-font-value]'))
                .filter((item) => getComputedStyle(item).display !== 'none').length,
        }));
        assert.deepEqual(fontMenuTopology.directRoles, ['native-font-option', 'native-font-option', 'font-options']);
        assert.equal(fontMenuTopology.nativeHidden, true, 'preserved host font options must not duplicate the visible owned list');
        assert.equal(fontMenuTopology.visibleOwned, 18, 'exactly the owned compatibility font set must be visible');
        await session.page.locator('.note-editor[data-rerendered] .dropdown-fontname [data-value="Arial"]').evaluate((item) => {
            item.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
            item.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        });
        assert.equal(await session.page.locator('.note-editor[data-rerendered] .note-current-fontname').textContent(), 'Arial');
        assert.equal(await session.page.locator('.note-editor[data-rerendered] .dropdown-fontname [data-value="Arial"].checked').count(), 1);
        const editorLayout = await session.page.evaluate(() => {
            const formRect = document.querySelector('form#write').getBoundingClientRect();
            const editorRect = document.querySelector('.note-editor[data-rerendered]').getBoundingClientRect();
            const editableRect = document.querySelector('.note-editor[data-rerendered] .note-editable').getBoundingClientRect();
            const toolbar = document.querySelector('.note-editor[data-rerendered] .note-toolbar');
            const toolbarButtonRect = toolbar.querySelector('button').getBoundingClientRect();
            return {
                editorInsideForm: editorRect.left >= formRect.left - 1 && editorRect.right <= formRect.right + 1,
                editableInsideForm: editableRect.left >= formRect.left - 1 && editableRect.right <= formRect.right + 1,
                toolbarOverflowX: getComputedStyle(toolbar).overflowX,
                toolbarOverflowY: getComputedStyle(toolbar).overflowY,
                toolbarButtonHeight: Math.round(toolbarButtonRect.height)
            };
        });
        assert.equal(editorLayout.editorInsideForm, true);
        assert.equal(editorLayout.editableInsideForm, true);
        assert.equal(editorLayout.toolbarOverflowX, 'auto');
        assert.equal(editorLayout.toolbarOverflowY, 'hidden');
        assert.equal(editorLayout.toolbarButtonHeight >= 38, true);

        const clickTarget = session.page.locator('.subject_list > li').nth(1);
        const clickValue = await clickTarget.getAttribute('data-no');
        await clickTarget.click();
        assert.equal(await session.page.locator('[name="headtext"]').inputValue(), clickValue, 'a normal pointer click must select a headtext');
        assert.equal(await clickTarget.evaluate((element) => element.classList.contains('active')), true);
        await session.page.waitForTimeout(350);

        const jitterTarget = session.page.locator('.subject_list > li').nth(2);
        const jitterValue = await jitterTarget.getAttribute('data-no');
        const jitterBox = await jitterTarget.boundingBox();
        await session.page.mouse.move(jitterBox.x + (jitterBox.width / 2), jitterBox.y + (jitterBox.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(jitterBox.x + (jitterBox.width / 2) + 3, jitterBox.y + (jitterBox.height / 2), { steps: 2 });
        await session.page.mouse.up();
        assert.equal(await session.page.locator('[name="headtext"]').inputValue(), jitterValue, 'minor pointer jitter must remain a click');

        await session.page.evaluate(() => {
            const list = document.querySelector('.subject_list');
            list.scrollLeft = 0;
        });
        const selectedBeforeDrag = await session.page.locator('[name="headtext"]').inputValue();
        const dragBox = await session.page.locator('.subject_list').boundingBox();
        await session.page.mouse.move(dragBox.x + dragBox.width - 24, dragBox.y + (dragBox.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(dragBox.x + 40, dragBox.y + (dragBox.height / 2), { steps: 6 });
        await session.page.mouse.up();
        const dragContract = await session.page.evaluate(() => ({
            scrollLeft: document.querySelector('.subject_list').scrollLeft,
            headtext: document.querySelector('[name="headtext"]').value,
            touchAction: getComputedStyle(document.querySelector('.subject_list')).touchAction
        }));
        assert.equal(dragContract.scrollLeft > 0, true, 'mouse drag must scroll the headtext strip');
        assert.equal(dragContract.headtext, selectedBeforeDrag, 'drag must not select a headtext');
        assert.equal(dragContract.touchAction.includes('pan-x'), true, 'native touch drag must remain enabled');

        const postDragTarget = session.page.locator('.subject_list > li').nth(3);
        const postDragValue = await postDragTarget.getAttribute('data-no');
        await postDragTarget.click();
        assert.equal(await session.page.locator('[name="headtext"]').inputValue(), postDragValue, 'the next click after a drag must select normally');

        const darkTheme = await session.page.evaluate(() => {
            window.__dcufFixture.toggleDark(true);
            const bodyStyle = getComputedStyle(document.body);
            const formStyle = getComputedStyle(document.querySelector('form#write'));
            const inputStyle = getComputedStyle(document.querySelector('#subject'));
            const toolbarButtonStyle = getComputedStyle(document.querySelector('.note-toolbar .note-btn'));
            const inactiveHeadtextStyle = getComputedStyle(document.querySelector('.subject_list > li:not(.active)'));
            const resolveWriteColor = value => {
                const probe = document.createElement('span');
                probe.style.color = value;
                document.querySelector('form#write').append(probe);
                const color = getComputedStyle(probe).color;
                probe.remove();
                return color;
            };
            return {
                accent: bodyStyle.getPropertyValue('--dcuf-write-accent').trim(),
                formBackground: formStyle.backgroundColor,
                inputColor: inputStyle.color,
                toolbarButtonBackground: toolbarButtonStyle.backgroundColor,
                toolbarButtonColor: toolbarButtonStyle.color,
                inactiveHeadtextColor: inactiveHeadtextStyle.color,
                expectedToolbarColor: resolveWriteColor('var(--dcuf-write-fg)')
            };
        });
        assert.equal(darkTheme.accent, '#8cb4ff');
        assert.notEqual(darkTheme.formBackground, 'rgb(255, 255, 255)');
        assert.notEqual(darkTheme.inputColor, 'rgb(34, 34, 34)');
        assert.notEqual(darkTheme.toolbarButtonBackground, 'rgb(255, 255, 255)');
        assert.equal(darkTheme.toolbarButtonColor, darkTheme.expectedToolbarColor);
        assert.equal(darkTheme.inactiveHeadtextColor, 'rgb(210, 220, 237)');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

test('글쓰기: 중복 등록은 외부 이동 없이 로컬 mock에 한 번만 전달된다', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/write/?id=test');
        await session.page.locator('#subject').fill('submit contract');
        await session.page.evaluate(() => window.__dcufFixture.setWriteEditor('submit body'));
        await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
            form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
        });
        await session.page.waitForFunction(() => document.querySelector('form#write')?.dataset.submitStatus === 'done');
        assert.equal(server.state.writeSubmissions.length, 1);
        assert.equal(server.state.writeSubmissions[0].values.subject, 'submit contract');
        assert.equal(server.state.writeSubmissions[0].values.memo.includes('submit body'), true);
        assert.equal(session.page.url().includes('/board/write/'), true);
    } finally { await session.close(); }
});

mobileTest('글쓰기: 네이티브 모바일 기준 fixture는 가로 넘침 없이 핵심 터치 UI를 제공한다', 'write', async ({ browser, server }) => {
    const native = await createRawPage(browser, server.baseUrl, { viewport: { width: 390, height: 844 } });
    try {
        await native.goto('/__testbed/native-write');
        const report = await native.page.evaluate(() => {
            const touchTargets = Array.from(document.querySelectorAll('button, input')).map((element) => {
                const rect = element.getBoundingClientRect();
                return { width: Math.round(rect.width), height: Math.round(rect.height), name: element.getAttribute('name') || element.textContent.trim() };
            });
            return {
                variant: 'native-reference',
                viewport: { width: innerWidth, height: innerHeight },
                scrollWidth: document.documentElement.scrollWidth,
                overflowX: Math.max(0, document.documentElement.scrollWidth - innerWidth),
                domNodes: document.getElementsByTagName('*').length,
                touchTargets
            };
        });
        writeLayoutReports.push(report);
        assert.equal(await native.page.locator('form#writeForm').count(), 1);
        assert.equal(await native.page.locator('[name="subject"], [name="memo"], [contenteditable="true"]').count(), 3);
        assert.equal(report.overflowX, 0);
        assert.equal(report.touchTargets.filter((item) => item.height >= 38).length >= 8, true);
    } finally { await native.close(); }

    for (const variant of ['major', 'minor']) {
        const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width: 390, height: 844 } });
        try {
            await session.goto(variant === 'minor' ? '/mgallery/board/write/?id=test' : '/board/write/?id=test');
            const report = await session.page.evaluate((name) => {
                const rectOf = (selector) => {
                    const rect = document.querySelector(selector).getBoundingClientRect();
                    return {
                        left: Math.round(rect.left),
                        right: Math.round(rect.right),
                        width: Math.round(rect.width),
                        height: Math.round(rect.height)
                    };
                };
                const touchTargets = Array.from(document.querySelectorAll([
                    'form#write #subject',
                    'form#write #name',
                    'form#write #password',
                    'form#write #code',
                    'form#write .note-toolbar button',
                    'form#write .note-toolbar-media button',
                    'form#write .fixture-write-actions button'
                ].join(','))).filter((element) => element.getClientRects().length > 0).map((element) => {
                    const rect = element.getBoundingClientRect();
                    return {
                        id: element.id || element.dataset.command || element.textContent.trim(),
                        width: Math.round(rect.width),
                        height: Math.round(rect.height)
                    };
                });
                return {
                    variant: name,
                    viewport: { width: innerWidth, height: innerHeight },
                    scrollWidth: document.documentElement.scrollWidth,
                    overflowX: Math.max(0, document.documentElement.scrollWidth - innerWidth),
                    domNodes: document.getElementsByTagName('*').length,
                    form: rectOf('form#write'),
                    subject: rectOf('#subject'),
                    editor: rectOf('.note-editor'),
                    attachment: rectOf('.fixture-attachment-panel'),
                    aiPrompt: rectOf('.fixture-live-ai-prompt'),
                    actions: rectOf('.fixture-write-actions'),
                    visual: (() => {
                        const actions = getComputedStyle(document.querySelector('.fixture-write-actions'));
                        const cancel = getComputedStyle(document.querySelector('.fixture-write-actions .btn_grey'));
                        const submit = getComputedStyle(document.querySelector('.fixture-write-actions .btn_blue'));
                        const htmlGroup = document.querySelector('.fixture-html-group');
                        const subjectPanel = document.querySelector('.write_subject');
                        const captcha = document.querySelector('.captcha');
                        const htmlButton = htmlGroup.querySelector('.note-btn');
                        const htmlToolbar = htmlGroup.closest('[role="toolbar"]');
                        const htmlRect = htmlButton.getBoundingClientRect();
                        const toolbarRect = htmlToolbar.getBoundingClientRect();
                        const headtextLabel = subjectPanel?.querySelector('.dcuf-write-headtext-label');
                        const panelRect = subjectPanel?.getBoundingClientRect();
                        const labelRect = headtextLabel?.getBoundingClientRect();
                        const headtextList = subjectPanel?.querySelector('.subject_list');
                        const headtextRects = Array.from(headtextList?.querySelectorAll(':scope > li') || [])
                            .map((item) => item.getBoundingClientRect());
                        const surfaceProbe = document.createElement('span');
                        surfaceProbe.style.cssText = 'position:fixed;visibility:hidden;background:transparent';
                        document.body.appendChild(surfaceProbe);
                        const expectedSubjectBackground = getComputedStyle(surfaceProbe).backgroundColor;
                        surfaceProbe.style.background = 'var(--dcuf-theme-surface-input)';
                        const expectedInputBackground = getComputedStyle(surfaceProbe).backgroundColor;
                        surfaceProbe.remove();
                        return {
                            actionRadius: parseFloat(actions.borderRadius) || 0,
                            cancelBackground: cancel.backgroundColor,
                            submitBackground: submit.backgroundImage === 'none' ? submit.backgroundColor : submit.backgroundImage,
                            submitColor: submit.color,
                            submitRadius: parseFloat(submit.borderRadius) || 0,
                            htmlBeforeContent: getComputedStyle(htmlGroup, '::before').content,
                            htmlContained: htmlRect.top >= toolbarRect.top - 1 && htmlRect.bottom <= toolbarRect.bottom + 1,
                            subjectBackground: subjectPanel ? getComputedStyle(subjectPanel).backgroundColor : null,
                            expectedSubjectBackground,
                            expectedInputBackground,
                            subjectRadius: subjectPanel ? parseFloat(getComputedStyle(subjectPanel).borderRadius) || 0 : null,
                            headtextLabelInset: panelRect && labelRect ? {
                                top: Math.round(labelRect.top - panelRect.top),
                                left: Math.round(labelRect.left - panelRect.left),
                                bottom: Math.round(panelRect.bottom - labelRect.bottom)
                            } : null,
                            headtextMaxGap: headtextRects.length > 1
                                ? Math.max(...headtextRects.slice(1).map((rect, index) => Math.round(rect.left - headtextRects[index].right)))
                                : null,
                            headtextOuterOverflow: subjectPanel ? getComputedStyle(subjectPanel).overflowX : null,
                            headtextListOverflow: headtextList ? getComputedStyle(headtextList).overflowX : null,
                            headtextScrollbarWidth: headtextList ? getComputedStyle(headtextList).scrollbarWidth : null,
                            headtextScrollable: headtextList ? headtextList.scrollWidth > headtextList.clientWidth : null,
                            captchaBackground: captcha ? getComputedStyle(captcha).backgroundColor : null
                        };
                    })(),
                    touchTargets
                };
            }, variant);
            writeLayoutReports.push(report);
            assert.equal(report.overflowX, 0, `${variant} write page must not overflow horizontally`);
            for (const [name, rect] of Object.entries({
                form: report.form,
                subject: report.subject,
                editor: report.editor,
                attachment: report.attachment,
                aiPrompt: report.aiPrompt,
                actions: report.actions
            })) {
                assert.equal(rect.left >= 0 && rect.right <= report.viewport.width + 1, true, `${variant} ${name} must stay inside viewport`);
            }
            for (const id of ['subject', 'name', 'password', 'write-submit']) {
                const target = report.touchTargets.find((item) => item.id === id);
                assert.equal(Boolean(target), true, `${variant} ${id} touch target must exist`);
                assert.equal(target.height >= 38, true, `${variant} ${id} touch target height: ${target.height}`);
            }
            assert.equal(report.touchTargets.filter((item) => item.height >= 38).length >= 12, true);
            assert.equal(report.visual.actionRadius >= 10, true);
            assert.equal(report.visual.submitRadius >= 10, true);
            assert.notEqual(report.visual.submitBackground, report.visual.cancelBackground);
            assert.equal(report.visual.submitColor, await resolveWriteInk(session.page));
            assert.equal(['none', 'normal', '""'].includes(report.visual.htmlBeforeContent), true);
            assert.equal(report.visual.htmlContained, true);
            if (variant === 'minor') {
                assert.equal(report.visual.subjectBackground, report.visual.expectedSubjectBackground);
                assert.equal(report.visual.subjectRadius >= 10, true);
                assert.equal(report.visual.headtextLabelInset.top >= 5, true);
                assert.equal(report.visual.headtextLabelInset.left >= 5, true);
                assert.equal(report.visual.headtextLabelInset.bottom >= 5, true);
                assert.equal(report.visual.headtextMaxGap <= 4, true, `headtext gap: ${report.visual.headtextMaxGap}`);
                assert.equal(report.visual.headtextOuterOverflow, 'visible');
                assert.equal(report.visual.headtextListOverflow, 'auto');
                assert.equal(report.visual.headtextScrollbarWidth, 'none');
                assert.equal(report.visual.headtextScrollable, true);
                assert.equal(report.visual.captchaBackground, report.visual.expectedInputBackground);
            }
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }

    for (const width of [900, 1280, 1600]) {
        const desktop = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage, viewport: { width, height: 900 } });
        try {
            await desktop.goto('/mgallery/board/write/?id=test');
            const report = await desktop.page.evaluate(() => {
                const form = document.querySelector('form#write').getBoundingClientRect();
                const aiPrompt = document.querySelector('.fixture-live-ai-prompt').getBoundingClientRect();
                const toolbar = document.querySelector('.note-toolbar');
                const toolbarStyle = getComputedStyle(toolbar);
                const toolbarRowTops = Array.from(toolbar.children)
                    .filter((element) => element.getClientRects().length > 0)
                    .map((element) => Math.round(element.getBoundingClientRect().top));
                return {
                    variant: `minor-desktop-fluid-${innerWidth}`,
                    viewport: { width: innerWidth, height: innerHeight },
                    scrollWidth: document.documentElement.scrollWidth,
                    overflowX: Math.max(0, document.documentElement.scrollWidth - innerWidth),
                    form: { left: Math.round(form.left), right: Math.round(form.right), width: Math.round(form.width) },
                    aiPrompt: { left: Math.round(aiPrompt.left), right: Math.round(aiPrompt.right), width: Math.round(aiPrompt.width) },
                    toolbarFlexWrap: toolbarStyle.flexWrap,
                    toolbarOverflowX: toolbarStyle.overflowX,
                    toolbarScrollable: toolbar.scrollWidth > toolbar.clientWidth,
                    toolbarRowSpread: Math.max(...toolbarRowTops) - Math.min(...toolbarRowTops)
                };
            });
            writeLayoutReports.push(report);
            assert.equal(report.overflowX, 0);
            assert.equal(Math.abs(report.form.width - (width - 20)) <= 1, true, `desktop fluid form width at ${width}: ${report.form.width}`);
            assert.equal(report.aiPrompt.left >= report.form.left && report.aiPrompt.right <= report.form.right, true);
            assert.equal(report.toolbarFlexWrap, 'nowrap', 'desktop-sized write toolbar must also remain on one row');
            assert.equal(report.toolbarOverflowX, 'auto', 'desktop-sized write toolbar must scroll instead of wrapping');
            assert.equal(report.toolbarRowSpread <= 1, true, `desktop-sized toolbar must stay on one row; spread=${report.toolbarRowSpread}`);
            if (width === 900) assert.equal(report.toolbarScrollable, true, 'narrow desktop-sized toolbar must have horizontal scroll range');
            assertNoRuntimeErrors(await getMetrics(desktop.page), desktop.consoleErrors);
        } finally { await desktop.close(); }
    }

    const desktopSiteMobile = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 980, height: 1800 },
        screen: { width: 412, height: 915 },
        deviceScaleFactor: 2.625,
        hasTouch: true
    });
    try {
        await desktopSiteMobile.goto('/mgallery/board/write/?id=test');
        await desktopSiteMobile.page.evaluate(() => {
            window.__dcufFixture.toggleWriteLayer('dccon', true);
            window.__dcufFixture.toggleWriteLayer('headtext', true);
        });
        await desktopSiteMobile.page.waitForTimeout(80);
        const firstLayerReport = await desktopSiteMobile.page.evaluate(() => {
            const inspectLayer = (selector) => {
                const layer = document.querySelector(selector);
                const rect = layer.getBoundingClientRect();
                const hit = document.elementFromPoint(rect.left + Math.min(16, rect.width / 2), rect.top + Math.min(80, rect.height / 2));
                return {
                    rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                    cssLeft: getComputedStyle(layer).left,
                    cssTop: getComputedStyle(layer).top,
                    overflow: getComputedStyle(layer).overflow,
                    insideViewport: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 && rect.bottom <= innerHeight + 1,
                    topmost: layer === hit || layer.contains(hit)
                };
            };
            return {
                dccon: inspectLayer('.fixture-dccon-layer'),
                headtext: inspectLayer('.fixture-write-toast')
            };
        });
        await desktopSiteMobile.page.evaluate(() => {
            window.__dcufFixture.toggleWriteLayer('dccon', false);
            window.__dcufFixture.toggleWriteLayer('fontsize', true);
        });
        await desktopSiteMobile.page.waitForTimeout(80);
        const report = await desktopSiteMobile.page.evaluate((firstLayers) => {
            const container = document.querySelector('#container').getBoundingClientRect();
            const writeWrap = document.querySelector('#write_wrap').getBoundingClientRect();
            const form = document.querySelector('form#write').getBoundingClientRect();
            const subject = document.querySelector('#subject').getBoundingClientRect();
            const physicalRatio = screen.width / innerWidth;
            const inspectLayer = (selector) => {
                const layer = document.querySelector(selector);
                const rect = layer.getBoundingClientRect();
                const hit = document.elementFromPoint(rect.left + Math.min(16, rect.width / 2), rect.top + Math.min(80, rect.height / 2));
                return {
                    rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                    cssLeft: getComputedStyle(layer).left,
                    cssTop: getComputedStyle(layer).top,
                    overflow: getComputedStyle(layer).overflow,
                    insideViewport: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 && rect.bottom <= innerHeight + 1,
                    topmost: layer === hit || layer.contains(hit)
                };
            };
            return {
                variant: 'minor-desktop-site-mobile',
                screenWidth: screen.width,
                viewportWidth: innerWidth,
                classApplied: document.body.classList.contains('dcuf-write-desktop-site-mobile'),
                scale: Number(getComputedStyle(document.body).getPropertyValue('--dcuf-write-desktop-site-scale')),
                container: { left: container.left, right: container.right, width: container.width },
                writeWrap: { left: writeWrap.left, right: writeWrap.right, width: writeWrap.width },
                form: { left: form.left, right: form.right, width: form.width },
                formToWrapRatio: form.width / writeWrap.width,
                formWidth: Math.round(form.width),
                physicalFormWidth: form.width * physicalRatio,
                physicalSubjectHeight: subject.height * physicalRatio,
                overflowX: Math.max(0, document.documentElement.scrollWidth - innerWidth),
                layers: {
                    dccon: firstLayers.dccon,
                    fontsize: inspectLayer('.fixture-fontsize-layer'),
                    headtext: firstLayers.headtext
                }
            };
        }, firstLayerReport);
        writeLayoutReports.push(report);
        assert.equal(report.screenWidth, 412);
        assert.equal(report.viewportWidth, 980);
        assert.equal(report.classApplied, true);
        assert.equal(report.scale > 2.3 && report.scale < 2.5, true, `desktop-site scale: ${report.scale}`);
        assert.equal(report.formToWrapRatio >= 0.98, true, `form/write-wrap ratio: ${report.formToWrapRatio}`);
        assert.equal(Math.abs(report.form.left - report.writeWrap.left) <= 1, true, `form left: ${report.form.left}, wrap left: ${report.writeWrap.left}`);
        assert.equal(Math.abs(report.form.right - report.writeWrap.right) <= 1, true, `form right: ${report.form.right}, wrap right: ${report.writeWrap.right}`);
        assert.equal(report.physicalFormWidth >= report.screenWidth - 20, true, `physical form width: ${report.physicalFormWidth}`);
        assert.equal(report.physicalSubjectHeight >= 44, true, `physical input height: ${report.physicalSubjectHeight}`);
        assert.equal(report.overflowX, 0);
        assert.equal(Math.round(report.layers.dccon.rect.width), 640, 'desktop-site DCCon popup must keep host width');
        assert.equal(Math.round(report.layers.fontsize.rect.width * (report.screenWidth / report.viewportWidth)), 172, 'desktop-site font-size popup must keep its physical host width');
        assert.equal(report.layers.dccon.overflow, 'visible');
        for (const [name, layer] of Object.entries(report.layers)) {
            assert.equal(layer.insideViewport, true, `${name} must stay inside desktop-site mobile viewport`);
            assert.equal(layer.topmost, true, `${name} must remain topmost in desktop-site mobile mode`);
        }

        const mobileViewportLayerContract = await desktopSiteMobile.page.evaluate(async () => {
            const visualViewport = window.visualViewport;
            const fakeViewport = { offsetLeft: 0, offsetTop: 0, pageLeft: 0, pageTop: 0, width: 979.8095, height: 2139.8245, scale: 0.4206843 };
            if (visualViewport) {
                for (const property of Object.keys(fakeViewport)) {
                    Object.defineProperty(visualViewport, property, { configurable: true, get: () => fakeViewport[property] });
                }
            }
            const inspect = (selector) => {
                const layer = document.querySelector(selector);
                const rect = layer.getBoundingClientRect();
                const style = getComputedStyle(layer);
                return {
                    rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                    offsetWidth: layer.offsetWidth,
                    position: style.position,
                    zoom: style.zoom,
                    positionedLeft: style.getPropertyValue('--dcuf-editor-layer-left').trim(),
                    positionedTop: style.getPropertyValue('--dcuf-editor-layer-top').trim(),
                    positionedMaxWidth: style.getPropertyValue('--dcuf-editor-layer-max-width').trim(),
                    positionedMaxHeight: style.getPropertyValue('--dcuf-editor-layer-max-height').trim(),
                    zIndex: Number(style.zIndex),
                    overflowX: style.overflowX,
                    overflowY: style.overflowY,
                    scrollWidth: layer.scrollWidth,
                    clientWidth: layer.clientWidth,
                    scrollHeight: layer.scrollHeight,
                    clientHeight: layer.clientHeight,
                    itemCount: layer.querySelectorAll(':scope > .dcuf-write-font-menu > .note-dropdown-item').length,
                    nativeItemCount: layer.querySelectorAll(':scope > [data-dcuf-role="native-font-option"]').length,
                    anchorRect: (() => {
                        const anchor = layer.closest('.note-btn-group');
                        const rect = anchor.getBoundingClientRect();
                        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height, offsetWidth: anchor.offsetWidth };
                    })()
                };
            };
            const settle = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

            window.__dcufFixture.toggleWriteLayer('fontsize', false);
            window.__dcufFixture.toggleWriteLayer('fontname', true);
            visualViewport?.dispatchEvent(new Event('resize'));
            await settle();
            const fontname = inspect('.fixture-fontname-layer');

            window.__dcufFixture.toggleWriteLayer('fontname', false);
            window.__dcufFixture.toggleWriteLayer('lineheight', true);
            visualViewport?.dispatchEvent(new Event('resize'));
            await settle();
            const lineheight = inspect('.fixture-lineheight-layer');

            window.__dcufFixture.toggleWriteLayer('lineheight', false);
            window.__dcufFixture.toggleWriteLayer('paragraph', true);
            visualViewport?.dispatchEvent(new Event('resize'));
            await settle();
            const paragraph = inspect('.fixture-paragraph-layer');

            window.__dcufFixture.toggleWriteLayer('paragraph', false);
            window.__dcufFixture.toggleWriteLayer('table', true);
            visualViewport?.dispatchEvent(new Event('resize'));
            await settle();
            const table = inspect('.fixture-table-layer');

            window.__dcufFixture.toggleWriteLayer('table', false);
            window.__dcufFixture.toggleWriteLayer('color', true);
            visualViewport?.dispatchEvent(new Event('resize'));
            await settle();
            const color = inspect('.fixture-color-layer');
            const colorLayer = document.querySelector('.fixture-color-layer');
            colorLayer.dispatchEvent(new Event('scroll'));
            await settle();
            const remainsOpenOnInternalScroll = getComputedStyle(colorLayer).display !== 'none';
            window.scrollBy(0, 120);
            await settle();
            const colorAfterPageScroll = inspect('.fixture-color-layer');
            const remainsOpenOnPageScroll = getComputedStyle(colorLayer).display !== 'none';
            const fontButton = document.querySelector('.note-fontname button.dropdown-toggle');
            const containerWidth = document.querySelector('#container').getBoundingClientRect().width;
            const scaledVisualWidth = fakeViewport.width * fakeViewport.scale;
            const coordinateScale = containerWidth <= scaledVisualWidth + 2 ? fakeViewport.scale : 1;
            return {
                viewport: {
                    left: fakeViewport.offsetLeft * coordinateScale,
                    top: fakeViewport.offsetTop * coordinateScale,
                    width: fakeViewport.width * coordinateScale,
                    height: fakeViewport.height * coordinateScale
                },
                fontButton: {
                    width: fontButton.getBoundingClientRect().width,
                    label: fontButton.querySelector('.note-current-fontname')?.textContent?.trim() || ''
                },
                fontname,
                lineheight,
                paragraph,
                table,
                color,
                colorAfterPageScroll,
                remainsOpenOnInternalScroll,
                remainsOpenOnPageScroll
            };
        });
        for (const [name, layer] of Object.entries({
            fontname: mobileViewportLayerContract.fontname,
            lineheight: mobileViewportLayerContract.lineheight,
            paragraph: mobileViewportLayerContract.paragraph,
            table: mobileViewportLayerContract.table,
            color: mobileViewportLayerContract.color
        })) {
            const viewport = mobileViewportLayerContract.viewport;
            const geometry = `layer=${JSON.stringify(layer)} viewport=${JSON.stringify(viewport)}`;
            assert.equal(layer.rect.left >= viewport.left - 1, true, `${name} left must stay in the scaled visual viewport; ${geometry}`);
            assert.equal(layer.rect.right <= viewport.left + viewport.width + 1, true, `${name} right must stay in the scaled visual viewport; ${geometry}`);
            assert.equal(layer.rect.top >= viewport.top - 1, true, `${name} top must stay in the scaled visual viewport; ${geometry}`);
            assert.equal(layer.rect.bottom <= viewport.top + viewport.height + 1, true, `${name} bottom must stay in the scaled visual viewport; ${geometry}`);
            assert.equal(layer.zIndex >= 2147483647, true, `${name} must remain above write cards`);
        }
        for (const [name, layer] of Object.entries({
            fontname: mobileViewportLayerContract.fontname,
            lineheight: mobileViewportLayerContract.lineheight,
            paragraph: mobileViewportLayerContract.paragraph,
            table: mobileViewportLayerContract.table,
            color: mobileViewportLayerContract.color
        })) {
            assert.equal(layer.position, 'fixed', `${name} must escape the horizontal toolbar scroller`);
        }
        assert.equal(mobileViewportLayerContract.fontButton.width >= 88, true, 'the mobile font button must not collapse to a caret-only control');
        assert.equal(mobileViewportLayerContract.fontButton.label, '글꼴');
        assert.equal(mobileViewportLayerContract.fontname.itemCount, 18, 'the Android-filtered font menu must be restored');
        assert.equal(mobileViewportLayerContract.fontname.nativeItemCount, 2, 'the original host font options must remain in place');
        assert.equal(mobileViewportLayerContract.color.scrollWidth > mobileViewportLayerContract.color.clientWidth, true, 'the wide color palette must scroll internally instead of leaving the viewport');
        assert.equal(mobileViewportLayerContract.remainsOpenOnInternalScroll, true, 'scrolling inside a dropdown must keep it open');
        assert.equal(mobileViewportLayerContract.remainsOpenOnPageScroll, true, 'page scrolling must not fight Summernote open state');
        const colorGap = mobileViewportLayerContract.color.rect.top - mobileViewportLayerContract.color.anchorRect.bottom;
        const colorGapAfterScroll = mobileViewportLayerContract.colorAfterPageScroll.rect.top - mobileViewportLayerContract.colorAfterPageScroll.anchorRect.bottom;
        writeLayoutReports.push({
            variant: 'minor-desktop-site-mobile-color-scroll',
            viewport: mobileViewportLayerContract.viewport,
            before: mobileViewportLayerContract.color,
            after: mobileViewportLayerContract.colorAfterPageScroll,
            gapBefore: colorGap,
            gapAfter: colorGapAfterScroll,
            gapDelta: colorGapAfterScroll - colorGap
        });
        // The desktop-site mobile transform derives local coordinates from an integer
        // offsetWidth. Chromium's platform-specific subpixel quantization can therefore
        // move the rendered gap by slightly more than one visual pixel after a 120px
        // scroll even for the immutable baseline. Two pixels still rejects a visible
        // layer jump while preserving the baseline contract across hosted runners.
        const colorTrackingTolerance = 2;
        assert.equal(
            Math.abs(colorGapAfterScroll - colorGap) <= colorTrackingTolerance,
            true,
            `absolute dropdowns must move with their toolbar anchor without jumping; contract=${JSON.stringify(writeLayoutReports.at(-1))}`
        );
        assertNoRuntimeErrors(await getMetrics(desktopSiteMobile.page), desktopSiteMobile.consoleErrors);
    } finally { await desktopSiteMobile.close(); }
});

const collectPaletteSurfaceContract = (page, entries) => page.evaluate((items) => {
    const probes = new Map();
    const resolveToken = (token, alpha) => {
        const key = `${token}:${alpha ?? 100}`;
        if (probes.has(key)) return probes.get(key);
        const probe = document.createElement('span');
        const color = token.startsWith('--') ? `var(${token})` : token;
        probe.style.cssText = `position:fixed;left:-9999px;background-color:${alpha ? `color-mix(in srgb,${color} ${alpha}%,transparent)` : color}`;
        document.documentElement.appendChild(probe);
        const value = getComputedStyle(probe).backgroundColor;
        probe.remove();
        probes.set(key, value);
        return value;
    };
    return items.map(({ selector, token, alpha }) => {
        const element = document.querySelector(selector);
        return {
            selector,
            token,
            expected: resolveToken(token, alpha),
            actual: element ? getComputedStyle(element).backgroundColor : null
        };
    });
}, entries);

const resolveControlFill = (page, selector, token = '--dcuf-control-primary-fill') => page.locator(selector).first().evaluate((element, token) => {
    const probe = document.createElement('span');
    probe.style.backgroundColor = 'var(' + token + ')'; element.append(probe);
    const fill = getComputedStyle(probe).backgroundColor; probe.remove(); return fill;
}, token);
const resolveWriteInk = page => page.locator('#write-submit').evaluate(n => { const p=document.createElement('span'); p.style.color='var(--dcuf-v7-primary-ink)'; n.append(p); const color=getComputedStyle(p).color; p.remove(); return color; });

const assertPaletteSurfaces = (contract, label) => {
    contract.forEach(({ selector, token, expected, actual }) => {
        assert.notEqual(actual, null, `${label}: missing ${selector}`);
        assert.equal(actual, expected, `${label}: ${selector} must use ${token}; actual=${actual} expected=${expected}`);
    });
};

mobileTest('modify password surface uses the mobile card UI and removes trailing host chrome', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/modify/?id=test&no=1001');
        const contract = await session.page.evaluate(() => {
            const form = document.querySelector('form[name="password_confirm"]');
            const card = document.querySelector('.no_memberwrap');
            const input = document.querySelector('#password');
            const confirm = document.querySelector('.btn_ok');
            const rect = card.getBoundingClientRect();
            const adapterSnapshot = window.__dcufNativeFormHostAdapter?.snapshotSurface(form);
            return {
                pageContext: { ...window.__dcufPageContext },
                surface: document.documentElement.getAttribute('data-dcuf-modify-surface'),
                bodyClass: document.body.className,
                formClass: form.className,
                formAction: form.getAttribute('action'),
                hiddenNo: form.querySelector('input[name="no"]')?.value,
                inputAutocomplete: input.autocomplete,
                inputAriaLabel: input.getAttribute('aria-label'),
                cardWidth: rect.width,
                viewportWidth: innerWidth,
                cardRadius: getComputedStyle(card).borderRadius,
                confirmBackground: getComputedStyle(confirm).backgroundColor,
                footerDisplay: getComputedStyle(document.querySelector('footer.dcfoot')).display,
                dataInfoDisplay: getComputedStyle(document.querySelector('#data_info')).display,
                modifyStyleCount: document.querySelectorAll('#dcuf-mobile-modify-theme').length,
                writeStyleCount: document.querySelectorAll('#dcuf-mobile-write-theme').length,
                modifySubscribers: window.__dcufRuntimeCoordinator?._mutationSubscribers?.has('ui-modify-surface') || false,
                adapterRoot: {
                    surface: form.getAttribute('data-dcuf-surface'),
                    role: form.getAttribute('data-dcuf-role'),
                    state: form.getAttribute('data-dcuf-state')
                },
                adapterSnapshot,
                adapterFrozen: Object.isFrozen(adapterSnapshot)
                    && Object.isFrozen(adapterSnapshot?.form)
                    && Object.isFrozen(adapterSnapshot?.fields)
                    && adapterSnapshot?.fields.every(Object.isFrozen),
                adapterSerializable: JSON.parse(JSON.stringify(adapterSnapshot)),
                adapterResources: window.__dcufNativeFormHostAdapter?.snapshotResources(),
                presentation: {
                    version: window.__dcufNativeFormPresenter?.VERSION || '',
                    frozen: Object.isFrozen(window.__dcufNativeFormPresenter)
                        && Object.isFrozen(window.__dcufNativeFormPresenter?.styles)
                        && window.__dcufNativeFormPresenter?.styles?.every(Object.isFrozen),
                    styleIds: window.__dcufNativeFormPresenter?.styles?.map(({ id }) => id) || [],
                    exactPayloads: window.__dcufNativeFormPresenter?.styles?.every(({ id, css }) => (
                        document.getElementById(id)?.textContent === css
                    )) || false
                },
                presentationPayloads: window.__dcufNativeFormPresenter?.styles?.map(({ css }) => css) || []
            };
        });
        assert.deepEqual({
            type: contract.pageContext.type,
            isModify: contract.pageContext.isModify,
            isWrite: contract.pageContext.isWrite,
            isWriteSurface: contract.pageContext.isWriteSurface,
            isTargetPage: contract.pageContext.isTargetPage
        }, { type: 'modify', isModify: true, isWrite: false, isWriteSurface: true, isTargetPage: true });
        assert.equal(contract.surface, 'password');
        assert.equal(contract.bodyClass.includes('is-modify-password-page'), true, contract.bodyClass);
        assert.equal(contract.formClass.includes('dcuf-modify-password-form'), true, contract.formClass);
        assert.equal(contract.formAction, '/__testbed/modify_password_submit');
        assert.equal(contract.hiddenNo, '1001');
        assert.equal(contract.inputAutocomplete, 'current-password');
        assert.equal(contract.inputAriaLabel, '비밀번호');
        assert.equal(contract.cardWidth <= contract.viewportWidth - 20, true, JSON.stringify(contract));
        assert.equal(contract.cardRadius, '16px', 'Adopted B1 password-card radius');
        assert.equal(contract.confirmBackground, await resolveControlFill(session.page, '[data-dcuf-native-form-role="submit"][data-dcuf-native-form-state="password"]'));
        assert.equal(contract.footerDisplay, 'none');
        assert.equal(contract.dataInfoDisplay, 'none');
        assert.equal(contract.modifyStyleCount, 1);
        assert.equal(contract.writeStyleCount, 1);
        assert.equal(contract.modifySubscribers, true);
        assert.deepEqual(contract.adapterRoot, {
            surface: 'write-edit-delete-popup',
            role: 'native-form',
            state: 'modify-password'
        });
        assert.equal(contract.adapterFrozen, true);
        assert.deepEqual(contract.adapterSerializable, contract.adapterSnapshot);
        assert.equal(contract.adapterSnapshot.form.action, '/__testbed/modify_password_submit');
        assert.equal(contract.adapterSnapshot.form.method, 'post');
        assert.deepEqual(contract.adapterSnapshot.hiddenFieldNames, ['id', 'no', 'auth_token']);
        assert.deepEqual(contract.adapterSnapshot.actions.map(({ role, type }) => ({ role, type })), [
            { role: 'native-cancel', type: 'button' },
            { role: 'native-submit', type: 'submit' }
        ]);
        assert.deepEqual({
            activeRoots: contract.adapterResources.activeRoots,
            observers: contract.adapterResources.observers,
            listeners: contract.adapterResources.listeners,
            timers: contract.adapterResources.timers,
            animationFrames: contract.adapterResources.animationFrames,
            presentationStyleOwners: contract.adapterResources.presentationStyleOwners
        }, { activeRoots: 1, observers: 0, listeners: 0, timers: 0, animationFrames: 0, presentationStyleOwners: 2 });
        assert.deepEqual(contract.presentation, {
            version: 'native-form-semantic-write-complete-v1',
            frozen: true,
            styleIds: ['dcuf-mobile-modify-theme', 'dcuf-mobile-write-theme'],
            exactPayloads: true
        });
        assert.deepEqual(contract.presentationPayloads.map((css) => (
            createHash('sha256').update(css, 'utf8').digest('hex').toUpperCase()
        )), [
            '6EC32CBBB15A2856405A34E86A58372C2E6FB14D49A0A72DCC11FE184C61E9DF',
            'B84BCEB6AA7DDAE05560CF82F0E023D5D13264D93B517CD2A822011D7994A655'
        ], 'native-form presentation payloads must match the registered semantic modify/delete, write-shell, write-popup, write-fields, write-headtext, write-editor-shell, write-toolbar-shell, editor-layer, and attachment contracts');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('modify editor surface reuses the write transformation without changing the route', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/modify/?id=test&no=1001&stage=editor');
        const contract = await session.page.evaluate(() => ({
            pathname: location.pathname,
            pageType: window.__dcufPageContext?.type,
            surface: document.documentElement.getAttribute('data-dcuf-modify-surface'),
            bodyClass: document.body.className,
            legacyWriteFormCount: document.querySelectorAll('form#write').length,
            formName: document.querySelector('form[name="modify"]')?.getAttribute('name') || '',
            formAction: document.querySelector('form[name="modify"]')?.getAttribute('action') || '',
            formIdAttribute: document.querySelector('form[name="modify"]')?.getAttribute('id'),
            formClass: document.querySelector('form[name="modify"]')?.className || '',
            formTransformed: document.querySelector('form[name="modify"]')?.dataset.dcufWriteTransformed || '',
            subjectRow: document.querySelector('#subject')?.closest('tr')?.classList.contains('dcuf-write-subject-row') || false,
            submitBackground: getComputedStyle(document.querySelector('#write-submit')).backgroundColor,
            writeStyleCount: document.querySelectorAll('#dcuf-mobile-write-theme').length,
            modifyStyleCount: document.querySelectorAll('#dcuf-mobile-modify-theme').length,
            modifySubscribers: window.__dcufRuntimeCoordinator?._mutationSubscribers?.has('ui-modify-surface') || false,
            adapterState: document.querySelector('form[name="modify"]')?.getAttribute('data-dcuf-state'),
            adapterKind: window.__dcufNativeFormHostAdapter?.snapshotSurface(document.querySelector('form[name="modify"]'))?.kind,
            semanticShell: {
                documentRoot: [document.documentElement.getAttribute('data-dcuf-native-form-role'), document.documentElement.getAttribute('data-dcuf-native-form-state')],
                page: [document.body.getAttribute('data-dcuf-native-form-role'), document.body.getAttribute('data-dcuf-native-form-state')],
                container: [document.querySelector('#container')?.getAttribute('data-dcuf-native-form-role'), document.querySelector('#container')?.getAttribute('data-dcuf-native-form-state')],
                form: [document.querySelector('form[name="modify"]')?.getAttribute('data-dcuf-native-form-role'), document.querySelector('form[name="modify"]')?.getAttribute('data-dcuf-native-form-state')]
            },
            semanticFields: {
                fields: [document.querySelector('form[name="modify"] fieldset')?.getAttribute('data-dcuf-native-form-role'), document.querySelector('form[name="modify"] fieldset')?.getAttribute('data-dcuf-native-form-state')],
                subjectRow: [document.querySelector('#subject')?.closest('tr')?.getAttribute('data-dcuf-native-form-role'), document.querySelector('#subject')?.closest('tr')?.getAttribute('data-dcuf-native-form-state')],
                subject: [document.querySelector('#subject')?.getAttribute('data-dcuf-native-form-role'), document.querySelector('#subject')?.getAttribute('data-dcuf-native-form-state')],
                identityRow: [document.querySelector('#name')?.closest('tr')?.getAttribute('data-dcuf-native-form-role'), document.querySelector('#name')?.closest('tr')?.getAttribute('data-dcuf-native-form-state')],
                name: [document.querySelector('#name')?.getAttribute('data-dcuf-native-form-role'), document.querySelector('#name')?.getAttribute('data-dcuf-native-form-state')],
                password: [document.querySelector('#password')?.getAttribute('data-dcuf-native-form-role'), document.querySelector('#password')?.getAttribute('data-dcuf-native-form-state')],
                captchaCount: document.querySelectorAll('form[name="modify"] [data-dcuf-native-form-role="captcha-input"]').length
            },
            fieldAttributes: {
                subject: [document.querySelector('#subject')?.getAttribute('name'), document.querySelector('#subject')?.getAttribute('type'), document.querySelector('#subject')?.getAttribute('autocomplete')],
                name: [document.querySelector('#name')?.getAttribute('name'), document.querySelector('#name')?.getAttribute('type'), document.querySelector('#name')?.getAttribute('autocomplete')],
                password: [document.querySelector('#password')?.getAttribute('name'), document.querySelector('#password')?.getAttribute('type'), document.querySelector('#password')?.getAttribute('autocomplete')]
            }
        }));
        assert.deepEqual(contract, {
            pathname: '/board/modify/',
            pageType: 'modify',
            surface: 'editor',
            bodyClass: contract.bodyClass,
            legacyWriteFormCount: 0,
            formName: 'modify',
            formAction: '/board/forms/modify_submit',
            formIdAttribute: null,
            formClass: contract.formClass,
            formTransformed: '1',
            subjectRow: true,
            submitBackground: await resolveControlFill(session.page, '#write-submit', '--dcuf-v7-primary-fill'),
            writeStyleCount: 1,
            modifyStyleCount: 1,
            modifySubscribers: true,
            adapterState: 'modify-editor',
            adapterKind: 'modify-editor',
            semanticShell: {
                documentRoot: ['document-root', 'write-editor'],
                page: ['page', 'write-editor'],
                container: ['page-container', 'write-editor'],
                form: ['form', 'write-editor']
            },
            semanticFields: {
                fields: ['fields', 'write-editor'],
                subjectRow: ['subject-row', 'write-editor'],
                subject: ['subject-input', 'write-editor'],
                identityRow: ['identity-row', 'write-editor'],
                name: ['name-input', 'write-editor'],
                password: ['password-input', 'write-editor'],
                captchaCount: 0
            },
            fieldAttributes: {
                subject: ['subject', 'text', 'off'],
                name: ['name', 'text', 'off'],
                password: ['password', 'password', 'new-password']
            }
        });
        assert.equal(contract.bodyClass.includes('is-modify-editor-page'), true, contract.bodyClass);
        assert.equal(contract.bodyClass.includes('is-write-page'), true, contract.bodyClass);
        assert.equal(contract.bodyClass.includes('is-modify-password-page'), false, contract.bodyClass);
        assert.equal(contract.formClass.includes('dcuf-write-form'), true, contract.formClass);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('modify/delete presentation uses only adapter-applied semantic selectors', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 520 }
    });
    try {
        await session.goto('/mini/board/delete/?id=test&no=1001&host-compat=password');
        const contract = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const css = presenter?.getStyle?.('modify-delete')?.css || '';
            const selectorDebt = [
                /(^|[\s,>])body(?=[\s.#:[>,{])/m,
                /#container\b/,
                /(^|[\s,>])form(?=[\s.#:[>,{])/m,
                /\.no_memberwrap\b/,
                /\.no_member_cont\b/,
                /\.empty_pagewrap\b/,
                /\.pop_wrap\b/,
                /\.btn_box\b/,
                /(^|[\s,>])input(?=[\s.#:[>,{])/m,
                /(^|[\s,>])button(?=[\s.#:[>,{])/m,
                /(^|[\s,>])footer(?=[\s.#:[>,{])/m,
                /#data_info\b/
            ].flatMap((pattern) => pattern.test(css) ? [pattern.source] : []);
            const form = document.querySelector('form[name="delete"]');
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            return {
                version: presenter?.VERSION || '',
                selectorDebt,
                roles: {
                    page: role(document.body),
                    container: role(document.querySelector('#container')),
                    section: role(form?.closest('section')),
                    header: role(form?.closest('section')?.querySelector(':scope > header.page_head')),
                    form: role(form),
                    content: role(form?.querySelector(':scope > article')),
                    shell: role(form?.querySelector('.no_memberwrap')),
                    popup: role(form?.querySelector('.no_member_cont')),
                    panel: role(form?.querySelector('.no_member_cont > .inner')),
                    message: role(form?.querySelector('.txt')),
                    field: role(form?.querySelector('input[name="password"]')),
                    actions: role(form?.querySelector('.btn_box')),
                    actionRoles: Array.from(form?.querySelectorAll('.btn_box > button') || [], (button) => role(button))
                },
                computed: {
                    confirmPosition: getComputedStyle(form.querySelector('[data-host-action="confirm"]')).position,
                    confirmInset: getComputedStyle(form.querySelector('[data-host-action="confirm"]')).inset,
                    confirmBackground: getComputedStyle(form.querySelector('[data-host-action="confirm"]')).backgroundColor,
                    actionsDisplay: getComputedStyle(form.querySelector('.btn_box')).display,
                    actionsColumns: getComputedStyle(form.querySelector('.btn_box')).gridTemplateColumns,
                    shellRadius: getComputedStyle(form.querySelector('.no_memberwrap')).borderRadius
                },
                writePayloadShaSource: presenter?.getStyle?.('write')?.css || ''
            };
        });
        assert.equal(contract.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(contract.selectorDebt, []);
        assert.deepEqual(contract.roles, {
            page: ['page', 'password'],
            container: ['page-container', 'password'],
            section: ['page-section', 'password'],
            header: ['page-header', 'password'],
            form: ['form', 'password'],
            content: ['content', 'password'],
            shell: ['popup-shell', 'password'],
            popup: ['popup', 'password'],
            panel: ['panel', 'password'],
            message: ['message', 'password'],
            field: ['password-field', 'password'],
            actions: ['actions', 'password'],
            actionRoles: [['cancel', 'password'], ['submit', 'password']]
        });
        assert.deepEqual(contract.computed, {
            confirmPosition: 'static',
            confirmInset: 'auto',
            confirmBackground: await resolveControlFill(session.page, '[data-dcuf-native-form-role="submit"][data-dcuf-native-form-state="password"]'),
            actionsDisplay: 'grid',
            actionsColumns: contract.computed.actionsColumns,
            shellRadius: '16px'
        });
        assert.equal(contract.computed.actionsColumns.split(' ').length, 2);
        assert.equal(
            createHash('sha256').update(contract.writePayloadShaSource, 'utf8').digest('hex').toUpperCase(),
            'B84BCEB6AA7DDAE05560CF82F0E023D5D13264D93B517CD2A822011D7994A655',
            'write/modify-editor payload must match the registered page/form-shell, popup, field, editor, toolbar, and editor-layer semantic contract'
        );
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('write page and form shell presentation uses adapter semantic selectors', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/write/?id=test');
        const contract = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const adapter = window.__dcufNativeFormHostAdapter;
            const css = presenter?.getStyle?.('write')?.css || '';
            const forbiddenShellSelectors = [
                /^\s*html\s*,\s*body\s*\{/m,
                /^\s*body\.is-write-page(?:\.dc-filter-dark-mode)?\s*\{/m,
                /^\s*body\.is-write-page(?:\.dcuf-write-desktop-site-mobile)?\s+#(?:container|top|write_wrap)\b/m,
                /^\s*body\.is-write-page\s+#container\s+\.(?:center_content|gall_write|write_box)\b/m,
                /^\s*body\.is-write-page(?:\.dcuf-write-desktop-site-mobile)?\s*\{/m,
                /^\s*body\.is-write-page\s+form\.dcuf-write-form\s*\{/m
            ].flatMap((pattern) => pattern.test(css) ? [pattern.source] : []);
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            const form = document.querySelector('form#write');
            const container = document.querySelector('#container');
            const formStyle = getComputedStyle(form);
            const containerStyle = getComputedStyle(container);
            const beforeDispose = {
                documentRoot: role(document.documentElement),
                page: role(document.body),
                top: role(document.querySelector('#top')),
                container: role(container),
                contentColumn: role(document.querySelector('.center_content')),
                writeShell: role(document.querySelector('#write_wrap')),
                form: role(form)
            };
            adapter.dispose();
            const disposed = {
                documentRoot: role(document.documentElement),
                page: role(document.body),
                top: role(document.querySelector('#top')),
                container: role(container),
                contentColumn: role(document.querySelector('.center_content')),
                writeShell: role(document.querySelector('#write_wrap')),
                form: role(form)
            };
            adapter.connect();
            return {
                version: presenter?.VERSION || '',
                forbiddenShellSelectors,
                beforeDispose,
                disposed,
                restored: {
                    documentRoot: role(document.documentElement),
                    page: role(document.body),
                    top: role(document.querySelector('#top')),
                    container: role(container),
                    contentColumn: role(document.querySelector('.center_content')),
                    writeShell: role(document.querySelector('#write_wrap')),
                    form: role(form)
                },
                computed: {
                    bodyBackground: getComputedStyle(document.body).backgroundColor,
                    bodyOverflowX: getComputedStyle(document.body).overflowX,
                    containerPadding: containerStyle.padding,
                    formPadding: formStyle.padding,
                    formRadius: formStyle.borderRadius,
                    formWidth: form.getBoundingClientRect().width,
                    viewportWidth: innerWidth
                },
                writeStyleCount: document.querySelectorAll('#dcuf-mobile-write-theme').length,
                hostPreserved: form === document.querySelector('form#write')
                    && container === document.querySelector('#container')
            };
        });
        const roles = {
            documentRoot: ['document-root', 'write-editor'],
            page: ['page', 'write-editor'],
            top: ['top-shell', 'write-editor'],
            container: ['page-container', 'write-editor'],
            contentColumn: ['content-column', 'write-editor'],
            writeShell: ['write-shell', 'write-editor'],
            form: ['form', 'write-editor']
        };
        assert.equal(contract.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(contract.forbiddenShellSelectors, []);
        assert.deepEqual(contract.beforeDispose, roles);
        assert.deepEqual(contract.disposed, {
            documentRoot: ['', ''], page: ['', ''], top: ['', ''], container: ['', ''],
            contentColumn: ['', ''], writeShell: ['', ''], form: ['', '']
        });
        assert.deepEqual(contract.restored, roles);
        assert.deepEqual(contract.computed, {
            bodyBackground: 'rgb(241, 245, 245)',
            bodyOverflowX: contract.computed.bodyOverflowX,
            containerPadding: '6px',
            formPadding: '10px',
            formRadius: '11px',
            formWidth: contract.computed.formWidth,
            viewportWidth: 390
        });
        assert.equal(['clip', 'hidden'].includes(contract.computed.bodyOverflowX), true);
        assert.equal(contract.computed.formWidth <= contract.computed.viewportWidth - 12, true, JSON.stringify(contract.computed));
        assert.equal(contract.writeStyleCount, 1);
        assert.equal(contract.hostPreserved, true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('write field presentation uses adapter semantic selectors', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const contract = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const adapter = window.__dcufNativeFormHostAdapter;
            const css = presenter?.getStyle?.('write')?.css || '';
            const themeCss = document.querySelector('#dcuf-mobile-palette-style')?.textContent || '';
            const forbiddenFieldSelectors = [
                /\.dcuf-write-fields\b/,
                /\.w_top\b/,
                /\.dcuf-write-subject-row\b/,
                /\.dcuf-write-subject-field\b/,
                /\.dcuf-write-guest-field\b/,
                /\.user_info_box\b/,
                /\.fixture-captcha-cell\b/,
                /\.dcuf-write-captcha-image\b/,
                /\.fixture-captcha-image\b/,
                /(^|[\s,>])\.captcha(?=[\s.#:[>,{])/m,
                /#subject\b/,
                /#name\b/,
                /#password\b/,
                /#code\b/
            ].flatMap((pattern) => [css, themeCss].some((payload) => pattern.test(payload)) ? [pattern.source] : []);
            const form = document.querySelector('form#write');
            const fieldset = form?.querySelector('fieldset');
            const subject = form?.querySelector('#subject');
            const name = form?.querySelector('#name');
            const password = form?.querySelector('#password');
            const code = form?.querySelector('#code');
            const nodes = {
                fields: fieldset,
                legend: fieldset?.querySelector(':scope > legend'),
                table: fieldset?.querySelector(':scope > table'),
                tableBody: fieldset?.querySelector(':scope > table > tbody'),
                subjectRow: subject?.closest('tr'),
                subjectLabelCell: subject?.closest('tr')?.querySelector(':scope > th'),
                subjectCell: subject?.closest('td'),
                subjectField: subject?.closest('.input_box'),
                subject,
                identityRow: name?.closest('tr'),
                identityLabelCell: name?.closest('tr')?.querySelector(':scope > th'),
                nameCell: name?.closest('td'),
                nameField: name?.closest('.input_box'),
                name,
                passwordCell: password?.closest('td'),
                passwordField: password?.closest('.input_box'),
                password,
                captchaCell: code?.closest('td'),
                captchaPanel: code?.closest('.captcha'),
                captchaLabel: code?.closest('.captcha')?.querySelector(':scope > label'),
                captchaImage: code?.closest('.captcha')?.querySelector('.fixture-captcha-image, img'),
                captchaField: code?.closest('.input_box'),
                code
            };
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            const readRoles = () => Object.fromEntries(Object.entries(nodes).map(([key, element]) => [key, role(element)]));
            const before = readRoles();
            const originalParents = Object.fromEntries(Object.entries(nodes).map(([key, element]) => [key, element?.parentElement || null]));
            const originalIndexes = Object.fromEntries(Object.entries(nodes).map(([key, element]) => [
                key,
                element ? Array.from(element.parentElement?.children || []).indexOf(element) : -1
            ]));
            const focusableBefore = Array.from(form?.querySelectorAll('input:not([type="hidden"]), select, textarea, button, [tabindex]') || []);
            subject.value = '필드 경계 제목';
            name.value = '필드 경계 닉네임';
            password.value = 'fixture-password';
            code.value = '3D8WA';
            subject.focus();
            const focusedBefore = document.activeElement === subject;
            adapter?.dispose?.();
            const disposed = readRoles();
            adapter?.connect?.();
            const restored = readRoles();
            const focusableAfter = Array.from(form?.querySelectorAll('input:not([type="hidden"]), select, textarea, button, [tabindex]') || []);
            const competingFieldStyle = document.createElement('style');
            competingFieldStyle.setAttribute('data-fixture-competing-style', 'write-fields');
            competingFieldStyle.textContent = '.w_top input { height: 36px !important; }';
            document.head.appendChild(competingFieldStyle);
            const events = [];
            form?.addEventListener('input', (event) => events.push(event.target?.getAttribute?.('name') || ''), { once: false });
            [subject, name, password, code].forEach((field) => field.dispatchEvent(new InputEvent('input', {
                bubbles: true,
                inputType: 'insertText',
                data: 'x'
            })));
            return {
                version: presenter?.VERSION || '',
                forbiddenFieldSelectors,
                before,
                disposedClean: Object.values(disposed).every(([nodeRole, state]) => nodeRole === '' && state === ''),
                restored,
                sameNodes: Object.entries(nodes).every(([key, element]) => {
                    const current = key === 'fields' ? form?.querySelector('fieldset')
                        : key === 'legend' ? form?.querySelector('fieldset > legend')
                            : key === 'table' ? form?.querySelector('fieldset > table')
                                : key === 'tableBody' ? form?.querySelector('fieldset > table > tbody')
                                    : key === 'subjectRow' ? form?.querySelector('#subject')?.closest('tr')
                                        : key === 'subjectLabelCell' ? form?.querySelector('#subject')?.closest('tr')?.querySelector(':scope > th')
                                            : key === 'subjectCell' ? form?.querySelector('#subject')?.closest('td')
                                                : key === 'subjectField' ? form?.querySelector('#subject')?.closest('.input_box')
                                                    : key === 'subject' ? form?.querySelector('#subject')
                                                        : key === 'identityRow' ? form?.querySelector('#name')?.closest('tr')
                                                            : key === 'identityLabelCell' ? form?.querySelector('#name')?.closest('tr')?.querySelector(':scope > th')
                                                                : key === 'nameCell' ? form?.querySelector('#name')?.closest('td')
                                                                    : key === 'nameField' ? form?.querySelector('#name')?.closest('.input_box')
                                                                        : key === 'name' ? form?.querySelector('#name')
                                                                            : key === 'passwordCell' ? form?.querySelector('#password')?.closest('td')
                                                                                : key === 'passwordField' ? form?.querySelector('#password')?.closest('.input_box')
                                                                                    : key === 'password' ? form?.querySelector('#password')
                                                                                        : key === 'captchaCell' ? form?.querySelector('#code')?.closest('td')
                                                                                            : key === 'captchaPanel' ? form?.querySelector('#code')?.closest('.captcha')
                                                                                                : key === 'captchaLabel' ? form?.querySelector('#code')?.closest('.captcha')?.querySelector(':scope > label')
                                                                                                    : key === 'captchaImage' ? form?.querySelector('#code')?.closest('.captcha')?.querySelector('.fixture-captcha-image, img')
                                                                                                        : key === 'captchaField' ? form?.querySelector('#code')?.closest('.input_box')
                                                                                                            : form?.querySelector('#code');
                    return current === element;
                }),
                sameParentsAndOrder: Object.entries(nodes).every(([key, element]) => (
                    element?.parentElement === originalParents[key]
                    && Array.from(element?.parentElement?.children || []).indexOf(element) === originalIndexes[key]
                )),
                sameFocusableOrder: focusableBefore.length === focusableAfter.length
                    && focusableBefore.every((element, index) => focusableAfter[index] === element),
                focusedBefore,
                formPreserved: form === document.querySelector('form#write'),
                attributes: [subject, name, password, code].map((field) => ({
                    name: field.getAttribute('name'),
                    type: field.getAttribute('type'),
                    autocomplete: field.getAttribute('autocomplete'),
                    maxLength: field.getAttribute('maxlength')
                })),
                values: [subject.value, name.value, password.value, code.value],
                events,
                computed: {
                    fieldsDisplay: getComputedStyle(fieldset).display,
                    subjectRowDisplay: getComputedStyle(nodes.subjectRow).display,
                    identityRowDisplay: getComputedStyle(nodes.identityRow).display,
                    subjectHeight: getComputedStyle(subject).height,
                    captchaDisplay: getComputedStyle(nodes.captchaPanel).display
                }
            };
        });
        const expectedRoles = {
            fields: ['fields', 'write-editor'], legend: ['fields-legend', 'write-editor'],
            table: ['fields-table', 'write-editor'], tableBody: ['fields-table-body', 'write-editor'],
            subjectRow: ['subject-row', 'write-editor'], subjectLabelCell: ['subject-label-cell', 'write-editor'],
            subjectCell: ['subject-control-cell', 'write-editor'], subjectField: ['subject-field', 'write-editor'],
            subject: ['subject-input', 'write-editor'], identityRow: ['identity-row', 'write-editor'],
            identityLabelCell: ['identity-label-cell', 'write-editor'], nameCell: ['identity-field-cell', 'write-editor'],
            nameField: ['guest-field', 'write-editor'], name: ['name-input', 'write-editor'],
            passwordCell: ['identity-field-cell', 'write-editor'], passwordField: ['guest-field', 'write-editor'],
            password: ['password-input', 'write-editor'], captchaCell: ['captcha-cell', 'write-editor'],
            captchaPanel: ['captcha-panel', 'write-editor'], captchaLabel: ['captcha-label', 'write-editor'],
            captchaImage: ['captcha-image', 'write-editor'], captchaField: ['guest-field', 'write-editor'],
            code: ['captcha-input', 'write-editor']
        };
        assert.equal(contract.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(contract.forbiddenFieldSelectors, []);
        assert.deepEqual(contract.before, expectedRoles);
        assert.equal(contract.disposedClean, true);
        assert.deepEqual(contract.restored, expectedRoles);
        assert.equal(contract.sameNodes, true);
        assert.equal(contract.sameParentsAndOrder, true);
        assert.equal(contract.sameFocusableOrder, true);
        assert.equal(contract.focusedBefore, true);
        assert.equal(contract.formPreserved, true);
        assert.deepEqual(contract.attributes, [
            { name: 'subject', type: 'text', autocomplete: 'off', maxLength: '100' },
            { name: 'name', type: 'text', autocomplete: 'off', maxLength: null },
            { name: 'password', type: 'password', autocomplete: 'new-password', maxLength: null },
            { name: 'code', type: 'text', autocomplete: 'off', maxLength: null }
        ]);
        assert.deepEqual(contract.values, ['필드 경계 제목', '필드 경계 닉네임', 'fixture-password', '3D8WA']);
        assert.deepEqual(contract.events, ['subject', 'name', 'password', 'code']);
        assert.deepEqual(contract.computed, {
            fieldsDisplay: 'grid', subjectRowDisplay: 'grid', identityRowDisplay: 'grid',
            subjectHeight: '46px', captchaDisplay: 'grid'
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('authenticated write fields preserve member identity without guest controls', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/write/?id=test&auth=1');
        const contract = await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            const subject = form?.querySelector('input[name="subject"]');
            const identityRow = form?.querySelector('.member_info_row');
            const identityCell = identityRow?.querySelector(':scope > td');
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            const original = { form, subject, identityRow, identityCell };
            window.__dcufNativeFormHostAdapter?.dispose?.();
            const disposed = [form, subject, identityRow, identityCell].map(role);
            window.__dcufNativeFormHostAdapter?.connect?.();
            return {
                version: window.__dcufNativeFormPresenter?.VERSION || '',
                guestControls: form?.querySelectorAll('input[name="name"], input[name="password"], input[name="code"]').length,
                memberText: identityCell?.textContent.replace(/\s+/g, ' ').trim(),
                disposedClean: disposed.every(([nodeRole, state]) => nodeRole === '' && state === ''),
                roles: {
                    fields: role(form?.querySelector('fieldset')),
                    subjectRow: role(subject?.closest('tr')),
                    subject: role(subject),
                    identityRow: role(identityRow),
                    identityCell: role(identityCell)
                },
                sameNodes: original.form === document.querySelector('form#write')
                    && original.subject === document.querySelector('input[name="subject"]')
                    && original.identityRow === document.querySelector('.member_info_row')
                    && original.identityCell === document.querySelector('.member_info_row > td'),
                formContract: [form?.getAttribute('name'), form?.getAttribute('method'), form?.getAttribute('action')],
                subjectContract: [subject?.getAttribute('name'), subject?.getAttribute('type'), subject?.getAttribute('autocomplete')],
                computed: {
                    identityDisplay: getComputedStyle(identityRow).display,
                    identityColumns: getComputedStyle(identityRow).gridTemplateColumns,
                    subjectHeight: getComputedStyle(subject).height
                }
            };
        });
        assert.equal(contract.version, 'native-form-semantic-write-complete-v1');
        assert.equal(contract.guestControls, 0);
        assert.equal(contract.memberText, '회원 작성자');
        assert.equal(contract.disposedClean, true);
        assert.deepEqual(contract.roles, {
            fields: ['fields', 'write-editor'],
            subjectRow: ['subject-row', 'write-editor'],
            subject: ['subject-input', 'write-editor'],
            identityRow: ['identity-row', 'write-editor'],
            identityCell: ['identity-field-cell', 'write-editor']
        });
        assert.equal(contract.sameNodes, true);
        assert.deepEqual(contract.formContract, ['write', 'post', '/__testbed/write-submit']);
        assert.deepEqual(contract.subjectContract, ['subject', 'text', 'off']);
        assert.equal(contract.computed.identityDisplay, 'grid');
        assert.equal(contract.computed.identityColumns.split(' ').length, 2);
        assert.equal(contract.computed.subjectHeight, '46px');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('write headtext presentation uses adapter semantic selectors', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const initial = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const adapter = window.__dcufNativeFormHostAdapter;
            const css = presenter?.getStyle?.('write')?.css || '';
            const paletteCss = document.querySelector('#dcuf-mobile-palette-style')?.textContent || '';
            const forbidden = [
                /\.write_subject\b/,
                /\.subject_list\b/,
                /\[data-headtext\]/,
                /\.dcuf-write-headtext-label\b/,
                /\.tip_box2\b/,
                /\.toast\b/
            ];
            const form = document.querySelector('form#write');
            const shell = form?.querySelector('.write_subject');
            const label = shell?.querySelector(':scope > .tit, :scope > .write_subject_label');
            const list = shell?.querySelector(':scope > .subject_list');
            const options = Array.from(list?.querySelectorAll(':scope > li') || []);
            const tooltip = list?.querySelector(':scope > li .tip_box2');
            const headtext = form?.querySelector('input[name="headtext"]');
            const useHeadtext = form?.querySelector('input[name="use_headtext"]');
            const nodes = { shell, label, list, tooltip };
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            const readRoles = () => ({
                shell: role(shell),
                label: role(label),
                list: role(list),
                options: options.map(role),
                optionStates: options.map((option) => option.getAttribute('data-dcuf-native-form-option-state') || ''),
                tooltip: role(tooltip)
            });
            const before = readRoles();
            const parents = Object.fromEntries(Object.entries(nodes).map(([key, node]) => [key, node?.parentElement || null]));
            const indexes = Object.fromEntries(Object.entries(nodes).map(([key, node]) => [
                key,
                node ? Array.from(node.parentElement?.children || []).indexOf(node) : -1
            ]));
            const optionParents = options.map((option) => option.parentElement);
            const optionIndexes = options.map((option) => Array.from(option.parentElement?.children || []).indexOf(option));
            const focusableBefore = Array.from(form?.querySelectorAll('input:not([type="hidden"]), select, textarea, button, [tabindex]') || []);
            const optionTabindexes = options.map((option) => option.getAttribute('tabindex'));
            const hiddenFields = Array.from(form?.querySelectorAll('input[type="hidden"]') || []);
            const hiddenContract = hiddenFields.map((field) => [field.getAttribute('name'), field.value]);
            adapter?.dispose?.();
            const disposed = readRoles();
            adapter?.connect?.();
            const restored = readRoles();
            const focusableAfter = Array.from(form?.querySelectorAll('input:not([type="hidden"]), select, textarea, button, [tabindex]') || []);
            window.__dcufHeadtextChangeCount = 0;
            headtext?.addEventListener('change', () => { window.__dcufHeadtextChangeCount += 1; });
            return {
                version: presenter?.VERSION || '',
                forbiddenPresenterSelectors: forbidden.flatMap((pattern) => pattern.test(css) ? [pattern.source] : []),
                forbiddenThemeSelectors: forbidden.flatMap((pattern) => pattern.test(paletteCss) ? [pattern.source] : []),
                before,
                disposedClean: Object.values(disposed).every((value) => (
                    Array.isArray(value) && value.every((entry) => Array.isArray(entry)
                        ? entry.every((part) => part === '')
                        : entry === '')
                )),
                restored,
                sameNodes: Object.entries(nodes).every(([key, node]) => node === ({
                    shell: form?.querySelector('.write_subject'),
                    label: form?.querySelector('.write_subject > .tit, .write_subject > .write_subject_label'),
                    list: form?.querySelector('.write_subject > .subject_list'),
                    tooltip: form?.querySelector('.write_subject .tip_box2')
                })[key]),
                sameParentsAndOrder: Object.entries(nodes).every(([key, node]) => (
                    node?.parentElement === parents[key]
                    && Array.from(node?.parentElement?.children || []).indexOf(node) === indexes[key]
                )) && options.every((option, index) => (
                    option.parentElement === optionParents[index]
                    && Array.from(option.parentElement?.children || []).indexOf(option) === optionIndexes[index]
                )),
                sameFocusableOrder: focusableBefore.length === focusableAfter.length
                    && focusableBefore.every((element, index) => focusableAfter[index] === element),
                optionTabindexes,
                hiddenIdentity: hiddenFields.every((field, index) => form?.querySelectorAll('input[type="hidden"]')[index] === field),
                hiddenContract,
                headtextIdentity: headtext === form?.querySelector('input[name="headtext"]'),
                useHeadtextIdentity: useHeadtext === form?.querySelector('input[name="use_headtext"]'),
                styleCount: document.querySelectorAll('#dcuf-mobile-write-theme').length
            };
        });
        const expectedRoles = {
            shell: ['headtext-shell', 'write-editor'],
            label: ['headtext-label', 'write-editor'],
            list: ['headtext-list', 'write-editor'],
            options: Array.from({ length: 9 }, () => ['headtext-option', 'write-editor']),
            optionStates: ['available', 'available', 'available', 'available', 'available', 'available', 'available', 'available', 'selected'],
            tooltip: ['headtext-tooltip', 'write-editor']
        };
        assert.equal(initial.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(initial.forbiddenPresenterSelectors, []);
        assert.deepEqual(initial.forbiddenThemeSelectors, []);
        assert.deepEqual(initial.before, expectedRoles);
        assert.equal(initial.disposedClean, true);
        assert.deepEqual(initial.restored, expectedRoles);
        assert.equal(initial.sameNodes, true);
        assert.equal(initial.sameParentsAndOrder, true);
        assert.equal(initial.sameFocusableOrder, true);
        assert.deepEqual(initial.optionTabindexes, Array(9).fill(null));
        assert.equal(initial.hiddenIdentity, true);
        assert.deepEqual(initial.hiddenContract.filter(([name]) => ['headtext', 'use_headtext'].includes(name)), [
            ['headtext', '190'],
            ['use_headtext', 'Y']
        ]);
        assert.equal(initial.headtextIdentity, true);
        assert.equal(initial.useHeadtextIdentity, true);
        assert.equal(initial.styleCount, 1);

        const selected = session.page.locator('[data-dcuf-native-form-role="headtext-option"]').nth(2);
        await selected.click();
        await session.page.waitForFunction(() => (
            document.querySelector('input[name="headtext"]')?.value === '30'
            && document.querySelector('[data-dcuf-native-form-role="headtext-option"][data-no="30"]')
                ?.getAttribute('data-dcuf-native-form-option-state') === 'selected'
        ));
        const selection = await session.page.evaluate(() => ({
            value: document.querySelector('input[name="headtext"]')?.value,
            useHeadtext: document.querySelector('input[name="use_headtext"]')?.value,
            changeCount: window.__dcufHeadtextChangeCount,
            selectedNos: Array.from(document.querySelectorAll('[data-dcuf-native-form-role="headtext-option"][data-dcuf-native-form-option-state="selected"]'))
                .map((option) => option.getAttribute('data-no'))
        }));
        assert.deepEqual(selection, { value: '30', useHeadtext: 'Y', changeCount: 1, selectedNos: ['30'] });

        const dragList = session.page.locator('[data-dcuf-native-form-role="headtext-list"]');
        const dragBox = await dragList.boundingBox();
        await session.page.mouse.move(dragBox.x + dragBox.width - 20, dragBox.y + (dragBox.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(dragBox.x + 30, dragBox.y + (dragBox.height / 2), { steps: 4 });
        await session.page.waitForFunction(() => document.querySelector('[data-dcuf-native-form-role="headtext-list"]')?.classList.contains('dcuf-headtext-dragging'));
        const dragDispose = await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            const list = document.querySelector('[data-dcuf-native-form-role="headtext-list"]');
            const adapter = window.__dcufWriteEditorHostAdapter;
            const coordinator = window.__dcufRuntimeCoordinator;
            const activeBefore = list?.classList.contains('dcuf-headtext-dragging') || false;
            adapter?.dispose?.();
            const activeAfter = list?.classList.contains('dcuf-headtext-dragging') || false;
            const resources = adapter?.snapshotResources?.();
            const reconnected = adapter?.connect?.(form, { runtimeCoordinator: coordinator });
            return { activeBefore, activeAfter, resources, reconnected: reconnected?.headtextConnected || false };
        });
        await session.page.mouse.up();
        assert.equal(dragDispose.activeBefore, true);
        assert.equal(dragDispose.activeAfter, false);
        assert.deepEqual(dragDispose.resources, {
            activeForms: 0,
            trackedElements: 0,
            observers: 0,
            listeners: 0,
            mutationSubscribers: 0,
            timers: 0,
            animationFrames: 0,
            presentationStyleOwners: 0,
            presentationRoots: 0,
            presentationListeners: 0
        });
        assert.equal(dragDispose.reconnected, true);

        await session.page.evaluate(() => {
            const list = document.querySelector('[data-dcuf-native-form-role="headtext-list"]');
            const replacement = list.cloneNode(true);
            replacement.querySelectorAll('*').forEach((element) => {
                element.removeAttribute('data-dcuf-native-form-role');
                element.removeAttribute('data-dcuf-native-form-state');
                element.removeAttribute('data-dcuf-native-form-option-state');
            });
            replacement.removeAttribute('data-dcuf-native-form-role');
            replacement.removeAttribute('data-dcuf-native-form-state');
            replacement.removeAttribute('data-dcuf-native-form-option-state');
            window.__dcufDetachedSemanticHeadtextList = list;
            list.replaceWith(replacement);
        });
        await session.page.waitForFunction(() => (
            document.querySelector('.subject_list')?.getAttribute('data-dcuf-native-form-role') === 'headtext-list'
            && document.querySelector('.subject_list > li[data-no="30"]')?.getAttribute('data-dcuf-native-form-option-state') === 'selected'
        ));
        const replacement = await session.page.evaluate(() => ({
            detachedClean: !window.__dcufDetachedSemanticHeadtextList?.hasAttribute('data-dcuf-native-form-role')
                && !window.__dcufDetachedSemanticHeadtextList?.querySelector('[data-dcuf-native-form-role]'),
            listRole: [
                document.querySelector('.subject_list')?.getAttribute('data-dcuf-native-form-role'),
                document.querySelector('.subject_list')?.getAttribute('data-dcuf-native-form-state')
            ],
            optionRoles: Array.from(document.querySelectorAll('.subject_list > li')).map((option) => [
                option.getAttribute('data-dcuf-native-form-role'),
                option.getAttribute('data-dcuf-native-form-state'),
                option.getAttribute('data-dcuf-native-form-option-state')
            ]),
            value: document.querySelector('input[name="headtext"]')?.value,
            writeEditorConnected: window.__dcufWriteEditorHostAdapter?.snapshot?.().headtextConnected
        }));
        assert.equal(replacement.detachedClean, true);
        assert.deepEqual(replacement.listRole, ['headtext-list', 'write-editor']);
        assert.deepEqual(replacement.optionRoles, Array.from({ length: 9 }, (_, index) => [
            'headtext-option',
            'write-editor',
            index === 2 ? 'selected' : 'available'
        ]));
        assert.equal(replacement.value, '30');
        assert.equal(replacement.writeEditorConnected, true);

        await session.goto('/mgallery/board/modify/?id=test&no=1001&stage=editor');
        const modifyEditor = await session.page.evaluate(() => {
            const form = document.querySelector('form[name="modify"]');
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            const options = Array.from(form?.querySelectorAll('.subject_list > li') || []);
            return {
                version: window.__dcufNativeFormPresenter?.VERSION || '',
                route: window.__dcufPageContext?.type,
                kind: window.__dcufNativeFormHostAdapter?.snapshotSurface?.(form)?.kind,
                formAction: form?.getAttribute('action'),
                formId: form?.getAttribute('id'),
                shell: role(form?.querySelector('.write_subject')),
                label: role(form?.querySelector('.write_subject > .tit')),
                list: role(form?.querySelector('.subject_list')),
                optionRoles: options.map(role),
                optionStates: options.map((option) => option.getAttribute('data-dcuf-native-form-option-state')),
                hidden: Array.from(form?.querySelectorAll('input[type="hidden"]') || [])
                    .filter((field) => ['headtext', 'use_headtext', 'no'].includes(field.name))
                    .map((field) => [field.name, field.value])
            };
        });
        assert.deepEqual(modifyEditor, {
            version: 'native-form-semantic-write-complete-v1',
            route: 'modify',
            kind: 'modify-editor',
            formAction: '/board/forms/modify_submit',
            formId: null,
            shell: ['headtext-shell', 'write-editor'],
            label: ['headtext-label', 'write-editor'],
            list: ['headtext-list', 'write-editor'],
            optionRoles: Array.from({ length: 9 }, () => ['headtext-option', 'write-editor']),
            optionStates: ['available', 'available', 'available', 'available', 'available', 'available', 'available', 'available', 'selected'],
            hidden: [['headtext', '190'], ['use_headtext', 'Y'], ['no', '1001']]
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('write editor shell presentation uses adapter semantic selectors', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const initial = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const adapter = window.__dcufNativeFormHostAdapter;
            const css = presenter?.getStyle?.('write')?.css || '';
            const paletteCss = document.querySelector('#dcuf-mobile-palette-style')?.textContent || '';
            const forbidden = [
                /\.editor_wrap\b/,
                /\.note-editor\b/,
                /\.note-editing-area\b/,
                /\.note-editable\b/,
                /\.note-codable\b/,
                /\.note-statusbar\b/
            ];
            const form = document.querySelector('form#write');
            const wrapper = form?.querySelector('.editor_wrap');
            const frame = form?.querySelector('.note-editor');
            const area = frame?.querySelector('.note-editing-area');
            const editable = area?.querySelector('.note-editable');
            const source = area?.querySelector('.note-codable');
            const statusbar = frame?.querySelector('.note-statusbar');
            editable.textContent = 'semantic editor body';
            editable.focus();
            const range = document.createRange();
            range.setStart(editable.firstChild, 8);
            range.collapse(true);
            const selection = getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            window.__dcufEditorInputTrace = { editable: 0, source: 0 };
            editable.addEventListener('input', () => { window.__dcufEditorInputTrace.editable += 1; });
            source.addEventListener('input', () => { window.__dcufEditorInputTrace.source += 1; });
            const nodes = { wrapper, frame, area, editable, source, statusbar };
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            const readRoles = () => ({
                wrapper: wrapper ? role(wrapper) : null,
                frame: role(frame),
                area: role(area),
                editable: role(editable),
                source: role(source),
                statusbar: role(statusbar),
                mode: frame?.getAttribute('data-dcuf-native-form-editor-mode') || ''
            });
            const before = readRoles();
            const parents = Object.fromEntries(Object.entries(nodes).map(([key, node]) => [key, node?.parentElement || null]));
            const indexes = Object.fromEntries(Object.entries(nodes).map(([key, node]) => [
                key,
                node ? Array.from(node.parentElement?.children || []).indexOf(node) : -1
            ]));
            const focusableBefore = Array.from(form?.querySelectorAll('input:not([type="hidden"]), select, textarea:not([hidden]), button, [contenteditable="true"], [tabindex]') || []);
            const contractBefore = {
                editable: [editable?.getAttribute('contenteditable'), editable?.getAttribute('role'), editable?.getAttribute('aria-label')],
                source: [source?.tagName, source?.getAttribute('id'), source?.getAttribute('name'), source?.getAttribute('aria-label'), source?.hidden],
                content: editable?.innerHTML || ''
            };
            adapter?.dispose?.();
            const disposed = readRoles();
            adapter?.connect?.();
            const restored = readRoles();
            const focusableAfter = Array.from(form?.querySelectorAll('input:not([type="hidden"]), select, textarea:not([hidden]), button, [contenteditable="true"], [tabindex]') || []);
            const restoredSelection = getSelection();
            const style = {
                frameBorder: getComputedStyle(frame).borderTopWidth,
                frameRadius: getComputedStyle(frame).borderRadius,
                areaOverflow: getComputedStyle(area).overflow,
                editableDisplay: getComputedStyle(editable).display,
                editableMinHeight: getComputedStyle(editable).minHeight,
                sourceDisplay: getComputedStyle(source).display,
                statusBackground: getComputedStyle(statusbar).backgroundColor
            };
            return {
                version: presenter?.VERSION || '',
                forbiddenPresenterSelectors: forbidden.flatMap((pattern) => pattern.test(css) ? [pattern.source] : []),
                forbiddenThemeSelectors: forbidden.flatMap((pattern) => pattern.test(paletteCss) ? [pattern.source] : []),
                before,
                disposedClean: Object.entries(disposed).every(([key, value]) => key === 'wrapper'
                    ? value === null || value.every((part) => part === '')
                    : key === 'mode' ? value === '' : value.every((part) => part === '')),
                restored,
                sameNodes: Object.entries(nodes).every(([key, node]) => node === ({
                    wrapper: form?.querySelector('.editor_wrap'),
                    frame: form?.querySelector('.note-editor'),
                    area: form?.querySelector('.note-editing-area'),
                    editable: form?.querySelector('.note-editable'),
                    source: form?.querySelector('.note-codable'),
                    statusbar: form?.querySelector('.note-statusbar')
                })[key]),
                sameParentsAndOrder: Object.entries(nodes).every(([key, node]) => !node || (
                    node.parentElement === parents[key]
                    && Array.from(node.parentElement.children).indexOf(node) === indexes[key]
                )),
                sameFocusableOrder: focusableBefore.length === focusableAfter.length
                    && focusableBefore.every((element, index) => focusableAfter[index] === element),
                contractBefore,
                contractAfter: {
                    editable: [editable?.getAttribute('contenteditable'), editable?.getAttribute('role'), editable?.getAttribute('aria-label')],
                    source: [source?.tagName, source?.getAttribute('id'), source?.getAttribute('name'), source?.getAttribute('aria-label'), source?.hidden],
                    content: editable?.innerHTML || ''
                },
                focusPreserved: document.activeElement === editable,
                selectionPreserved: restoredSelection?.anchorNode === editable.firstChild && restoredSelection?.anchorOffset === 8,
                style,
                styleCount: document.querySelectorAll('#dcuf-mobile-write-theme').length
            };
        });
        const expectedRoles = {
            wrapper: ['editor-wrapper', 'write-editor'],
            frame: ['editor-frame', 'write-editor'],
            area: ['editor-area', 'write-editor'],
            editable: ['editor-editable', 'write-editor'],
            source: ['editor-source', 'write-editor'],
            statusbar: ['editor-statusbar', 'write-editor'],
            mode: 'visual'
        };
        assert.equal(initial.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(initial.forbiddenPresenterSelectors, []);
        assert.deepEqual(initial.forbiddenThemeSelectors, []);
        assert.deepEqual(initial.before, expectedRoles);
        assert.equal(initial.disposedClean, true);
        assert.deepEqual(initial.restored, expectedRoles);
        assert.equal(initial.sameNodes, true);
        assert.equal(initial.sameParentsAndOrder, true);
        assert.equal(initial.sameFocusableOrder, true);
        assert.deepEqual(initial.contractAfter, initial.contractBefore);
        assert.equal(initial.focusPreserved, true);
        assert.equal(initial.selectionPreserved, true);
        assert.deepEqual(initial.style, {
            frameBorder: '1px',
            frameRadius: '10px',
            areaOverflow: 'hidden',
            editableDisplay: 'block',
            editableMinHeight: '320px',
            sourceDisplay: 'none',
            statusBackground: initial.style.statusBackground
        });
        assert.equal(initial.style.statusBackground !== 'rgba(0, 0, 0, 0)', true);
        assert.equal(initial.styleCount, 1);

        await session.page.evaluate(() => window.__dcufFixture.toggleWriteHtml(true));
        await session.page.waitForFunction(() => document.querySelector('.note-editor')?.getAttribute('data-dcuf-native-form-editor-mode') === 'source');
        const sourceMode = await session.page.evaluate(() => {
            const frame = document.querySelector('.note-editor');
            const editable = frame.querySelector('.note-editable');
            const source = frame.querySelector('.note-codable');
            source.focus();
            source.value = '<p>semantic source body</p>';
            source.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'semantic source body' }));
            return {
                mode: frame.getAttribute('data-dcuf-native-form-editor-mode'),
                editableHidden: editable.hidden,
                sourceHidden: source.hidden,
                editableDisplay: getComputedStyle(editable).display,
                sourceDisplay: getComputedStyle(source).display,
                focused: document.activeElement === source,
                trace: { ...window.__dcufEditorInputTrace }
            };
        });
        assert.deepEqual(sourceMode, {
            mode: 'source',
            editableHidden: true,
            sourceHidden: false,
            editableDisplay: 'none',
            sourceDisplay: 'block',
            focused: true,
            trace: { editable: 0, source: 1 }
        });
        await session.page.evaluate(() => window.__dcufFixture.toggleWriteHtml(false));
        await session.page.waitForFunction(() => document.querySelector('.note-editor')?.getAttribute('data-dcuf-native-form-editor-mode') === 'visual');
        assert.equal(await session.page.locator('.note-editable').textContent(), 'semantic source body');

        await session.page.evaluate(() => {
            window.__dcufDetachedSemanticEditor = document.querySelector('.note-editor');
            window.__dcufFixture.rerenderWriteEditor();
        });
        await session.page.waitForFunction(() => (
            document.querySelector('.note-editor[data-rerendered]')?.getAttribute('data-dcuf-native-form-role') === 'editor-frame'
            && !window.__dcufDetachedSemanticEditor?.hasAttribute('data-dcuf-native-form-role')
            && !window.__dcufDetachedSemanticEditor?.querySelector('[data-dcuf-native-form-role], [data-dcuf-native-form-editor-mode]')
        ));
        const replacement = await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            const frame = form.querySelector('.note-editor[data-rerendered]');
            const role = (selector) => {
                const element = frame.querySelector(selector);
                return [element?.getAttribute('data-dcuf-native-form-role'), element?.getAttribute('data-dcuf-native-form-state')];
            };
            return {
                detachedClean: !window.__dcufDetachedSemanticEditor?.hasAttribute('data-dcuf-native-form-role')
                    && !window.__dcufDetachedSemanticEditor?.querySelector('[data-dcuf-native-form-role], [data-dcuf-native-form-editor-mode]'),
                frame: [frame.getAttribute('data-dcuf-native-form-role'), frame.getAttribute('data-dcuf-native-form-state')],
                mode: frame.getAttribute('data-dcuf-native-form-editor-mode'),
                area: role('.note-editing-area'),
                editable: role('.note-editable'),
                source: role('.note-codable'),
                statusbar: role('.note-statusbar'),
                sameForm: frame.closest('form') === form,
                draftBody: window.__dcufWriteDraftHostAdapter?.readDraftFromForm?.(form, 'semantic-replacement')?.bodyHtml || ''
            };
        });
        assert.deepEqual(replacement, {
            detachedClean: true,
            frame: ['editor-frame', 'write-editor'],
            mode: 'visual',
            area: ['editor-area', 'write-editor'],
            editable: ['editor-editable', 'write-editor'],
            source: ['editor-source', 'write-editor'],
            statusbar: ['editor-statusbar', 'write-editor'],
            sameForm: true,
            draftBody: '<p>semantic source body</p>'
        });

        const replacementRollback = await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            const frame = form.querySelector('.note-editor[data-rerendered]');
            const descendants = Array.from(frame.querySelectorAll('[data-dcuf-native-form-role]'));
            const adapter = window.__dcufNativeFormHostAdapter;
            adapter?.dispose?.();
            const clean = !frame.hasAttribute('data-dcuf-native-form-role')
                && !frame.hasAttribute('data-dcuf-native-form-state')
                && !frame.hasAttribute('data-dcuf-native-form-editor-mode')
                && descendants.every((element) => !element.hasAttribute('data-dcuf-native-form-role')
                    && !element.hasAttribute('data-dcuf-native-form-state'));
            const dirty = [frame, ...descendants]
                .filter((element) => element.hasAttribute('data-dcuf-native-form-role') || element.hasAttribute('data-dcuf-native-form-state'))
                .map((element) => ({ tag: element.tagName, className: element.className, role: element.getAttribute('data-dcuf-native-form-role'), state: element.getAttribute('data-dcuf-native-form-state') }));
            adapter?.connect?.();
            return {
                clean,
                dirty,
                frame: [frame.getAttribute('data-dcuf-native-form-role'), frame.getAttribute('data-dcuf-native-form-state')],
                mode: frame.getAttribute('data-dcuf-native-form-editor-mode'),
                styleCount: document.querySelectorAll('#dcuf-mobile-write-theme').length
            };
        });
        assert.deepEqual(replacementRollback, {
            clean: true,
            dirty: [],
            frame: ['editor-frame', 'write-editor'],
            mode: 'visual',
            styleCount: 1
        });

        await session.goto('/mgallery/board/modify/?id=test&no=1001&stage=editor');
        const modifyEditor = await session.page.evaluate(() => {
            const form = document.querySelector('form[name="modify"]');
            const frame = form?.querySelector('.note-editor');
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            return {
                route: window.__dcufPageContext?.type,
                kind: window.__dcufNativeFormHostAdapter?.snapshotSurface?.(form)?.kind,
                action: form?.getAttribute('action'),
                frame: role(frame),
                area: role(frame?.querySelector('.note-editing-area')),
                editable: role(frame?.querySelector('.note-editable')),
                source: role(frame?.querySelector('.note-codable')),
                statusbar: role(frame?.querySelector('.note-statusbar')),
                mode: frame?.getAttribute('data-dcuf-native-form-editor-mode')
            };
        });
        assert.deepEqual(modifyEditor, {
            route: 'modify',
            kind: 'modify-editor',
            action: '/board/forms/modify_submit',
            frame: ['editor-frame', 'write-editor'],
            area: ['editor-area', 'write-editor'],
            editable: ['editor-editable', 'write-editor'],
            source: ['editor-source', 'write-editor'],
            statusbar: ['editor-statusbar', 'write-editor'],
            mode: 'visual'
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('write editor toolbar shell and controls use reversible semantic selectors', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const initial = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const adapter = window.__dcufNativeFormHostAdapter;
            const css = presenter?.getStyle?.('write')?.css || '';
            const paletteCss = document.querySelector('#dcuf-mobile-palette-style')?.textContent || '';
            const presenterForbidden = [
                /\.note-toolbar-media\b/,
                /\.tx-toolbar-basic\b/,
                /(?:^|[\s,])\.btns-box\b/m,
                /\.fixture-html-group\b/,
                /#chk_html\b/,
                /\.write-html-toggle\b/,
                /body\.is-write-page\s+form\.dcuf-write-form\s+\.note-toolbar\s*\{/,
                /\.note-toolbar\s*>/,
                /\.note-toolbar\s+\.note-btn-group\b/
            ];
            const themeForbidden = [
                /\.note-toolbar\b/,
                /\.note-toolbar-media\b/,
                /\.tx-toolbar-basic\b/,
                /(?:^|[\s,])\.btns-box\b/m,
                /\.note-btn-group\b/
            ];
            const form = document.querySelector('form#write');
            const toolbar = form.querySelector('.note-toolbar');
            const rawControls = Array.from(toolbar.querySelectorAll('button, input[type="button"], select, .note-btn-group > a, .note-btn-group > span'))
                .filter((control) => control.closest('.note-toolbar, .note-toolbar-media, .tx-toolbar-basic, .btns-box') === toolbar)
                .filter((control) => !control.closest('.note-dropdown-menu, .pop_wrap, .note-popover, .note-modal'));
            const semanticControls = Array.from(toolbar.querySelectorAll('[data-dcuf-native-form-toolbar-control~="ordinary"]'));
            const groups = Array.from(toolbar.querySelectorAll('.note-btn-group, .note-mybutton'))
                .filter((group) => group.closest('.note-toolbar, .note-toolbar-media, .tx-toolbar-basic, .btns-box') === toolbar)
                .filter((group) => !group.closest('.note-dropdown-menu, .pop_wrap, .note-popover, .note-modal'));
            const htmlGroup = toolbar.querySelector('.fixture-html-group');
            const htmlButton = htmlGroup.querySelector(':scope > .note-btn');
            const htmlLabel = htmlButton.querySelector('label');
            const htmlInput = htmlLabel.querySelector('#chk_html');
            const command = toolbar.querySelector('[data-command="bold"]');
            const nodes = [toolbar, ...groups, ...rawControls, htmlLabel, htmlInput];
            const parents = nodes.map((node) => node.parentElement);
            const indexes = nodes.map((node) => Array.from(node.parentElement.children).indexOf(node));
            const nativeAttributes = rawControls.map((control) => ({
                type: control.getAttribute('type'),
                command: control.getAttribute('data-command'),
                ariaLabel: control.getAttribute('aria-label'),
                disabled: control.hasAttribute('disabled'),
                ariaPressed: control.getAttribute('aria-pressed')
            }));
            window.__dcufToolbarCommand = command;
            window.__dcufToolbarClicks = 0;
            command.addEventListener('click', () => { window.__dcufToolbarClicks += 1; });
            command.focus();
            const before = {
                version: presenter?.VERSION || '',
                toolbarRole: [toolbar.getAttribute('data-dcuf-native-form-role'), toolbar.getAttribute('data-dcuf-native-form-state')],
                toolbarKind: toolbar.getAttribute('data-dcuf-native-form-toolbar-kind'),
                toolbarScroll: toolbar.getAttribute('data-dcuf-native-form-toolbar-scroll'),
                allDirectItemsMarked: Array.from(toolbar.children)
                    .filter((item) => !item.matches('.note-dropdown-menu, .pop_wrap, .note-popover, .note-modal'))
                    .every((item) => item.getAttribute('data-dcuf-native-form-toolbar-item') === '1'),
                groupsMarked: groups.every((group) => ['editor-toolbar-group', 'editor-html-toggle-group'].includes(group.getAttribute('data-dcuf-native-form-role'))),
                sameControlSet: rawControls.length === semanticControls.length && rawControls.every((control) => semanticControls.includes(control)),
                htmlRoles: [htmlGroup, htmlButton, htmlLabel, htmlInput].map((element) => element.getAttribute('data-dcuf-native-form-role')),
                focused: document.activeElement === command,
                style: {
                    overflowX: getComputedStyle(toolbar).overflowX,
                    overflowY: getComputedStyle(toolbar).overflowY,
                    touchAction: getComputedStyle(toolbar).touchAction,
                    minHeight: getComputedStyle(toolbar).minHeight,
                    buttonHeight: Math.round(command.getBoundingClientRect().height),
                    htmlInputDisplay: getComputedStyle(htmlInput).display
                }
            };
            adapter.dispose();
            const disposedClean = nodes.every((node) => !node.hasAttribute('data-dcuf-native-form-role')
                && !node.hasAttribute('data-dcuf-native-form-state')
                && !node.hasAttribute('data-dcuf-native-form-toolbar-kind')
                && !node.hasAttribute('data-dcuf-native-form-toolbar-scroll')
                && !node.hasAttribute('data-dcuf-native-form-toolbar-item')
                && !node.hasAttribute('data-dcuf-native-form-toolbar-control')
                && !node.hasAttribute('data-dcuf-native-form-control-state')
                && !node.hasAttribute('data-dcuf-native-form-toolbar-content'));
            adapter.connect();
            return {
                before,
                presenterForbidden: presenterForbidden.flatMap((pattern) => pattern.test(css) ? [pattern.source] : []),
                themeForbidden: themeForbidden.flatMap((pattern) => pattern.test(paletteCss) ? [pattern.source] : []),
                disposedClean,
                sameNodes: nodes.every((node, index) => node.parentElement === parents[index]
                    && Array.from(node.parentElement.children).indexOf(node) === indexes[index]),
                sameAttributes: rawControls.every((control, index) => {
                    const expected = nativeAttributes[index];
                    return control.getAttribute('type') === expected.type
                        && control.getAttribute('data-command') === expected.command
                        && control.getAttribute('aria-label') === expected.ariaLabel
                        && control.hasAttribute('disabled') === expected.disabled
                        && control.getAttribute('aria-pressed') === expected.ariaPressed;
                }),
                focusPreserved: document.activeElement === command,
                restoredRole: [toolbar.getAttribute('data-dcuf-native-form-role'), toolbar.getAttribute('data-dcuf-native-form-state')],
                styleCount: document.querySelectorAll('#dcuf-mobile-write-theme').length
            };
        });
        assert.equal(initial.before.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(initial.presenterForbidden, []);
        assert.deepEqual(initial.themeForbidden, []);
        assert.deepEqual(initial.before.toolbarRole, ['editor-toolbar', 'write-editor']);
        assert.equal(initial.before.toolbarKind.split(' ').includes('primary'), true);
        assert.equal(initial.before.toolbarKind.split(' ').includes('basic'), true);
        assert.equal(initial.before.toolbarScroll, 'horizontal');
        assert.equal(initial.before.allDirectItemsMarked, true);
        assert.equal(initial.before.groupsMarked, true);
        assert.equal(initial.before.sameControlSet, true);
        assert.deepEqual(initial.before.htmlRoles, [
            'editor-html-toggle-group',
            'editor-html-toggle-control',
            'editor-html-toggle-label',
            'editor-html-toggle-input'
        ]);
        assert.equal(initial.before.focused, true);
        assert.deepEqual(initial.before.style, {
            overflowX: 'auto',
            overflowY: 'hidden',
            touchAction: 'pan-x pinch-zoom',
            minHeight: '48px',
            buttonHeight: 38,
            htmlInputDisplay: 'block'
        });
        assert.equal(initial.disposedClean, true);
        assert.equal(initial.sameNodes, true);
        assert.equal(initial.sameAttributes, true);
        assert.equal(initial.focusPreserved, true);
        assert.deepEqual(initial.restoredRole, ['editor-toolbar', 'write-editor']);
        assert.equal(initial.styleCount, 1);

        await session.page.evaluate(() => {
            const toolbar = document.querySelector('[data-dcuf-native-form-role="editor-toolbar"]');
            toolbar.scrollLeft = 0;
            const bold = toolbar.querySelector('[data-command="bold"]');
            const image = toolbar.querySelector('[data-command="image"]');
            bold.classList.add('active');
            image.disabled = true;
        });
        await session.page.waitForFunction(() => {
            const bold = document.querySelector('[data-command="bold"]');
            const image = document.querySelector('[data-command="image"]');
            return bold?.getAttribute('data-dcuf-native-form-control-state')?.includes('active')
                && image?.getAttribute('data-dcuf-native-form-control-state')?.includes('disabled');
        });
        const stateContract = await session.page.evaluate(() => ({
            boldActive: document.querySelector('[data-command="bold"]').classList.contains('active'),
            imageDisabled: document.querySelector('[data-command="image"]').disabled,
            boldState: document.querySelector('[data-command="bold"]').getAttribute('data-dcuf-native-form-control-state'),
            imageState: document.querySelector('[data-command="image"]').getAttribute('data-dcuf-native-form-control-state')
        }));
        assert.deepEqual(stateContract, {
            boldActive: true,
            imageDisabled: true,
            boldState: 'active',
            imageState: 'disabled'
        });

        const boldBox = await session.page.locator('[data-command="bold"]').boundingBox();
        await session.page.mouse.move(boldBox.x + (boldBox.width / 2), boldBox.y + (boldBox.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(boldBox.x + (boldBox.width / 2) + 4, boldBox.y + (boldBox.height / 2));
        await session.page.mouse.up();
        await session.page.locator('[data-command="bold"]').click();
        assert.equal(await session.page.evaluate(() => window.__dcufToolbarClicks), 1, 'sub-threshold pointer jitter must remain a native click');
        await session.page.locator('[data-command="bold"]').focus();
        await session.page.keyboard.press('Enter');
        assert.equal(await session.page.evaluate(() => window.__dcufToolbarClicks), 2, 'keyboard Enter must retain the native button activation path');

        await session.page.evaluate(() => { document.querySelector('[data-dcuf-native-form-role="editor-toolbar"]').scrollLeft = 0; });
        const toolbarBox = await session.page.locator('[data-dcuf-native-form-role="editor-toolbar"]').boundingBox();
        await session.page.mouse.move(toolbarBox.x + toolbarBox.width - 24, toolbarBox.y + (toolbarBox.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(toolbarBox.x + 40, toolbarBox.y + (toolbarBox.height / 2), { steps: 6 });
        assert.equal(await session.page.locator('[data-dcuf-native-form-role="editor-toolbar"]').getAttribute('data-dcuf-native-form-toolbar-state'), 'dragging');
        await session.page.mouse.up();
        const dragContract = await session.page.evaluate(() => {
            const toolbar = document.querySelector('[data-dcuf-native-form-role="editor-toolbar"]');
            return {
                scrollLeft: toolbar.scrollLeft,
                state: toolbar.getAttribute('data-dcuf-native-form-toolbar-state'),
                classActive: toolbar.classList.contains('dcuf-editor-toolbar-dragging')
            };
        });
        assert.equal(dragContract.scrollLeft > 0, true);
        assert.deepEqual({ state: dragContract.state, classActive: dragContract.classActive }, { state: null, classActive: false });

        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        const darkContract = await session.page.evaluate(() => {
            const toolbar = document.querySelector('[data-dcuf-native-form-role="editor-toolbar"]');
            const control = toolbar.querySelector('[data-command="bold"]');
            return {
                background: getComputedStyle(toolbar).backgroundColor,
                controlBackground: getComputedStyle(control).backgroundColor,
                active: control.getAttribute('data-dcuf-native-form-control-state')?.includes('active'),
                controlColor: getComputedStyle(control).color
            };
        });
        assert.notEqual(darkContract.background, 'rgba(0, 0, 0, 0)');
        assert.equal(darkContract.active, true, 'This specimen retains the earlier native bold selection');
        assert.notEqual(darkContract.controlBackground, 'rgba(0, 0, 0, 0)', 'Selected bold retains a visible state; plain resting controls are covered separately');
        assert.notEqual(darkContract.controlColor, 'rgba(0, 0, 0, 0)');

        await session.page.setViewportSize({ width: 1280, height: 900 });
        const wideGeometry = await session.page.evaluate(() => {
            const form = document.querySelector('form#write').getBoundingClientRect();
            const toolbar = document.querySelector('[data-dcuf-native-form-role="editor-toolbar"]').getBoundingClientRect();
            return { contained: toolbar.left >= form.left - 1 && toolbar.right <= form.right + 1, height: Math.round(toolbar.height) };
        });
        assert.equal(wideGeometry.contained, true);
        assert.equal(wideGeometry.height >= 48, true);

        await session.page.evaluate(() => {
            const toolbar = document.querySelector('[data-dcuf-native-form-role="editor-toolbar"]');
            toolbar.setAttribute('data-dcuf-native-form-toolbar-state', 'dragging');
            window.__dcufDetachedSemanticToolbar = toolbar;
            window.__dcufFixture.rerenderWriteEditor();
        });
        await session.page.waitForFunction(() => {
            const toolbar = document.querySelector('.note-editor[data-rerendered] .note-toolbar');
            return toolbar?.getAttribute('data-dcuf-native-form-role') === 'editor-toolbar'
                && !toolbar.hasAttribute('data-dcuf-native-form-toolbar-state');
        });
        const replacement = await session.page.evaluate(() => {
            const toolbar = document.querySelector('.note-editor[data-rerendered] .note-toolbar');
            return {
                role: [toolbar.getAttribute('data-dcuf-native-form-role'), toolbar.getAttribute('data-dcuf-native-form-state')],
                kind: toolbar.getAttribute('data-dcuf-native-form-toolbar-kind'),
                state: toolbar.getAttribute('data-dcuf-native-form-toolbar-state'),
                controlsMarked: Array.from(toolbar.querySelectorAll('button'))
                    .filter((button) => !button.closest('.note-dropdown-menu, .pop_wrap, .note-popover, .note-modal'))
                    .every((button) => button.hasAttribute('data-dcuf-native-form-toolbar-control'))
            };
        });
        assert.deepEqual(replacement.role, ['editor-toolbar', 'write-editor']);
        assert.equal(replacement.kind.split(' ').includes('primary'), true);
        assert.equal(replacement.state, null);
        assert.equal(replacement.controlsMarked, true);

        await session.goto('/mgallery/board/modify/?id=test&no=1001&stage=editor');
        const modify = await session.page.evaluate(() => {
            const toolbar = document.querySelector('form[name="modify"] .note-toolbar');
            return {
                route: window.__dcufPageContext?.type,
                role: [toolbar?.getAttribute('data-dcuf-native-form-role'), toolbar?.getAttribute('data-dcuf-native-form-state')],
                scroll: toolbar?.getAttribute('data-dcuf-native-form-toolbar-scroll'),
                htmlInputRole: toolbar?.querySelector('#chk_html')?.getAttribute('data-dcuf-native-form-role')
            };
        });
        assert.deepEqual(modify, {
            route: 'modify',
            role: ['editor-toolbar', 'write-editor'],
            scroll: 'horizontal',
            htmlInputRole: 'editor-html-toggle-input'
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('write editor dropdown and floating layers use reversible semantic selectors', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const initial = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const adapter = window.__dcufWriteEditorHostAdapter;
            const coordinator = window.__dcufRuntimeCoordinator;
            const css = presenter?.getStyle?.('write')?.css || '';
            const forbidden = [
                /\.note-toolbar\s+:is\(\.note-dropdown-menu,\s*\.pop_wrap\)/,
                /#div_con\[data-dcuf-write-external-layer/,
                /\.note-toolbar\s+\.pop_wrap\.dcuf-editor-layer-positioned/,
                /\.note-toolbar\s+\.note-dropdown-menu\.dcuf-editor-layer-positioned/
            ];
            const form = document.querySelector('form#write');
            const layers = [
                form.querySelector('.fixture-fontname-layer'),
                form.querySelector('.fixture-fontsize-layer'),
                form.querySelector('.fixture-color-layer'),
                form.querySelector('.fixture-lineheight-layer'),
                form.querySelector('.fixture-paragraph-layer'),
                form.querySelector('.fixture-table-layer'),
                document.querySelector('#div_con')
            ];
            const parents = layers.map((layer) => layer.parentElement);
            const indexes = layers.map((layer) => Array.from(layer.parentElement.children).indexOf(layer));
            const native = layers.map((layer) => ({
                id: layer.id,
                role: layer.getAttribute('role'),
                hidden: layer.hidden,
                style: layer.getAttribute('style')
            }));
            const before = layers.map((layer) => ({
                kind: layer.getAttribute('data-dcuf-native-form-layer-kind'),
                anchor: layer.getAttribute('data-dcuf-native-form-layer-anchor'),
                state: layer.getAttribute('data-dcuf-native-form-layer-state'),
                external: layer.getAttribute('data-dcuf-write-external-layer')
            }));
            adapter.dispose();
            const disposedClean = layers.every((layer) => !layer.hasAttribute('data-dcuf-native-form-layer-kind')
                && !layer.hasAttribute('data-dcuf-native-form-layer-anchor')
                && !layer.hasAttribute('data-dcuf-native-form-layer-state')
                && !layer.hasAttribute('data-dcuf-write-external-layer')
                && !layer.classList.contains('dcuf-editor-layer-positioning')
                && !layer.classList.contains('dcuf-editor-layer-positioned'));
            adapter.connect(form, { runtimeCoordinator: coordinator });
            return {
                version: presenter?.VERSION || '',
                forbidden: forbidden.flatMap((pattern) => pattern.test(css) ? [pattern.source] : []),
                before,
                disposedClean,
                sameNodes: layers.every((layer, index) => layer.parentElement === parents[index]
                    && Array.from(layer.parentElement.children).indexOf(layer) === indexes[index]),
                sameNativeAttributes: layers.every((layer, index) => {
                    const expected = native[index];
                    return layer.id === expected.id
                        && layer.getAttribute('role') === expected.role
                        && layer.hidden === expected.hidden
                        && layer.getAttribute('style') === expected.style;
                }),
                restored: layers.map((layer) => ({
                    kind: layer.getAttribute('data-dcuf-native-form-layer-kind'),
                    anchor: layer.getAttribute('data-dcuf-native-form-layer-anchor'),
                    state: layer.getAttribute('data-dcuf-native-form-layer-state')
                })),
                resources: adapter.snapshotResources()
            };
        });
        assert.equal(initial.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(initial.forbidden, []);
        assert.deepEqual(initial.before.map(({ kind, anchor, state }) => ({ kind, anchor, state })), [
            { kind: 'dropdown', anchor: 'fontname', state: 'idle' },
            { kind: 'dropdown', anchor: 'fontsize', state: 'idle' },
            { kind: 'dropdown', anchor: 'color', state: 'idle' },
            { kind: 'dropdown', anchor: 'line-height', state: 'idle' },
            { kind: 'dropdown', anchor: 'paragraph', state: 'idle' },
            { kind: 'dropdown', anchor: 'table', state: 'idle' },
            { kind: 'external-dccon', anchor: 'dccon', state: 'idle' }
        ]);
        assert.equal(initial.before.slice(0, -1).every(({ external }) => external === null), true);
        assert.equal(initial.before.at(-1).external, '1');
        assert.equal(initial.disposedClean, true);
        assert.equal(initial.sameNodes, true);
        assert.equal(initial.sameNativeAttributes, true);
        assert.deepEqual(initial.restored, initial.before.map(({ kind, anchor, state }) => ({ kind, anchor, state })));
        assert.equal(initial.resources.activeForms, 1);
        assert.equal(initial.resources.observers, 0);
        assert.equal(initial.resources.mutationSubscribers, 1);

        await session.page.evaluate(() => {
            const style = document.createElement('style');
            style.id = 'fixture-competing-editor-layer-style';
            style.textContent = `
                [data-dcuf-native-form-layer-kind~="dropdown"] { position: absolute !important; }
                [data-dcuf-native-form-layer-kind] { visibility: hidden !important; }
            `;
            document.head.append(style);
        });
        await session.page.evaluate(() => window.__dcufFixture.toggleWriteLayer('fontsize', true));
        await session.page.waitForFunction(() => document.querySelector('.fixture-fontsize-layer')
            ?.getAttribute('data-dcuf-native-form-layer-state') === 'positioned');
        const dropdown = await session.page.locator('.fixture-fontsize-layer').evaluate((layer) => {
            const rect = layer.getBoundingClientRect();
            const hit = document.elementFromPoint(rect.left + Math.min(20, rect.width / 2), rect.top + Math.min(80, rect.height / 2));
            return {
                kind: layer.getAttribute('data-dcuf-native-form-layer-kind'),
                anchor: layer.getAttribute('data-dcuf-native-form-layer-anchor'),
                state: layer.getAttribute('data-dcuf-native-form-layer-state'),
                position: getComputedStyle(layer).position,
                visibility: getComputedStyle(layer).visibility,
                width: Math.round(rect.width),
                contained: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 && rect.bottom <= innerHeight + 1,
                topmost: hit === layer || layer.contains(hit)
            };
        });
        assert.deepEqual(dropdown, {
            kind: 'dropdown',
            anchor: 'fontsize',
            state: 'positioned',
            position: 'fixed',
            visibility: 'visible',
            width: 172,
            contained: true,
            topmost: true
        });

        await session.page.evaluate(() => {
            window.__dcufFixture.toggleWriteLayer('fontsize', false);
            window.__dcufFixture.toggleWriteLayer('dccon', true);
        });
        await session.page.waitForFunction(() => document.querySelector('#div_con')
            ?.getAttribute('data-dcuf-native-form-layer-state') === 'positioned');
        const dccon = await session.page.locator('#div_con').evaluate((layer) => {
            const rect = layer.getBoundingClientRect();
            return {
                kind: layer.getAttribute('data-dcuf-native-form-layer-kind'),
                anchor: layer.getAttribute('data-dcuf-native-form-layer-anchor'),
                state: layer.getAttribute('data-dcuf-native-form-layer-state'),
                position: getComputedStyle(layer).position,
                visibility: getComputedStyle(layer).visibility,
                width: Math.round(rect.width),
                overflow: getComputedStyle(layer).overflow
            };
        });
        assert.deepEqual(dccon, {
            kind: 'external-dccon',
            anchor: 'dccon',
            state: 'positioned',
            position: 'fixed',
            visibility: 'visible',
            width: 640,
            overflow: 'visible'
        });

        await session.page.evaluate(() => {
            window.__dcufFixture.toggleWriteLayer('dccon', false);
            const layer = document.querySelector('.fixture-fontsize-layer');
            layer.setAttribute('data-dcuf-native-form-layer-state', 'positioned');
            layer.classList.add('dcuf-editor-layer-positioned');
            window.__dcufDetachedSemanticEditorLayer = layer;
            window.__dcufFixture.rerenderWriteEditor();
        });
        await session.page.waitForFunction(() => {
            const layer = document.querySelector('.note-editor[data-rerendered] .fixture-fontsize-layer');
            return layer?.getAttribute('data-dcuf-native-form-layer-kind') === 'dropdown'
                && layer.getAttribute('data-dcuf-native-form-layer-state') === 'idle'
                && !layer.classList.contains('dcuf-editor-layer-positioned');
        });
        const replacement = await session.page.evaluate(() => {
            const detached = window.__dcufDetachedSemanticEditorLayer;
            const current = document.querySelector('.note-editor[data-rerendered] .fixture-fontsize-layer');
            return {
                detachedConnected: detached.isConnected,
                currentKind: current.getAttribute('data-dcuf-native-form-layer-kind'),
                currentAnchor: current.getAttribute('data-dcuf-native-form-layer-anchor'),
                currentState: current.getAttribute('data-dcuf-native-form-layer-state'),
                copiedPositionedClass: current.classList.contains('dcuf-editor-layer-positioned'),
                resources: window.__dcufWriteEditorHostAdapter.snapshotResources()
            };
        });
        assert.deepEqual({
            detachedConnected: replacement.detachedConnected,
            currentKind: replacement.currentKind,
            currentAnchor: replacement.currentAnchor,
            currentState: replacement.currentState,
            copiedPositionedClass: replacement.copiedPositionedClass
        }, {
            detachedConnected: false,
            currentKind: 'dropdown',
            currentAnchor: 'fontsize',
            currentState: 'idle',
            copiedPositionedClass: false
        });
        assert.equal(replacement.resources.observers, 0);
        assert.equal(replacement.resources.mutationSubscribers, 1);

        await session.goto('/mgallery/board/modify/?id=test&no=1001&stage=editor');
        const modify = await session.page.evaluate(() => {
            const layer = document.querySelector('form[name="modify"] .fixture-fontsize-layer');
            const external = document.querySelector('#div_con');
            return {
                route: window.__dcufPageContext?.type,
                layer: [
                    layer?.getAttribute('data-dcuf-native-form-layer-kind'),
                    layer?.getAttribute('data-dcuf-native-form-layer-anchor'),
                    layer?.getAttribute('data-dcuf-native-form-layer-state')
                ],
                external: [
                    external?.getAttribute('data-dcuf-native-form-layer-kind'),
                    external?.getAttribute('data-dcuf-native-form-layer-anchor')
                ]
            };
        });
        assert.deepEqual(modify, {
            route: 'modify',
            layer: ['dropdown', 'fontsize', 'idle'],
            external: ['external-dccon', 'dccon']
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('write attachments use reversible semantic selectors', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const initial = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const adapter = window.__dcufNativeFormHostAdapter;
            const css = presenter?.getStyle?.('write')?.css || '';
            const themeCss = document.getElementById('dcuf-mobile-palette-style')?.textContent || '';
            const forbidden = [
                /\.fixture-attachment(?:-panel|-list)?\b/,
                /\[class\*=["']file_upload["']\]/,
                /\.file_upload_info\b/,
                /\.upload-img-lst\b/,
                /input\[type=["']file["']\]/
            ];
            const form = document.querySelector('form#write');
            const panel = form.querySelector('.fixture-attachment-panel');
            const input = panel.querySelector('#fixture-file-input');
            const list = panel.querySelector('.fixture-attachment-list');
            const parent = panel.parentElement;
            const panelIndex = Array.from(parent.children).indexOf(panel);
            const inputIndex = Array.from(panel.children).indexOf(input);
            const listIndex = Array.from(panel.children).indexOf(list);
            const native = {
                formAction: form.getAttribute('action'),
                formMethod: form.getAttribute('method'),
                input: {
                    type: input.getAttribute('type'),
                    name: input.getAttribute('name'),
                    accept: input.getAttribute('accept'),
                    multiple: input.hasAttribute('multiple')
                },
                listAriaLive: list.getAttribute('aria-live'),
                formDataKeys: Array.from(new FormData(form).keys())
            };
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            window.__dcufAttachmentChangeCount = 0;
            input.addEventListener('change', () => { window.__dcufAttachmentChangeCount += 1; });
            input.focus();
            const before = { panel: role(panel), input: role(input), list: role(list) };
            adapter.dispose();
            const disposed = { panel: role(panel), input: role(input), list: role(list) };
            const focusAfterDispose = document.activeElement === input;
            adapter.connect();
            input.dispatchEvent(new Event('change', { bubbles: true }));
            return {
                version: presenter?.VERSION || '',
                forbidden: forbidden.flatMap((pattern) => (
                    pattern.test(css) || pattern.test(themeCss) ? [pattern.source] : []
                )),
                before,
                disposed,
                restored: { panel: role(panel), input: role(input), list: role(list) },
                sameNodes: panel === form.querySelector('.fixture-attachment-panel')
                    && input === form.querySelector('#fixture-file-input')
                    && list === form.querySelector('.fixture-attachment-list'),
                sameTopology: panel.parentElement === parent
                    && Array.from(parent.children).indexOf(panel) === panelIndex
                    && input.parentElement === panel
                    && list.parentElement === panel
                    && Array.from(panel.children).indexOf(input) === inputIndex
                    && Array.from(panel.children).indexOf(list) === listIndex,
                nativePreserved: form.getAttribute('action') === native.formAction
                    && form.getAttribute('method') === native.formMethod
                    && input.getAttribute('type') === native.input.type
                    && input.getAttribute('name') === native.input.name
                    && input.getAttribute('accept') === native.input.accept
                    && input.hasAttribute('multiple') === native.input.multiple
                    && list.getAttribute('aria-live') === native.listAriaLive
                    && JSON.stringify(Array.from(new FormData(form).keys())) === JSON.stringify(native.formDataKeys),
                fileKeyPresent: native.formDataKeys.includes('files[]'),
                focusAfterDispose,
                focusAfterReconnect: document.activeElement === input,
                changeCount: window.__dcufAttachmentChangeCount,
                resources: adapter.snapshotResources()
            };
        });
        const roles = {
            panel: ['attachment-shell', 'write-editor'],
            input: ['attachment-input', 'write-editor'],
            list: ['attachment-list', 'write-editor']
        };
        assert.equal(initial.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(initial.forbidden, []);
        assert.deepEqual(initial.before, roles);
        assert.deepEqual(initial.disposed, { panel: ['', ''], input: ['', ''], list: ['', ''] });
        assert.deepEqual(initial.restored, roles);
        assert.equal(initial.sameNodes, true);
        assert.equal(initial.sameTopology, true);
        assert.equal(initial.nativePreserved, true);
        assert.equal(initial.fileKeyPresent, true);
        assert.equal(initial.focusAfterDispose, true);
        assert.equal(initial.focusAfterReconnect, true);
        assert.equal(initial.changeCount, 1);
        assert.equal(initial.resources.observers, 0);
        assert.equal(initial.resources.timers, 0);
        assert.equal(initial.resources.animationFrames, 0);

        await session.page.evaluate(() => {
            const style = document.createElement('style');
            style.id = 'fixture-competing-attachment-style';
            style.textContent = `
                .fixture-attachment-panel { width: 4px !important; background: rgb(255, 0, 0) !important; }
                .fixture-attachment-panel input[type="file"] { min-height: 4px !important; color: rgb(255, 0, 0) !important; }
                .fixture-attachment-list .fixture-attachment { max-width: 4px !important; color: rgb(255, 0, 0) !important; }
            `;
            document.head.append(style);
            window.__dcufFixture.addWriteAttachment('one.png');
            window.__dcufFixture.addWriteAttachment('two-long-attachment-name.png');
        });
        await session.page.waitForFunction(() => document.querySelectorAll(
            '[data-dcuf-native-form-role="attachment-item"][data-dcuf-native-form-state="write-editor"]'
        ).length === 2);
        const populated = await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            const panel = form.querySelector('[data-dcuf-native-form-role="attachment-shell"]');
            const input = form.querySelector('[data-dcuf-native-form-role="attachment-input"]');
            const list = form.querySelector('[data-dcuf-native-form-role="attachment-list"]');
            const items = Array.from(list.querySelectorAll(':scope > [data-dcuf-native-form-role="attachment-item"]'));
            const formRect = form.getBoundingClientRect();
            const panelRect = panel.getBoundingClientRect();
            const listRect = list.getBoundingClientRect();
            return {
                names: items.map((item) => item.textContent),
                roles: items.map((item) => [
                    item.getAttribute('data-dcuf-native-form-role'),
                    item.getAttribute('data-dcuf-native-form-state')
                ]),
                contained: panelRect.left >= formRect.left - 1
                    && panelRect.right <= formRect.right + 1
                    && panelRect.left >= 0
                    && panelRect.right <= innerWidth + 1,
                positiveGeometry: panelRect.width > 0 && panelRect.height > 0 && listRect.width > 0 && listRect.height > 0,
                panelWidth: Math.round(panelRect.width),
                panelBackground: getComputedStyle(panel).backgroundColor,
                inputHeight: Math.round(input.getBoundingClientRect().height),
                inputColor: getComputedStyle(input).color,
                itemMaxWidths: items.map((item) => getComputedStyle(item).maxWidth),
                itemColors: items.map((item) => getComputedStyle(item).color)
            };
        });
        assert.deepEqual(populated.names, ['one.png', 'two-long-attachment-name.png']);
        assert.deepEqual(populated.roles, [
            ['attachment-item', 'write-editor'],
            ['attachment-item', 'write-editor']
        ]);
        assert.equal(populated.contained, true);
        assert.equal(populated.positiveGeometry, true);
        assert.equal(populated.panelWidth > 4, true);
        assert.notEqual(populated.panelBackground, 'rgb(255, 0, 0)');
        assert.equal(populated.inputHeight >= 38, true);
        assert.notEqual(populated.inputColor, 'rgb(255, 0, 0)');
        assert.equal(populated.itemMaxWidths.every((value) => value === '100%'), true);
        assert.equal(populated.itemColors.every((value) => value !== 'rgb(255, 0, 0)'), true);

        await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            const shell = document.createElement('section');
            shell.className = 'file_upload_box fixture-live-attachment-shell';
            shell.innerHTML = `
                <p class="file_upload_info">host upload info</p>
                <input class="fixture-live-attachment-input" type="file" name="liveFiles[]" accept="image/png">
                <div class="upload-img-lst"><ul aria-live="polite"><li>live.png</li></ul></div>
            `;
            form.insertBefore(shell, form.querySelector('.ai_easy_wrap'));
        });
        await session.page.waitForFunction(() => document.querySelector('.fixture-live-attachment-shell')
            ?.getAttribute('data-dcuf-native-form-role') === 'attachment-shell'
            && document.querySelector('.fixture-live-attachment-shell .upload-img-lst')
                ?.getAttribute('data-dcuf-native-form-role') === 'attachment-list-shell'
            && document.querySelector('.fixture-live-attachment-shell li')
                ?.getAttribute('data-dcuf-native-form-role') === 'attachment-item');
        const liveShaped = await session.page.evaluate(() => {
            const shell = document.querySelector('.fixture-live-attachment-shell');
            const info = shell.querySelector('.file_upload_info');
            const input = shell.querySelector('input[type="file"]');
            const listShell = shell.querySelector('.upload-img-lst');
            const list = listShell.querySelector('ul');
            const item = list.querySelector('li');
            const role = (element) => element.getAttribute('data-dcuf-native-form-role');
            return {
                roles: [role(shell), role(info), role(input), role(listShell), role(list), role(item)],
                infoDisplay: getComputedStyle(info).display,
                inputContract: [input.type, input.name, input.accept, input.hasAttribute('multiple')],
                itemText: item.textContent
            };
        });
        assert.deepEqual(liveShaped, {
            roles: ['attachment-shell', 'attachment-info', 'attachment-input', 'attachment-list-shell', 'attachment-list', 'attachment-item'],
            infoDisplay: 'none',
            inputContract: ['file', 'liveFiles[]', 'image/png', false],
            itemText: 'live.png'
        });

        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        const darkBackground = await session.page.locator('.fixture-attachment-panel').evaluate((panel) => getComputedStyle(panel).backgroundColor);
        assert.notEqual(darkBackground, populated.panelBackground);
        assert.notEqual(darkBackground, 'rgb(255, 0, 0)');
        await session.page.setViewportSize({ width: 1280, height: 900 });
        const wide = await session.page.evaluate(() => {
            const form = document.querySelector('form#write').getBoundingClientRect();
            const panel = document.querySelector('.fixture-attachment-panel').getBoundingClientRect();
            return { contained: panel.left >= form.left - 1 && panel.right <= form.right + 1, width: Math.round(panel.width) };
        });
        assert.equal(wide.contained, true);
        assert.equal(wide.width > populated.panelWidth, true);

        await session.page.evaluate(() => {
            const panel = document.querySelector('.fixture-attachment-panel');
            panel.querySelectorAll('*').forEach((element) => {
                element.setAttribute('data-dcuf-native-form-role', 'copied-stale');
                element.setAttribute('data-dcuf-native-form-state', 'copied-stale');
            });
            panel.setAttribute('data-dcuf-native-form-role', 'copied-stale');
            panel.setAttribute('data-dcuf-native-form-state', 'copied-stale');
            window.__dcufDetachedAttachmentPanel = panel;
            panel.replaceWith(panel.cloneNode(true));
        });
        await session.page.waitForFunction(() => {
            const panel = document.querySelector('.fixture-attachment-panel');
            const input = panel?.querySelector('#fixture-file-input');
            const list = panel?.querySelector('.fixture-attachment-list');
            return panel?.getAttribute('data-dcuf-native-form-role') === 'attachment-shell'
                && input?.getAttribute('data-dcuf-native-form-role') === 'attachment-input'
                && list?.getAttribute('data-dcuf-native-form-role') === 'attachment-list'
                && Array.from(list.children).every((item) => item.getAttribute('data-dcuf-native-form-role') === 'attachment-item');
        });
        const replacement = await session.page.evaluate(() => {
            const adapter = window.__dcufNativeFormHostAdapter;
            const panel = document.querySelector('.fixture-attachment-panel');
            const input = panel.querySelector('#fixture-file-input');
            const list = panel.querySelector('.fixture-attachment-list');
            const names = Array.from(list.children).map((item) => item.textContent);
            const detached = window.__dcufDetachedAttachmentPanel;
            adapter.dispose();
            const clean = !panel.matches('[data-dcuf-native-form-role], [data-dcuf-native-form-state]')
                && !panel.querySelector('[data-dcuf-native-form-role], [data-dcuf-native-form-state]')
                && !detached.matches('[data-dcuf-native-form-role], [data-dcuf-native-form-state]')
                && !detached.querySelector('[data-dcuf-native-form-role], [data-dcuf-native-form-state]');
            const native = {
                input: [input.type, input.name, input.accept, input.hasAttribute('multiple')],
                listAriaLive: list.getAttribute('aria-live'),
                names
            };
            adapter.connect();
            return {
                clean,
                detachedConnected: detached.isConnected,
                native,
                restored: [
                    panel.getAttribute('data-dcuf-native-form-role'),
                    input.getAttribute('data-dcuf-native-form-role'),
                    list.getAttribute('data-dcuf-native-form-role'),
                    ...Array.from(list.children).map((item) => item.getAttribute('data-dcuf-native-form-role'))
                ]
            };
        });
        assert.deepEqual(replacement, {
            clean: true,
            detachedConnected: false,
            native: {
                input: ['file', 'files[]', 'image/*', true],
                listAriaLive: 'polite',
                names: ['one.png', 'two-long-attachment-name.png']
            },
            restored: ['attachment-shell', 'attachment-input', 'attachment-list', 'attachment-item', 'attachment-item']
        });

        await session.goto('/mgallery/board/modify/?id=test&no=1001&stage=editor');
        const modify = await session.page.evaluate(() => {
            const form = document.querySelector('form[name="modify"]');
            const panel = form.querySelector('.fixture-attachment-panel');
            const input = panel.querySelector('#fixture-file-input');
            const list = panel.querySelector('.fixture-attachment-list');
            return {
                route: window.__dcufPageContext?.type,
                roles: [
                    panel.getAttribute('data-dcuf-native-form-role'),
                    input.getAttribute('data-dcuf-native-form-role'),
                    list.getAttribute('data-dcuf-native-form-role')
                ],
                inputContract: [input.type, input.name, input.accept, input.hasAttribute('multiple')]
            };
        });
        assert.deepEqual(modify, {
            route: 'modify',
            roles: ['attachment-shell', 'attachment-input', 'attachment-list'],
            inputContract: ['file', 'files[]', 'image/*', true]
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('write remaining controls use a reversible semantic presentation boundary', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/write/?id=test');
        const initial = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const adapter = window.__dcufNativeFormHostAdapter;
            const css = presenter?.getStyle?.('write')?.css || '';
            const themeCss = document.getElementById('dcuf-mobile-palette-style')?.textContent || '';
            const forbidden = [
                /body\.is-write-page\b/,
                /form\.dcuf-write-form\b/,
                /\.dcuf-write-decoy-input\b/,
                /\.fixture-decoy-input\b/,
                /\.note-current-fontname\b/,
                /\.ai_easy_(?:wrap|box)\b/,
                /\.ipt_(?:box|txt|img)\b/,
                /\.btn_aigo\b/,
                /#write_option_box\b/,
                /#btn_pumx\b/,
                /\.fixture-adult\b/,
                /\.btn_bottom_box\b/,
                /\.btm-btns-box\b/,
                /\.btn_box\.write\b/,
                /\.tx-toolbar-advanced\b/,
                /\.write_infobox\b/,
                /\.cm_ad\b/,
                /\.adv_bottom_write\b/,
                /kakao_ad_/
            ];
            const form = document.querySelector('form#write');
            const nodes = {
                decoy: form.querySelector('.fixture-decoy-input'),
                fontLabel: form.querySelector('.note-current-fontname'),
                fontControl: form.querySelector('.note-fontname button'),
                aiShell: form.querySelector('.ai_easy_wrap'),
                aiPanel: form.querySelector('.ai_easy_box'),
                aiInputShell: form.querySelector('.ai_easy_box > .ipt_box'),
                aiInput: form.querySelector('.ai_easy_box .ipt_txt'),
                aiMedia: form.querySelector('.ai_easy_box .ipt_img'),
                aiSubmit: form.querySelector('.ai_easy_box > .btn_aigo'),
                aiClose: form.querySelector('.ai_easy_box > .btn_close'),
                optionShell: form.querySelector('#write_option_box'),
                optionContent: form.querySelector('#write_option_box > .inner'),
                optionControl: form.querySelector('#btn_pumx'),
                adult: form.querySelector('.fixture-adult'),
                adultInput: form.querySelector('.fixture-adult > input'),
                actions: form.querySelector(':scope > .btn_box.write'),
                cancel: form.querySelector(':scope > .btn_box.write > .btn_grey'),
                submit: form.querySelector(':scope > .btn_box.write > #write-submit'),
                subject: form.querySelector('#subject'),
                fieldset: form.querySelector('fieldset')
            };
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            const readRoles = () => Object.fromEntries(Object.entries(nodes).map(([key, element]) => [key, role(element)]));
            const parents = Object.fromEntries(Object.entries(nodes).map(([key, element]) => [key, element?.parentElement || null]));
            const indices = Object.fromEntries(Object.entries(nodes).map(([key, element]) => [
                key,
                element?.parentElement ? Array.from(element.parentElement.children).indexOf(element) : -1
            ]));
            const native = {
                form: [form.getAttribute('method'), form.getAttribute('action'), form.getAttribute('autocomplete')],
                option: [nodes.optionControl.getAttribute('type'), nodes.optionControl.getAttribute('onclick')],
                adult: [nodes.adultInput.type, nodes.adultInput.name, nodes.adultInput.value],
                actions: [nodes.cancel.type, nodes.cancel.getAttribute('onclick'), nodes.submit.type, nodes.submit.id],
                formDataKeys: Array.from(new FormData(form).keys())
            };
            nodes.aiInput.focus();
            const before = readRoles();
            adapter.dispose();
            const disposed = readRoles();
            const propertiesDisposed = !form.querySelector('[data-dcuf-native-form-box-sizing], [data-dcuf-native-form-control-kind]');
            const focusedAfterDispose = document.activeElement === nodes.aiInput;
            adapter.connect();
            nodes.aiInput.dispatchEvent(new Event('input', { bubbles: true }));
            const sameNodes = Object.entries(nodes).every(([key, element]) => {
                if (!element) return false;
                if (element.parentElement !== parents[key]) return false;
                return Array.from(element.parentElement.children).indexOf(element) === indices[key];
            });
            const nativePreserved = JSON.stringify(native) === JSON.stringify({
                form: [form.getAttribute('method'), form.getAttribute('action'), form.getAttribute('autocomplete')],
                option: [nodes.optionControl.getAttribute('type'), nodes.optionControl.getAttribute('onclick')],
                adult: [nodes.adultInput.type, nodes.adultInput.name, nodes.adultInput.value],
                actions: [nodes.cancel.type, nodes.cancel.getAttribute('onclick'), nodes.submit.type, nodes.submit.id],
                formDataKeys: Array.from(new FormData(form).keys())
            });
            const editorProbe = document.createElement('p');
            editorProbe.id = 'fixture-editor-semantic-probe';
            editorProbe.textContent = 'editor content';
            form.querySelector('.note-editable').append(editorProbe);
            adapter.refresh();
            window.__dcufRemainingNodes = nodes;
            window.__dcufAdultChangeCount = 0;
            window.__dcufOptionClickCount = 0;
            nodes.adultInput.addEventListener('change', () => { window.__dcufAdultChangeCount += 1; });
            nodes.optionControl.addEventListener('click', () => { window.__dcufOptionClickCount += 1; });
            return {
                version: presenter?.VERSION || '',
                forbidden: forbidden.flatMap((pattern) => (
                    pattern.test(css) || pattern.test(themeCss) ? [pattern.source] : []
                )),
                before,
                disposed,
                restored: readRoles(),
                generic: {
                    fieldset: nodes.fieldset.getAttribute('data-dcuf-native-form-box-sizing'),
                    subject: nodes.subject.getAttribute('data-dcuf-native-form-control-kind'),
                    aiInput: nodes.aiInput.getAttribute('data-dcuf-native-form-control-kind'),
                    adultInput: nodes.adultInput.getAttribute('data-dcuf-native-form-control-kind'),
                    submit: nodes.submit.getAttribute('data-dcuf-native-form-control-kind'),
                    fontToken: nodes.fontControl.getAttribute('data-dcuf-native-form-toolbar-control'),
                    editorProbe: editorProbe.getAttribute('data-dcuf-native-form-box-sizing')
                },
                propertiesDisposed,
                focusedAfterDispose,
                focusedAfterReconnect: document.activeElement === nodes.aiInput,
                sameNodes,
                nativePreserved,
                optionState: nodes.optionControl.getAttribute('data-dcuf-native-form-control-state'),
                primaryBackgrounds: [
                    getComputedStyle(nodes.submit).backgroundColor,
                    getComputedStyle(nodes.aiSubmit).backgroundColor
                ],
                resources: adapter.snapshotResources()
            };
        });
        assert.equal(initial.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(initial.forbidden, []);
        assert.deepEqual(initial.before, {
            decoy: ['decoy-input', 'write-editor'],
            fontLabel: ['editor-font-label', 'write-editor'],
            fontControl: ['editor-toolbar-control', 'write-editor'],
            aiShell: ['ai-prompt-shell', 'write-editor'],
            aiPanel: ['ai-prompt', 'write-editor'],
            aiInputShell: ['ai-prompt-input-shell', 'write-editor'],
            aiInput: ['ai-prompt-input', 'write-editor'],
            aiMedia: ['ai-prompt-media', 'write-editor'],
            aiSubmit: ['ai-prompt-submit', 'write-editor'],
            aiClose: ['ai-prompt-close', 'write-editor'],
            optionShell: ['write-option-shell', 'write-editor'],
            optionContent: ['write-option-content', 'write-editor'],
            optionControl: ['write-option-control', 'write-editor'],
            adult: ['adult-control', 'write-editor'],
            adultInput: ['adult-input', 'write-editor'],
            actions: ['outer-actions', 'write-editor'],
            cancel: ['outer-action-secondary', 'write-editor'],
            submit: ['outer-action-primary', 'write-editor'],
            subject: ['subject-input', 'write-editor'],
            fieldset: ['fields', 'write-editor']
        });
        assert.equal(Object.values(initial.disposed).every(([role, state]) => role === '' && state === ''), true);
        assert.deepEqual(initial.restored, initial.before);
        assert.deepEqual(initial.generic, {
            fieldset: 'border-box', subject: 'input', aiInput: 'textarea', adultInput: 'input', submit: 'button',
            fontToken: 'ordinary fontname', editorProbe: null
        });
        assert.equal(initial.propertiesDisposed, true);
        assert.equal(initial.focusedAfterDispose, true);
        assert.equal(initial.focusedAfterReconnect, true);
        assert.equal(initial.sameNodes, true);
        assert.equal(initial.nativePreserved, true);
        assert.equal(initial.optionState, 'active');
        const primaryFill = await resolveControlFill(session.page, '#write-submit', '--dcuf-v7-primary-fill');
        assert.deepEqual(initial.primaryBackgrounds, [primaryFill, primaryFill]);
        assert.equal(initial.resources.listeners, 0);
        assert.equal(initial.resources.observers, 0);
        assert.equal(initial.resources.timers, 0);
        assert.equal(initial.resources.animationFrames, 0);
        assert.equal(initial.resources.activeRoots, 1);
        assert.equal(initial.resources.presentationStyleOwners, 1);

        await session.page.locator('#btn_pumx').click();
        await session.page.waitForFunction(() => document.querySelector('#btn_pumx')
            ?.getAttribute('data-dcuf-native-form-control-state') === 'inactive');
        await session.page.locator('#btn_pumx').click();
        await session.page.waitForFunction(() => document.querySelector('#btn_pumx')
            ?.getAttribute('data-dcuf-native-form-control-state') === 'active');
        await session.page.locator('.fixture-adult > input').click();
        await session.page.locator('.fixture-adult > input').click();
        assert.deepEqual(await session.page.evaluate(() => ({
            optionClicks: window.__dcufOptionClickCount,
            hostOptionClicks: window.__fixturePumxToggleCount,
            optionActive: document.querySelector('#btn_pumx').classList.contains('on'),
            adultChanges: window.__dcufAdultChangeCount,
            adultChecked: document.querySelector('.fixture-adult > input').checked
        })), { optionClicks: 2, hostOptionClicks: 3, optionActive: true, adultChanges: 2, adultChecked: false });

        await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            window.__dcufNativeSubmitTrace = [];
            form.addEventListener('submit', (event) => {
                event.preventDefault();
                window.__dcufNativeSubmitTrace.push({
                    submitter: event.submitter?.id || '',
                    subject: new FormData(form).get('subject')
                });
            });
            form.querySelector('#subject').value = 'semantic submit';
        });
        await session.page.locator('#write-submit').click();
        const pointerTrace = await session.page.evaluate(() => window.__dcufNativeSubmitTrace);
        await session.goto('/board/write/?id=test');
        await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            window.__dcufNativeSubmitTrace = [];
            form.addEventListener('submit', (event) => {
                event.preventDefault();
                window.__dcufNativeSubmitTrace.push({
                    submitter: event.submitter?.id || '',
                    subject: new FormData(form).get('subject')
                });
            });
            form.querySelector('#subject').value = 'semantic submit';
            form.querySelector('#write-submit').focus();
        });
        assert.equal(await session.page.evaluate(() => document.activeElement?.id), 'write-submit');
        await session.page.keyboard.press('Enter');
        const keyboardTrace = await session.page.evaluate(() => window.__dcufNativeSubmitTrace);
        assert.deepEqual(pointerTrace, [{ submitter: 'write-submit', subject: 'semantic submit' }]);
        assert.deepEqual(keyboardTrace, pointerTrace);

        await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            const actions = form.querySelector('.fixture-write-actions');
            const fixture = document.createElement('section');
            fixture.id = 'fixture-remaining-boundary';
            fixture.innerHTML = `
                <div class="btn_bottom_box fixture-bottom-actions"><a class="btn_lightred" href="#native-cancel">취소</a><span><button class="btn_blue" type="button">등록</button></span></div>
                <div class="btm-btns-box fixture-line-actions"><div class="fl"><button class="btn-line-gray" type="button">취소</button></div><div class="fr"><button class="btn-line-blue" type="button">등록</button></div></div>
                <select class="fixture-write-select" name="fixture_select"><option value="one">하나</option></select>
                <div class="tx-toolbar-advanced">advanced</div><div class="write_infobox">info</div>
                <div class="adv_bottom_write">ad</div><div id="kakao_ad_fixture">ad</div>`;
            form.insertBefore(fixture, actions);
            const style = document.createElement('style');
            style.id = 'fixture-competing-remaining-style';
            style.textContent = `
                .btn_bottom_box { width: 3px !important; background: rgb(255, 0, 0) !important; }
                .btn_bottom_box .btn_blue, .btm-btns-box .btn-line-blue { min-height: 3px !important; color: rgb(255, 0, 0) !important; }
                .fixture-write-select { width: 3px !important; color: rgb(255, 0, 0) !important; }
            `;
            document.head.append(style);
        });
        await session.page.waitForFunction(() => document.querySelector('.fixture-bottom-actions')
            ?.getAttribute('data-dcuf-native-form-role') === 'outer-actions'
            && document.querySelector('.fixture-line-actions .btn-line-blue')
                ?.getAttribute('data-dcuf-native-form-role') === 'outer-action-primary'
            && document.querySelector('.fixture-write-select')
                ?.getAttribute('data-dcuf-native-form-role') === 'form-select'
            && document.querySelector('#kakao_ad_fixture')
                ?.getAttribute('data-dcuf-native-form-role') === 'hidden-chrome');
        const dynamic = await session.page.evaluate(() => {
            const form = document.querySelector('form#write');
            const rows = Array.from(form.querySelectorAll('.fixture-bottom-actions, .fixture-line-actions'));
            const primary = Array.from(form.querySelectorAll('.fixture-bottom-actions .btn_blue, .fixture-line-actions .btn-line-blue'));
            const hidden = Array.from(form.querySelectorAll('.tx-toolbar-advanced, .write_infobox, .adv_bottom_write, #kakao_ad_fixture'));
            const select = form.querySelector('.fixture-write-select');
            return {
                rowRoles: rows.map((node) => node.getAttribute('data-dcuf-native-form-role')),
                childRoles: rows.map((row) => Array.from(row.children).map((node) => node.getAttribute('data-dcuf-native-form-role'))),
                primaryRoles: primary.map((node) => node.getAttribute('data-dcuf-native-form-role')),
                rowWidths: rows.map((node) => Math.round(node.getBoundingClientRect().width)),
                rowBackgrounds: rows.map((node) => getComputedStyle(node).backgroundColor),
                primaryHeights: primary.map((node) => Math.round(node.getBoundingClientRect().height)),
                primaryColors: primary.map((node) => getComputedStyle(node).color),
                select: [select.getAttribute('data-dcuf-native-form-role'), select.getAttribute('data-dcuf-native-form-control-kind'), Math.round(select.getBoundingClientRect().width), getComputedStyle(select).color],
                hidden: hidden.map((node) => [node.getAttribute('data-dcuf-native-form-role'), getComputedStyle(node).display])
            };
        });
        assert.deepEqual(dynamic.rowRoles, ['outer-actions', 'outer-actions']);
        assert.deepEqual(dynamic.childRoles, [['outer-action-secondary', 'outer-action-item'], ['outer-action-item', 'outer-action-item']]);
        assert.deepEqual(dynamic.primaryRoles, ['outer-action-primary', 'outer-action-primary']);
        assert.equal(dynamic.rowWidths.every((width) => width > 3), true);
        assert.equal(dynamic.rowBackgrounds.every((color) => color !== 'rgb(255, 0, 0)'), true);
        assert.equal(dynamic.primaryHeights.every((height) => height >= 44), true, 'Adopted compact memo-family writer actions retain44px targets');
        assert.equal(dynamic.primaryColors.every((color) => color !== 'rgb(255, 0, 0)'), true);
        assert.deepEqual(dynamic.select.slice(0, 2), ['form-select', 'select']);
        assert.equal(dynamic.select[2] > 3, true);
        assert.notEqual(dynamic.select[3], 'rgb(255, 0, 0)');
        assert.deepEqual(dynamic.hidden, [
            ['hidden-chrome', 'none'], ['write-notice', 'block'], ['hidden-chrome', 'none'], ['hidden-chrome', 'none']
        ]);

        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await session.page.setViewportSize({ width: 1280, height: 900 });
        const geometry = await session.page.evaluate(() => {
            const form = document.querySelector('form#write').getBoundingClientRect();
            const actions = document.querySelector('.fixture-write-actions').getBoundingClientRect();
            const ai = document.querySelector('.fixture-live-ai-prompt').getBoundingClientRect();
            return {
                actionsContained: actions.left >= form.left - 1 && actions.right <= form.right + 1,
                aiContained: ai.left >= form.left - 1 && ai.right <= form.right + 1,
                dark: document.body.classList.contains('dc-filter-dark-mode')
            };
        });
        assert.deepEqual(geometry, { actionsContained: true, aiContained: true, dark: true });

        await session.page.evaluate(() => {
            const ai = document.querySelector('.fixture-live-ai-prompt');
            ai.querySelectorAll('*').forEach((element) => {
                element.setAttribute('data-dcuf-native-form-role', 'copied-stale');
                element.setAttribute('data-dcuf-native-form-state', 'copied-stale');
                element.setAttribute('data-dcuf-native-form-box-sizing', 'copied-stale');
                element.setAttribute('data-dcuf-native-form-control-kind', 'copied-stale');
            });
            ai.setAttribute('data-dcuf-native-form-role', 'copied-stale');
            ai.setAttribute('data-dcuf-native-form-state', 'copied-stale');
            window.__dcufDetachedRemainingAi = ai;
            ai.replaceWith(ai.cloneNode(true));
        });
        await session.page.waitForFunction(() => document.querySelector('.fixture-live-ai-prompt')
            ?.getAttribute('data-dcuf-native-form-role') === 'ai-prompt-shell'
            && document.querySelector('.fixture-live-ai-prompt .ipt_txt')
                ?.getAttribute('data-dcuf-native-form-control-kind') === 'textarea');
        const replacement = await session.page.evaluate(() => {
            const adapter = window.__dcufNativeFormHostAdapter;
            const connected = document.querySelector('.fixture-live-ai-prompt');
            const detached = window.__dcufDetachedRemainingAi;
            adapter.dispose();
            const selector = '[data-dcuf-native-form-role], [data-dcuf-native-form-state], [data-dcuf-native-form-box-sizing], [data-dcuf-native-form-control-kind]';
            const residue = {
                connectedSelf: connected.matches(selector),
                connectedDescendant: Boolean(connected.querySelector(selector)),
                detachedSelf: detached.matches(selector),
                detachedDescendant: Boolean(detached.querySelector(selector))
            };
            const clean = !Object.values(residue).some(Boolean);
            adapter.connect();
            return {
                clean,
                residue,
                detachedConnected: detached.isConnected,
                connectedRole: connected.getAttribute('data-dcuf-native-form-role'),
                inputKind: connected.querySelector('.ipt_txt').getAttribute('data-dcuf-native-form-control-kind')
            };
        });
        assert.deepEqual(replacement, {
            clean: true,
            residue: { connectedSelf: false, connectedDescendant: false, detachedSelf: false, detachedDescendant: false },
            detachedConnected: false, connectedRole: 'ai-prompt-shell', inputKind: 'textarea'
        });

        await session.goto('/mgallery/board/write/?id=test');
        assert.deepEqual(await session.page.evaluate(() => ({
            variant: document.body.dataset.fixtureVariant,
            form: document.querySelector('form#write')?.getAttribute('data-dcuf-native-form-role'),
            actions: document.querySelector('.fixture-write-actions')?.getAttribute('data-dcuf-native-form-role'),
            option: document.querySelector('#btn_pumx')?.getAttribute('data-dcuf-native-form-role')
        })), { variant: 'minor', form: 'form', actions: 'outer-actions', option: 'write-option-control' });
        await session.goto('/mgallery/board/modify/?id=test&no=1001&stage=editor');
        assert.deepEqual(await session.page.evaluate(() => ({
            route: window.__dcufPageContext?.type,
            form: document.querySelector('form[name="modify"]')?.getAttribute('data-dcuf-native-form-role'),
            ai: document.querySelector('.fixture-live-ai-prompt')?.getAttribute('data-dcuf-native-form-role'),
            actions: document.querySelector('.fixture-write-actions')?.getAttribute('data-dcuf-native-form-role')
        })), { route: 'modify', form: 'form', ai: 'ai-prompt-shell', actions: 'outer-actions' });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('write leave-confirm popup presentation uses adapter semantic selectors', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mgallery/board/write/?id=test');
        const contract = await session.page.evaluate(() => {
            const presenter = window.__dcufNativeFormPresenter;
            const adapter = window.__dcufNativeFormHostAdapter;
            const css = presenter?.getStyle?.('write')?.css || '';
            const forbiddenPopupSelectors = [
                /#leave_confirm_box\b/,
                /\.dcuf-write-leave-confirm\b/,
                /\.pop_content\.write_ly\b/,
                /\.pop_head\.bg\b/,
                /\.write_cont\b/,
                /\.poply_whiteclose\b/
            ].flatMap((pattern) => pattern.test(css) ? [pattern.source] : []);
            const form = document.querySelector('form#write');
            const outerActions = form?.querySelector(':scope > .btn_box.write');
            const popup = form?.querySelector('#leave_confirm_box');
            const panel = popup?.querySelector(':scope > .pop_content.write_ly');
            const content = panel?.querySelector(':scope > .write_cont');
            const popupActions = content?.querySelector(':scope > .btn_box');
            const popupButtons = Array.from(popupActions?.querySelectorAll(':scope > button') || []);
            const close = panel?.querySelector(':scope > .poply_whiteclose');
            const closeIcon = close?.querySelector(':scope > em');
            const role = (element) => [
                element?.getAttribute('data-dcuf-native-form-role') || '',
                element?.getAttribute('data-dcuf-native-form-state') || ''
            ];
            const readRoles = () => ({
                popup: role(popup),
                panel: role(panel),
                heading: role(panel?.querySelector(':scope > .pop_head.bg')),
                title: role(panel?.querySelector(':scope > .pop_head.bg > h3')),
                content: role(content),
                message: role(content?.querySelector(':scope > .txt')),
                actions: role(popupActions),
                actionRoles: popupButtons.map(role),
                close: role(close),
                closeIcon: role(closeIcon)
            });
            const beforeDispose = readRoles();
            adapter.dispose();
            const disposed = readRoles();
            adapter.connect();
            return {
                version: presenter?.VERSION || '',
                forbiddenPopupSelectors,
                beforeDispose,
                disposed,
                restored: readRoles(),
                topology: {
                    popupInOriginalActions: popup?.parentElement === outerActions,
                    popupIndex: Array.from(outerActions?.children || []).indexOf(popup),
                    outerChildCount: outerActions?.children.length || 0,
                    samePopup: popup === form?.querySelector('#leave_confirm_box'),
                    sameButtons: popupButtons.every((button, index) => button === popupActions?.querySelectorAll(':scope > button')[index]),
                    sameClose: close === panel?.querySelector(':scope > .poply_whiteclose')
                },
                styleCount: document.querySelectorAll('#dcuf-mobile-write-theme').length
            };
        });
        const roles = {
            popup: ['popup-shell', 'write-editor'],
            panel: ['popup-panel', 'write-editor'],
            heading: ['popup-heading', 'write-editor'],
            title: ['popup-title', 'write-editor'],
            content: ['popup-content', 'write-editor'],
            message: ['message', 'write-editor'],
            actions: ['popup-actions', 'write-editor'],
            actionRoles: [['popup-cancel', 'write-editor'], ['popup-confirm', 'write-editor']],
            close: ['popup-close', 'write-editor'],
            closeIcon: ['popup-close-icon', 'write-editor']
        };
        assert.equal(contract.version, 'native-form-semantic-write-complete-v1');
        assert.deepEqual(contract.forbiddenPopupSelectors, []);
        assert.deepEqual(contract.beforeDispose, roles);
        assert.deepEqual(contract.disposed, {
            popup: ['', ''], panel: ['', ''], heading: ['', ''], title: ['', ''], content: ['', ''],
            message: ['', ''], actions: ['', ''], actionRoles: [['', ''], ['', '']], close: ['', ''], closeIcon: ['', '']
        });
        assert.deepEqual(contract.restored, roles);
        assert.deepEqual(contract.topology, {
            popupInOriginalActions: true,
            popupIndex: 2,
            outerChildCount: 3,
            samePopup: true,
            sameButtons: true,
            sameClose: true
        });
        assert.equal(contract.styleCount, 1);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('native form presentation owner is idempotent and disposable without changing the host form', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/modify/?id=test&no=1001');
        const contract = await session.page.evaluate(() => {
            const adapter = window.__dcufNativeFormHostAdapter;
            const presenter = window.__dcufNativeFormPresenter;
            const form = document.querySelector('form[name="password_confirm"]');
            const action = form.getAttribute('action');
            const hiddenFields = Array.from(form.querySelectorAll('input[type="hidden"]'));
            const modifyStyle = document.getElementById('dcuf-mobile-modify-theme');
            const writeStyle = document.getElementById('dcuf-mobile-write-theme');
            const initialStyles = Array.from(document.querySelectorAll('style'));
            const initialOrder = [initialStyles.indexOf(modifyStyle), initialStyles.indexOf(writeStyle)];
            const duplicateModify = adapter.mountPresentation('modify-delete');
            const duplicateWrite = adapter.mountPresentation('write');
            const duplicateCounts = presenter.styles.map(({ id }) => document.querySelectorAll(`#${id}`).length);
            adapter.dispose();
            const disposed = {
                resources: adapter.snapshotResources(),
                styleCounts: presenter.styles.map(({ id }) => document.querySelectorAll(`#${id}`).length),
                formSurface: form.getAttribute('data-dcuf-surface'),
                formRole: form.getAttribute('data-dcuf-role'),
                semanticFormRole: form.getAttribute('data-dcuf-native-form-role'),
                semanticPageRole: document.body.getAttribute('data-dcuf-native-form-role')
            };
            adapter.connect();
            const recoveryCounts = presenter.styles.map(({ id }) => document.querySelectorAll(`#${id}`).length);
            adapter.mountPresentation('modify-delete');
            adapter.mountPresentation('write');
            const remountedStyles = Array.from(document.querySelectorAll('style'));
            const remountedModify = document.getElementById('dcuf-mobile-modify-theme');
            const remountedWrite = document.getElementById('dcuf-mobile-write-theme');
            return {
                initialOrder,
                duplicateIdentity: duplicateModify === modifyStyle && duplicateWrite === writeStyle,
                duplicateCounts,
                disposed,
                recoveryCounts,
                remountedOrder: [remountedStyles.indexOf(remountedModify), remountedStyles.indexOf(remountedWrite)],
                exactPayloads: presenter.styles.every(({ id, css }) => document.getElementById(id)?.textContent === css),
                resources: adapter.snapshotResources(),
                hostPreserved: form === document.querySelector('form[name="password_confirm"]')
                    && form.getAttribute('action') === action
                    && hiddenFields.every((field, index) => field === form.querySelectorAll('input[type="hidden"]')[index]),
                markerRestored: form.getAttribute('data-dcuf-surface') === 'write-edit-delete-popup'
                    && form.getAttribute('data-dcuf-role') === 'native-form'
                    && form.getAttribute('data-dcuf-native-form-role') === 'form'
                    && document.body.getAttribute('data-dcuf-native-form-role') === 'page'
            };
        });
        assert.equal(contract.initialOrder[0] >= 0 && contract.initialOrder[0] < contract.initialOrder[1], true, JSON.stringify(contract));
        assert.equal(contract.duplicateIdentity, true);
        assert.deepEqual(contract.duplicateCounts, [1, 1]);
        assert.deepEqual(contract.disposed.resources, {
            activeRoots: 0,
            trackedElements: 0,
            observers: 0,
            listeners: 0,
            timers: 0,
            animationFrames: 0,
            presentationStyleOwners: 0
        });
        assert.deepEqual(contract.disposed.styleCounts, [0, 0]);
        assert.equal(contract.disposed.formSurface, null);
        assert.equal(contract.disposed.formRole, null);
        assert.equal(contract.disposed.semanticFormRole, null);
        assert.equal(contract.disposed.semanticPageRole, null);
        assert.deepEqual(contract.recoveryCounts, [1, 1], 'reconnect must restore previously requested presentation payloads after rollback disposal');
        assert.equal(contract.remountedOrder[0] >= 0 && contract.remountedOrder[0] < contract.remountedOrder[1], true, JSON.stringify(contract));
        assert.equal(contract.exactPayloads, true);
        assert.equal(contract.resources.presentationStyleOwners, 2);
        assert.equal(contract.hostPreserved, true);
        assert.equal(contract.markerRestored, true);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('delete password surface reuses the password card without changing native deletion behavior', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/mini/board/delete/?id=test&no=1001');
        const contract = await session.page.evaluate(() => {
            const form = document.querySelector('form[name="delete"]');
            const card = form?.querySelector('.no_memberwrap');
            const input = form?.querySelector('#password');
            const confirm = form?.querySelector('.btn_ok');
            const rect = card?.getBoundingClientRect();
            const adapterSnapshot = window.__dcufNativeFormHostAdapter?.snapshotSurface(form);
            return {
                pageContext: { ...window.__dcufPageContext },
                surface: document.documentElement.getAttribute('data-dcuf-delete-surface'),
                bodyClass: document.body.className,
                formId: form?.getAttribute('id'),
                formName: form?.getAttribute('name'),
                formMethod: form?.getAttribute('method'),
                formAction: form?.getAttribute('action'),
                formOnsubmit: form?.getAttribute('onsubmit'),
                formClass: form?.className || '',
                hiddenNo: form?.querySelector('input[name="no"]')?.value,
                confirmType: confirm?.getAttribute('type'),
                confirmClass: confirm?.className || '',
                inputAutocomplete: input?.autocomplete,
                inputAriaLabel: input?.getAttribute('aria-label'),
                cardWidth: rect?.width || 0,
                viewportWidth: innerWidth,
                cardRadius: card ? getComputedStyle(card).borderRadius : '',
                confirmBackground: confirm ? getComputedStyle(confirm).backgroundColor : '',
                footerDisplay: getComputedStyle(document.querySelector('footer.dcfoot')).display,
                dataInfoDisplay: getComputedStyle(document.querySelector('#data_info')).display,
                passwordStyleCount: document.querySelectorAll('#dcuf-mobile-modify-theme').length,
                writeStyleCount: document.querySelectorAll('#dcuf-mobile-write-theme').length,
                deleteSubscribers: window.__dcufRuntimeCoordinator?._mutationSubscribers?.has('ui-delete-surface') || false,
                adapterRoot: {
                    surface: form?.getAttribute('data-dcuf-surface'),
                    role: form?.getAttribute('data-dcuf-role'),
                    state: form?.getAttribute('data-dcuf-state')
                },
                adapterSnapshot,
                adapterFrozen: Object.isFrozen(adapterSnapshot)
                    && Object.isFrozen(adapterSnapshot?.form)
                    && Object.isFrozen(adapterSnapshot?.actions),
                adapterResources: window.__dcufNativeFormHostAdapter?.snapshotResources()
            };
        });
        assert.deepEqual({
            type: contract.pageContext.type,
            isDelete: contract.pageContext.isDelete,
            isWrite: contract.pageContext.isWrite,
            isModify: contract.pageContext.isModify,
            isWriteSurface: contract.pageContext.isWriteSurface,
            isTargetPage: contract.pageContext.isTargetPage
        }, { type: 'delete', isDelete: true, isWrite: false, isModify: false, isWriteSurface: false, isTargetPage: true });
        assert.equal(contract.surface, 'password');
        assert.equal(contract.bodyClass.includes('is-delete-password-page'), true, contract.bodyClass);
        assert.equal(contract.bodyClass.includes('is-dcuf-password-page'), true, contract.bodyClass);
        assert.equal(contract.formId, 'delete');
        assert.equal(contract.formName, 'delete');
        assert.equal(contract.formMethod, 'post');
        assert.equal(contract.formAction, '/__testbed/delete_password_submit');
        assert.equal(contract.formOnsubmit, 'return false');
        assert.equal(contract.formClass.includes('dcuf-delete-password-form'), true, contract.formClass);
        assert.equal(contract.hiddenNo, '1001');
        assert.equal(contract.confirmType, 'button');
        assert.equal(contract.confirmClass.includes('btn_svc'), true, contract.confirmClass);
        assert.equal(contract.inputAutocomplete, 'current-password');
        assert.equal(contract.inputAriaLabel, '비밀번호');
        assert.equal(contract.cardWidth <= contract.viewportWidth - 20, true, JSON.stringify(contract));
        assert.equal(contract.cardRadius, '16px', 'Adopted B1 password-card radius');
        assert.equal(contract.confirmBackground, await resolveControlFill(session.page, '[data-dcuf-native-form-role="submit"][data-dcuf-native-form-state="password"]'));
        assert.equal(contract.footerDisplay, 'none');
        assert.equal(contract.dataInfoDisplay, 'none');
        assert.equal(contract.passwordStyleCount, 1);
        assert.equal(contract.writeStyleCount, 0);
        assert.equal(contract.deleteSubscribers, true);
        assert.deepEqual(contract.adapterRoot, {
            surface: 'write-edit-delete-popup',
            role: 'native-form',
            state: 'delete-password'
        });
        assert.equal(contract.adapterFrozen, true);
        assert.deepEqual(contract.adapterSnapshot.hiddenFieldNames, ['id', 'no', 'auth_token']);
        assert.deepEqual(contract.adapterSnapshot.actions.map(({ role, type }) => ({ role, type })), [
            { role: 'native-cancel', type: 'button' },
            { role: 'native-submit', type: 'button' }
        ]);
        assert.deepEqual({
            activeRoots: contract.adapterResources.activeRoots,
            observers: contract.adapterResources.observers,
            listeners: contract.adapterResources.listeners,
            timers: contract.adapterResources.timers,
            animationFrames: contract.adapterResources.animationFrames,
            presentationStyleOwners: contract.adapterResources.presentationStyleOwners
        }, { activeRoots: 1, observers: 0, listeners: 0, timers: 0, animationFrames: 0, presentationStyleOwners: 1 });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

pcTest('PC filter leaves the delete password route outside its UI target rail', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 1280, height: 900 },
        hasTouch: false,
        isMobile: false
    });
    try {
        await session.goto('/mini/board/delete/?id=test&no=1001', { waitForReady: false });
        const contract = await session.page.evaluate(() => {
            const form = document.querySelector('form[name="delete"]');
            return {
                pageContext: { ...window.__dcufPageContext },
                bodyClass: document.body.className,
                formClass: form?.className || '',
                formAction: form?.getAttribute('action'),
                confirmType: form?.querySelector('.btn_ok')?.getAttribute('type'),
                bootController: Boolean(window.__dcufBootController),
                passwordStyleCount: document.querySelectorAll('#dcuf-mobile-modify-theme').length,
                filterModule: Boolean(window.__dcufFilterModule)
            };
        });
        assert.equal(contract.pageContext.type, 'other');
        assert.equal(contract.pageContext.isTargetPage, false);
        assert.equal(contract.bodyClass.includes('is-delete-password-page'), false, contract.bodyClass);
        assert.equal(contract.formClass.includes('dcuf-password-form'), false, contract.formClass);
        assert.equal(contract.formAction, '/__testbed/delete_password_submit');
        assert.equal(contract.confirmType, 'button');
        assert.equal(contract.bootController, false);
        assert.equal(contract.passwordStyleCount, 0);
        assert.equal(contract.filterModule, false);
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('UI palette presets normalize stored values without blocking boot', 'functional', async ({ browser, server }) => {
    const strongColors = {
        blue: { light: '#245bda', dark: '#3868df' },
        purple: { light: '#6d28d9', dark: '#7c3aed' },
        green: { light: '#047857', dark: '#047857' },
        orange: { light: '#9a3412', dark: '#c2410c' },
        mono: { light: '#374151', dark: '#475569' },
        indigo: { light: '#4338ca', dark: '#3730a3' },
        sky: { light: '#0369a1', dark: '#075985' },
        cyan: { light: '#0e7490', dark: '#155e75' },
        teal: { light: '#115e59', dark: '#115e59' },
        lime: { light: '#4d7c0f', dark: '#3f6212' },
        amber: { light: '#b45309', dark: '#92400e' },
        red: { light: '#b91c1c', dark: '#991b1b' },
        rose: { light: '#be123c', dark: '#9f1239' },
        pink: { light: '#be185d', dark: '#9d174d' }
    };
    const hexToRgb = (hex) => {
        const value = hex.replace('#', '');
        return `rgb(${Number.parseInt(value.slice(0, 2), 16)}, ${Number.parseInt(value.slice(2, 4), 16)}, ${Number.parseInt(value.slice(4, 6), 16)})`;
    };
    const contrastRatio = (foreground, background, backing) => {
        const parseColor = value => {
            const numbers = (value.match(/[\d.]+/g) || []).map(Number);
            return { rgb: numbers.slice(0, 3).map(v => v / (value.startsWith('color(srgb ') ? 1 : 255)), alpha: numbers[3] ?? 1 };
        };
        const composite = (color, under) => color.rgb.map((v, i) => v * color.alpha + under[i] * (1 - color.alpha));
        const backgroundRgb = composite(parseColor(background), parseColor(backing).rgb);
        const foregroundRgb = composite(parseColor(foreground), backgroundRgb);
        const luminance = rgb => {
            const channels = rgb.map(normalized => normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4);
            return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
        };
        const foregroundLuminance = luminance(foregroundRgb);
        const backgroundLuminance = luminance(backgroundRgb);
        return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
    };
    const strictContrastPalettes = new Set(Object.keys(strongColors));
    for (const [stored, expected] of [
        [undefined, 'blue'],
        ['blue', 'blue'],
        ['purple', 'purple'],
        ['green', 'green'],
        ['orange', 'orange'],
        ['mono', 'mono'],
        ['indigo', 'indigo'],
        ['sky', 'sky'],
        ['cyan', 'cyan'],
        ['teal', 'teal'],
        ['lime', 'lime'],
        ['amber', 'amber'],
        ['red', 'red'],
        ['rose', 'rose'],
        ['pink', 'pink'],
        ['unknown-palette', 'blue']
    ]) {
        const storage = { ...noStatsStorage };
        if (stored !== undefined) storage[storageKeys.palette] = stored;
        const session = await createTestPage(browser, server.baseUrl, { storage });
        try {
            await session.goto('/board/lists?id=test');
            await session.page.waitForTimeout(80);
            assert.equal(await session.page.getAttribute('html', 'data-dcuf-palette'), expected, `stored palette: ${String(stored)}`);
            assert.equal(await session.page.locator('style#dcuf-mobile-palette-style').count(), 1);
            assert.equal(await session.page.locator('html.script-ui-ready').count(), 1);
            const lightColors = await session.page.evaluate(() => {
                const selectors = [
                    '[data-dcuf-surface="list-toolbar"] [data-dcuf-state="current"]',
                    '[data-dcuf-surface="list-toolbar"] [data-dcuf-role="primary-action"]',
                    '[data-dcuf-surface="list-actions"] [data-dcuf-state="current"]',
                    '[data-dcuf-surface="list-search"] [data-dcuf-role="submit"]'
                ];
                const rootStyle = getComputedStyle(document.documentElement);
                return {
                    strong: rootStyle.getPropertyValue('--dcuf-theme-accent-strong').trim().toLowerCase(),
                    controls: selectors.map((selector) => {
                        const element = document.querySelector(selector);
                        const style = element ? getComputedStyle(element) : null;
                        const foreground = style?.color || null;
                        const probe = document.createElement('i');
                        probe.style.backgroundColor = selector.includes('current') ? 'transparent'
                            : selector.includes('submit') ? 'var(--dcuf-theme-surface-input)' : 'var(--dcuf-v7-primary-fill)';
                        element.append(probe);const expected = getComputedStyle(probe).backgroundColor;probe.remove();
                        const primary = selector.includes('primary-action');
                        probe.style.backgroundColor = 'var(--dcuf-b1-paper)'; element.append(probe);
                        const contrastBacking = getComputedStyle(probe).backgroundColor; probe.remove();
                        return { selector, color: primary ? getComputedStyle(element, '::after').backgroundColor : style?.backgroundColor || null, foreground, expected, primary, contrastBacking };
                    })
                };
            });
            assert.equal(lightColors.strong, strongColors[expected].light, JSON.stringify(lightColors));
            for (const { selector, color, foreground, expected: controlColor, contrastBacking, primary } of lightColors.controls) {
                assert.equal(color, controlColor, `${expected} light ${selector}: ${color}`);
                if (strictContrastPalettes.has(expected)) {
                    const contrast = primary ? (await renderedLabelContrast(session.page, selector)).min : contrastRatio(foreground, color, contrastBacking);
                    assert.equal(contrast >= 4.5, true, `${expected} light ${selector} rendered/composite contrast: ${contrast}`);
                }
            }
            assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
                { selector: '[data-dcuf-surface="list-container"]', token: '--dcuf-b1-paper' },
                { selector: '[data-dcuf-surface="list-toolbar"]', token: '--dcuf-b1-glass' },
                { selector: '[data-dcuf-surface="list-actions"]', token: '--dcuf-b1-glass' },
                { selector: '[data-dcuf-surface="list-pagination"]', token: 'transparent' },
                { selector: '[data-dcuf-surface="list-search"]', token: 'transparent' }
            ]), `${expected} light list surfaces`);
            const listCardContract = await session.page.locator('.custom-post-item').first().evaluate((element) => ({
                background: getComputedStyle(element).backgroundImage,
                shadow: getComputedStyle(element).boxShadow,
                radius: Number.parseFloat(getComputedStyle(element).borderRadius) || 0,
                marginBottom: Number.parseFloat(getComputedStyle(element).marginBottom) || 0,
                separator: Number.parseFloat(getComputedStyle(element).borderBottomWidth) || 0,
                titleHighlight: getComputedStyle(element.querySelector('.post-title')).backgroundImage
            }));
            assert.equal(listCardContract.background, 'none', JSON.stringify(listCardContract));
            assert.equal(listCardContract.shadow, 'none', JSON.stringify(listCardContract));
            assert.equal(listCardContract.radius <= 1, true, JSON.stringify(listCardContract));
            assert.equal(listCardContract.marginBottom <= 1, true, JSON.stringify(listCardContract));
            assert.equal(listCardContract.separator >= 1, true, JSON.stringify(listCardContract));
            assert.equal(listCardContract.titleHighlight, 'none', JSON.stringify(listCardContract));

            await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
            await settleThemeTransitions(session.page);
            const darkColors = await session.page.evaluate(() => {
                const selectors = [
                    '[data-dcuf-surface="list-toolbar"] [data-dcuf-state="current"]',
                    '[data-dcuf-surface="list-toolbar"] [data-dcuf-role="primary-action"]',
                    '[data-dcuf-surface="list-actions"] [data-dcuf-state="current"]',
                    '[data-dcuf-surface="list-search"] [data-dcuf-role="submit"]'
                ];
                const rootStyle = getComputedStyle(document.documentElement);
                return {
                    strong: rootStyle.getPropertyValue('--dcuf-theme-accent-strong').trim().toLowerCase(),
                    controls: selectors.map((selector) => {
                        const element = document.querySelector(selector);
                        const style = element ? getComputedStyle(element) : null;
                        const foreground = style?.color || null;
                        const probe = document.createElement('i');
                        probe.style.backgroundColor = selector.includes('current') ? 'transparent'
                            : selector.includes('submit') ? 'var(--dcuf-theme-surface-input)' : 'var(--dcuf-v7-primary-fill)';
                        element.append(probe);const expected = getComputedStyle(probe).backgroundColor;probe.remove();
                        const primary = selector.includes('primary-action');
                        probe.style.backgroundColor = 'var(--dcuf-b1-paper)'; element.append(probe);
                        const contrastBacking = getComputedStyle(probe).backgroundColor; probe.remove();
                        return { selector, color: primary ? getComputedStyle(element, '::after').backgroundColor : style?.backgroundColor || null, foreground, expected, primary, contrastBacking };
                    })
                };
            });
            assert.equal(darkColors.strong, strongColors[expected].dark, JSON.stringify(darkColors));
            for (const { selector, color, foreground, expected: controlColor, contrastBacking, primary } of darkColors.controls) {
                assert.equal(color, controlColor, `${expected} dark ${selector}: ${color}`);
                if (strictContrastPalettes.has(expected)) {
                    const contrast = primary ? (await renderedLabelContrast(session.page, selector)).min : contrastRatio(foreground, color, contrastBacking);
                    assert.equal(contrast >= 4.5, true, `${expected} dark ${selector} rendered/composite contrast: ${contrast}`);
                }
            }
            assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
                { selector: '[data-dcuf-surface="list-container"]', token: '--dcuf-b1-paper' },
                { selector: '[data-dcuf-surface="list-toolbar"]', token: '--dcuf-b1-glass' },
                { selector: '[data-dcuf-surface="list-pagination"]', token: 'transparent' },
                { selector: '[data-dcuf-surface="list-search"]', token: 'transparent' }
            ]), `${expected} dark list surfaces`);
            assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
        } finally { await session.close(); }
    }

    const pending = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'purple' },
        gmBehavior: {
            pendingKeys: [storageKeys.palette],
            captureReadValueKeys: [storageKeys.palette]
        }
    });
    try {
        await pending.goto('/board/lists?id=test');
        assert.equal(await pending.page.locator('html.script-ui-ready').count(), 1, 'a pending palette read must not block reveal');
        assert.equal(await pending.page.getAttribute('html', 'data-dcuf-palette'), 'blue');
        await pending.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        await pending.page.locator('[data-palette-id="green"]').click();
        await pending.page.locator('[data-dcuf-palette-action="save"]').click();
        await pending.page.waitForFunction((key) => (
            window.__dcufTestbedGM.snapshot().writes.some((entry) => entry.key === key && entry.value === 'green')
        ), storageKeys.palette);
        assert.equal(await pending.page.locator('#dcuf-palette-panel').count(), 0, 'save must complete before the pending startup read is released');
        assert.equal(await pending.page.getAttribute('html', 'data-dcuf-palette'), 'green');
        assert.equal(await pending.page.evaluate((key) => window.__dcufTestbedGM.snapshot().values[key], storageKeys.palette), 'green');
        assert.equal(await pending.page.evaluate(() => window.__dcufUiPort?.getSnapshot().palette?.value), 'green');
        await pending.page.evaluate((key) => window.__dcufTestbedGM.release(key), storageKeys.palette);
        await pending.page.waitForTimeout(40);
        assert.equal(await pending.page.getAttribute('html', 'data-dcuf-palette'), 'green', 'a late startup read must not overwrite the saved palette');
        assert.equal(await pending.page.evaluate(() => window.__dcufUiPort?.getSnapshot().palette?.value), 'green');
        assertNoRuntimeErrors(await getMetrics(pending.page), pending.consoleErrors);
    } finally { await pending.close(); }

    const rejected = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'purple' },
        gmBehavior: { rejectOnceKeys: [storageKeys.palette] }
    });
    try {
        await rejected.goto('/board/lists?id=test');
        assert.equal(await rejected.page.locator('html.script-ui-ready').count(), 1);
        assert.equal(await rejected.page.getAttribute('html', 'data-dcuf-palette'), 'blue');
        assertNoRuntimeErrors(await getMetrics(rejected.page), rejected.consoleErrors);
    } finally { await rejected.close(); }
});

mobileTest('UI palette surfaces cover list canvas, comments, image comments, and write cards', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/lists?id=test');
        assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
            { selector: '[data-dcuf-surface="list-container"]', token: '--dcuf-b1-paper' },
            { selector: '[data-dcuf-surface="list-toolbar"]', token: '--dcuf-b1-glass' },
            { selector: '[data-dcuf-surface="list-actions"]', token: '--dcuf-b1-glass' },
            { selector: '[data-dcuf-surface="list-pagination"]', token: 'transparent' },
            { selector: '[data-dcuf-surface="list-search"]', token: 'transparent' }
        ]), 'orange list');
        const listHierarchy = await session.page.evaluate(() => {
            const surface = (selector) => {
                const style = getComputedStyle(document.querySelector(selector));
                return { color: style.backgroundColor, image: style.backgroundImage, shadow: style.boxShadow };
            };
            return {
                canvas: surface('.custom-mobile-list'),
                normal: surface('.custom-post-item:not(.notice):not(.concept)'),
                concept: surface('.custom-post-item.concept'),
                notice: surface('.custom-post-item.notice'),
                conceptBadge: getComputedStyle(document.querySelector('.custom-post-item.concept'), '::before').backgroundColor,
                noticeBadge: getComputedStyle(document.querySelector('.custom-post-item.notice'), '::before').backgroundColor,
                action: surface('[data-dcuf-surface="list-actions"]'),
                pagination: surface('[data-dcuf-surface="list-pagination"]'),
                search: surface('[data-dcuf-surface="list-search"]'),
                titleBackground: getComputedStyle(document.querySelector('.custom-post-item .post-title')).backgroundImage
            };
        });
        assert.equal(listHierarchy.canvas.color, listHierarchy.normal.color, JSON.stringify(listHierarchy));
        assert.equal(listHierarchy.normal.color, listHierarchy.concept.color, JSON.stringify(listHierarchy));
        assert.equal(listHierarchy.normal.color, listHierarchy.notice.color, JSON.stringify(listHierarchy));
        assert.notEqual(listHierarchy.conceptBadge, listHierarchy.normal.color, 'B1 keeps opaque rows and distinct status badges');
        assert.notEqual(listHierarchy.noticeBadge, listHierarchy.normal.color, 'B1 notice badge remains distinct');
        assert.equal(listHierarchy.concept.color, listHierarchy.notice.color, JSON.stringify(listHierarchy));
        assert.notEqual(listHierarchy.action.color, listHierarchy.pagination.color, 'B1 glass action layer differs from quiet canvas navigation');
        assert.equal(listHierarchy.pagination.color, listHierarchy.search.color, JSON.stringify(listHierarchy));
        assert.equal(listHierarchy.normal.shadow, 'none', JSON.stringify(listHierarchy));
        assert.equal(listHierarchy.titleBackground, 'none', JSON.stringify(listHierarchy));
        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await settleThemeTransitions(session.page);
        const darkListHierarchy = await session.page.evaluate(() => {
            const normal = document.querySelector('.custom-post-item:not(.notice):not(.concept)');
            const concept = document.querySelector('.custom-post-item.concept');
            const notice = document.querySelector('.custom-post-item.notice');
            return {
                normal: getComputedStyle(normal).backgroundColor,
                concept: getComputedStyle(concept).backgroundColor,
                notice: getComputedStyle(notice).backgroundColor,
                titleBackground: getComputedStyle(normal.querySelector('.post-title')).backgroundImage,
                titleShadow: getComputedStyle(normal.querySelector('.post-title')).boxShadow
            };
        });
        assert.equal(darkListHierarchy.normal, darkListHierarchy.concept, JSON.stringify(darkListHierarchy));
        assert.equal(darkListHierarchy.normal, darkListHierarchy.notice, JSON.stringify(darkListHierarchy));
        assert.equal(darkListHierarchy.titleBackground, 'none', JSON.stringify(darkListHierarchy));
        assert.equal(darkListHierarchy.titleShadow, 'none', JSON.stringify(darkListHierarchy));
        await session.page.evaluate(() => window.__dcufFixture.toggleDark(false));
        await session.page.waitForTimeout(190);
        const listInteractionContract = await session.page.evaluate(() => {
            const author = document.querySelector('.custom-post-item .post-meta .author');
            const writer = author?.querySelector('.gall_writer');
            const authorRect = author?.getBoundingClientRect();
            const writerRect = writer?.getBoundingClientRect();
            const write = document.querySelector('.list_array_option .btn_write');
            const pencil = write ? getComputedStyle(write, '::before') : null;
            return {
                authorWidth: authorRect?.width || 0,
                writerWidth: writerRect?.width || 0,
                tapHighlight: author ? getComputedStyle(author).webkitTapHighlightColor : '',
                pencilContent: pencil?.content || '',
                pencilColor: pencil?.color || ''
            };
        });
        assert.equal(listInteractionContract.authorWidth <= listInteractionContract.writerWidth + 2, true, JSON.stringify(listInteractionContract));
        assert.equal(['rgba(0, 0, 0, 0)', 'transparent'].includes(listInteractionContract.tapHighlight), true, JSON.stringify(listInteractionContract));
        assert.notEqual(listInteractionContract.pencilContent, 'none');
        assert.equal(listInteractionContract.pencilColor, 'rgb(255, 255, 255)');
        const titleLink = session.page.locator('.custom-post-item:not(.notice):not(.concept) .post-title-link:visible').first();
        const titleTapHighlight = await titleLink.evaluate((link) => getComputedStyle(link).webkitTapHighlightColor);
        const pressTarget = session.page.locator('[data-dcuf-surface="list-toolbar"] [data-dcuf-role="primary-action"]');
        const idleTransform = await pressTarget.evaluate((element) => getComputedStyle(element).transform);
        await pressTarget.hover();
        await session.page.mouse.down();
        await session.page.waitForTimeout(30);
        const activeTransform = await pressTarget.evaluate((element) => getComputedStyle(element).transform);
        await session.page.mouse.up();
        assert.equal(['rgba(0, 0, 0, 0)', 'transparent'].includes(titleTapHighlight), false, titleTapHighlight);
        assert.notEqual(activeTransform, idleTransform, JSON.stringify({ idleTransform, activeTransform }));
        const hostChromeContract = await session.page.evaluate(() => {
            const color = (selector, property) => getComputedStyle(document.querySelector(selector))[property];
            return {
                gnb: color('.gnb_bar', 'backgroundColor'),
                topSearch: color('.dchead .top_search', 'backgroundColor'),
                topSearchButton: color('.dchead .top_search .bnt_search', 'backgroundColor'),
                topSearchInk: color('.dchead .top_search .bnt_search', 'color'),
                login: color('.dchead .btn_top_loginout', 'backgroundColor'),
                galleryTitle: color('.page_head h2 a', 'color'),
                gallerySearch: color('.page_head .btn_search', 'backgroundColor'),
                recentTitle: color('.newvisit_history > .tit', 'color'),
                recentAll: color('.newvisit_history > .bnt_newvisit_more', 'color')
            };
        });
        assert.deepEqual(hostChromeContract, {
            gnb: 'rgba(0, 0, 0, 0)',
            topSearch: 'rgb(255, 255, 255)',
            topSearchButton: 'rgba(0, 0, 0, 0)',
            topSearchInk: 'rgb(39, 49, 63)',
            login: 'rgb(154, 52, 18)',
            galleryTitle: 'rgb(39, 49, 63)',
            gallerySearch: 'rgb(154, 52, 18)',
            recentTitle: 'rgb(154, 52, 18)',
            recentAll: 'rgb(154, 52, 18)'
        });

        await session.goto('/board/view?id=test&no=1001&comments=4');
        await session.page.locator('#focus_cmt .comment_box .reply.show').waitFor({ state: 'attached' });
        assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
            { selector: '#focus_cmt .comment_box .cmt_list > li', token: '--dcuf-theme-card-top' },
            { selector: '#focus_cmt .comment_box .reply_box', token: '--dcuf-theme-reply-surface' },
            { selector: '#focus_cmt > .fixture-normal-comment-composer', token: '--dcuf-b1-paper' },
            { selector: '#focus_cmt > .fixture-normal-comment-composer .cmt_txt_cont', token: '--dcuf-theme-surface-input' },
            { selector: '.view_comment.image_comment .comment_wrap', token: '--dcuf-theme-canvas' },
            { selector: '.view_comment.image_comment .comment_box.img_comment_box .cmt_list > li', token: '--dcuf-theme-card-top' },
            { selector: '.view_comment.image_comment .cmt_write_box', token: '--dcuf-b1-paper' },
            { selector: '.view_comment.image_comment .cmt_write_box .cmt_txt_cont', token: '--dcuf-theme-surface-input' }
        ]), 'orange view');
        assert.equal(
            await session.page.locator('#focus_cmt').evaluate((element) => getComputedStyle(element).backgroundColor),
            'rgba(0, 0, 0, 0)',
            'orange view: #focus_cmt is a transparent structural container'
        );
        const commentButtons = await session.page.evaluate(() => Array.from(document.querySelectorAll([
            '#focus_cmt > .fixture-normal-comment-composer .cmt_cont_bottm > .fr > button',
            '.view_comment.image_comment .cmt_write_box .cmt_cont_bottm > .fr > button'
        ].join(','))).map((button) => getComputedStyle(button).backgroundColor));
        assert.equal(commentButtons.length, 2);
        assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
            { selector: '#focus_cmt > .fixture-normal-comment-composer .cmt_cont_bottm > .fr > button', token: '--dcuf-control-primary-fill' },
            { selector: '.view_comment.image_comment .cmt_write_box .cmt_cont_bottm > .fr > button', token: '--dcuf-control-primary-fill' }
        ]), 'orange comment action material');
        const recommendationContract = await session.page.evaluate(() => {
            const box = document.querySelector('.btn_recommend_box');
            const inner = box.querySelector('.inner_box > .inner');
            const bottom = box.querySelector('.recom_bottom_box');
            const button = document.querySelector('.btn_recommend_box .btn_recom_up');
            const number = document.querySelector('.btn_recommend_box .up_num');
            const fixedNumber = document.querySelector('.btn_recommend_box .font_blue.smallnum');
            const icon = document.querySelector('.btn_recommend_box .icon_recom_up');
            const probe = document.createElement('span');
            probe.style.background = 'var(--dcuf-control-primary-bg)'; button.append(probe);
            const expectedImage = getComputedStyle(probe).backgroundImage;
            const expectedFill = getComputedStyle(probe).backgroundColor; probe.remove();
            return {
                expectedImage, expectedFill,
                boxBackground: getComputedStyle(box).backgroundImage,
                innerBackground: getComputedStyle(inner).backgroundImage,
                innerShadow: getComputedStyle(inner).boxShadow,
                bottomBackground: getComputedStyle(bottom).backgroundImage,
                buttonBackground: getComputedStyle(button).backgroundImage,
                buttonFill: getComputedStyle(button).backgroundColor,
                numberColor: getComputedStyle(number).color,
                fixedNumberColor: getComputedStyle(fixedNumber).color,
                iconBackgroundImage: getComputedStyle(icon).backgroundImage,
                starColor: getComputedStyle(icon, '::before').color,
                labelContent: getComputedStyle(icon, '::after').content,
                labelColor: getComputedStyle(icon, '::after').color
            };
        });
        assert.equal(recommendationContract.boxBackground, 'none', JSON.stringify(recommendationContract));
        assert.equal(recommendationContract.innerBackground, 'none', JSON.stringify(recommendationContract));
        assert.notEqual(recommendationContract.innerShadow, 'none', JSON.stringify(recommendationContract));
        assert.equal(recommendationContract.bottomBackground, 'none', JSON.stringify(recommendationContract));
        assert.equal(recommendationContract.buttonBackground, recommendationContract.expectedImage);
        assert.equal(recommendationContract.buttonFill, recommendationContract.expectedFill);
        assert.equal(recommendationContract.numberColor, 'rgb(154, 52, 18)', JSON.stringify(recommendationContract));
        assert.equal(recommendationContract.fixedNumberColor, 'rgb(154, 52, 18)', JSON.stringify(recommendationContract));
        assert.equal(recommendationContract.iconBackgroundImage, 'none', JSON.stringify(recommendationContract));
        assert.equal(recommendationContract.starColor, 'rgb(255, 255, 255)', JSON.stringify(recommendationContract));
        assert.equal(recommendationContract.labelContent, '"개념"', JSON.stringify(recommendationContract));
        assert.equal(recommendationContract.labelColor, 'rgb(255, 255, 255)', JSON.stringify(recommendationContract));

        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await session.page.waitForTimeout(40);
        assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
            { selector: '#focus_cmt .comment_box .reply_box', token: '--dcuf-theme-reply-surface' },
            { selector: '#focus_cmt > .fixture-normal-comment-composer', token: '--dcuf-b1-paper' },
            { selector: '.view_comment.image_comment .cmt_write_box', token: '--dcuf-b1-paper' }
        ]), 'orange dark view');
        assert.equal(
            await session.page.locator('#focus_cmt').evaluate((element) => getComputedStyle(element).backgroundColor),
            'rgba(0, 0, 0, 0)',
            'orange dark view: #focus_cmt is a transparent structural container'
        );

        await session.goto('/mgallery/board/write/?id=test');
        await session.page.waitForFunction(() => document.querySelector('form#write .note-toolbar')?.getAttribute('data-dcuf-native-form-role') === 'editor-toolbar');
        assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
            { selector: 'form#write', token: '--dcuf-b1-glass' },
            { selector: 'form#write .write_subject', token: 'transparent' },
            { selector: 'form#write .note-toolbar', token: '--dcuf-control-secondary-fill' },
            { selector: 'form#write .note-editable', token: '--dcuf-theme-surface-input' },
            { selector: 'form#write .ai_easy_wrap', token: 'transparent' },
            { selector: 'form#write > .btn_box.write', token: 'transparent' }
        ]), 'orange write');
        assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
            { selector: '.ai_easy_box > .btn_aigo', token: '--dcuf-control-primary-fill' }
        ]), 'orange writer AI action material');
        const toolbarBorderContract = await session.page.evaluate(() => {
            const probe = document.createElement('span');
            probe.style.cssText = 'position:fixed;visibility:hidden;border:1px solid var(--dcuf-control-rim)';
            document.body.appendChild(probe);
            const expected = getComputedStyle(probe).borderTopColor;
            probe.remove();
            return Array.from(document.querySelectorAll([
                '.note-toolbar [data-command="image"]',
                '.note-toolbar [data-command="video"]',
                '.note-toolbar [data-command="youtube"]',
                '.note-toolbar [data-command="font"]',
                '.note-toolbar [data-command="size"]'
            ].join(','))).map((button) => ({
                command: button.dataset.command,
                expected,
                actual: getComputedStyle(button).borderTopColor,
                boxShadow: getComputedStyle(button).boxShadow
            }));
        });
        assert.equal(toolbarBorderContract.length, 5, JSON.stringify(toolbarBorderContract));
        toolbarBorderContract.forEach(({ command, expected, actual, boxShadow }) => {
            assert.equal(actual, expected, `toolbar ${command} border must follow the palette`);
            assert.equal(boxShadow.includes('25, 50, 92'), false, `toolbar ${command} must not retain the fixed blue shadow`);
        });
        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await session.page.waitForTimeout(40);
        assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
            { selector: 'form#write .write_subject', token: '--dcuf-theme-surface' },
            { selector: 'form#write .note-toolbar', token: '--dcuf-control-secondary-fill' },
            { selector: 'form#write > .btn_box.write', token: 'transparent' }
        ]), 'orange dark write');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('UI palette replaces live-shaped host blue and keeps continuous list, view, and comment hierarchy', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 1280, height: 900 }
    });
    try {
        await session.goto('/mgallery/board/lists?id=test');
        const listContract = await session.page.evaluate(() => {
            const tokenColor = (token) => {
                const probe = document.createElement('span');
                probe.style.cssText = `position:fixed;left:-9999px;color:var(${token})`;
                document.body.appendChild(probe);
                const color = getComputedStyle(probe).color;
                probe.remove();
                return color;
            };
            const badge = document.querySelector('.pagehead_titicon.mgall.sp_img');
            const next = document.querySelector('.gnb_bar .sp_img.icon_next');
            const card = document.querySelector('.custom-mobile-list .custom-post-item');
            const inactive = document.querySelector('.list_array_option .array_tab li:not(.on) > a');
            return {
                accent: tokenColor('--dcuf-theme-accent'),
                foreground: tokenColor('--dcuf-theme-fg'),
                muted: tokenColor('--dcuf-theme-fg-muted'),
                login: getComputedStyle(document.querySelector('.btn_top_loginout')).backgroundColor,
                badgeBackground: getComputedStyle(badge).backgroundImage,
                badgeColor: getComputedStyle(badge).color,
                badgeLabel: getComputedStyle(badge, '::before').content,
                nextBackground: getComputedStyle(next).backgroundImage,
                nextColor: getComputedStyle(next).borderTopColor,
                issueBorder: getComputedStyle(document.querySelector('.issue_wrap')).borderTopColor,
                issueBorderWidth: getComputedStyle(document.querySelector('.issue_wrap')).borderTopWidth,
                issueShadow: getComputedStyle(document.querySelector('.issue_wrap')).boxShadow,
                inactiveColor: getComputedStyle(inactive).color,
                cardBackground: getComputedStyle(card).backgroundImage,
                cardShadow: getComputedStyle(card).boxShadow,
                titleHighlight: getComputedStyle(card.querySelector('.post-title')).backgroundImage
            };
        });
        assert.equal(listContract.login, 'rgb(154, 52, 18)', JSON.stringify(listContract));
        assert.equal(listContract.badgeBackground, 'none', JSON.stringify(listContract));
        assert.equal(listContract.badgeColor, listContract.accent, JSON.stringify(listContract));
        assert.equal(listContract.badgeLabel, '"m"', JSON.stringify(listContract));
        assert.equal(listContract.nextBackground, 'none', JSON.stringify(listContract));
        assert.equal(listContract.nextColor, 'rgb(104, 115, 132)', JSON.stringify(listContract));
        assert.equal(listContract.issueBorderWidth, '0px', JSON.stringify(listContract));
        assert.equal(listContract.issueShadow, 'none', JSON.stringify(listContract));
        assert.equal(listContract.inactiveColor, listContract.muted, JSON.stringify(listContract));
        assert.equal(listContract.cardBackground, 'none', JSON.stringify(listContract));
        assert.equal(listContract.cardShadow, 'none', JSON.stringify(listContract));
        assert.equal(listContract.titleHighlight, 'none', JSON.stringify(listContract));

        await session.goto('/mini/board/lists?id=test');
        const miniBadge = await session.page.evaluate(() => {
            const badge = document.querySelector('.pagehead_titicon.ngall.sp_img');
            const style = getComputedStyle(badge);
            return {
                label: getComputedStyle(badge, '::before').content,
                background: style.backgroundImage,
                position: style.backgroundPosition,
                textIndent: style.textIndent,
                width: style.width,
                height: style.height,
                color: style.color,
                borderColor: style.borderColor,
                accent: getComputedStyle(document.documentElement).getPropertyValue('--dcuf-theme-accent').trim()
            };
        });
        assert.deepEqual(miniBadge, {
            label: '"mi"',
            background: 'none',
            position: '0px 0px',
            textIndent: '0px',
            width: '26px',
            height: '20px',
            color: 'rgb(194, 65, 12)',
            borderColor: 'rgb(194, 65, 12)',
            accent: '#c2410c'
        }, JSON.stringify(miniBadge));

        await session.goto('/board/view?id=test&no=1001&comments=4');
        await session.page.locator('.fixture-reply-comment-composer').waitFor({ state: 'attached' });
        await session.page.evaluate(() => {
            const commentList = document.querySelector('#focus_cmt .comment_box .cmt_list');
            const groupedParent = document.createElement('li');
            groupedParent.id = 'comment_li_palette_group_1';
            groupedParent.innerHTML = '<div class="cmt_info"><div class="cmt_nickbox"><span class="gall_writer" data-uid="palette-parent">parent</span></div></div><div class="cmt_txtbox"><p class="usertxt">parent body</p></div>';
            const groupedReply = document.createElement('li');
            groupedReply.id = 'reply_empty_last_li_palette_group_1';
            groupedReply.innerHTML = '<div class="reply show"><div class="reply_box"><ul class="reply_list" p-no="palette_group_1"><li id="reply_li_palette_group_1_1"><div class="reply_info"><div class="cmt_nickbox"><span class="gall_writer" data-uid="palette-reply">reply</span></div></div><div class="cmt_txtbox"><p class="usertxt">reply body</p></div></li></ul></div></div>';
            commentList.append(groupedParent, groupedReply);
            window.__dcufPaletteDetachedTopology = {
                list: commentList,
                parent: groupedParent,
                reply: groupedReply,
                parentNextSibling: groupedParent.nextSibling,
                replyNextSibling: groupedReply.nextSibling,
            };
        });
        await session.page.waitForFunction(() => {
            const topology = window.__dcufPaletteDetachedTopology;
            return topology?.parent?.getAttribute('data-dcuf-role') === 'comment-item'
                && topology?.reply?.getAttribute('data-dcuf-role') === 'detached-reply-item'
                && topology.reply.querySelector(':scope > [data-dcuf-role="reply-shell"] > [data-dcuf-role="reply-box"]');
        });
        const viewContract = await session.page.evaluate(() => {
            const tokenBackground = (token) => {
                const probe = document.createElement('span');
                probe.style.cssText = `position:fixed;left:-9999px;background-color:var(${token})`;
                document.body.appendChild(probe);
                const color = getComputedStyle(probe).backgroundColor;
                probe.remove();
                return color;
            };
            const title = document.querySelector('.view_content_wrap .gallview_head');
            const article = document.querySelector('.view_content_wrap .writing_view_box');
            const articleInner = article.querySelector(':scope > .write_div');
            const articleOuter = article.closest('.gallview_contents');
            const comment = document.querySelector('#focus_cmt .comment_box .cmt_list > li:not([data-dcuf-focus-group-parent])');
            const reply = document.querySelector('#focus_cmt .comment_box .reply_box');
            const topology = window.__dcufPaletteDetachedTopology;
            const groupedParent = topology.parent;
            const groupedReply = topology.reply;
            const normal = document.querySelector('.fixture-normal-comment-composer');
            const replyComposer = document.querySelector('.fixture-reply-comment-composer');
            const replyHost = replyComposer.closest('.reply_box');
            const imageCard = document.querySelector('.view_comment.image_comment .cmt_list > li');
            const imageComposer = document.querySelector('.fixture-image-comment-composer');
            const rect = replyComposer.getBoundingClientRect();
            const hostRect = replyHost.getBoundingClientRect();
            const contract = {
                inputSurface: tokenBackground('--dcuf-theme-surface-input'),
                titleBackground: getComputedStyle(title).backgroundImage,
                titleShadow: getComputedStyle(title).boxShadow,
                articleBackground: getComputedStyle(article).backgroundImage,
                articleShadow: getComputedStyle(article).boxShadow,
                articleOuterBackground: articleOuter ? getComputedStyle(articleOuter).backgroundImage : 'none',
                articleOuterShadow: articleOuter ? getComputedStyle(articleOuter).boxShadow : 'none',
                articleInnerRadius: getComputedStyle(articleInner).borderRadius,
                articleInnerShadow: getComputedStyle(articleInner).boxShadow,
                commentBackground: getComputedStyle(comment).backgroundImage,
                commentShadow: getComputedStyle(comment).boxShadow,
                replyBackground: getComputedStyle(reply).backgroundImage,
                replyShadow: getComputedStyle(reply).boxShadow,
                replyIndent: parseFloat(getComputedStyle(reply).marginLeft) || 0,
                groupedParentBottom: getComputedStyle(groupedParent, '::after').bottom,
                groupedReplyMarginTop: parseFloat(getComputedStyle(groupedReply).marginTop) || 0,
                groupedRoles: {
                    parent: groupedParent.getAttribute('data-dcuf-role'),
                    reply: groupedReply.getAttribute('data-dcuf-role'),
                    shell: groupedReply.querySelector(':scope > .reply')?.getAttribute('data-dcuf-role'),
                    box: groupedReply.querySelector(':scope > .reply > .reply_box')?.getAttribute('data-dcuf-role'),
                },
                groupedTopologyPreserved: groupedParent.parentNode === topology.list
                    && groupedReply.parentNode === topology.list
                    && groupedParent.nextSibling === topology.parentNextSibling
                    && groupedReply.nextSibling === topology.replyNextSibling,
                normalBody: getComputedStyle(normal.querySelector('.cmt_txt_cont')).backgroundColor,
                normalFooter: getComputedStyle(normal.querySelector('.cmt_cont_bottm')).backgroundColor,
                replyBody: getComputedStyle(replyComposer.querySelector('.cmt_txt_cont')).backgroundColor,
                replyFits: rect.left >= hostRect.left - 1 && rect.right <= hostRect.right + 1,
                imageBackground: getComputedStyle(imageCard).backgroundImage,
                imageBody: getComputedStyle(imageComposer.querySelector('.cmt_txt_cont')).backgroundColor
            };
            return contract;
        });
        await session.page.evaluate(() => {
            window.__dcufPaletteDetachedTopology.parent.remove();
            window.__dcufPaletteDetachedTopology.reply.remove();
            delete window.__dcufPaletteDetachedTopology;
        });
        assert.equal(viewContract.titleBackground, 'none', JSON.stringify(viewContract));
        assert.notEqual(viewContract.titleShadow, 'none', JSON.stringify(viewContract));
        assert.equal(viewContract.articleBackground, 'none', JSON.stringify(viewContract));
        assert.equal(viewContract.articleShadow, 'none', JSON.stringify(viewContract));
        assert.equal(viewContract.articleOuterBackground, 'none', JSON.stringify(viewContract));
        assert.equal(viewContract.articleOuterShadow, 'none', JSON.stringify(viewContract));
        assert.equal(viewContract.articleInnerRadius, '0px', JSON.stringify(viewContract));
        assert.equal(viewContract.articleInnerShadow, 'none', JSON.stringify(viewContract));
        assert.equal(viewContract.commentBackground, 'none', JSON.stringify(viewContract));
        assert.notEqual(viewContract.commentShadow, 'none', JSON.stringify(viewContract));
        assert.equal(viewContract.replyBackground, 'none', JSON.stringify(viewContract));
        assert.equal(viewContract.replyShadow.includes('inset'), false, JSON.stringify(viewContract));
        assert.equal(viewContract.replyIndent >= 18, true, JSON.stringify(viewContract));
        assert.equal(viewContract.groupedParentBottom, 'auto', JSON.stringify(viewContract));
        assert.equal(viewContract.groupedReplyMarginTop >= 8, true, JSON.stringify(viewContract));
        assert.deepEqual(viewContract.groupedRoles, {
            parent: 'comment-item',
            reply: 'detached-reply-item',
            shell: 'reply-shell',
            box: 'reply-box'
        }, JSON.stringify(viewContract));
        assert.equal(viewContract.groupedTopologyPreserved, true, JSON.stringify(viewContract));
        assert.equal(viewContract.normalBody, viewContract.inputSurface, JSON.stringify(viewContract));
        assert.equal(viewContract.normalFooter, viewContract.inputSurface, JSON.stringify(viewContract));
        assert.equal(viewContract.replyBody, viewContract.inputSurface, JSON.stringify(viewContract));
        assert.equal(viewContract.replyFits, true, JSON.stringify(viewContract));
        assert.equal(viewContract.imageBackground, 'none', JSON.stringify(viewContract));
        assert.equal(viewContract.imageBody, viewContract.inputSurface, JSON.stringify(viewContract));

        await session.page.evaluate(() => {
            const image = document.createElement('img');
            image.className = 'fixture-article-upload-image';
            image.alt = 'uploaded article fixture';
            image.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
            image.style.cssText = 'filter:invert(1) hue-rotate(180deg);-webkit-filter:invert(1) hue-rotate(180deg);mix-blend-mode:difference';
            document.querySelector('.writing_view_box > .write_div').appendChild(image);
            window.__dcufFixture.toggleDark(true);
        });
        await session.page.waitForTimeout(40);
        const darkContract = await session.page.evaluate(() => {
            const composer = document.querySelector('.fixture-reply-comment-composer');
            const host = composer.closest('.reply_box');
            const rect = composer.getBoundingClientRect();
            const hostRect = host.getBoundingClientRect();
            return {
                replyFits: rect.left >= hostRect.left - 1 && rect.right <= hostRect.right + 1,
                replyBackground: getComputedStyle(document.querySelector('#focus_cmt .comment_box .reply_box')).backgroundImage,
                commentShadow: getComputedStyle(document.querySelector('#focus_cmt .comment_box .cmt_list > li:not([data-dcuf-focus-group-parent])')).boxShadow,
                articleInnerRadius: getComputedStyle(document.querySelector('.writing_view_box > .write_div')).borderRadius,
                articleInnerImage: getComputedStyle(document.querySelector('.writing_view_box > .write_div')).backgroundImage,
                uploadedImageFilter: getComputedStyle(document.querySelector('.fixture-article-upload-image')).filter,
                uploadedImageBlend: getComputedStyle(document.querySelector('.fixture-article-upload-image')).mixBlendMode,
                recommendationBottom: getComputedStyle(document.querySelector('.btn_recommend_box .recom_bottom_box')).backgroundImage
            };
        });
        assert.equal(darkContract.replyFits, true, JSON.stringify(darkContract));
        assert.equal(darkContract.replyBackground, 'none', JSON.stringify(darkContract));
        assert.notEqual(darkContract.commentShadow, 'none', JSON.stringify(darkContract));
        assert.equal(darkContract.articleInnerRadius, '0px', JSON.stringify(darkContract));
        assert.equal(darkContract.articleInnerImage, 'none', JSON.stringify(darkContract));
        assert.equal(darkContract.uploadedImageFilter, 'none', JSON.stringify(darkContract));
        assert.equal(darkContract.uploadedImageBlend, 'normal', JSON.stringify(darkContract));
        assert.equal(darkContract.recommendationBottom, 'none', JSON.stringify(darkContract));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('article Pum popup keeps the host node and remains inside a short viewport', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: noStatsStorage,
        viewport: { width: 390, height: 520 }
    });
    try {
        await session.goto('/mini/board/view?id=test&no=1001');
        const popup = session.page.locator('#write_pum_layer');
        assert.equal(await popup.count(), 0, 'live Pum layer must be created only after the host opener runs');

        const trigger = session.page.locator('.recom_bottom_box > .btn_cloned');
        assert.equal(await trigger.count(), 1);
        await trigger.evaluate((button) => button.click());
        await popup.waitFor({ state: 'attached' });
        await popup.waitFor({ state: 'visible' });
        await session.page.waitForFunction(() => document.querySelector('#write_pum_layer')?.classList.contains('dcuf-pum-layer-viewport-safe'));
        assert.equal(await popup.evaluate((element) => element.parentElement?.classList.contains('recom_bottom_box')), true);
        const first = await popup.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return {
                rect: { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left, width: rect.width, height: rect.height },
                viewport: { width: innerWidth, height: innerHeight },
                computedPosition: style.position,
                computedBottom: style.bottom,
                computedMaxHeight: style.maxHeight,
                inlineBottom: element.style.bottom,
                inlineLeft: element.style.left,
                inlineMarginLeft: element.style.marginLeft,
                hostOpenCount: window.__fixturePumOpenCount
            };
        });
        assert.equal(first.computedPosition, 'fixed', JSON.stringify(first));
        assert.equal(first.rect.left >= 7 && first.rect.right <= first.viewport.width - 7, true, JSON.stringify(first));
        assert.equal(first.rect.top >= 7 && first.rect.bottom <= first.viewport.height - 7, true, JSON.stringify(first));
        assert.equal(first.rect.width <= first.viewport.width - 16, true, JSON.stringify(first));
        assert.equal(first.rect.height <= first.viewport.height - 16, true, JSON.stringify(first));
        assert.equal(first.inlineBottom, '139px');
        assert.equal(first.inlineLeft, '50%');
        assert.equal(first.inlineMarginLeft, '-295px');
        assert.equal(first.hostOpenCount, 1);

        await session.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        const afterScroll = await popup.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left, width: innerWidth, height: innerHeight };
        });
        assert.equal(afterScroll.left >= 7 && afterScroll.right <= afterScroll.width - 7, true, JSON.stringify(afterScroll));
        assert.equal(afterScroll.top >= 7 && afterScroll.bottom <= afterScroll.height - 7, true, JSON.stringify(afterScroll));

        await popup.locator('.poply_whiteclose').click();
        await popup.waitFor({ state: 'detached' });
        await trigger.evaluate((button) => button.click());
        await popup.waitFor({ state: 'attached' });
        await popup.waitFor({ state: 'visible' });
        await session.page.waitForFunction(() => document.querySelector('#write_pum_layer')?.classList.contains('dcuf-pum-layer-viewport-safe'));
        assert.equal(await popup.evaluate(() => window.__fixturePumOpenCount), 2);
        assert.equal(await popup.evaluate((element) => element.classList.contains('dcuf-pum-layer-viewport-safe')), true);
        assert.equal(await popup.evaluate((element) => element.parentElement?.classList.contains('recom_bottom_box')), true);
        await session.page.waitForFunction(() => {
            const resources = window.__dcufArticleHostAdapter?.snapshotResources();
            return resources?.timers === 0 && resources?.animationFrames === 0;
        });
        const adapterState = await popup.evaluate((element) => {
            const before = window.__dcufArticleHostAdapter.snapshotResources();
            const inline = {
                bottom: element.style.bottom,
                left: element.style.left,
                marginLeft: element.style.marginLeft
            };
            window.__dcufArticleHostAdapter.dispose(document);
            const disposed = {
                resources: window.__dcufArticleHostAdapter.snapshotResources(),
                positionedClass: element.classList.contains('dcuf-pum-layer-viewport-safe'),
                styleOwner: Boolean(document.getElementById('dcuf-pum-layer-viewport-style')),
                sameParent: element.parentElement?.classList.contains('recom_bottom_box'),
                inline: {
                    bottom: element.style.bottom,
                    left: element.style.left,
                    marginLeft: element.style.marginLeft
                }
            };
            window.__dcufArticleHostAdapter.connect(document);
            return { before, disposed, inline };
        });
        assert.deepEqual(adapterState.before, {
            activeRoots: 1,
            trackedElements: adapterState.before.trackedElements,
            observers: 0,
            presentationStyleOwners: 1,
            pumPopups: 1,
            listeners: 3,
            timers: 0,
            animationFrames: 0
        });
        assert.equal(adapterState.before.trackedElements >= 9, true, JSON.stringify(adapterState));
        assert.deepEqual(adapterState.disposed, {
            resources: {
                activeRoots: 0,
                trackedElements: 0,
                observers: 0,
                presentationStyleOwners: 0,
                pumPopups: 0,
                listeners: 0,
                timers: 0,
                animationFrames: 0
            },
            positionedClass: false,
            styleOwner: false,
            sameParent: true,
            inline: adapterState.inline
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('UI palette reaches settings, block management, and backup card surfaces in light and dark', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/lists?id=test');
        for (const dark of [false, true]) {
            await session.page.evaluate((enabled) => window.__dcufFixture.toggleDark(enabled), dark);
            await session.page.waitForTimeout(40);

            await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('글댓합 설정하기'));
            await session.page.locator('#dcinside-filter-setting').waitFor({ state: 'attached' });
            assert.deepEqual(await session.page.locator('#dcinside-filter-setting').evaluate((element) => ({
                surface: element.getAttribute('data-dcuf-surface'),
                role: element.getAttribute('data-dcuf-role'),
                presentation: element.getAttribute('data-dcuf-presentation'),
                inlineStyle: element.style.cssText || null,
                sharedStyleOwners: [...document.querySelectorAll('style')].filter((style) => style.textContent.includes('DCUF_SHARED_FILTER_UI_START')).length
            })), {
                surface: 'filter-settings',
                role: 'panel',
                presentation: 'modern-fluid-tactile-v1',
                inlineStyle: null,
                sharedStyleOwners: 1
            }, 'settings must have one semantic modern visual owner');
            assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
                { selector: '#dcinside-filter-setting', token: '--dcuf-b1-floating' },
                { selector: '#dcinside-filter-setting .dcuf-settings-section', token: 'transparent' },
                { selector: '#dcinside-filter-setting #dcinside-threshold-input', token: '--dcuf-theme-surface-input' }
            ]), `settings ${dark ? 'dark' : 'light'}`);
            await session.page.locator('#dcinside-filter-setting #dcinside-exclude-recommended-checkbox').evaluate((input) => {
                input.checked = true;
            });
            await session.page.waitForTimeout(300);
            const settingsSwitch = await session.page.locator('#dcinside-filter-setting #dcinside-exclude-recommended-checkbox + .switch-slider').evaluate((slider) => {
                const probe = document.createElement('i');
                probe.style.backgroundColor = 'var(--dcuf-theme-accent-strong)';
                slider.after(probe);
                const expected = getComputedStyle(probe).backgroundColor;
                probe.remove();
                return {
                    background: getComputedStyle(slider).backgroundColor,
                    image: getComputedStyle(slider).backgroundImage,
                    knob: getComputedStyle(slider, '::before').backgroundColor,
                    expected
                };
            });
            assert.notEqual(settingsSwitch.background, 'rgb(204, 204, 204)', JSON.stringify(settingsSwitch));
            assert.equal(settingsSwitch.image, 'none', JSON.stringify(settingsSwitch));
            assert.equal(settingsSwitch.background, settingsSwitch.expected, JSON.stringify(settingsSwitch));
            assert.equal(settingsSwitch.knob, 'rgb(255, 255, 255)', JSON.stringify(settingsSwitch));
            await session.page.locator('#dcinside-filter-setting').evaluate((element) => element.remove());

            await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('차단 유저 관리'));
            await session.page.locator('#dc-block-management-panel').waitFor({ state: 'attached' });
            const dialogInk = await session.page.locator('#dc-block-management-panel').evaluate(panel => {
                const kicker=panel.querySelector('.panel-kicker'), add=panel.querySelector('.panel-add-btn');
                const probe=document.createElement('span');probe.style.color='var(--dcuf-theme-accent-ink)';panel.append(probe);
                const expected=getComputedStyle(probe).color;probe.remove();
                return {kicker:getComputedStyle(kicker).color,add:getComputedStyle(add).color,expected,
                    legacyCollision:document.querySelector('#dcuf-mobile-palette-style').textContent.includes('body #dc-block-management-panel')};
            });
            assert.equal(dialogInk.kicker,dialogInk.expected,JSON.stringify(dialogInk));
            assert.equal(dialogInk.add,dialogInk.expected,JSON.stringify(dialogInk));
            assert.equal(dialogInk.legacyCollision,false,'Shared dialog presenter is the final visual owner');

            assert.deepEqual(await session.page.locator('#dc-block-management-panel').evaluate((element) => ({
                surface: element.getAttribute('data-dcuf-surface'),
                role: element.getAttribute('data-dcuf-role'),
                presentation: element.getAttribute('data-dcuf-presentation')
            })), { surface: 'personal-management', role: 'panel', presentation: 'modern-fluid-tactile-v1' });
            assert.deepEqual(await session.page.locator('#dc-block-management-panel').evaluate((element) => {
                const rect = element.getBoundingClientRect();
                return {
                    leftSafe: rect.left >= 7,
                    rightSafe: rect.right <= innerWidth - 7,
                    topSafe: rect.top >= 7,
                    bottomSafe: rect.bottom <= innerHeight - 7
                };
            }), { leftSafe: true, rightSafe: true, topSafe: true, bottomSafe: true }, 'management panel must stay inside the mobile viewport');
            assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
                { selector: '#dc-block-management-panel', token: '--dcuf-b1-floating' },
                { selector: '#dc-block-management-panel .panel-body', token: 'transparent' },
                { selector: '#dc-block-management-panel .panel-list-controls', token: 'transparent' },
                { selector: '#dc-block-management-panel .panel-content', token: '--dcuf-v7-reading' },
                { selector: '#dc-block-management-panel .panel-search-input', token: '--dcuf-theme-surface-input' }
            ]), `management ${dark ? 'dark' : 'light'}`);
            await session.page.locator('#dc-block-management-panel #personal-block-toggle').evaluate((input) => {
                input.checked = true;
            });
            await session.page.waitForTimeout(300);
            const managementSwitch = await session.page.locator('#dc-block-management-panel #personal-block-toggle + .switch-slider').evaluate((slider) => {
                const probe = document.createElement('i');
                probe.style.backgroundColor = 'var(--dcuf-theme-accent-strong)';
                slider.after(probe);
                const expected = getComputedStyle(probe).backgroundColor;
                probe.remove();
                return {
                    background: getComputedStyle(slider).backgroundColor,
                    image: getComputedStyle(slider).backgroundImage,
                    knob: getComputedStyle(slider, '::before').backgroundColor,
                    expected
                };
            });
            assert.notEqual(managementSwitch.background, 'rgb(204, 204, 204)', JSON.stringify(managementSwitch));
            assert.equal(managementSwitch.image, 'none', JSON.stringify(managementSwitch));
            assert.equal(managementSwitch.background, managementSwitch.expected, JSON.stringify(managementSwitch));
            assert.equal(managementSwitch.knob, 'rgb(255, 255, 255)', JSON.stringify(managementSwitch));
            await session.page.locator('#dc-block-management-panel .panel-backup-btn').click();
            await session.page.locator('#dc-backup-popup').waitFor({ state: 'attached' });
            assert.deepEqual(await session.page.locator('#dc-backup-popup').evaluate((element) => ({
                surface: element.getAttribute('data-dcuf-surface'),
                role: element.getAttribute('data-dcuf-role'),
                presentation: element.getAttribute('data-dcuf-presentation')
            })), { surface: 'personal-backup', role: 'panel', presentation: 'modern-fluid-tactile-v1' });
            assertPaletteSurfaces(await collectPaletteSurfaceContract(session.page, [
                { selector: '#dc-backup-popup', token: '--dcuf-b1-floating' },
                { selector: '#dc-backup-popup .export-section', token: 'transparent' },
                { selector: '#dc-backup-popup textarea', token: '--dcuf-theme-surface-input' }
            ]), `backup ${dark ? 'dark' : 'light'}`);
            await session.page.locator('#dc-backup-popup, #dc-backup-popup-overlay, #dc-block-management-panel, #dc-block-management-panel-overlay').evaluateAll((elements) => elements.forEach((element) => element.remove()));
        }
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('overlapping persisted pageshow and visible resume share one refilter and consume only that cycle', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        const contract = await session.page.evaluate(async () => {
            const filterModule = window.__dcufFilterModule;
            const coordinator = window.__dcufRuntimeCoordinator;
            let visibilityState = 'visible';
            Object.defineProperty(document, 'visibilityState', {
                configurable: true,
                get: () => visibilityState
            });
            const dispatchHidden = () => {
                visibilityState = 'hidden';
                document.dispatchEvent(new Event('visibilitychange'));
            };
            const dispatchVisible = async ({ duplicate = false } = {}) => {
                visibilityState = 'visible';
                document.dispatchEvent(new Event('visibilitychange'));
                if (duplicate) document.dispatchEvent(new Event('visibilitychange'));
                const recovery = filterModule._visibilityRecoveryPromise;
                if (recovery) await recovery;
            };
            const snapshot = () => {
                const diagnostics = window.__dcufDiagnostics.snapshot();
                return {
                    requested: diagnostics.counters['lifecycle.bfcache.restore.requested'] || 0,
                    completed: diagnostics.counters['lifecycle.bfcache.restore.completed'] || 0,
                    fullRefilters: diagnostics.counters['filter.fullRefilter.runs'] || 0,
                    bfcacheSkips: diagnostics.counters['lifecycle.visibility.restore.skippedBfcache'] || 0,
                    cleanSkips: diagnostics.counters['lifecycle.visibility.restore.skippedClean'] || 0,
                    visibilityRuns: diagnostics.counters['lifecycle.visibility.restore.runs'] || 0,
                    lastReason: diagnostics.gauges['lifecycle.visibility.restore.lastReason'] || ''
                };
            };

            window.__dcufDiagnostics.enable();
            window.__dcufDiagnostics.reset();
            dispatchHidden();
            const complete = new Promise((resolve) => window.addEventListener('dcuf:bfcache-restored', resolve, { once: true }));
            const persisted = new Event('pageshow');
            Object.defineProperty(persisted, 'persisted', { value: true });
            window.dispatchEvent(persisted);
            const firstVisible = dispatchVisible({ duplicate: true });
            await Promise.all([complete, firstVisible, coordinator.waitForBfcacheRecovery()]);
            const afterOverlap = snapshot();

            dispatchHidden();
            await dispatchVisible({ duplicate: true });
            const afterNextOrdinaryCycle = snapshot();
            return {
                afterOverlap,
                afterNextOrdinaryCycle,
                recoveryState: {
                    id: coordinator.getBfcacheRecoveryState().id,
                    pending: coordinator.getBfcacheRecoveryState().pending,
                    succeeded: coordinator.getBfcacheRecoveryState().succeeded
                }
            };
        });

        assert.deepEqual(contract.afterOverlap, {
            requested: 1,
            completed: 1,
            fullRefilters: 1,
            bfcacheSkips: 1,
            cleanSkips: 0,
            visibilityRuns: 0,
            lastReason: 'bfcache-handled'
        });
        assert.deepEqual(contract.afterNextOrdinaryCycle, {
            requested: 1,
            completed: 1,
            fullRefilters: 1,
            bfcacheSkips: 1,
            cleanSkips: 1,
            visibilityRuns: 0,
            lastReason: 'clean'
        });
        assert.deepEqual(contract.recoveryState, { id: 1, pending: false, succeeded: true });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('twenty persisted pageshow recoveries keep lifecycle observers UI and timers bounded', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, { storage: noStatsStorage });
    try {
        await session.goto('/board/lists?id=test');
        await waitForSettled(session.page, 300);
        const before = await getMetrics(session.page);
        const contract = await session.page.evaluate(async () => {
            window.__dcufDiagnostics.enable();
            window.__dcufDiagnostics.reset();
            const coordinator = window.__dcufRuntimeCoordinator;
            const observerBefore = coordinator._mutationObserver;
            const subscribersBefore = coordinator._mutationSubscribers.size;
            for (let index = 0; index < 20; index += 1) {
                const persisted = new Event('pageshow');
                Object.defineProperty(persisted, 'persisted', { value: true });
                window.dispatchEvent(persisted);
                await coordinator.waitForBfcacheRecovery();
            }
            const afterPersisted = window.__dcufDiagnostics.snapshot();

            const ordinary = new Event('pageshow');
            Object.defineProperty(ordinary, 'persisted', { value: false });
            window.dispatchEvent(ordinary);
            await Promise.resolve();
            const afterOrdinary = window.__dcufDiagnostics.snapshot();
            return {
                requested: afterPersisted.counters['lifecycle.bfcache.restore.requested'] || 0,
                completed: afterPersisted.counters['lifecycle.bfcache.restore.completed'] || 0,
                completedAfterOrdinary: afterOrdinary.counters['lifecycle.bfcache.restore.completed'] || 0,
                fullRefilters: afterPersisted.counters['filter.fullRefilter.runs'] || 0,
                processAllLists: afterPersisted.counters['ui.processAllLists'] || 0,
                sameObserver: observerBefore === coordinator._mutationObserver,
                subscribersBefore,
                subscribersAfter: coordinator._mutationSubscribers.size,
                customLists: document.querySelectorAll('.custom-mobile-list').length,
                ready: document.documentElement.classList.contains('script-ui-ready')
            };
        });
        await waitForSettled(session.page, 300);
        const after = await getMetrics(session.page);
        assert.deepEqual(contract, {
            requested: 20,
            completed: 20,
            completedAfterOrdinary: 20,
            fullRefilters: 20,
            processAllLists: 20,
            sameObserver: true,
            subscribersBefore: contract.subscribersBefore,
            subscribersAfter: contract.subscribersBefore,
            customLists: 1,
            ready: true
        });
        assert.equal(after.mutationObserversCreated, before.mutationObserversCreated);
        assert.equal(after.listenerUnique, before.listenerUnique);
        assert.equal(after.memory.runtime.subscriberCount, before.memory.runtime.subscriberCount);
        assert.equal(after.activeIntervals, before.activeIntervals);
        assert.equal(after.activeTimeouts <= before.activeTimeouts, true, JSON.stringify({
            before: before.activeTimeouts,
            after: after.activeTimeouts,
            activeTimeoutDetails: after.activeTimeoutDetails
        }));
        assert.equal(after.activeAnimationFrames, 0, JSON.stringify(after.activeAnimationFrameDetails));
        assertNoRuntimeErrors(after, session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('UI palette colors reach view actions and embedded list controls', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 1120, height: 900 }
    });
    try {
        await session.goto('/board/view?id=test&no=1001');
        await session.page.waitForTimeout(190);
        const collectColors = () => session.page.evaluate(() => {
            const selectors = [
                '#container.gallery_view .view_bottom_btnbox .btn_blue',
                '#container.gallery_view .view_bottom_btnbox .write',
                '[data-dcuf-surface="list-actions"] [data-dcuf-role="primary-action"]',
                '[data-dcuf-surface="list-search"] [data-dcuf-role="submit"]'
            ];
            return selectors.map((selector) => {
                const element = document.querySelector(selector);
                if (!element) return {selector,missing:true};
                const style=getComputedStyle(element),face=getComputedStyle(element,'::after');
                const probe=document.createElement('span');element.append(probe);
                probe.style.color='var(--dcuf-theme-accent-strong)';const accent=getComputedStyle(probe).color;
                probe.style.color=element.getAttribute('data-dcuf-role')==='primary-action'?'var(--dcuf-v7-primary-ink)':'var(--dcuf-theme-on-accent)';const onAccent=getComputedStyle(probe).color;
                probe.style.color='var(--dcuf-theme-accent-ink)';const ink=getComputedStyle(probe).color;probe.remove();
                element.append(probe);probe.style.background=element.getAttribute('data-dcuf-role')==='primary-action'?'var(--dcuf-v7-primary-bg)':'var(--dcuf-control-primary-bg)';
                const fill=getComputedStyle(probe).backgroundColor,image=getComputedStyle(probe).backgroundImage;probe.remove();
                return {selector,role:element.getAttribute('data-dcuf-role'),color:style.backgroundColor,ink:style.color,face:face.backgroundImage,faceFill:face.backgroundColor,fill,image,accent,onAccent,accentInk:ink,hitHeight:element.getBoundingClientRect().height};
            });
        });
        const assertRoles=(items,theme)=>items.forEach(item=>{
            assert.ok(!item.missing,`${theme} missing ${item.selector}`);
            if(item.role==='primary-action'){
                assert.equal(item.face,item.image,`${theme} painted face follows common material`);
                assert.equal(item.faceFill,item.fill);
                assert.equal(item.ink,item.onAccent);assert.ok(item.hitHeight>=40);
            }else if(item.role==='submit'){
                assert.equal(item.ink,item.accentInk,'Quiet B1 search follows the accent ink');assert.ok(item.hitHeight>=44);
            }else {assert.equal(item.color,item.fill,`${theme} native article action material: ${JSON.stringify(item)}`);assert.equal(item.ink,item.onAccent);}
        });
        const light = await collectColors();
        assertRoles(light,'orange light');
        const lightBar = await session.page.evaluate(() => {
            const bar = document.querySelector('#container.gallery_view .view_bottom_btnbox');
            const inactive = bar.querySelector('.btn_grey');
            return {
                background: getComputedStyle(bar).backgroundImage,
                shadow: getComputedStyle(bar).boxShadow,
                inactiveBackground: getComputedStyle(inactive).backgroundImage,
                inactiveShadow: getComputedStyle(inactive).boxShadow
            };
        });
        assert.equal(lightBar.background, 'none', JSON.stringify(lightBar));
        assert.equal(lightBar.shadow, 'none', JSON.stringify(lightBar));
        assert.notEqual(lightBar.inactiveBackground, 'none', JSON.stringify(lightBar));
        assert.notEqual(lightBar.inactiveShadow, 'none', JSON.stringify(lightBar));
        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await session.page.waitForTimeout(190);
        const dark = await collectColors();
        assertRoles(dark,'orange dark');
        assert.equal(await session.page.locator('#container.gallery_view .view_bottom_btnbox').evaluate((bar) => getComputedStyle(bar).backgroundImage), 'none');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('UI palette menu previews, saves, restores, and remains singleton', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'blue' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/lists?id=test');
        const menuLabels = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().menuLabels);
        assert.equal(menuLabels.filter((label) => label === 'UI 색상 설정').length, 1);

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        const panel = session.page.locator('#dcuf-palette-panel');
        assert.equal(await panel.count(), 1);
        assert.equal(await panel.locator('.dcuf-palette-option').count(), 14);
        assert.equal(await panel.getAttribute('role'), 'dialog');
        const geometry = await panel.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            const close = element.querySelector('.dcuf-palette-close').getBoundingClientRect();
            const option = element.querySelector('.dcuf-palette-option').getBoundingClientRect();
            return {
                rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
                viewport: { width: innerWidth, height: innerHeight },
                close: { width: close.width, height: close.height },
                optionHeight: option.height,
                zIndex: Number(getComputedStyle(element.parentElement).zIndex)
            };
        });
        assert.equal(geometry.rect.left >= 8 && geometry.rect.top >= 8, true, JSON.stringify(geometry));
        assert.equal(geometry.rect.right <= geometry.viewport.width - 8 && geometry.rect.bottom <= geometry.viewport.height - 8, true, JSON.stringify(geometry));
        assert.equal(geometry.close.width >= 44 && geometry.close.height >= 44, true);
        assert.equal(geometry.optionHeight >= 44, true);
        assert.equal(geometry.zIndex >= 2147483646, true);

        const scrollContract = await panel.locator('.dcuf-palette-options').evaluate((element) => {
            element.scrollTop = Math.min(160, element.scrollHeight);
            return {
                clientHeight: element.clientHeight,
                scrollHeight: element.scrollHeight,
                scrollTop: element.scrollTop,
                overflowY: getComputedStyle(element).overflowY,
                touchAction: getComputedStyle(element).touchAction
            };
        });
        assert.equal(scrollContract.scrollHeight > scrollContract.clientHeight, true, JSON.stringify(scrollContract));
        assert.equal(scrollContract.scrollTop > 0, true, JSON.stringify(scrollContract));
        assert.equal(scrollContract.overflowY, 'auto', JSON.stringify(scrollContract));
        assert.equal(scrollContract.touchAction.includes('pan-y'), true, JSON.stringify(scrollContract));

        const beforeDrag = await panel.boundingBox();
        const headerBox = await panel.locator('.dcuf-palette-header').boundingBox();
        await session.page.mouse.move(headerBox.x + 90, headerBox.y + (headerBox.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(headerBox.x + 112, headerBox.y + (headerBox.height / 2) + 24, { steps: 5 });
        await session.page.mouse.up();
        const afterDrag = await panel.boundingBox();
        assert.equal(Math.abs(afterDrag.x - beforeDrag.x) >= 8 || Math.abs(afterDrag.y - beforeDrag.y) >= 8, true, JSON.stringify({ beforeDrag, afterDrag }));
        assert.equal(afterDrag.x >= 4 && afterDrag.y >= 4, true, JSON.stringify(afterDrag));
        assert.equal(afterDrag.x + afterDrag.width <= 386 && afterDrag.y + afterDrag.height <= 840, true, JSON.stringify(afterDrag));

        const resizeHandle = panel.locator('.dcuf-palette-resize-handle');
        const resizeHandleBox = await resizeHandle.boundingBox();
        const beforeResize = await panel.boundingBox();
        await session.page.mouse.move(resizeHandleBox.x + (resizeHandleBox.width / 2), resizeHandleBox.y + (resizeHandleBox.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(resizeHandleBox.x - 36, resizeHandleBox.y - 72, { steps: 5 });
        await session.page.mouse.up();
        const afterResize = await panel.boundingBox();
        assert.equal(afterResize.width < beforeResize.width && afterResize.height < beforeResize.height, true, JSON.stringify({ beforeResize, afterResize }));
        assert.equal(afterResize.width >= 300 && afterResize.height >= 320, true, JSON.stringify(afterResize));

        await panel.locator('[data-palette-id="rose"]').click();
        const roseContrast = await panel.locator('[data-dcuf-palette-action="save"]').evaluate((element) => {
            const style = getComputedStyle(element);
            const rgb = (value) => (value.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
            const luminance = (value) => {
                const [r, g, b] = rgb(value).map((channel) => {
                    const normalized = channel / 255;
                    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
                });
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const foreground = luminance(style.color);
            const background = luminance(style.backgroundColor);
            return {
                ratio: (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05),
                onAccent: getComputedStyle(document.documentElement).getPropertyValue('--dcuf-theme-on-accent').trim().toLowerCase()
            };
        });
        assert.equal(roseContrast.onAccent, '#fff');
        assert.equal(roseContrast.ratio >= 4.5, true, JSON.stringify(roseContrast));

        const writesBeforePreview = (await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().writes)).length;
        await panel.locator('[data-palette-id="purple"]').click();
        assert.equal(await session.page.getAttribute('html', 'data-dcuf-palette'), 'purple');
        assert.equal((await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().writes)).length, writesBeforePreview);
        await panel.locator('[data-dcuf-palette-action="cancel"]').click();
        assert.equal(await session.page.getAttribute('html', 'data-dcuf-palette'), 'blue');

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        await panel.locator('[data-palette-id="purple"]').click();
        await panel.locator('[data-dcuf-palette-action="save"]').click();
        assert.equal(await session.page.locator('#dcuf-palette-panel').count(), 0);
        assert.equal(await session.page.getAttribute('html', 'data-dcuf-palette'), 'purple');
        assert.equal(await session.page.evaluate((key) => window.__dcufTestbedGM.snapshot().values[key], storageKeys.palette), 'purple');

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        await panel.locator('[data-palette-id="green"]').click();
        await session.page.keyboard.press('Escape');
        assert.equal(await session.page.getAttribute('html', 'data-dcuf-palette'), 'purple');

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        await panel.locator('[data-dcuf-palette-action="default"]').click();
        assert.equal(await session.page.getAttribute('html', 'data-dcuf-palette'), 'blue');
        await session.page.locator('#dcuf-palette-overlay').click({ position: { x: 3, y: 3 } });
        assert.equal(await session.page.getAttribute('html', 'data-dcuf-palette'), 'purple');

        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        const darkContract = await session.page.evaluate(() => {
            const root = getComputedStyle(document.documentElement);
            const save = document.querySelector('#dcuf-palette-panel [data-dcuf-palette-action="save"]');
            const style = getComputedStyle(save);
            const rgb = (value) => (value.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
            const luminance = (value) => {
                const [r, g, b] = rgb(value).map((channel) => {
                    const normalized = channel / 255;
                    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
                });
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const foreground = luminance(style.color);
            const background = luminance(style.backgroundColor);
            return {
                accent: root.getPropertyValue('--dcuf-theme-accent').trim().toLowerCase(),
                contrast: (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05),
                panelBackground: getComputedStyle(document.querySelector('#dcuf-palette-panel')).backgroundColor
            };
        });
        assert.equal(darkContract.accent, '#c4b5fd');
        assert.equal(darkContract.contrast >= 4.5, true, `save contrast: ${darkContract.contrast}`);
        assert.notEqual(darkContract.panelBackground, 'rgb(255, 255, 255)');
        await session.page.keyboard.press('Escape');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('UI palette save failure keeps the dialog open and committed value intact', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'blue' },
        gmBehavior: { rejectWriteOnceKeys: [storageKeys.palette] }
    });
    try {
        await session.goto('/board/lists?id=test');
        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        const panel = session.page.locator('#dcuf-palette-panel');
        await panel.locator('[data-palette-id="green"]').click();
        await panel.locator('[data-dcuf-palette-action="save"]').click();
        await panel.locator('.dcuf-palette-status').waitFor({ state: 'visible' });
        assert.equal((await panel.locator('.dcuf-palette-status').textContent()).includes('저장하지 못했습니다'), true);
        assert.equal(await panel.count(), 1);
        assert.equal(await session.page.evaluate((key) => window.__dcufTestbedGM.snapshot().values[key], storageKeys.palette), 'blue');
        await panel.locator('[data-dcuf-palette-action="cancel"]').click();
        assert.equal(await session.page.getAttribute('html', 'data-dcuf-palette'), 'blue');
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

pcTest('PC palette port themes only DCUF-owned controls and dialogs', 'functional', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'blue' },
        viewport: { width: 1280, height: 900 },
        hasTouch: false,
        isMobile: false
    });
    try {
        await session.goto('/board/lists?id=test');
        const menuLabels = await session.page.evaluate(() => window.__dcufTestbedGM.snapshot().menuLabels);
        assert.equal(menuLabels.filter((label) => label === 'UI 색상 설정').length, 1, JSON.stringify(menuLabels));

        const hostColorBefore = await session.page.locator('.page_head h2 a').evaluate((element) => getComputedStyle(element).color);
        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('글댓합 설정하기'));
        await session.page.locator('#dcinside-filter-setting').waitFor({ state: 'attached' });
        const blueSave = await session.page.locator('#dcinside-threshold-save').evaluate((element) => getComputedStyle(element).backgroundColor);
        assert.equal(blueSave, await resolveControlFill(session.page, '#dcinside-threshold-save', '--dcuf-v7-primary-fill'));
        await session.page.locator('#dcinside-filter-setting #dcinside-exclude-recommended-checkbox').evaluate((input) => {
            input.checked = true;
        });
        await session.page.waitForTimeout(300);
        const blueSwitch = await session.page.locator('#dcinside-filter-setting #dcinside-exclude-recommended-checkbox + .switch-slider').evaluate((slider) => ({
            background: getComputedStyle(slider).backgroundColor,
            image: getComputedStyle(slider).backgroundImage,
            knob: getComputedStyle(slider, '::before').backgroundColor
        }));
        assert.equal(blueSwitch.background, 'rgb(36, 91, 218)', JSON.stringify(blueSwitch));
        assert.equal(blueSwitch.image, 'none', 'Concept01 uses a flat selected surface');
        assert.equal(blueSwitch.knob, 'rgb(255, 255, 255)', JSON.stringify(blueSwitch));
        await session.page.locator('#dcinside-filter-setting').evaluate((element) => element.remove());

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('UI 색상 설정'));
        const palettePanel = session.page.locator('#dcuf-palette-panel');
        assert.equal(await palettePanel.locator('.dcuf-palette-option').count(), 14);

        const pcBeforeDrag = await palettePanel.boundingBox();
        const pcHeader = await palettePanel.locator('.dcuf-palette-header').boundingBox();
        await session.page.mouse.move(pcHeader.x + 120, pcHeader.y + (pcHeader.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(pcHeader.x + 190, pcHeader.y + (pcHeader.height / 2) + 45, { steps: 5 });
        await session.page.mouse.up();
        const pcAfterDrag = await palettePanel.boundingBox();
        assert.equal(pcAfterDrag.x > pcBeforeDrag.x && pcAfterDrag.y > pcBeforeDrag.y, true, JSON.stringify({ pcBeforeDrag, pcAfterDrag }));

        const pcResizeHandle = await palettePanel.locator('.dcuf-palette-resize-handle').boundingBox();
        const pcBeforeResize = await palettePanel.boundingBox();
        await session.page.mouse.move(pcResizeHandle.x + (pcResizeHandle.width / 2), pcResizeHandle.y + (pcResizeHandle.height / 2));
        await session.page.mouse.down();
        await session.page.mouse.move(pcResizeHandle.x - 105, pcResizeHandle.y - 185, { steps: 5 });
        await session.page.mouse.up();
        const pcAfterResize = await palettePanel.boundingBox();
        assert.equal(pcAfterResize.width < pcBeforeResize.width && pcAfterResize.height < pcBeforeResize.height, true, JSON.stringify({ pcBeforeResize, pcAfterResize }));
        const pcScroll = await palettePanel.locator('.dcuf-palette-options').evaluate((element) => {
            element.scrollTop = 120;
            return { clientHeight: element.clientHeight, scrollHeight: element.scrollHeight, scrollTop: element.scrollTop };
        });
        assert.equal(pcScroll.scrollHeight > pcScroll.clientHeight && pcScroll.scrollTop > 0, true, JSON.stringify(pcScroll));

        await palettePanel.locator('[data-palette-id="orange"]').click();
        assert.equal(await session.page.getAttribute('html', 'data-dcuf-palette'), 'orange');
        const previewContract = await session.page.evaluate(() => {
            const css = document.getElementById('dcuf-mobile-palette-style')?.textContent || '';
            return {
                hostColor: getComputedStyle(document.querySelector('.page_head h2 a')).color,
                styleCount: document.querySelectorAll('#dcuf-mobile-palette-style').length,
                customLists: document.querySelectorAll('.custom-mobile-list').length,
                forbiddenTokens: [
                    '.custom-mobile-list', '.custom-post-item', '.custom-bottom-controls',
                    '.gnb_bar', '.page_head', '.view_content_wrap', '.writing_view_box', '#focus_cmt',
                    'form#write', 'form.dcuf-write-form'
                ].filter((token) => css.includes(token))
            };
        });
        assert.equal(previewContract.hostColor, hostColorBefore);
        assert.equal(previewContract.styleCount, 1);
        assert.equal(previewContract.customLists, 0);
        assert.deepEqual(previewContract.forbiddenTokens, []);
        await palettePanel.locator('[data-dcuf-palette-action="save"]').click();
        assert.equal(await session.page.evaluate((key) => window.__dcufTestbedGM.snapshot().values[key], storageKeys.palette), 'orange');

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('글댓합 설정하기'));
        await session.page.locator('#dcinside-filter-setting').waitFor({ state: 'attached' });
        const orangeSave = await session.page.locator('#dcinside-threshold-save').evaluate((element) => getComputedStyle(element).backgroundColor);
        assert.equal(orangeSave, await resolveControlFill(session.page, '#dcinside-threshold-save', '--dcuf-v7-primary-fill'));
        await session.page.locator('#dcinside-filter-setting').evaluate((element) => element.remove());

        const fab = session.page.locator('#dc-personal-block-fab');
        const drawer = session.page.locator('#dc-personal-block-drawer');
        await fab.click();
        const drawerIconColor = await drawer.locator('.dcuf-menu-icon').first().evaluate((element) => getComputedStyle(element).color);
        assert.equal(drawerIconColor, 'rgb(154, 52, 18)');
        await drawer.locator('[data-dcuf-fab-action="quick-block"]').click();
        const prompt = session.page.locator('#dc-selection-popup.dcuf-selection-prompt');
        await prompt.waitFor({ state: 'visible' });
        const promptContract = await prompt.evaluate((element) => ({
            backgroundImage: getComputedStyle(element).backgroundImage,
            iconColor: getComputedStyle(element.querySelector('.dcuf-selection-prompt-icon')).color
        }));
        assert.equal(promptContract.iconColor, 'rgb(154, 52, 18)', JSON.stringify(promptContract));
        assert.equal(promptContract.backgroundImage.includes('59, 113, 253'), false, JSON.stringify(promptContract));
        await prompt.locator('.popup-buttons button').click();

        await fab.click();
        await drawer.locator('[data-dcuf-fab-action="manual-block"]').click();
        const manual = session.page.locator('#dc-manual-block-panel');
        await manual.waitFor({ state: 'visible' });
        await manual.locator('#dc-manual-block-value').focus();
        const manualContract = await manual.evaluate((element) => ({
            kicker: getComputedStyle(element.querySelector('.dcuf-manual-kicker')).color,
            activeType: getComputedStyle(element.querySelector('[data-manual-block-type][aria-pressed="true"]')).color,
            inputBorder: getComputedStyle(element.querySelector('#dc-manual-block-value')).borderColor
        }));
        assert.deepEqual(manualContract, {
            kicker: 'rgb(154, 52, 18)',
            activeType: 'rgb(154, 52, 18)',
            inputBorder: 'rgb(154, 52, 18)'
        });
        await manual.locator('[data-manual-block-action="close"]').click();

        await session.page.evaluate(() => window.__dcufTestbedGM.invokeMenu('차단 유저 관리'));
        await session.page.locator('#dc-block-management-panel').waitFor({ state: 'attached' });
        await session.page.locator('#dc-block-management-panel #personal-block-toggle').evaluate((input) => {
            input.checked = true;
        });
        await session.page.waitForTimeout(300);
        const activeTab = await session.page.locator('#dc-block-management-panel .panel-tab.active').evaluate((element) => ({
            background: getComputedStyle(element).backgroundColor,
            color: getComputedStyle(element).color
        }));
        assert.equal(activeTab.background, 'rgba(0, 0, 0, 0)', JSON.stringify(activeTab));
        assert.notEqual(activeTab.color, 'rgb(0, 123, 255)', JSON.stringify(activeTab));
        const managementAccent = await session.page.locator('#dc-block-management-panel').evaluate((element) => ({
            kicker: getComputedStyle(element.querySelector('.panel-kicker')).color,
            addBackground: getComputedStyle(element.querySelector('.panel-add-btn')).backgroundColor,
            switchBackground: getComputedStyle(element.querySelector('#personal-block-toggle + .switch-slider')).backgroundColor,
            switchImage: getComputedStyle(element.querySelector('#personal-block-toggle + .switch-slider')).backgroundImage,
            switchKnob: getComputedStyle(element.querySelector('#personal-block-toggle + .switch-slider'), '::before').backgroundColor
        }));
        assert.equal(managementAccent.kicker, 'rgb(154, 52, 18)', JSON.stringify(managementAccent));
        assert.equal(managementAccent.addBackground, 'rgba(0, 0, 0, 0)', JSON.stringify(managementAccent));
        assert.notEqual(managementAccent.switchBackground, 'rgb(204, 204, 204)', JSON.stringify(managementAccent));
        assert.equal(managementAccent.switchImage, 'none', JSON.stringify(managementAccent));
        assert.equal(managementAccent.switchBackground, 'rgb(154, 52, 18)', JSON.stringify(managementAccent));
        assert.equal(managementAccent.switchKnob, 'rgb(255, 255, 255)', JSON.stringify(managementAccent));
        await session.page.locator('#dc-block-management-panel .panel-backup-btn').click();
        const backupContract = await session.page.locator('#dc-backup-popup').evaluate((element) => ({
            downloadBackground: getComputedStyle(element.querySelector('.export-btn-download')).backgroundColor,
            copyBackground: getComputedStyle(element.querySelector('.export-btn')).backgroundColor,
            importBackground: getComputedStyle(element.querySelector('.import-btn')).backgroundColor
        }));
        assert.deepEqual(backupContract, {
            downloadBackground: 'rgba(0, 0, 0, 0)',
            copyBackground: await resolveControlFill(session.page, '#dc-backup-popup .export-btn', '--dcuf-v7-primary-fill'),
            importBackground: await resolveControlFill(session.page, '#dc-backup-popup .import-btn', '--dcuf-v7-primary-fill')
        });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('UI palette tokens drive the mobile write surface', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'orange' },
        viewport: { width: 390, height: 844 }
    });
    try {
        await session.goto('/board/write/?id=test');
        const contract = await session.page.evaluate(() => {
            const body = getComputedStyle(document.body);
            const submit = getComputedStyle(document.querySelector('#write-submit'));
            return {
                palette: document.documentElement.getAttribute('data-dcuf-palette'),
                accent: body.getPropertyValue('--dcuf-write-accent').trim().toLowerCase(),
                strong: body.getPropertyValue('--dcuf-write-accent-strong').trim().toLowerCase(),
                submitBackground: submit.backgroundColor
            };
        });
        assert.deepEqual(contract, { palette: 'orange', accent: '#c2410c', strong: '#9a3412', submitBackground: await resolveControlFill(session.page, '#write-submit', '--dcuf-v7-primary-fill') });
        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await session.page.waitForTimeout(40);
        const darkContract = await session.page.evaluate(() => {
            const body = getComputedStyle(document.body);
            const submit = getComputedStyle(document.querySelector('#write-submit'));
            return {
                accent: body.getPropertyValue('--dcuf-write-accent').trim().toLowerCase(),
                strong: body.getPropertyValue('--dcuf-write-accent-strong').trim().toLowerCase(),
                submitBackground: submit.backgroundColor
            };
        });
        assert.deepEqual(darkContract, { accent: '#fdba74', strong: '#c2410c', submitBackground: await resolveControlFill(session.page, '#write-submit', '--dcuf-v7-primary-fill') });
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

mobileTest('single-tone UI palette keeps mobile write actions readable', 'write', async ({ browser, server }) => {
    const session = await createTestPage(browser, server.baseUrl, {
        storage: { ...noStatsStorage, [storageKeys.palette]: 'rose' },
        viewport: { width: 390, height: 844 }
    });
    const readContract = () => session.page.locator('#write-submit').evaluate((element) => {
        const style = getComputedStyle(element);
        const luminance = (value) => {
            const numbers = (value.match(/[\d.]+/g) || []).map(Number);
            const alpha = numbers[3] ?? 1;
            const channels = numbers.slice(0, 3).map((channel) => {
                // Resolve srgb/rgba alpha over white, the conservative backing
                // for these white-label primary actions; do not parse srgb as 0..255.
                const normalized = channel / (value.startsWith('color(srgb ') ? 1 : 255) * alpha + (1 - alpha);
                return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
        };
        const foreground = luminance(style.color);
        const background = luminance(style.backgroundColor);
        return {
            background: style.backgroundColor,
            color: style.color,
            contrast: (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
        };
    });
    try {
        await session.goto('/board/write/?id=test');
        const light = await readContract();
        assert.deepEqual({ background: light.background, color: light.color }, { background: await resolveControlFill(session.page, '#write-submit', '--dcuf-v7-primary-fill'), color: await resolveWriteInk(session.page) });
        assert.equal(light.contrast >= 4.5, true, JSON.stringify(light));

        await session.page.evaluate(() => window.__dcufFixture.toggleDark(true));
        await session.page.waitForTimeout(40);
        const dark = await readContract();
        assert.deepEqual({ background: dark.background, color: dark.color }, { background: await resolveControlFill(session.page, '#write-submit', '--dcuf-v7-primary-fill'), color: await resolveWriteInk(session.page) });
        assert.equal(dark.contrast >= 4.5, true, JSON.stringify(dark));
        assertNoRuntimeErrors(await getMetrics(session.page), session.consoleErrors);
    } finally { await session.close(); }
});

const userscriptUnderTest = await resolveBuiltUserscript();
const userscriptBytes = await readFile(userscriptUnderTest);
const userscriptSha256 = createHash('sha256').update(userscriptBytes).digest('hex').toUpperCase();
const userscriptName = userscriptBytes.toString('utf8').match(/^\/\/\s*@name\s+(.+)$/m)?.[1]?.trim();
const userscriptVersion = userscriptBytes.toString('utf8').match(/^\/\/\s*@version\s+(.+)$/m)?.[1]?.trim();
const metadataTarget = userscriptName === 'DC_UserFilter_Mobile' ? 'mobile'
    : userscriptName === 'DCInside PC User Filter' ? 'pc' : null;
if (metadataTarget !== activeTarget) {
    throw new Error(`Runtime target mismatch: selected ${activeTarget}, metadata ${userscriptName || '<missing>'}`);
}
if (args.has('--require-runtime-under-test')
    && !/[\\/]testbed[\\/]artifacts[\\/]runtime-under-test\.user\.js$/i.test(userscriptUnderTest)) {
    throw new Error(`Runtime guard rejected non-source artifact: ${userscriptUnderTest}`);
}
console.log(`Runtime under test: ${path.resolve(userscriptUnderTest)}`);
console.log(`Runtime SHA-256: ${userscriptSha256}`);

const selected = tests.filter((item) => item.targets.includes(activeTarget)
    && (!selectedGroup || item.group === selectedGroup)
    && (!selectedName || item.name.includes(selectedName))
    && (!excludedName || !item.name.includes(excludedName)));
if (selected.length === 0) throw new Error(`No tests selected for ${activeTarget}`);
const server = await startServer();
const browser = await launchBrowser({ headed });
const browserVersion = browser.version();
let failures = 0;
console.log(`DCUF testbed: ${selected.length} ${activeTarget} tests, ${server.baseUrl}`);
try {
    for (const item of selected) {
        const startedAt = Date.now();
        try {
            server.reset();
            await item.run({ browser, server });
            testResults.push({ name: item.name, group: item.group, status: 'passed', durationMs: Date.now() - startedAt });
            console.log(`PASS ${item.name} (${Date.now() - startedAt}ms)`);
        } catch (error) {
            failures += 1;
            testResults.push({ name: item.name, group: item.group, status: 'failed', durationMs: Date.now() - startedAt, error: error?.stack || String(error) });
            console.error(`FAIL ${item.name} (${Date.now() - startedAt}ms)`);
            console.error(error?.stack || error);
        }
    }
} finally {
    await browser.close();
    await server.close();
}

const artifactDir = path.join(testbedDir, 'artifacts');
await mkdir(artifactDir, { recursive: true });
const resultReport = {
    generatedAt: new Date().toISOString(),
    runtime: { path: path.resolve(userscriptUnderTest), sha256: userscriptSha256, target: activeTarget, version: userscriptVersion },
    browser: { version: browserVersion, executableOverride: process.env.DCUF_BROWSER_PATH || null },
    selection: { group: selectedGroup, filter: selectedName, excludeFilter: excludedName },
    results: testResults
};
await writeFile(path.join(artifactDir, 'test-results-latest.json'), `${JSON.stringify(resultReport, null, 2)}\n`, 'utf8');
if (process.env.DCUF_TESTBED_REPORT) {
    const reportPath = path.resolve(process.env.DCUF_TESTBED_REPORT);
    await mkdir(path.dirname(reportPath), { recursive: true });
    await writeFile(reportPath, `${JSON.stringify(resultReport, null, 2)}\n`, 'utf8');
}
if (performanceReports.length > 0) {
    const artifactPath = path.join(artifactDir, 'performance-latest.json');
    let previous = null;
    try { previous = JSON.parse(await readFile(artifactPath, 'utf8')); } catch { /* first performance run */ }
    const comparisonFields = [
        'wallDurationMs',
        'domNodesAfter',
        'mutationCallbacks',
        'mutationRecords',
        'processedDomNodes',
        'documentSelectorCalls',
        'documentSelectorAllCalls',
        'documentSelectorAllResults',
        'elementSelectorCalls',
        'layoutReadCount',
        'geometryReadCount',
        'timeoutsScheduled',
        'intervalsScheduled',
        'animationFramesScheduled',
        'activeTimeoutsAfter',
        'activeIntervalsAfter',
        'activeAnimationFramesAfter',
        'uidRequests',
        'heapUsedDelta'
    ];
    const comparisons = performanceReports.map((current) => {
        const prior = previous?.reports?.find((item) => item.scenario === current.scenario) || null;
        const deltas = Object.fromEntries(comparisonFields.flatMap((field) => (
            Number.isFinite(current[field]) && Number.isFinite(prior?.[field])
                ? [[field, current[field] - prior[field]]]
                : []
        )));
        return { scenario: current.scenario, hasPrevious: Boolean(prior), deltas };
    });
    await writeFile(artifactPath, `${JSON.stringify({
        generatedAt: new Date().toISOString(),
        previousGeneratedAt: previous?.generatedAt || null,
        reports: performanceReports,
        comparisons
    }, null, 2)}\n`, 'utf8');
    console.log(`Performance report: ${artifactPath}`);
}
if (writeLayoutReports.length > 0) {
    const artifactPath = process.env.DCUF_WRITE_LAYOUT_REPORT
        ? path.resolve(process.env.DCUF_WRITE_LAYOUT_REPORT)
        : path.join(artifactDir, 'write-layout-latest.json');
    await mkdir(path.dirname(artifactPath), { recursive: true });
    let previous = null;
    try { previous = JSON.parse(await readFile(artifactPath, 'utf8')); } catch { /* first write layout run */ }
    const comparisons = writeLayoutReports.map((current) => {
        const prior = previous?.reports?.find((item) => item.variant === current.variant) || null;
        return {
            variant: current.variant,
            hasPrevious: Boolean(prior),
            overflowXDelta: prior ? current.overflowX - prior.overflowX : null,
            domNodesDelta: prior ? current.domNodes - prior.domNodes : null
        };
    });
    await writeFile(artifactPath, `${JSON.stringify({
        generatedAt: new Date().toISOString(),
        previousGeneratedAt: previous?.generatedAt || null,
        reports: writeLayoutReports,
        comparisons
    }, null, 2)}\n`, 'utf8');
    console.log(`Write layout report: ${artifactPath}`);
}

console.log(`Result: ${selected.length - failures} passed, ${failures} failed`);
if (failures > 0) process.exitCode = 1;
