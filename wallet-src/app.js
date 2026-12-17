import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAuth, inMemoryPersistence, setPersistence, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, sendPasswordResetEmail, signInWithCustomToken, onAuthStateChanged, signOut } from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { startRegistration, startAuthentication, browserSupportsWebAuthn } from '@simplewebauthn/browser';
import { firebaseConfig, recaptchaEnterpriseSiteKey, functionsRegion } from '../public-site/firebase-config.js';
import { AssetConnection } from './asset-client.js';
import { parseRequestAmount, requestURI, requestCaption, requestMessage, compareBalances, watchNext, watchLine } from './payment-request.js';
import { networkFor } from '../firebase-wallet/functions/networks.js';
import QRCode from 'qrcode';
import launchPlan from './launch-checklist.json';
import { statusLabels } from './launch-status.js';
import { TRACKER_KEY, RESULTS, resultLabels, byLabels, tabLabels, groupOf, groupLabels, stepKey, looksSecret, cleanRecords, stepState, gateProgress, overview, nextActions, launchOrder, waitingOn, stepIndex, shortStep, gateBlockers, engineeringBrief, reportMarkdown, parseReport, mergeRecords, browserSummary } from './launch-tracker.js';
import { checkConnections } from './connection-checks.js';
import { RELIABILITY_KEY, AUTO_MINUTES, VERDICT as REL_VERDICT, cleanChecks as cleanServiceChecks, recordStatus, recordServerDown, serverDownError, reliabilitySummary, outageLines, msText as relMs, reliabilityMarkdown, briefReliability, reliabilityReportLines, parseReliabilityReport, mergeServiceChecks } from './service-reliability.js';
import { methodLabel, passkeyRows, signInMethods, freshness, idleLeft, minutesText, checkup, summaryText as securitySummary, relativeTime, identityTests, gateTests } from './security-checkup.js';
import { setupSteps, faucetsFor, walletTests, TX_STEPS, txNote, walletTestSummary, swapHint } from './crypto-guide.js';
import { PARTIES, partyStatus, partyLine, outsideBrief, handoffStateText } from './outside-handoff.js';
import { EVIDENCE_KEY, evidenceItems, cleanEvidence, setItem as setEvidenceItem, setReceivedDate, FIRST_DAY as EVIDENCE_FIRST_DAY, evidenceState, partyEvidence, partyEvidenceLine, readyToShare, missingAfterAnswer, missingAttention, evidenceSummary, evidenceReportLines, parseEvidenceReport, mergeEvidence, evidenceArrivals, arrivalLine, arrivalNext } from './outside-evidence.js';
import { OUTSIDE_KEY, CHASE_DAYS, requestId, cleanRequests, setDate as setRequestDate, requestState as outsideRequestState, partyRequests, partyRequestLine, outsideAttention, requestReportLines, parseRequestReport, mergeRequests } from './outside-requests.js';
import { DECISIONS_KEY, DECISIONS, decisionKey, findDecision, cleanAnswers, cleanValue, problems, decisionNote, decisionState, decisionsProgress, decisionRecord, counselSheet, answerText, unsavedFields, DECISION_TIMES_KEY, cleanTimes, decisionReportLines, parseDecisions, mergeDecisions } from './owner-decisions.js';
import { DRILL_KEY, DRILL_STEP, MIN_PEOPLE, STAGES, SCENARIOS, RESULTS as DRILL_RESULTS, findScenario, cleanDrill, startRun, answerStage, currentStage, runSummary, drillNote, drillRecord, finishRun, parsePeople, cleanFollowUp, followUpList, followUpProgress, setFollowUpDone, followUpText, drillReportLines, parseDrillReport, mergeDrills } from './incident-drill.js';
import { checkTransaction, isSettled, STATUS_LABELS as TX_LABELS, waitingItems, autoCheckDue, batchSummary, AUTO_CHECK_MS, findReplacement, REPLACEMENT_KINDS, canFindReplacement, lookupFacts, lookupNext, findByNonce, parseNonceSearch, offersNonceSearch, walletQueue, queuePageItems, queueSummary, pageMatch, queueAutoDue, queueChange } from './tx-tracker.js';
import { setMainnetPolicy, mainnetPolicy, canTransact } from './mainnet-policy.js';
import { reconcile, reconcileReport, STATE_TEXT as RC_STATE, historyRetry, retryText } from './reconcile.js';
import { REGISTER_KEY, REASONS as RC_REASONS, reasonLabel, cleanRegister, addSubmitted, markKnown, unmark, forNetwork, registerSummary, settledChange, recordOutcome, lastSubmitted, checkedCount, registerReportLines, parseRegisterReport, mergeRegisters, networkName as registerNetwork } from './pilot-register.js';
import { readPortfolio, readHistory, readReferencePrices, readServiceStatus } from './public-reads.js';
import { summarize, perDay, perWeek, trendText, filterRecords, toCSV, summaryText, isTestAddress } from './waitlist-insights.js';
import { collectDates, datesHeadline, datesText, datesIcs, KINDS as DATE_KINDS } from './owner-dates.js';
import { todayBrief, briefText, lastSentStatus } from './today-brief.js';
import { VISIT_KEY, snapshot as visitSnapshot, startVisit, touchVisit, markSeen, sinceLastVisit, sinceHeadline, sinceText, agoLabel, daysText } from './last-visit.js';
import { progressUpdate, updateMarkdown, updateHeadline, PERIODS as UPDATE_PERIODS } from './progress-update.js';
import { launchHistory, historyHeadline, historyMarkdown, weekTitle, weekCount, entryLabel, undatedLine, WHO as HISTORY_WHO, whoLabels } from './launch-history.js';
import { PRIVACY_KEY, OUTCOMES as PR_OUTCOMES, typeLabel, outcomeLabel, defaultOutcome, localToday, cleanLog, addRequest, answerRequest, reopenRequest, removeRequest, requestState, logSummary, logMarkdown, privacyAttention, TARGET_DAYS, DUE_SOON_DAYS, privacyReportLines, parsePrivacyReport, mergePrivacyLogs } from './privacy-requests.js';
import { SESSION_KEY, LENGTHS, NEEDS, needShort, planSession, cleanSession, startSession, sessionProgress, planMarkdown, sessionSummary } from './test-session.js';
import { TIMING_KEY, sessionTimings, cleanTimings, addTimings, measuredTimes, estimateCorrections, paceRatio, timingLines, correctionsMarkdown, launchPace, daysAgo, minutesText as durationText, timingReportLines, parseTimingReport, mergeTimings, KEEP_PER_TEST as KEEP_TIMES } from './test-timing.js';
import { pilotReadiness, approvalMarkdown, GROUPS as PILOT_GROUPS, cleanPrice, ethFor } from './pilot-readiness.js';
import { SITUATIONS, URGENCY, LINKS, supportContext, replyTarget, replyText, matchMessage, playbookMarkdown } from './support-playbook.js';
import { TALLY_KEY, cleanTally, logRequest, removeRequest as removeTallyRequest, clearTally, setAgain, markExplained, tallySummary, tallyMarkdown, briefSupport, tallyReportLines, parseTallyReport, mergeTallies } from './support-tally.js';
import { ROLLBACK_KEY, TRIGGERS, STEPS, REOPEN_CHECKS, OUTCOMES, MAX_NOTE, cleanLog as cleanRollbackLog, startRollback, markStep, unmarkStep, setCheck, closeOptions, closeRollback, removePast, rollbackProgress, briefRollback, rollbackMarkdown, durationText as rbDuration, rollbackReportLines, parseRollbackReport, mergeRollbacks, rollbackDate } from './rollback-log.js';
import { EMERGENCY_KEY, emergencyPlan, planState, planHeadline, sheetFreshness, sheetMarkdown, recordSheet, cleanEmergency, emergencyAttention } from './emergency-plan.js';
import { ACCESS_KEY, ACCESS_SERVICES, REVIEW_DAYS as ACCESS_DAYS, cleanReview, updateService, accessSummary, accessCheck, accessSummaryText, accessReportLines, parseAccessReport, mergeAccessReviews, localToday as accessToday } from './access-review.js';
import { checkRecipient, poisoningSuspects, suspectSet } from './address-check.js';
import { readRecipient, describeActivity, nameOffer, activityKey, pasteCheckDue, ACTIVITY_FRESH_MS, readOwnBlock, ownBlockNotice, ownBlockAge } from './recipient-activity.js';
import { readSwapResult, swapRows, swapStep, swapEvidence, swapEvidenceNote, looksLikeSwap } from './swap-result.js';
import { readFees, feeCosts, feeHeadline, pilotLine, costLine, coverCount, feeMarkdown, addReading as addFeeReading, feeTrend, trendText as feeTrendText, readingAge as feeAge, gweiText, ethText as feeEth, GAS_KEY, cleanMeasured, addMeasured, measuredSummary, pilotKeep, usdFor as feeUsd, usdText as feeUsdText } from './fee-check.js';
import { readPermissions, describePermission, permissionsHeadline, permissionTargets, cleanSpenders, addSpender, removeSpender, isApprovalCall, readingAge, revokeEvidence, evidenceNote, SPENDERS_KEY, allowanceState } from './spend-permissions.js';
import { parseTokenInput, readToken, tokenVerdict, tokenText, exampleFacts, LEVELS as TC_LEVELS } from './token-check.js';
import { parseTxInput, readTransaction, explainTransaction, txText, exampleTransaction, callRequestText, LEVELS as XC_LEVELS } from './tx-explain.js';
import { explainRequest, explainMarkdown, checkSignature, proofMessage, cleanDecimals, universalExample, universalV4Example } from './sign-check.js';
import { bookEntries, entryNote, addWallet, forgetWallet, restoreWallet, bookText, BOOK_SHOWN, networkWarning, NETWORK_NAMES, networkSuggestions, suggestionText, setWalletNetwork } from './address-book.js';
import { cleanTransfers, filterTransfers, isFiltered, totals as historyTotals, byMonth, counterparties, cleanLabels, setLabel, labelOf, historyCSV, csvName as historyCsvName, summaryText as historySummary, feeReport, feesCSV, feesCsvName, feeSummaryLines } from './history-tools.js';
import { OUTREACH_KEY, cleanOutreach, entryFor as outreachEntry, markInvited, markFollowedUp, markAnswer, undoLast as outreachUndo, inviteState, outreachSummary, nextToInvite, trackedElsewhere, outreachHeadline, outreachAttention, outreachReport, outreachReportLines, parseOutreachReport, mergeOutreach } from './pilot-outreach.js';
import { EMAIL_KEY, draftEmail, draftHeadline, cleanTermsUrl, cleanSignoff, cleanEmailSettings } from './pilot-email.js';
import { pilotList, inviteCSV, decidedPilot, openStopRequests, pilotSummary, headline as pilotHeadline, cleanSize, cleanCode, DEFAULT_SIZE as PILOT_DEFAULT } from './pilot-invites.js';
import { buildIndex as buildFindIndex, search as findSearch, highlight as findHighlight, resultLabel as findLabel, countLine as findCountLine, moveActive as findMove, cleanQuery as findClean, KIND_LABELS as FIND_KINDS, TAB_NAMES as FIND_TABS } from './workspace-search.js';
import { launchChips, walletChips, securityChips, waitlistChips, guideItems, activeIndex, itemLabel, GUIDE_TABS, cleanResume, rememberPart, resumeTarget } from './section-guide.js';
import { addressFlags, checkCounts, matchesCheck, checkSummaryLine, testSignupCheck, findRemoveNote, removalRecheck, findRemoveResult, accessReply, deletionReply, CHECKS } from './waitlist-care.js';
import { readWalletHealth, walletHealth, healthAge, healthText, cleanAcks as cleanUpgradeAcks, acknowledge as ackUpgrade, unacknowledge as unackUpgrade, ACK_KEY as UPGRADE_ACK_KEY, shortAddr as healthShort, MEMO_KEY as HEALTH_MEMO_KEY, cleanHealthMemos, rememberHealth, briefHealth, problemWords } from './wallet-health.js';

const $ = selector => document.querySelector(selector);
const setText = (id, text) => { $(id).textContent = text; };
const show = (id, visible) => { $(id).hidden = !visible; };
let auth, api, session, connection, challenge, review, pendingHash;
let swapQuote = null, actionReview = null, checkoutReady = false, checkoutId = null;
const journal = new Map();
// Recipient check: network facts per network+address and the address the name offer is for (this page session only).
const recipientFacts = new Map();
// Addresses already checked automatically after a paste (network:address), so each is read at most once per session.
const recipientAuto = new Set();
let recipientPasted = false;
const RCPT_AUTO_KEY = 'fynx.owner.recipientAutoCheck';
let recipientAutoOn = true;
try { recipientAutoOn = localStorage.getItem(RCPT_AUTO_KEY) !== 'off'; } catch { recipientAutoOn = true; }
let nameOfferFor = '';
let lookupEntry = null; // the transaction last looked up by ID in the Track card (see renderLookup)
// Saved wallets you said "Not now" to for a network note (Crypto tools → Send): open page only, cleared on sign-out.
const bookDismissed = new Set();
let queueEntry = null; // the wallet last checked in "Check the wallet's numbers" (see renderQueue)
const selectedNetwork = () => networkFor(Number($('#network-choice').value));
let ethPrice = null; // ETH price from the price service, this page only (see setEthPrice)
let generation = 0, verifiedAddress = null, busy = false, lastActivity = Date.now();
let dashboardFrame = null, dashboardLoading = false, dashboardTimer;
let waitlistCursor = null, waitlistEmail = '', waitlistTotal = 0;
const waitlistRecords = new Map();
let waitlistPeriod = 'day', waitlistLoadingAll = false, waitlistFlags = new Map(), removedTest = null;
const providers = new Map();
let signInInfo = null;
let lastBalances = { eth: null, usdc: null };
// The connected wallet's own place on USDC's block list, read with the balances (Step 2); key = network:address.
let ownBlock = null;
// Spending permissions card: the last reading (network + wallet it belongs to) and the saved addresses to check.
let permReading = null, permReadingAt = 0, permBusy = false;
// Network fee check card: the last reading (network + wallet it belongs to) and this page's readings for the trend.
let feeReading = null, feeHistory = [], feeBusy = false, baseFeeReading = null;
// Gas the owner's own confirmed transactions really used (fee-check.js "Measured gas"): this browser only.
let measuredFees = [];
// Account security → Wallet health: the last read-only check of the connected wallet (this page only) and the owner's
// own "I set this upgrade up myself" confirmations (this browser only: network, wallet, upgrade contract, day).
let walletCheck = null, upgradeAcks = {};
try { upgradeAcks = cleanUpgradeAcks(JSON.parse(localStorage.getItem(UPGRADE_ACK_KEY) || '{}')); } catch { upgradeAcks = {}; }
// The last wallet-check result per network and wallet (short address, verdict, counts, check ids; no amounts), so
// Today and the emergency plan can show it after a reload.
let healthMemos = [];
try { healthMemos = cleanHealthMemos(JSON.parse(localStorage.getItem(HEALTH_MEMO_KEY) || '[]')); } catch { healthMemos = []; }
function saveHealthMemos() { try { if (healthMemos.length) localStorage.setItem(HEALTH_MEMO_KEY, JSON.stringify(healthMemos)); else localStorage.removeItem(HEALTH_MEMO_KEY); } catch { /* kept for this page only */ } }
function saveUpgradeAcks() { try { if (Object.keys(upgradeAcks).length) localStorage.setItem(UPGRADE_ACK_KEY, JSON.stringify(upgradeAcks)); else localStorage.removeItem(UPGRADE_ACK_KEY); } catch { /* kept for this page only */ } }
try { measuredFees = cleanMeasured(JSON.parse(localStorage.getItem(GAS_KEY) || '[]')); } catch { measuredFees = []; }
function saveMeasuredFees() { try { if (measuredFees.length) localStorage.setItem(GAS_KEY, JSON.stringify(measuredFees)); else localStorage.removeItem(GAS_KEY); } catch { /* kept for this page only */ } }
// Pilot support tally (Launch readiness → Pilot support playbook); declared early because Pilot go / no-go reads it.
let supportTally;
try { supportTally = cleanTally(JSON.parse(localStorage.getItem(TALLY_KEY) || 'null')); } catch { supportTally = cleanTally(null); }
let rollbackLog;
// Service reliability (Your services): every services check kept in this browser (times, fixed states, ms only).
const SVC_AUTO_KEY = 'fynx-owner-service-auto-v1';
let serviceLog, svcAuto = false, svcAutoTimer = 0, svcAutoLast = 0, svcPeriod = 7;
try { serviceLog = cleanServiceChecks(JSON.parse(localStorage.getItem(RELIABILITY_KEY) || 'null')); } catch { serviceLog = cleanServiceChecks(null); }
try { svcAuto = localStorage.getItem(SVC_AUTO_KEY) === 'on'; } catch { svcAuto = false; }
try { rollbackLog = cleanRollbackLog(JSON.parse(localStorage.getItem(ROLLBACK_KEY) || 'null')); } catch { rollbackLog = cleanRollbackLog(null); }
let tallyStatus = '';
function saveSupportTally() {
  try { if (supportTally.entries.length || Object.keys(supportTally.cleared).length || Object.keys(supportTally.gone || {}).length) localStorage.setItem(TALLY_KEY, JSON.stringify(supportTally)); else localStorage.removeItem(TALLY_KEY); }
  catch { tallyStatus = 'This browser blocked saving. The tally lasts until you close the page.'; }
}
let spenders = (() => { try { return cleanSpenders(JSON.parse(localStorage.getItem(SPENDERS_KEY) || '{}')); } catch { return {}; } })();
let autoLastRun = null, autoRunning = false;
let queueAutoLast = null, queueAutoRunning = false; // "Check the wallet's numbers" automatic re-check
// Section guide state (declared early: renders anywhere in this file schedule the guide).
let guideFrame = 0, guideScrollFrame = 0;
// Find in workspace state (declared early: sign-out clears it from anywhere). The query is never stored.
let findResults = [], findActive = -1;
const RESUME_KEY = 'fynx-owner-sections-v1';
let resumeParts = (() => { try { return cleanResume(JSON.parse(localStorage.getItem(RESUME_KEY) || '{}')); } catch { return {}; } })();
function selectTab(name) {
  const leaving = visibleGuideTab();
  if (leaving && leaving !== name) rememberActivePart(leaving);
  for (const tab of document.querySelectorAll('[data-tab]')) tab.setAttribute('aria-selected', String(tab.dataset.tab === name));
  for (const panel of document.querySelectorAll('.panel')) panel.hidden = panel.id !== `tab-${name}`;
  setText('#workspace-status', '');
  if (name === 'dashboard') renderTodayBrief();
  if (name === 'security') renderSecurity();
  if (name === 'registrations') { renderWaitlistTests(); renderPrivacyLog(); renderPilotEmail(); }
  if (name === 'wallet') { renderCryptoSetup(); renderCryptoTests(); }
  if (name === 'launch') renderPilotGate(); // the switch, register and sign-in facts may have changed on other tabs
  scheduleGuide();
  if (leaving !== name) resumePart(name);
}
function clearDashboard() {
  clearTimeout(dashboardTimer);
  dashboardFrame?.remove(); dashboardFrame = null; dashboardLoading = false;
  $('#dashboard-container').replaceChildren();
  setText('#dashboard-status', ''); show('#retry-dashboard', false);
}
async function loadDashboard() {
  if (!session || dashboardLoading || dashboardFrame) return;
  const expected = generation;
  dashboardLoading = true;
  setText('#dashboard-status', 'Loading your dashboard…'); show('#retry-dashboard', false);
  try {
    const result = await api({ action: 'dashboard' });
    if (expected !== generation || !session || !auth.currentUser) return;
    if (typeof result.html !== 'string' || !result.html.startsWith('<!doctype html>')) throw new Error('Dashboard unavailable. Please try again.');
    const frame = document.createElement('iframe');
    frame.title = 'FYNX Finance World Wallet interactive dashboard'; frame.className = 'dashboard-frame';
    // Opaque origin: the preview cannot read the owner DOM, Firebase tokens, storage, or wallet provider.
    frame.setAttribute('sandbox', 'allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox');
    frame.referrerPolicy = 'no-referrer'; frame.srcdoc = result.html;
    dashboardFrame = frame; $('#dashboard-container').append(frame);
    dashboardTimer = setTimeout(() => {
      if (expected !== generation || dashboardFrame !== frame) return;
      clearDashboard();
      setText('#dashboard-status', 'The dashboard did not open. Refresh this page to load the latest version, then sign in again.');
      show('#retry-dashboard', true);
    }, 15000);
  } catch (error) {
    if (expected !== generation) return;
    setText('#dashboard-status', errorMessage(error)); show('#retry-dashboard', true);
  } finally { if (expected === generation) dashboardLoading = false; }
}
window.addEventListener('message', event => {
  if (!session || !dashboardFrame || event.source !== dashboardFrame.contentWindow || event.origin !== 'null') return;
  const type = event.data?.type;
  if (type === 'fynx-dashboard:ready') { clearTimeout(dashboardTimer); setText('#dashboard-status', ''); }
  if (['fynx-dashboard:activity', 'fynx-dashboard:navigate', 'fynx-dashboard:wallet', 'fynx-dashboard:launch'].includes(type) && !recordActivity()) return;
  if (type === 'fynx-dashboard:wallet') selectTab('wallet');
  if (type === 'fynx-dashboard:launch') selectTab('launch');
});
$('#retry-dashboard').addEventListener('click', loadDashboard);
function errorMessage(error) {
  const code = String(error.code || '');
  if (code === '4001' || code.includes('ACTION_REJECTED') || code.includes('popup-closed') || error.name === 'NotAllowedError') return 'Request cancelled. Nothing was approved.';
  if (code.includes('auth/invalid-credential') || code.includes('auth/wrong-password') || code.includes('auth/user-not-found')) return 'Sign-in failed. Check your email and password or use Google.';
  if (code.includes('popup-blocked')) return 'Your browser blocked Google sign-in. Allow the popup and try again.';
  if (code.includes('too-many') || code.includes('resource-exhausted')) return 'Too many attempts. Please wait before trying again.';
  if (/OutOfFunds|insufficient funds/i.test(error.message || '')) return 'Not enough ETH for this operation and its network fee. Add test ETH on the selected test network.';
  if (/execution reverted|revert/i.test(error.message || '')) return 'The network could not simulate this operation. Check balances and any required approval, then request a new quote.';
  if (code.startsWith('auth/')) return 'Sign-in could not be completed. Try again or use another sign-in method.';
  return error.message || 'The operation could not be confirmed. Please try again.';
}
async function run(button, work, target = '#workspace-status') {
  if (busy) return;
  busy = true;
  if (button) button.disabled = true;
  setText(target, '');
  const expected = generation;
  const checkSession = () => { if (expected !== generation) throw new Error('Your session changed. Sign in again.'); };
  try { await work(checkSession); }
  catch (error) { if (expected === generation) setText(target, errorMessage(error)); }
  finally { busy = false; if (button) button.disabled = false; updateWalletControls(); }
}
function addProvider(id, name, provider) {
  if (!provider?.request || providers.has(id)) return;
  providers.set(id, provider);
  if (providers.size === 1) $('#wallet-choice').replaceChildren();
  const option = document.createElement('option'); option.value = id; option.textContent = String(name).slice(0, 80);
  $('#wallet-choice').append(option);
}
window.addEventListener('eip6963:announceProvider', event => {
  const data = event.detail;
  if (typeof data?.info?.uuid === 'string' && data.info.uuid.length <= 100) addProvider(data.info.uuid, data.info.name || 'Browser wallet', data.provider);
});
window.dispatchEvent(new Event('eip6963:requestProvider'));
setTimeout(() => { if (!providers.size && window.ethereum) addProvider('injected', 'Browser wallet', window.ethereum); if (!providers.size) $('#wallet-choice').options[0].textContent = 'No wallet found. Open a wallet extension.'; }, 600);
function clearWallet() {
  verifiedAddress = null; challenge = null; review = null; swapQuote = null; actionReview = null;
  recipientFacts.clear(); recipientAuto.clear(); recipientPasted = false; setText('#rcpt-net-status', '');
  connection?.cancelAction();
  for (const id of ['#receive-qr', '#swap-quote', '#action-review', '#checkout-link']) show(id, false);
  try { clearPaymentWatch(); setText('#receive-caption', ''); } catch { /* runs again once the page has loaded */ }
  checkoutId = null; $('#check-provider-order').disabled = true; setText('#fiat-order-status', '');
  $('#checkout-link').removeAttribute('href');
  $('#quote-details').replaceChildren(); $('#action-details').replaceChildren();
  setText('#token-balance', '— USDC'); setText('#receive-network', '');
  pendingHash = null; setText('#transaction-status', ''); show('#transaction-link', false); show('#check-receipt', false);
  show('#signing-review', false); show('#transfer-review', false);
  try { clearTokenCheck(false); } catch { /* runs again once the page has loaded */ }
  try { clearTxCheck(false); } catch { /* runs again once the page has loaded */ }
  setText('#signing-message', ''); $('#transfer-details').replaceChildren();
  setText('#wallet-address', 'No wallet connected'); setText('#receive-address', 'Connect and verify your wallet first.');
  setText('#wallet-balance', '— test ETH'); lastBalances = { eth: null, usdc: null }; ownBlock = null; renderOwnBlock();
  permReading = null; permReadingAt = 0; try { renderPermissions(); } catch { /* runs again once the page has loaded */ }
  feeReading = null; try { renderFees(); } catch { /* runs again once the page has loaded */ }
  walletCheck = null;
  setText('#wallet-proof', session?.wallet ? `Previously linked: ${session.wallet.address}. Connect again to prove current control.` : 'A connection alone does not prove wallet ownership.');
  updateWalletControls();
}
function clearPrivateWorkspace() {
  clearTimeout(idleTimer);
  journal.clear(); bookDismissed.clear(); lookupEntry = null; $('#lookup-result').replaceChildren(); show('#lookup-result', false); queueEntry = null; $('#queue-result').replaceChildren(); show('#queue-result', false); $('#queue-wallet').value = ''; setText('#queue-status', ''); $('#transaction-journal').replaceChildren(); $('#tx-auto').checked = false; autoLastRun = null; setText('#tx-auto-status', ''); show('#tx-batch', false); setText('#lookup-status', ''); setText('#provider-message', ''); checkoutReady = false;
  session = null; connection?.close(); connection = null; clearWallet(); clearDashboard();
  waitlistCursor = null; waitlistEmail = ''; waitlistTotal = 0; waitlistRecords.clear();
  $('#waitlist-rows').replaceChildren(); $('#passkey-list').replaceChildren(); clearWaitlistInsights(); clearSecurity();
  for (const d of DECISIONS) discardDrafts.add(decisionKey(d)); renderDecisions(); clearReportImport();
  ethPrice = null; feeHistory = []; baseFeeReading = null;
  clearServices(); clearPortfolio(); clearMainnet(); clearSupportFinder(); clearFind(); clearSignCheck(); clearTokenCheck(true); clearTxCheck(true);
  $('#connection-results').replaceChildren(); setText('#connection-status', '');
  $('#waitlist-search').reset(); $('#send-form').reset(); $('#password').value = '';
  setText('#waitlist-count', 'Load registrations to see the latest entries.'); show('#more-waitlist', false);
  setText('#account-name', ''); setText('#transaction-status', ''); setText('#workspace-status', '');
  $('#transaction-link').removeAttribute('href'); show('#transaction-link', false); show('#check-receipt', false); pendingHash = null;
  show('#workspace', false); show('#signin', true);
}
function updateWalletControls() {
  try { renderRecipientCheck(); } catch { /* runs again once the page has finished loading */ }
  try { renderWalletHealth(); } catch { /* runs again once the page has finished loading */ }
  try { renderTokenConnect(); } catch { /* runs again once the page has finished loading */ }
  try { renderTxConnect(); } catch { /* runs again once the page has finished loading */ }
  const connected = !!connection?.address && !!session;
  $('#verify-wallet').disabled = busy || !connected;
  for (const id of ['#refresh-balance', '#copy-address', '#review-transfer', '#copy-request', '#watch-payment']) $(id).disabled = busy || !verifiedAddress || connection?.address !== verifiedAddress;
  $('#download-qr').disabled = busy || $('#receive-qr').hidden;
  const verified = !!verifiedAddress && connection?.address === verifiedAddress && !!session;
  const canSend = verified && canTransact(connection.network);
  $('#review-transfer').disabled = busy || !canSend;
  $('#quote-swap').disabled = busy || !verified || !connection?.network.router;
  $('#prepare-swap').disabled = busy || !canSend || !swapQuote || !connection?.network.testnet;
  $('#revoke-allowance').disabled = busy || !canSend || !connection?.network.router;
  $('#lookup-transaction').disabled = busy || !verified;
  for (const b of document.querySelectorAll('#transaction-journal .tx-check, #transaction-journal .tx-find, #lookup-result .tx-check, #lookup-result .tx-find, #nonce-go')) b.disabled = busy || !connection?.address;
  if ($('#nonce-mine')) $('#nonce-mine').disabled = !connection?.address;
  $('#queue-go').disabled = busy || !connection?.address; $('#queue-mine').disabled = !connection?.address;
  if (connection?.address && $('#sp-status').textContent.startsWith('Connect your wallet')) setText('#sp-status', 'Press Check permissions to read what this wallet has allowed.');
  $('#sp-check').disabled = busy || permBusy || !connection?.address; $('#sp-add').disabled = busy || permBusy;
  $('#fc-check').disabled = busy || feeBusy || !connection?.address;
  for (const b of document.querySelectorAll('#queue-result .queue-find, #queue-result .tx-check, #queue-number-go')) b.disabled = busy || !connection?.address;
  $('#tx-check-all').disabled = busy || autoRunning || !connection?.address || !waitingItems(journal.values(), selectedNetwork().id).length;
  $('#create-checkout').disabled = busy || !verified || !checkoutReady || connection?.network.id !== 11155111;
  $('#network-choice').disabled = busy;
  show('#unlink-wallet', !!session?.wallet);
  let network = connection?.network || null; if (!network) { try { network = selectedNetwork(); } catch { network = {}; } }
  const hint = swapHint(network, { verified }), hintBox = $('#swap-hint');
  if (hintBox.textContent !== hint.text) hintBox.textContent = hint.text;
  hintBox.className = `swap-hint is-${hint.state}`;
  renderCryptoSetup();
}
async function refreshSession() {
  const expected = generation;
  const result = await api({ action: 'session' });
  if (expected !== generation || !auth.currentUser) throw new Error('Your session changed. Sign in again.');
  if (session?.wallet?.address !== result.wallet?.address) clearPortfolio();
  session = result; setMainnetPolicy(null); renderMainnet(); renderPasskeys(); updateWalletControls();
  renderLaunch(); // the emergency plan's dates and next steps depend on the signed-in account
  if (svcAuto && !svcAutoTimer) scheduleServiceAuto();
}
function renderPasskeys() {
  scheduleGuide();
  const list = $('#passkey-list'); list.replaceChildren();
  const rows = passkeyRows(session?.passkeys);
  for (const key of rows) {
    const row = document.createElement('div'); row.className = 'list-row';
    const name = document.createElement('span'), title = document.createElement('strong'), when = document.createElement('small');
    title.textContent = key.label; when.textContent = ` · added ${key.added}${key.ago ? ` (${key.ago})` : ''}`; name.append(title, when);
    const remove = document.createElement('button'); remove.className = 'text-button'; remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${key.label}`);
    remove.addEventListener('click', () => run(remove, async () => {
      const others = signInMethods({ providers: providerIds(), passkeys: [] });
      const warning = rows.length === 1 ? `This is your only passkey. You will still be able to sign in with ${others.join(' or ') || 'your other sign-in method'}. Remove it?` : `Remove ${key.label}? Keep Google or email access available.`;
      if (!window.confirm(warning)) return; await api({ action: 'passkey-remove', id: key.id }); await refreshSession(); setText('#workspace-status', 'Passkey removed.');
    }));
    row.append(name, remove); list.append(row);
  }
  if (!rows.length) list.textContent = 'No passkeys added yet.';
  renderSecurity();
}
// Account security checkup: computed from the signed-in account and session in this browser only.
const providerIds = () => (auth?.currentUser?.providerData || []).map(p => p?.providerId).filter(Boolean);
async function readSignInInfo() {
  const user = auth?.currentUser; if (!user) { signInInfo = null; return; }
  try {
    const token = await user.getIdTokenResult();
    if (auth.currentUser === user) signInInfo = { provider: token.signInProvider || '', authTime: Date.parse(token.authTime) || 0 };
  } catch { if (auth.currentUser === user) signInInfo = { provider: '', authTime: 0 }; }
}
function clearSecurity() {
  signInInfo = null;
  for (const id of ['#sec-checks', '#sec-signin', '#sec-methods', '#sec-tests', '#sec-score']) $(id).replaceChildren();
  setText('#sec-status', ''); setText('#sec-tests-count', '');
  for (const id of ['#ep-list', '#ep-score']) $(id).replaceChildren();
  for (const id of ['#ep-headline', '#ep-sheet-state', '#ep-preview', '#ep-status']) setText(id, '');
  emergencyOpen.clear();
}
function securityState() {
  const user = auth?.currentUser;
  const providers = providerIds(), passkeys = session?.passkeys || [];
  return { user, providers, passkeys, result: checkup({ emailVerified: !!user?.emailVerified, providers, passkeys, wallet: session?.wallet, access: accessCheck(accessSummary(accessReview, accessToday())) }), methods: signInMethods({ providers, passkeys }) };
}
function securityFix(fix) {
  if (fix === 'wallet') { selectTab('wallet'); window.scrollTo(0, 0); return; }
  if (fix === 'access') { openAccessService(accessSummary(accessReview, accessToday()).attention[0]?.service.id); return; }
  const button = $('#add-passkey'); button.scrollIntoView({ block: 'center' }); button.focus({ preventScroll: true });
}
function renderSecurityTimes() {
  if (!session || $('#tab-security').hidden) return;
  const dl = $('#sec-signin'); dl.replaceChildren();
  const user = auth?.currentUser, now = Date.now(), fresh = freshness(signInInfo?.authTime, now);
  const rows = [
    ['Signed in with', signInInfo?.provider ? methodLabel(signInInfo.provider) : 'Checking…'],
    ['Signed in', signInInfo?.authTime ? `${new Date(signInInfo.authTime).toLocaleString()} (${relativeTime(signInInfo.authTime, now)})` : 'Unknown'],
    ['Security changes', fresh.fresh ? `Allowed for ${minutesText(fresh.leftMs)} more` : 'Sign out and in again first (sign-in is older than 5 minutes)'],
    ['Automatic sign-out', `In ${minutesText(idleLeft(lastActivity, now))} without activity`],
    ['Account created', user?.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Unknown'],
  ];
  for (const [term, value] of rows) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = term; dd.textContent = value; if (term === 'Security changes') dd.className = fresh.fresh ? 'sec-ok' : 'sec-warn'; dl.append(dt, dd); }
  setText('#passkey-fresh', fresh.fresh ? `You can add or remove a passkey for ${minutesText(fresh.leftMs)} more. After that, sign out and sign in again. Keep Google or email access as a backup.` : 'Your sign-in is more than five minutes old: sign out and sign in again before adding or removing a passkey. Keep Google or email access as a backup.');
}
function renderSecurity() {
  if (!session || $('#tab-security').hidden) return;
  const { result, methods, providers, passkeys } = securityState();
  const score = $('#sec-score'); score.replaceChildren();
  const num = document.createElement('strong'), of = document.createElement('span');
  num.textContent = `${result.done}/${result.total}`; of.textContent = result.done === result.total ? 'all checks done' : 'checks done';
  score.append(num, of); score.setAttribute('aria-label', `${result.done} of ${result.total} security checks done`);
  score.className = `sec-score ${result.done === result.total ? 'is-done' : ''}`;
  const list = $('#sec-checks'); list.replaceChildren();
  for (const c of result.checks) {
    const li = document.createElement('li'); li.className = `sec-check is-${c.state}`;
    const mark = document.createElement('span'); mark.className = 'sec-mark'; mark.setAttribute('aria-hidden', 'true'); mark.textContent = c.state === 'done' ? '✓' : c.state === 'info' ? 'i' : '!';
    const body = document.createElement('div'), title = document.createElement('strong'), detail = document.createElement('p');
    title.textContent = `${c.title}${c.state === 'todo' ? ' — to do' : ''}`; detail.textContent = c.detail; body.append(title, detail);
    if (c.fix) { const b = document.createElement('button'); b.type = 'button'; b.className = 'text-button'; b.textContent = c.fix === 'wallet' ? 'Open Crypto tools ↗' : c.fix === 'access' ? 'Go to the access review ↓' : 'Go to Add a passkey ↓'; b.addEventListener('click', () => securityFix(c.fix)); body.append(b); }
    li.append(mark, body); list.append(li);
  }
  const ways = $('#sec-methods'); ways.replaceChildren();
  const all = [['Google', providers.includes('google.com')], ['Email & password', providers.includes('password')], [passkeys.length ? (passkeys.length === 1 ? '1 passkey' : `${passkeys.length} passkeys`) : 'Passkey', passkeys.length > 0]];
  for (const [label, on] of all) { const li = document.createElement('li'); li.className = on ? 'is-on' : 'is-off'; li.textContent = `${on ? '✓' : '—'} ${label}${on ? '' : ' · not set up'}`; ways.append(li); }
  renderSecurityTests();
  renderWalletHealth();
  renderAccessReview();
  renderEmergencyPlan();
  renderSecurityTimes();
  scheduleGuide();
}
// Wallet health (Account security): read-only checks of the connected wallet on its current network.
function walletCheckFor() {
  const f = walletCheck?.facts;
  return f && connection?.address && f.address === connection.address.toLowerCase() && f.chainId === Number(connection.network?.id) ? walletCheck : null;
}
function walletHealthState() {
  const saved = walletCheckFor();
  return saved ? { saved, result: walletHealth(saved.facts, saved.network, { acks: upgradeAcks, measured: measuredFees }) } : { saved: null, result: null };
}
const HEALTH_LINKS = {
  emergency: ['Open the emergency plan ↓', () => jumpToSection('#emergency-plan')],
  track: ['Open Track in Crypto tools ↗', () => { selectTab('wallet'); scrollToCard('#track-card'); }],
  guide: ['Get free test ETH (Test guide) ↗', () => { selectTab('wallet'); scrollToCard('#crypto-guide'); }],
  fees: ['Open Network fees ↗', () => { selectTab('wallet'); scrollToCard('#fee-card'); }],
};
function renderWalletHealth() {
  const connected = !!connection?.address && !!session;
  $('#wh-check').disabled = busy || !connected;
  show('#wh-connect', !connected);
  const { saved, result } = walletHealthState();
  $('#wh-copy').disabled = !result;
  const score = $('#wh-score'), list = $('#wh-checks'), line = $('#wh-headline');
  score.replaceChildren(); list.replaceChildren(); line.className = 'ar-summary-line';
  const num = document.createElement('strong'), of = document.createElement('span');
  if (!result) {
    num.textContent = '—'; of.textContent = 'not checked'; score.append(num, of); score.className = 'sec-score';
    score.setAttribute('aria-label', 'Wallet health not checked yet');
    setText('#wh-headline', connected ? `Ready to check ${healthShort(connection.address)} on ${connection.network.name}.` : 'Connect your wallet in Crypto tools, then press Check my wallet.');
    setText('#wh-when', ''); $('#wh-check').textContent = 'Check my wallet';
    renderHealthKept();
    return;
  }
  const kept = rememberHealth(healthMemos, saved.facts, result, saved.network);
  if (JSON.stringify(kept) !== JSON.stringify(healthMemos)) { healthMemos = kept; saveHealthMemos(); renderHealthKept(); try { renderTodayBrief(); renderEmergencyPlan(); } catch { /* drawn once the page has loaded */ } }
  num.textContent = `${result.good}/${result.scored}`; of.textContent = result.verdict === 'good' ? 'all fine' : 'checks fine';
  score.append(num, of); score.className = `sec-score ${result.verdict === 'good' ? 'is-done' : result.verdict === 'bad' ? 'is-bad' : ''}`;
  score.setAttribute('aria-label', `${result.good} of ${result.scored} wallet checks fine`);
  line.classList.add(`is-${result.verdict}`);
  setText('#wh-headline', `${result.title} · ${healthShort(saved.facts.address)} on ${saved.network.name}`);
  for (const c of result.checks) {
    const li = document.createElement('li'); li.className = `sec-check is-${c.state === 'good' ? 'done' : c.state === 'warn' ? 'todo' : c.state}`;
    const mark = document.createElement('span'); mark.className = 'sec-mark'; mark.setAttribute('aria-hidden', 'true'); mark.textContent = { good: '✓', warn: '!', bad: '✗', info: 'i' }[c.state];
    const body = document.createElement('div'), title = document.createElement('strong'), detail = document.createElement('p');
    title.textContent = c.title; detail.textContent = c.detail; body.append(title, detail);
    const actions = document.createElement('div'); actions.className = 'wh-actions';
    const button = (label, onClick) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'text-button'; b.textContent = label; b.addEventListener('click', onClick); actions.append(b); };
    if (c.action === 'ack') {
      button('I set this up myself', () => {
        if (!confirm('Only confirm this if you switched on the smart-account upgrade yourself in your wallet app. If you are not sure, keep this warning and follow the emergency plan.')) return;
        upgradeAcks = ackUpgrade(upgradeAcks, saved.facts, localToday()); saveUpgradeAcks(); renderWalletHealth(); scheduleGuide();
        setText('#wh-status', 'Noted in this browser. This check asks again if the upgrade contract ever changes.');
      });
      button(...HEALTH_LINKS.emergency);
    } else if (c.action === 'unack') {
      button('I am no longer sure: warn me again', () => { upgradeAcks = unackUpgrade(upgradeAcks, saved.facts); saveUpgradeAcks(); renderWalletHealth(); scheduleGuide(); });
    } else if (HEALTH_LINKS[c.action]) button(...HEALTH_LINKS[c.action]);
    if (actions.childElementCount) body.append(actions);
    li.append(mark, body); list.append(li);
  }
  const age = healthAge(saved.facts.checkedAt);
  setText('#wh-when', `${age.text}${age.stale ? ': things change block by block, check again before you rely on it.' : '.'} Only the network your wallet is on now is checked; switch network in Crypto tools to check another.`);
  $('#wh-check').textContent = 'Check again';
  renderHealthKept();
}
function openWalletHealth() { if ($('#tab-security').hidden) selectTab('security'); jumpToSection('#wallet-health'); }
// "Kept in this browser": the last result on each network and wallet, with Forget.
function renderHealthKept() {
  const box = document.getElementById('wh-kept'); if (!box) return;
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
  box.replaceChildren();
  const now = Date.now(), list = cleanHealthMemos(healthMemos, now);
  show('#wh-kept', list.length > 0);
  if (!list.length) return;
  box.append(el('h3', '', 'Last results kept in this browser'));
  const ul = el('ul', 'wh-kept-list');
  for (const m of list) {
    const b = briefHealth([m], now);
    const li = el('li', `is-${m.verdict}`);
    li.append(el('strong', '', `${m.network} · ${m.short}`), el('span', '', `${b.value} fine · ${m.problems.length ? m.problems.map(problemWords).join('; ') : 'healthy'} · checked ${b.ago}`));
    ul.append(li);
  }
  const forget = el('button', 'text-button', 'Forget kept results'); forget.type = 'button'; forget.id = 'wh-forget';
  forget.addEventListener('click', () => {
    healthMemos = []; saveHealthMemos(); renderHealthKept(); renderTodayBrief(); renderEmergencyPlan();
    setText('#wh-status', 'Kept wallet-check results forgotten in this browser. The check on screen stays until you leave.');
    document.getElementById('wh-check')?.focus();
  });
  box.append(ul, el('p', 'hint', 'Network, short address, when, and which checks were not fine. Today shows the newest; a security finding leads Today for 7 days.'), forget);
}
$('#wh-check').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  const current = connection;
  if (!current?.address) throw new Error('Connect your wallet in Crypto tools first.');
  const epoch = await current.assertCurrent(), network = current.network;
  setText('#wh-status', 'Reading your wallet on the network…');
  const facts = await readWalletHealth(request => current.provider.request(request), current.address, network);
  checkSession(); await current.assertCurrent(epoch);
  if (current !== connection) throw new Error('Wallet changed. Check again.');
  walletCheck = { facts, network };
  const { result } = walletHealthState();
  setText('#wh-status', `Wallet check: ${result.title}.`);
  scheduleGuide();
}, '#wh-status'));
$('#wh-copy').addEventListener('click', async () => {
  const { saved, result } = walletHealthState(); if (!result) return;
  try { await navigator.clipboard.writeText(healthText(result, saved.facts, saved.network)); setText('#wh-status', 'Wallet check copied. It has your short wallet address only.'); }
  catch { setText('#wh-status', 'Copy did not work in this browser. Select the checks above instead.'); }
});
$('#wh-connect').addEventListener('click', () => { selectTab('wallet'); scrollToCard('#wallet-card'); });
setInterval(() => { if (walletCheck && !$('#tab-security').hidden && !document.hidden) renderWalletHealth(); }, 60000);
// Identity-gate tests recorded right here; the same records as Launch readiness (this browser only).
function renderSecurityTests() {
  scheduleGuide();
  const box = document.getElementById('sec-tests'); if (!box) return;
  const { gate, steps, total, done, failed } = identityTests(launchPlan, launchRecords);
  setText('#sec-tests-count', total ? `${done} of ${total} recorded${failed ? ` · ${failed} failed` : ''}` : '');
  box.replaceChildren();
  for (const { step, key, state, result, note, fixed } of steps) {
    const li = guideEl('li', `sec-test is-${state}`); li.dataset.step = key;
    const head = guideEl('div', 'sec-test-head');
    head.append(guideEl('span', `launch-mark is-${state}`, fixed ? 'Done' : state === 'done' ? resultLabels[result] || 'Done' : state === 'failed' ? 'Failed' : 'To do'), guideEl('span', 'sec-test-text', step.text));
    li.append(head);
    if (!fixed) {
      const group = guideEl('div', 'launch-results'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', `Result: ${step.text}`);
      for (const r of RESULTS) {
        const b = guideEl('button', `launch-result result-${r}`, resultLabels[r]); b.type = 'button'; b.dataset.result = r; b.setAttribute('aria-pressed', String(result === r));
        b.addEventListener('click', () => recordSecurityStep(gate, step, { result: result === r ? '' : r }, `[data-result="${r}"]`));
        group.append(b);
      }
      li.append(group, stepNoteEditor(key, note, value => recordSecurityStep(gate, step, { note: value }, '.step-note-toggle'), '#sec-status'));
    }
    box.append(li);
  }
}
function recordSecurityStep(gate, step, patch, focusKey) {
  const key = stepKey(gate.id, step.id), prev = launchRecords[key] || { result: '', note: '', at: 0 };
  const next = { ...prev, ...patch, at: Date.now() };
  if (!next.result && !next.note) delete launchRecords[key]; else launchRecords[key] = next;
  saveLaunchRecords(); renderLaunch(); renderSecurityTests();
  document.querySelector(`#sec-tests [data-step="${CSS.escape(key)}"] ${focusKey}`)?.focus({ preventScroll: true });
  setText('#sec-status', 'note' in patch ? (next.note ? 'Note saved. It also appears in Launch readiness and your test report.' : 'Note removed.') : next.result ? `Recorded: ${resultLabels[next.result]}. It also appears in Launch readiness and your test report.` : 'Result cleared.');
}
$('#sec-open-launch').addEventListener('click', () => { selectTab('launch'); openGate('identity'); });
$('#sec-refresh').addEventListener('click', event => run(event.currentTarget, async () => {
  await auth.currentUser?.reload(); await readSignInInfo(); await refreshSession(); setText('#sec-status', `Checked ${new Date().toLocaleTimeString()}.`);
}, '#sec-status'));
$('#sec-copy').addEventListener('click', async () => {
  const { result, methods } = securityState();
  const text = securitySummary({ result, methods, passkeys: passkeyRows(session?.passkeys), signInWith: signInInfo?.provider ? methodLabel(signInInfo.provider) : '', tests: identityTests(launchPlan, launchRecords) });
  try { await navigator.clipboard.writeText(text); setText('#sec-status', 'Summary copied. It contains counts and dates only, no email or wallet address.'); }
  catch { setText('#sec-status', 'Copying was blocked by the browser.'); }
});
setInterval(renderSecurityTimes, 15000);
// Owner access review: the outside accounts that control FYNX, reviewed every ACCESS_DAYS days.
// Fixed answers only (no passwords, codes or free text), saved in this browser and carried by the test report.
let accessReview = {};
const accessOpen = new Set();
try { accessReview = cleanReview(JSON.parse(localStorage.getItem(ACCESS_KEY) || 'null'), accessToday()); } catch { accessReview = {}; }
function saveAccessReview() { try { if (Object.keys(accessReview).length) localStorage.setItem(ACCESS_KEY, JSON.stringify(accessReview)); else localStorage.removeItem(ACCESS_KEY); } catch { /* kept until the page closes */ } }
const ACCESS_ANSWERS = { twoStep: [['yes', 'On'], ['no', 'Off'], ['unsure', 'Not sure']], codes: [['yes', 'Saved'], ['no', 'Not saved'], ['unsure', 'Not sure']] };
const ACCESS_BADGE = { risk: 'Gap', overdue: 'Overdue', never: 'Not reviewed', check: 'Finish checking', soon: 'Due soon', ok: 'Reviewed', unused: 'Not used yet' };
function renderAccessBadge(sum) {
  const tab = document.querySelector('[data-tab="security"]'); if (!tab) return;
  let badge = document.getElementById('sec-tab-badge');
  if (!badge) { badge = guideEl('span', 'tab-badge'); badge.id = 'sec-tab-badge'; badge.hidden = true; tab.append(badge); }
  const n = sum.urgent.length;
  badge.hidden = !n; badge.textContent = n ? String(n) : ''; badge.className = `tab-badge ${sum.risk ? 'is-overdue' : 'is-due-soon'}`;
  if (n) tab.setAttribute('aria-label', `Account security, ${n} ${n === 1 ? 'account needs' : 'accounts need'} attention in the access review`); else tab.removeAttribute('aria-label');
}
function openAccessService(id) {
  const target = id || ACCESS_SERVICES[0].id; accessOpen.add(target);
  if ($('#tab-security').hidden) selectTab('security'); else renderAccessReview();
  const row = document.querySelector(`#ar-list [data-service="${CSS.escape(target)}"]`);
  row?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  row?.querySelector('summary')?.focus({ preventScroll: true });
}
function setAccess(id, patch, focus, message) {
  accessReview = updateService(accessReview, id, patch); saveAccessReview(); accessOpen.add(id);
  if (session && !$('#tab-security').hidden) renderSecurity(); else renderAccessReview();
  renderLaunch();
  if (focus) document.querySelector(`#ar-list [data-service="${CSS.escape(id)}"] ${focus}`)?.focus({ preventScroll: true });
  if (message) setText('#ar-status', message);
}
function renderAccessReview() {
  scheduleGuide();
  const list = document.getElementById('ar-list'); if (!list) return;
  const today = accessToday(), sum = accessSummary(accessReview, today);
  renderAccessBadge(sum);
  const score = $('#ar-score'); score.replaceChildren();
  score.append(el('strong', '', `${sum.fine}/${sum.total}`), el('span', '', sum.total && sum.fine === sum.total ? 'all reviewed' : 'reviewed'));
  score.setAttribute('aria-label', `${sum.fine} of ${sum.total} accounts reviewed in the last ${ACCESS_DAYS} days`);
  score.className = `sec-score ${sum.total && sum.fine === sum.total ? 'is-done' : ''}`;
  setText('#ar-summary', sum.total && sum.fine === sum.total ? `Everything is reviewed. The next review is due by ${sum.nextDue}.` : [sum.risk && `${sum.risk} with a gap`, sum.overdue && `${sum.overdue} overdue`, sum.never && `${sum.never} not reviewed yet`, sum.check && `${sum.check} to finish checking`, sum.soon && `${sum.soon} due within two weeks`].filter(Boolean).join(' · '));
  list.replaceChildren();
  for (const r of sum.rows) {
    const { service: s, entry: e } = r, li = el('li', `ar-row is-${r.counted || r.state === 'unused' ? r.state : 'optional'}`); li.dataset.service = s.id;
    const det = el('details', 'ar-details'); det.open = accessOpen.has(s.id);
    det.addEventListener('toggle', () => { if (det.open) accessOpen.add(s.id); else accessOpen.delete(s.id); });
    const sumEl = el('summary', 'ar-summary'), head = el('div', 'ar-head');
    head.append(el('strong', 'ar-name', s.name), el('span', `launch-mark ar-badge is-${!r.counted && r.state === 'never' ? 'unused' : r.state}`, !r.counted && r.state === 'never' ? 'Optional' : ACCESS_BADGE[r.state]));
    sumEl.append(head, el('span', 'ar-state', !r.counted && r.state === 'never' ? 'Review it once you use it, or mark it Not used yet.' : r.title));
    det.append(sumEl);
    const body = el('div', 'ar-body');
    body.append(el('p', 'ar-controls', s.controls), el('p', 'hint', `What to check: ${s.check}`));
    const links = el('div', 'ar-links');
    for (const [label, href] of s.links) { const a = el('a', 'text-button', `${label} ↗`); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a); }
    body.append(links);
    if (!s.core) {
      const lab = el('label', 'ar-unused'), box = el('input'); box.type = 'checkbox'; box.checked = !!e?.unused; box.className = 'ar-unused-box';
      box.addEventListener('change', () => setAccess(s.id, { unused: box.checked }, '.ar-unused-box', box.checked ? `${s.name}: marked not used yet. It is left out of the review.` : `${s.name}: in use. Review it like the others.`));
      lab.append(box, document.createTextNode(' Not used yet (leave it out of the review)')); body.append(lab);
    }
    if (!e?.unused) {
      const grid = el('div', 'ar-grid');
      for (const [field, title] of [['twoStep', s.id === 'github' ? 'Two-factor authentication' : '2-step verification'], ['codes', 'Recovery or backup codes saved offline']]) {
        const wrap = el('div', 'ar-field'), group = el('div', 'launch-results'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', `${s.name}: ${title}`);
        wrap.append(el('span', 'ar-label', title));
        for (const [value, label] of ACCESS_ANSWERS[field]) {
          const b = el('button', `launch-result ar-answer result-${value === 'yes' ? 'pass' : value === 'no' ? 'fail' : 'skip'}`, label); b.type = 'button'; b.dataset.field = field; b.dataset.value = value;
          b.setAttribute('aria-pressed', String(e?.[field] === value));
          b.addEventListener('click', () => setAccess(s.id, { [field]: e?.[field] === value ? '' : value }, `[data-field="${field}"][data-value="${value}"]`, `${s.name}: ${title.toLowerCase()} ${e?.[field] === value ? 'cleared' : `recorded as ${label.toLowerCase()}`}.`));
          group.append(b);
        }
        wrap.append(group); grid.append(wrap);
      }
      const pw = el('div', 'ar-field'), pid = `ar-people-${s.id}`, pl = el('label', 'ar-label', 'People with access'); pl.htmlFor = pid;
      const people = el('input', 'ar-people'); people.id = pid; people.type = 'number'; people.min = '0'; people.max = '99'; people.step = '1'; people.inputMode = 'numeric'; people.value = e?.people ?? '';
      people.addEventListener('change', () => {
        const v = people.value.trim(), n = Number(v);
        if (v && !(Number.isInteger(n) && n >= 0 && n <= 99)) { setText('#ar-status', 'Type a whole number from 0 to 99.'); people.value = e?.people ?? ''; return; }
        setAccess(s.id, { people: v === '' ? null : n }, '.ar-people', v === '' ? `${s.name}: people count cleared.` : `${s.name}: ${n} ${n === 1 ? 'person' : 'people'} with access recorded.`);
      });
      pw.append(pl, people, el('span', 'hint', s.people)); grid.append(pw);
      const dw = el('div', 'ar-field'), did = `ar-date-${s.id}`, dl = el('label', 'ar-label', 'Last reviewed'); dl.htmlFor = did;
      const date = el('input', 'ar-date'); date.id = did; date.type = 'date'; date.min = '2024-01-01'; date.max = today; date.value = e?.reviewed || '';
      date.addEventListener('change', () => {
        if (date.value && (date.value > today || date.value < '2024-01-01')) { setText('#ar-status', 'Choose a date from 2024 up to today.'); date.value = e?.reviewed || ''; return; }
        setAccess(s.id, { reviewed: date.value }, '.ar-date', date.value ? `${s.name}: last reviewed ${date.value}.` : `${s.name}: review date cleared.`);
      });
      const now = el('button', 'button secondary ar-today', 'Reviewed today'); now.type = 'button';
      now.addEventListener('click', () => setAccess(s.id, { reviewed: 'today' }, '.ar-today', `${s.name}: reviewed today. Next review by ${new Date(Date.parse(`${today}T00:00:00Z`) + ACCESS_DAYS * 86400000).toISOString().slice(0, 10)}.`));
      const row = el('div', 'ar-date-row'); row.append(date, now);
      dw.append(dl, row); grid.append(dw);
      body.append(grid);
    }
    det.append(body); li.append(det); list.append(li);
  }
}
$('#ar-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(accessSummaryText(accessReview, accessToday())); setText('#ar-status', 'Access review copied. It has account names and answers only: no addresses, passwords or codes.'); }
  catch { setText('#ar-status', 'Copying was blocked by the browser.'); }
});

// Emergency plan: six situations with ordered steps for this account as it is set up now (Account security tab).
// Computed in this browser; only the day the sheet was saved and a kinds-and-counts fingerprint are kept.
let emergencySaved = {};
const emergencyOpen = new Set();
try { emergencySaved = cleanEmergency(JSON.parse(localStorage.getItem(EMERGENCY_KEY) || 'null'), accessToday()); } catch { emergencySaved = {}; }
function currentEmergencyPlan() {
  const passkeys = session?.passkeys || [];
  return emergencyPlan(planState({ providers: providerIds(), passkeys: passkeys.length, wallet: !!session?.wallet, mainnet: !!mainnetPolicy().enabled, access: accessSummary(accessReview, accessToday()), records: launchRecords }));
}
function scrollToCard(selector) {
  const node = document.querySelector(selector); if (!node) return;
  node.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const focusable = node.querySelector('h2, button'); if (focusable) { if (focusable.tagName === 'H2') focusable.tabIndex = -1; focusable.focus({ preventScroll: true }); }
}
function emergencyAction(action) {
  if (action === 'passkeys') { securityFix('passkey'); return; }
  if (action === 'access') { openAccessService('google'); return; }
  if (action === 'mainnet') { selectTab('wallet'); scrollToCard('#mainnet-card'); return; }
  if (action === 'spend') { selectTab('wallet'); scrollToCard('#permissions-card'); return; }
  if (action === 'health') { openWalletHealth(); return; }
  if (action === 'txcheck') { selectTab('wallet'); scrollToCard('#txcheck-card'); $('#xc-input')?.focus({ preventScroll: true }); return; }
  if (action === 'drill') { selectTab('launch'); scrollToCard('#launch-drill'); return; }
  if (action === 'restore') { selectTab('launch'); openGate('wallet-recovery'); return; }
  if (action === 'revoke') { selectTab('launch'); openGate('swaps'); }
}
// Open Account security → Your emergency plan, optionally with one situation expanded (from Your dates / next steps).
function openEmergencyPlan(scenario = '') {
  if (scenario) emergencyOpen.add(scenario);
  if ($('#tab-security').hidden) selectTab('security'); else renderEmergencyPlan();
  const target = (scenario && document.querySelector(`#ep-list [data-scenario="${CSS.escape(scenario)}"]`)) || document.getElementById('emergency-plan');
  target?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const focus = scenario ? target?.querySelector('summary') : document.getElementById('ep-download');
  focus?.focus({ preventScroll: true });
}
const EMERGENCY_GO = { passkeys: 'Go to Passkeys ↓', access: 'Open the access review ↑', mainnet: 'Open Real-money sending ↗', spend: 'Open “Who can spend your USDC?” ↗', txcheck: 'Open the transaction check ↗', health: 'Check my wallet now ↑', drill: 'Open the incident practice run ↗', restore: 'Open that launch test ↗', revoke: 'Open that launch test ↗' };
const EMERGENCY_FIX = { passkeys: 'Go to Add a passkey ↓', access: 'Open the access review ↑', drill: 'Start a practice run ↗', restore: 'Open the restore test ↗', revoke: 'Open the revoke test ↗' };
function renderEmergencyPlan() {
  scheduleGuide();
  const list = document.getElementById('ep-list'); if (!list || !session) return;
  const plan = currentEmergencyPlan(), today = accessToday();
  const score = $('#ep-score'); score.replaceChildren();
  score.append(el('strong', '', `${plan.ready}/${plan.total}`), el('span', '', plan.ready === plan.total ? 'all prepared' : 'prepared'));
  score.setAttribute('aria-label', `Prepared for ${plan.ready} of ${plan.total} emergency situations`);
  score.className = `sec-score ${plan.ready === plan.total ? 'is-done' : ''}`;
  setText('#ep-headline', planHeadline(plan));
  list.replaceChildren();
  for (const sc of plan.scenarios) {
    const li = el('li', `ar-row ep-row is-${sc.ready.ok ? 'ok' : 'check'}`); li.dataset.scenario = sc.id;
    const det = el('details', 'ar-details'); det.open = emergencyOpen.has(sc.id);
    det.addEventListener('toggle', () => { if (det.open) emergencyOpen.add(sc.id); else emergencyOpen.delete(sc.id); });
    const sum = el('summary', 'ar-summary'), head = el('div', 'ar-head');
    head.append(el('strong', 'ar-name', sc.title), el('span', `launch-mark ar-badge is-${sc.ready.ok ? 'ok' : 'check'}`, sc.ready.ok ? 'Prepared' : 'Prepare'));
    sum.append(head, el('span', 'ar-state', sc.ready.text)); det.append(sum);
    const body = el('div', 'ar-body');
    body.append(el('p', 'ep-signs', `When: ${sc.signs}`));
    const ol = el('ol', 'ep-steps');
    for (const step of sc.steps) {
      const item = el('li', step.urgent ? 'is-urgent' : ''); item.append(el('span', '', step.text));
      if (step.links.length) { const links = el('div', 'ar-links'); for (const [label, href] of step.links) { const a = el('a', 'text-button', `${label} ↗`); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a); } item.append(links); }
      if (step.action === 'health') { const h = briefHealth(healthMemos); if (h) item.append(el('br'), el('span', `ep-last is-${h.latest.verdict}`, h.line)); }
      if (step.action) { const b = el('button', 'text-button ep-go', EMERGENCY_GO[step.action]); b.type = 'button'; b.addEventListener('click', () => emergencyAction(step.action)); item.append(el('br'), b); }
      ol.append(item);
    }
    const ready = el('p', `ep-ready ${sc.ready.ok ? '' : 'is-gap'}`); ready.append(el('strong', '', sc.ready.ok ? 'Prepared: ' : 'To be ready: '), document.createTextNode(sc.ready.text));
    if (!sc.ready.ok && sc.ready.fix) { const b = el('button', 'text-button', EMERGENCY_FIX[sc.ready.fix]); b.type = 'button'; b.addEventListener('click', () => emergencyAction(sc.ready.fix)); ready.append(el('br'), b); }
    body.append(ready, ol); det.append(body); li.append(det); list.append(li);
  }
  const fresh = sheetFreshness(emergencySaved, plan.state, today), state = $('#ep-sheet-state');
  state.textContent = fresh.text; state.className = `ep-sheet-state is-${fresh.state}`;
  setText('#ep-preview', sheetMarkdown(plan, today));
}
function saveEmergencySheet(plan) {
  emergencySaved = recordSheet(plan.state, accessToday());
  try { localStorage.setItem(EMERGENCY_KEY, JSON.stringify(emergencySaved)); } catch { /* kept until the page closes */ }
  renderEmergencyPlan(); renderLaunch();
}
$('#ep-copy').addEventListener('click', async () => {
  if (!session) return;
  const plan = currentEmergencyPlan();
  try { await navigator.clipboard.writeText(sheetMarkdown(plan, accessToday())); saveEmergencySheet(plan); setText('#ep-status', 'Emergency sheet copied. Paste it somewhere offline or print it; it has no addresses, passwords or codes.'); }
  catch { setText('#ep-status', 'Copying was blocked by the browser. Use Download emergency sheet instead.'); }
});
$('#ep-download').addEventListener('click', () => {
  if (!session) return;
  const plan = currentEmergencyPlan(), today = accessToday();
  const url = URL.createObjectURL(new Blob([sheetMarkdown(plan, today)], { type: 'text/markdown;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-emergency-sheet-${today}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  saveEmergencySheet(plan); setText('#ep-status', 'Emergency sheet downloaded. Print it and keep it with your offline backup codes.');
});

// This distribution always keeps Base read-only, regardless of saved settings.
function renderNetworkNote() {
  setText('#network-note', selectedNetwork().testnet ? 'Test assets have no monetary value. Never send real money to a test network.' : 'Base is read-only. Real-money transfers and swaps are locked.');
}
function renderMainnet() {
  renderNetworkNote(); updateWalletControls(); renderEthUsd();
}
// ETH price read from the price service (Portfolio's dollar values or Pilot go / no-go). In this page only: never
// stored, cleared on sign-out. For indicative dollar estimates only.
function dollars(n) { return Number(n).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }); }
function setEthPrice(data) {
  const p = cleanPrice({ usd: data?.prices?.ETH?.usd, at: Date.parse(data?.prices?.ETH?.updatedAt), source: data?.source });
  ethPrice = p;
  if (p) { try { renderFees(); } catch { /* the fee card renders once the page has loaded */ } }
  return p;
}
async function readEthPrice() {
  const expected = generation, data = await readReferencePrices();
  if (expected !== generation || !session) throw new Error('Sign in again.');
  const p = setEthPrice(data); if (!p) throw new Error('The price service gave an unreadable answer. Try again in a moment.');
  renderEthUsd(); renderPilotGate();
  return p;
}
function renderEthUsd() {
  const input = document.getElementById('mn-eth'); if (!input) return;
  let line = document.getElementById('mn-eth-usd');
  if (!line) { line = el('p', 'hint mn-usd'); line.id = 'mn-eth-usd'; line.setAttribute('aria-live', 'polite'); input.after(line); input.setAttribute('aria-describedby', 'mn-eth-usd'); input.addEventListener('input', renderEthUsd); }
  const n = Number(input.value.trim()), limit = Number(decisionAnswers[stepKey('pilot', 'limits')]?.perTx) || 0;
  if (!ethPrice) { line.textContent = 'In dollars: load prices in Portfolio & history, or press “Check at today’s price” in Launch readiness → Pilot go / no-go.'; return; }
  const at = `at ${dollars(ethPrice.usd)} per ETH, ${new Date(ethPrice.at).toLocaleTimeString()}`;
  const fit = limit > 0 ? ` Your pilot limit of US$${limit.toLocaleString('en-US')} is ${ethFor(limit, ethPrice.usd)} ETH.` : '';
  line.textContent = input.value.trim() && n > 0 && Number.isFinite(n) ? `≈ ${dollars(n * ethPrice.usd)} ${at}.${limit > 0 && n * ethPrice.usd > limit ? ' More than your pilot limit.' : ''}${fit}` : `ETH is ${dollars(ethPrice.usd)} (${new Date(ethPrice.at).toLocaleTimeString()}).${fit}`;
}
function clearMainnet() { setMainnetPolicy(null); $('#mn-eth').value = ''; renderMainnet(); }
const notDeployed = error => /Unknown operation/.test(error?.message || '');
const SERVER_UPDATE = 'Your FYNX server has not been updated with this feature yet. Run the deploy step in the setup guide, then try again.';
const SVC_STATES = { working: ['Working', 'ok'], missing: ['Not added yet', 'todo'], invalid: ['Key looks wrong', 'flag'], error: ['Not answering', 'flag'], off: ['Off · your switch', 'todo'], on: ['On', 'ok'] };
const SVC_HELP = {
  alchemy: 'Add alchemyKey to the FYNX_PROVIDERS secret (setup guide, step 1).',
  coingecko: 'Add coingeckoKey to the FYNX_PROVIDERS secret (setup guide, step 2).',
  backup: 'A backup connection failed. Check again before relying on the results.',
  transak: 'Follow the Transak steps in docs/PROVIDER-SETUP.md (linked from the setup guide).',
  mainnet: '',
};
function renderServices(data) {
  const list = $('#svc-list'); list.replaceChildren();
  for (const svc of data.services || []) {
    const [label, tone] = SVC_STATES[svc.state] || ['Unknown', 'todo'];
    const li = el('li', `svc-item is-${tone}`), body = el('div');
    body.append(el('strong', '', svc.name), el('span', 'hint', svc.unlocks));
    if (tone !== 'ok' && SVC_HELP[svc.id]) body.append(el('span', 'hint svc-help', SVC_HELP[svc.id]));
    li.append(el('span', `svc-state is-${tone}`, `${label}${svc.ms ? ` · ${svc.ms} ms` : ''}`), body); list.append(li);
  }
  const ready = (data.services || []).filter(s => s.state === 'working').length;
  setText('#svc-checked', `${ready} of ${(data.services || []).length} working · checked ${new Date(data.checkedAt).toLocaleTimeString()}`);
}
function clearServices() { $('#svc-list').replaceChildren(); setText('#svc-checked', ''); setText('#svc-status', ''); stopServiceAuto(); setText('#svc-auto-status', ''); }
// One services check, timed in this browser and kept in the reliability log. A server that does not answer
// (unavailable, internal error, timeout) is recorded as down; sign-in, rate-limit or not-deployed errors are not.
async function servicesCheck(auto) {
  const started = Date.now();
  try {
    const expected = generation;
    const owner = await api({ action: 'session' });
    const ms = Date.now() - started;
    if (expected !== generation || owner?.role !== 'owner') throw new Error('Sign in again.');
    const data = await readServiceStatus();
    if (expected !== generation) throw new Error('Sign in again.');
    data.services.unshift({id:'server',name:'FYNX owner server',state:'working',ms,unlocks:'Verified owner session.'});
    serviceLog = recordStatus(serviceLog, data, { now: Date.now(), ms, auto }); saveServiceLog();
    return data;
  } catch (error) {
    if (serverDownError(error)) { serviceLog = recordServerDown(serviceLog, { now: Date.now(), auto }); saveServiceLog(); }
    throw error;
  } finally { renderReliability(); renderPilotGate(); renderTodayBrief(); }
}
function saveServiceLog() {
  try { if (serviceLog.checks.length) localStorage.setItem(RELIABILITY_KEY, JSON.stringify(serviceLog)); else localStorage.removeItem(RELIABILITY_KEY); } catch { /* storage blocked: the figures still show on this page */ }
}
$('#svc-check').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  let data;
  try { data = await servicesCheck(false); } catch (error) { if (notDeployed(error)) { setText('#svc-status', SERVER_UPDATE); return; } throw error; }
  checkSession();
  renderServices(data); setText('#svc-status', 'Checked. Keys are never shown here. The answer was added to “How dependable they have been” below.');
  scheduleServiceAuto();
}, '#svc-status'));
// Automatic re-check every AUTO_MINUTES while signed in, the page is visible and nothing else is running.
// The 15-minute idle sign-out still applies: checks never count as activity.
function stopServiceAuto() { clearTimeout(svcAutoTimer); svcAutoTimer = 0; }
function scheduleServiceAuto() {
  stopServiceAuto();
  if (!svcAuto || !session) return;
  const wait = Math.max(15000, (svcAutoLast || Date.now()) + AUTO_MINUTES * 60000 - Date.now());
  svcAutoTimer = setTimeout(serviceAutoTick, wait);
}
async function serviceAutoTick() {
  svcAutoTimer = 0;
  if (!svcAuto || !session) return;
  if (document.hidden || busy) { setText('#svc-auto-status', document.hidden ? 'Automatic re-check waits while this page is hidden.' : 'Automatic re-check waits for the current action to finish.'); svcAutoTimer = setTimeout(serviceAutoTick, 30000); return; }
  const expected = generation; svcAutoLast = Date.now();
  try {
    const data = await servicesCheck(true);
    if (expected !== generation) return;
    renderServices(data); setText('#svc-auto-status', `Last automatic check ${new Date(svcAutoLast).toLocaleTimeString()} · next in about ${AUTO_MINUTES} minutes.`);
  } catch (error) {
    if (expected !== generation) return;
    if (notDeployed(error)) { svcAuto = false; saveSvcAuto(); $('#svc-auto').checked = false; setText('#svc-auto-status', SERVER_UPDATE); return; }
    setText('#svc-auto-status', `Automatic check at ${new Date(svcAutoLast).toLocaleTimeString()}: ${serverDownError(error) ? 'the FYNX server did not answer (recorded)' : errorMessage(error)}. Trying again in about ${AUTO_MINUTES} minutes.`);
  }
  scheduleServiceAuto();
}
function saveSvcAuto() { try { if (svcAuto) localStorage.setItem(SVC_AUTO_KEY, 'on'); else localStorage.removeItem(SVC_AUTO_KEY); } catch { /* not remembered */ } }
$('#svc-auto').checked = svcAuto;
$('#svc-auto').addEventListener('change', event => {
  svcAuto = event.currentTarget.checked; saveSvcAuto();
  if (svcAuto) { svcAutoLast = 0; scheduleServiceAuto(); setText('#svc-auto-status', session ? 'On. The first automatic check runs in a few seconds, then about every 10 minutes while this page is open.' : 'On. It starts when you sign in.'); }
  else { stopServiceAuto(); setText('#svc-auto-status', 'Off.'); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && svcAuto && session && !svcAutoTimer) scheduleServiceAuto(); });
const REL_TONE = { ok: 'ok', recent: 'flag', watch: 'todo', down: 'flag', 'not-added': 'todo', none: 'todo' };
const relUtc = ms => `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
function relDownload() {
  const url = URL.createObjectURL(new Blob([reliabilityMarkdown(serviceLog, { days: svcPeriod })], { type: 'text/markdown' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-service-reliability-${new Date().toISOString().slice(0, 10)}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function renderReliability() {
  const box = document.getElementById('svc-reliability'); if (!box) return;
  const sum = reliabilitySummary(serviceLog, { days: svcPeriod });
  box.replaceChildren();
  const head = el('div', 'rel-head'), h = el('h4', '', 'How dependable they have been');
  const lab = el('label', 'rel-period'), sel = el('select'); sel.id = 'svc-period';
  lab.append(el('span', '', 'Period'), sel); lab.htmlFor = 'svc-period';
  for (const [v, t] of [[1, 'Last 24 hours'], [7, 'Last 7 days'], [30, 'Last 30 days'], [0, 'Everything kept (90 days)']]) { const o = el('option', '', t); o.value = String(v); o.selected = v === svcPeriod; sel.append(o); }
  sel.addEventListener('change', () => { svcPeriod = Number(sel.value); renderReliability(); $('#svc-period').focus(); });
  head.append(h, lab); box.append(head);
  const total = serviceLog.checks.length;
  if (!total) { box.append(el('p', 'hint rel-empty', 'No checks kept yet. Each press of Check my services (and each automatic re-check) is added here, so you can see how often each service answered, how fast, and when it stopped. Only times, states and response times are kept, in this browser.')); return; }
  box.append(el('p', 'hint rel-line', sum.count ? `${sum.count} check${sum.count === 1 ? '' : 's'} on ${sum.dayCount} day${sum.dayCount === 1 ? '' : 's'}${sum.auto ? ` (${sum.auto} automatic)` : ''} · first ${relUtc(sum.since)}. Checks run only while this workspace is open: time between checks is not observed.` : `No checks in this period. ${total} older check${total === 1 ? ' is' : 's are'} kept: choose a longer period.`));
  if (!sum.count) return;
  const table = el('table', 'rel-table'), thead = el('thead'), tr0 = el('tr');
  for (const t of ['Service', 'Worked', 'Typical answer', 'Slowest 5%', 'Last failure', 'State']) tr0.append(el('th', '', t));
  thead.append(tr0); table.append(thead);
  const body = el('tbody');
  for (const r of sum.rows) {
    const tr = el('tr', `is-${r.verdict}`);
    const name = el('td'); name.dataset.label = 'Service'; name.append(el('strong', '', r.name), el('span', 'hint', r.role));
    const worked = el('td', '', r.measured ? `${r.percent}% · ${r.working} of ${r.measured}` : r.notAdded ? 'Not added yet' : '—'); worked.dataset.label = 'Worked';
    const typ = el('td', '', relMs(r.medianMs)); typ.dataset.label = 'Typical answer';
    const slow = el('td', '', relMs(r.p95Ms)); slow.dataset.label = 'Slowest 5%';
    const last = el('td', '', r.lastFailedAt ? relUtc(r.lastFailedAt) : r.measured ? 'None' : '—'); last.dataset.label = 'Last failure';
    const st = el('td'); st.dataset.label = 'State'; st.append(el('span', `svc-state is-${REL_TONE[r.verdict]}`, REL_VERDICT[r.verdict]));
    if (r.measured) { const bar = el('span', 'rel-bar'), fill = el('span'); fill.style.width = `${r.percent}%`; bar.append(fill); bar.setAttribute('aria-hidden', 'true'); worked.append(bar); }
    tr.append(name, worked, typ, slow, last, st); body.append(tr);
  }
  table.append(body); box.append(table);
  const lines = outageLines(sum, 6);
  const out = el('div', 'rel-outages'); out.append(el('h5', '', 'Times a service stopped answering'));
  if (!lines.length) out.append(el('p', 'hint', 'None in this period.'));
  else { const ul = el('ul'); for (const o of lines) ul.append(el('li', o.ongoing ? 'is-ongoing' : '', o.text)); out.append(ul); }
  box.append(out);
  const actions = el('div', 'od-actions');
  const copy = el('button', 'button secondary', 'Copy reliability report'); copy.type = 'button';
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(reliabilityMarkdown(serviceLog, { days: svcPeriod })); setText('#svc-status', 'Reliability report copied: counts, percentages, response times and outage times only.'); } catch { setText('#svc-status', 'Copying was blocked by the browser. Use Download instead.'); } });
  const dl = el('button', 'button secondary', 'Download report'); dl.type = 'button';
  dl.addEventListener('click', () => { relDownload(); setText('#svc-status', 'Reliability report downloaded. Keep it with the pilot records.'); });
  const forget = el('button', 'text-button', 'Forget kept checks'); forget.type = 'button';
  forget.addEventListener('click', () => { if (!confirm(`Forget all ${total} kept service checks in this browser? The reliability figures start again from zero.`)) return; serviceLog = cleanServiceChecks(null); saveServiceLog(); renderReliability(); renderPilotGate(); setText('#svc-status', 'Kept checks forgotten in this browser.'); $('#svc-check').focus(); });
  actions.append(copy, dl, forget); box.append(actions);
}

const usd = value => value.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const amountText = value => { const n = Number(value); return n === 0 ? '0' : n < 0.0001 ? '< 0.0001' : n.toLocaleString(undefined, { maximumFractionDigits: 6 }); };
let lastPortfolio = null, lastHistory = null, lastReconcile = null;
const historyAuto = { key: '', attempts: 0, cancelled: false, timer: 0, generation: -1, dueAt: 0 };
let readController;
function clearPortfolio() {
  readController?.abort(); readController = null;
  $('#pf-consent').checked = false; hideHistory();
  for (const key of ['#hx-totals','#hx-months','#hx-people','#hx-poison-list']) $(key).replaceChildren();
  $('#hx-query').value = '';
  lastPortfolio = null; lastHistory = null; lastReconcile = null; clearReconcile();
  $('#pf-rows').replaceChildren(); $('#pf-history-list').replaceChildren(); show('#pf-table', false); show('#pf-total', false); show('#hx-tools', false); historyEditing = '';
  for (const id of ['#pf-total', '#pf-prices', '#pf-status']) setText(id, '');
}
function hideHistory() {
  lastHistory = null; lastReconcile = null; clearReconcile();
  $('#pf-history-list').replaceChildren(); show('#hx-tools', false);
  show('#pf-older', false); show('#pf-explorer', false);
  $('#pf-explorer').removeAttribute('href'); setText('#pf-coverage', '');
}
$('#pf-consent').addEventListener('change', () => {
  if (!$('#pf-consent').checked) clearPortfolio();
});
$('#pf-network').addEventListener('change', () => {
  readController?.abort(); hideHistory(); setText('#pf-status', '');
});
async function portfolioRead(checkSession) {
  const address = session?.wallet?.address;
  if (!address) throw new Error('Connect and verify your wallet first.');
  if (!$('#pf-consent').checked) throw new Error('Allow public address checks above to load wallet data.');
  readController?.abort(); readController = new AbortController();
  const signal = readController.signal;
  function current() {
    checkSession();
    if (signal.aborted || !$('#pf-consent').checked || session?.wallet?.address !== address) throw new Error('Wallet read cancelled.');
  }
  const owner = await api({ action: 'session' });
  current();
  if (owner?.role !== 'owner' || owner.wallet?.address !== address) {
    clearPortfolio(); throw new Error('Your linked wallet changed. Sign in again.');
  }
  return { address, current, options: { signal } };
}
$('#pf-load').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  const { address, current, options } = await portfolioRead(checkSession);
  const [balances, prices] = await Promise.allSettled([readPortfolio(address, options), readReferencePrices(options)]);
  current();
  if (balances.status === 'rejected') throw balances.reason;
  const data = balances.value, priceData = prices.value, priceNote = prices.reason?.message || 'Try again shortly.';
  lastPortfolio = data;
  setEthPrice(priceData); renderEthUsd(); renderPilotGate();
  const body = $('#pf-rows'); body.replaceChildren(); let total = 0, priced = false;
  for (const row of data.rows) {
    const tr = document.createElement('tr');
    const cells = [['Network', `${row.network}${row.testnet ? ' · test' : ''}`]];
    if (!row.ok) cells.push(['ETH', 'Not reachable'], ['USDC', '—'], ['Value (USD)', 'Try again shortly']);
    else {
      let value = 'Test assets · no value';
      if (!row.testnet) {
        if (priceData) { const v = Number(row.eth) * priceData.prices.ETH.usd + Number(row.usdc) * priceData.prices.USDC.usd; total += v; priced = true; value = usd(v); }
        else value = 'Price unavailable';
      }
      cells.push(['ETH', amountText(row.eth)], ['USDC', amountText(row.usdc)], ['Value (USD)', value]);
    }
    for (const [label, text] of cells) { const td = document.createElement('td'); td.dataset.label = label; td.textContent = text; tr.append(td); }
    body.append(tr);
  }
  show('#pf-table', true);
  setText('#pf-total', priced ? `${usd(total)} on Base (real assets) · ${data.address.slice(0, 6)}…${data.address.slice(-4)}` : `Wallet ${data.address.slice(0, 6)}…${data.address.slice(-4)}`); show('#pf-total', true);
  const p = priceData?.prices;
  setText('#pf-prices', p ? `Indicative prices from ${priceData.source}. ETH ${usd(p.ETH.usd)} at ${new Date(p.ETH.updatedAt).toLocaleString()} · USDC ${usd(p.USDC.usd)} at ${new Date(p.USDC.updatedAt).toLocaleString()}. Balances via ${[...new Set(data.rows.filter(r => r.ok).map(r => r.via))].join(' and ') || '—'}.` : `Dollar values unavailable. ${priceNote}`);
  setText('#pf-status', `Checked ${new Date(data.checkedAt).toLocaleTimeString()}.`);
  renderReconcile();
}, '#pf-status'));
$('#pf-history').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  historyAuto.attempts = 0; historyAuto.cancelled = false; await loadHistory(Number($('#pf-network').value), checkSession);
}, '#pf-status'));
$('#pf-older').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  if (lastHistory?.cursor) await loadHistory(lastHistory.chainId, checkSession, false, lastHistory);
}, '#pf-status'));
async function loadHistory(chainId, checkSession, auto = false, previous = null) {
  const { address, current, options } = await portfolioRead(checkSession);
  if(chainId !== Number($('#pf-network').value))return false;
  $('#pf-explorer').href = networkFor(chainId).explorer + '/address/' + address;
  show('#pf-explorer', true);
  setText('#pf-status', 'Checking activity…');
  const data = await readHistory(chainId, address, previous, options);
  current();
  if (chainId !== Number($('#pf-network').value)) return false;
  lastHistory = data; renderHistory();
  setText('#pf-coverage', data.coverage);
  show('#pf-older', !!data.cursor);
  $('#pf-explorer').href = data.explorer + '/address/' + address;
  show('#pf-explorer', true);
  setText('#pf-status', `${auto ? 'History refreshed. ' : ''}${data.items.length} transfer${data.items.length === 1 ? '' : 's'} loaded on ${data.network}.`);
  renderReconcile();
  return true;
}
// History tools (wallet-src/history-tools.js): filter, exact totals, months, the wallets you deal with, your own names
// for them (this browser only), CSV and a summary without addresses. Read-only: nothing is signed or sent.
const NAMES_KEY = 'fynx-owner-wallet-names-v1';
let walletNames = {}, historyEditing = '';
try { walletNames = cleanLabels(JSON.parse(localStorage.getItem(NAMES_KEY) || '{}')); } catch { walletNames = {}; }
function saveWalletNames() { try { if (Object.keys(walletNames).length) localStorage.setItem(NAMES_KEY, JSON.stringify(walletNames)); else localStorage.removeItem(NAMES_KEY); return true; } catch { return false; } }
const historyFilter = () => ({ direction: $('#hx-direction').value, token: $('#hx-token').value, query: $('#hx-query').value, labels: walletNames });
const shortId = a => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : 'unknown');
const utcDay = iso => (iso ? iso.slice(0, 10) : '—');
// Network fees you paid (test networks: the index reports each sent transaction's fee, failed ones included).
function renderHistoryFees(fees, transfers, data) {
  const box = $('#hx-fees'), none = $('#hx-fees-none');
  if (!fees) { show('#hx-fees', false); none.hidden = !transfers.length; none.textContent = `Fees are not in the ${data.network} history here. Open the explorer to see the fee of each transaction.`; return; }
  none.hidden = true;
  const r = feeReport(fees, transfers);
  box.hidden = false;
  if (!r.count) {
    setText('#hx-fees-title', 'Network fees you paid');
    $('#hx-fee-stats').replaceChildren(el('p', 'hint', 'No transactions sent by this wallet in the loaded history, so no fees.'));
    $('#hx-fee-kinds').replaceChildren(); $('#hx-fee-months').replaceChildren(); setText('#hx-fee-top', ''); $('#hx-fee-csv').hidden = true; return;
  }
  $('#hx-fee-csv').hidden = false;
  setText('#hx-fees-title', `Network fees you paid: ${r.total} ETH`);
  const stat = (value, label, warn = false) => { const d = el('div', `hx-fee-stat${warn ? ' is-warn' : ''}`); d.append(el('strong', '', value), el('span', '', label)); return d; };
  $('#hx-fee-stats').replaceChildren(
    stat(`${r.total} ETH`, `on ${r.count} transaction${r.count === 1 ? '' : 's'} you sent${data.cursor ? ' (loaded so far)' : ''}`),
    stat(`${r.average} ETH`, 'average per transaction'),
    stat(r.failedCount ? `${r.failedTotal} ETH` : 'None', r.failedCount ? `lost on ${r.failedCount} failed transaction${r.failedCount === 1 ? '' : 's'}` : 'failed transactions', r.failedCount > 0));
  const body = $('#hx-fee-kinds'); body.replaceChildren();
  for (const k of r.byKind) { const tr = el('tr'); for (const [label, text] of [['What it was', k.kind], ['Transactions', String(k.count)], ['Fees (ETH)', k.total]]) { const td = el('td', '', text); td.dataset.label = label; tr.append(td); } body.append(tr); }
  const months = $('#hx-fee-months'); months.replaceChildren();
  for (const m of r.byMonth) { const li = el('li'); li.append(el('strong', '', `${m.label}: ${m.total} ETH`), el('span', 'hint', `${m.count} transaction${m.count === 1 ? '' : 's'}${m.failed ? ` · ${m.failed} failed` : ''}`)); months.append(li); }
  const top = $('#hx-fee-top'); top.replaceChildren();
  if (r.biggest) {
    top.append(`Most expensive: ${r.biggest.eth} ETH · ${r.biggest.purpose}${r.biggest.time ? ` · ${new Date(r.biggest.time).toLocaleString()}` : ''} `);
    const a = el('a', 'text-button', 'View ↗'); a.href = `${data.explorer}/tx/${r.biggest.hash}`; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.setAttribute('aria-label', `View the most expensive transaction ${r.biggest.hash.slice(0, 10)} on the explorer`); top.append(a);
  }
}
function renderHistory() {
  const data = lastHistory, list = $('#pf-history-list'); list.replaceChildren();
  if (!data) { show('#hx-tools', false); return; }
  const all = cleanTransfers(data.items), filter = historyFilter(), shown = filterTransfers(all, filter);
  const fees = Array.isArray(data.fees) ? data.fees : null;
  show('#hx-tools', all.length > 0 || Boolean(fees?.length));
  renderHistoryFees(fees, all, data);
  const suspects = poisoningSuspects(all, recipientContext()), flagged = suspectSet(suspects);
  renderPoisoning(suspects, data);
  if (!all.length) list.append(el('li', 'pf-empty', `No matching transfers in this part of the ${data.network} history.`));
  else if (!shown.length) list.append(el('li', 'pf-empty', 'No transfers match these filters.'));
  for (const item of shown) {
    const suspect = item.direction === 'in' && flagged.has(String(item.other || '').toLowerCase());
    const li = el('li', `pf-tx is-${item.direction}${suspect ? ' is-suspect' : ''}`), main = el('div'), name = labelOf(walletNames, item.other);
    main.append(el('strong', '', `${item.direction === 'in' ? 'Received' : 'Sent'} ${item.amount} ${item.token}`), el('span', 'hint', `${item.direction === 'in' ? 'From' : 'To'} ${name ? `${name} (${shortId(item.other)})` : shortId(item.other)}${item.internal ? ' · Internal ETH' : ''} · ${item.time ? new Date(item.time).toLocaleString() : `block ${item.block ?? '—'}`}`));
    if (suspect) main.append(el('span', 'hx-flag', 'Look-alike sender: do not copy this address'));
    const link = el('a', 'text-button', 'View ↗'); link.href = `${data.explorer}/tx/${item.hash}`; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.setAttribute('aria-label', `View transaction ${item.hash.slice(0, 10)} on the explorer`);
    li.append(el('span', 'pf-dir', item.direction === 'in' ? '↓' : '↑'), main, link); li.firstChild.setAttribute('aria-hidden', 'true'); list.append(li);
  }
  if (!all.length) { setText('#hx-count', `No transfers in the loaded ${data.network} history.`); $('#hx-totals').replaceChildren(); $('#hx-months').replaceChildren(); $('#hx-people').replaceChildren(); return; }
  setText('#hx-count', `${isFiltered(filter) ? `Showing ${shown.length} of ${all.length}` : `${all.length}`} transfer${all.length === 1 && !isFiltered(filter) ? '' : 's'} on ${data.network}${data.more ? ' · totals cover only the activity loaded here' : ''}.`);
  const body = $('#hx-totals'); body.replaceChildren();
  const rows = historyTotals(shown);
  if (!rows.length) { const tr = el('tr'), td = el('td', '', 'Nothing to add up.'); td.colSpan = 4; tr.append(td); body.append(tr); }
  for (const r of rows) {
    const tr = el('tr');
    for (const [label, text] of [['Asset', r.token], ['Received', `${r.received} (${r.countIn})`], ['Sent', `${r.sent} (${r.countOut})`], ['Net', r.net]]) { const td = el('td', '', text); td.dataset.label = label; tr.append(td); }
    body.append(tr);
  }
  const months = $('#hx-months'); months.replaceChildren();
  for (const m of byMonth(shown)) {
    const li = el('li'); li.append(el('strong', '', m.label), el('span', 'hint', `${m.count} transfer${m.count === 1 ? '' : 's'} · ${m.tokens.map(t => `${t.token} in ${t.received} / out ${t.sent}`).join(' · ')}`)); months.append(li);
  }
  const people = counterparties(shown, walletNames);
  setText('#hx-people-title', `Wallets you transact with (${people.length})`);
  const plist = $('#hx-people'); plist.replaceChildren();
  for (const p of people) {
    const li = el('li', `hx-person${p.once ? ' is-once' : ''}`), main = el('div');
    const head = el('strong', '', p.label || p.short);
    main.append(head);
    if (p.label) main.append(el('span', 'hint hx-addr', p.address));
    else if (p.address) main.append(el('span', 'hint hx-addr', p.address));
    main.append(el('span', 'hint', `${p.received} received · ${p.sent} sent · ${p.tokens.map(t => `${t.token} net ${t.net}`).join(' · ')} · ${p.first && p.last && utcDay(p.first) !== utcDay(p.last) ? `${utcDay(p.first)} to ${utcDay(p.last)}` : utcDay(p.last)} (UTC)`));
    if (p.address && flagged.has(p.address.toLowerCase())) main.append(el('span', 'hx-flag', 'Look-alike: not a wallet you use'));
    if (p.once) main.append(el('span', 'hx-once', p.sent ? 'Single transfer: check this address is one you meant to use' : 'Single transfer'));
    const side = el('div', 'hx-side');
    if (p.address) {
      if (historyEditing === p.address.toLowerCase()) {
        const form = el('form', 'hx-name-form'), id = `hx-name-${p.address.slice(2, 10)}`;
        const label = el('label', 'visually-hidden-label', `Your name for ${p.short}`); label.htmlFor = id;
        const input = el('input'); input.id = id; input.maxLength = 40; input.value = p.label; input.autocomplete = 'off'; input.placeholder = 'e.g. Ledger test account';
        const save = el('button', 'button secondary', 'Save'); save.type = 'submit';
        const cancel = el('button', 'text-button', 'Cancel'); cancel.type = 'button';
        const finish = message => { historyEditing = ''; renderHistory(); setText('#hx-status', message); const again = [...$('#hx-people').querySelectorAll('[data-address]')].find(b => b.dataset.address === p.address.toLowerCase()); again?.focus(); };
        cancel.addEventListener('click', () => finish(''));
        input.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); finish(''); } });
        form.addEventListener('submit', event => {
          event.preventDefault();
          const result = setLabel(walletNames, p.address, input.value);
          if (result.error) { setText('#hx-status', result.error); input.focus(); return; }
          walletNames = result.labels;
          finish(saveWalletNames() ? (labelOf(walletNames, p.address) ? `Saved the name for ${p.short} in this browser.` : `Removed the name for ${p.short}.`) : 'This browser blocked saving. The name lasts until you reload.');
        });
        form.append(label, input, save, cancel); side.append(form);
        setTimeout(() => input.focus(), 0);
      } else {
        const edit = el('button', 'text-button', p.label ? 'Rename' : 'Name this wallet'); edit.type = 'button'; edit.dataset.address = p.address.toLowerCase();
        edit.setAttribute('aria-label', `${p.label ? 'Rename' : 'Name'} wallet ${p.short}`);
        edit.addEventListener('click', () => { historyEditing = p.address.toLowerCase(); setText('#hx-status', ''); renderHistory(); });
        side.append(edit);
      }
    }
    li.append(main, side); plist.append(li);
  }
  $('#hx-forget').hidden = !Object.keys(walletNames).length;
  renderRecipientCheck();
}
// Look-alike ("address poisoning") activity in the loaded history (wallet-src/address-check.js). Read-only.
function renderPoisoning(suspects, data) {
  const list = $('#hx-poison-list'); list.replaceChildren();
  show('#hx-poison', suspects.length > 0);
  if (!suspects.length) return;
  setText('#hx-poison-title', `Look-alike activity (${suspects.length})`);
  for (const sx of suspects) {
    const li = el('li'), like = sx.lookalikeOf;
    li.append(el('strong', '', like ? `${sx.short} imitates ${like.label ? `“${like.label}” (${like.short})` : like.short}` : `${sx.short} sent you a zero-value transfer`));
    li.append(el('span', 'hint hx-addr', sx.address));
    li.append(el('span', 'hint', `${sx.received} incoming transfer${sx.received === 1 ? '' : 's'}${sx.zeroValue ? ` · ${sx.zeroValue} worth exactly 0` : ''}${sx.last ? ` · last ${utcDay(sx.last)} (UTC)` : ''} · on ${data.network}`));
    const link = el('a', 'text-button', 'View newest on the explorer ↗'); link.href = `${data.explorer}/tx/${sx.hashes[0]}`; link.target = '_blank'; link.rel = 'noopener noreferrer';
    li.append(link); list.append(li);
  }
}
// Recipient check under the Step 3 address box: format, built-in checksum, contracts, look-alikes, known wallets.
// Information only: it never fills in, changes or blocks the transfer; the transfer review keeps its own checks.
function recipientContext() {
  let register = []; try { register = pilotRegister?.entries || []; } catch { register = []; }
  return { chainId: connection?.network?.id ?? Number($('#network-choice')?.value), own: connection?.address ? [connection.address] : [], labels: walletNames, transfers: lastHistory ? cleanTransfers(lastHistory.items) : [], register, historyLoaded: Boolean(lastHistory) };
}
let lastRecipientSay = '';
function renderRecipientCheck() {
  const box = $('#rcpt-check'), input = $('#recipient');
  if (!box || !input) return;
  try { renderBook(); } catch { /* drawn again once the page has finished loading */ }
  const result = checkRecipient(input.value, recipientContext());
  box.hidden = result.state === 'empty';
  if (result.state === 'empty') { setText('#rcpt-say', ''); lastRecipientSay = ''; return; }
  // A known wallet saved for another network reads "Careful" instead of "Known" (still never a block).
  const offNet = result.address && result.state === 'known' ? networkWarning(walletNames, result.address, recipientContext().chainId) : null;
  const shownState = offNet ? 'caution' : result.state;
  box.className = `rcpt-check is-${shownState}`;
  const badge = { invalid: 'Check', danger: 'Stop', caution: 'Careful', known: 'Known' }[shownState];
  setText('#rcpt-badge', badge); setText('#rcpt-title', result.title);
  const list = $('#rcpt-lines'); list.replaceChildren();
  for (const line of result.lines) list.append(el('li', `is-${line.tone}`, line.text));
  // A saved wallet noted for another network (wallet-src/address-book.js networkWarning): a warning only, never a block.
  const netLine = result.address && result.state !== 'invalid' ? networkWarning(walletNames, result.address, recipientContext().chainId) : null;
  if (netLine) list.append(el('li', `is-${netLine.tone} rcpt-net-saved`, netLine.text));
  setText('#rcpt-grouped', result.grouped || ''); show('#rcpt-grouped-wrap', Boolean(result.grouped));
  renderRecipientNetwork(result); renderRecipientName(result);
  maybeAutoCheck(result);
  // Speak only when the verdict changes, not on every keystroke.
  const say = `Recipient check: ${badge}. ${result.title}.`;
  if (say !== lastRecipientSay && result.state !== 'invalid') { lastRecipientSay = say; setText('#rcpt-say', say); }
}
$('#recipient').addEventListener('paste', () => { recipientPasted = true; });
$('#recipient').addEventListener('input', renderRecipientCheck);
$('#rcpt-net-auto').checked = recipientAutoOn;
$('#rcpt-net-auto').addEventListener('change', event => {
  recipientAutoOn = event.currentTarget.checked;
  try { localStorage.setItem(RCPT_AUTO_KEY, recipientAutoOn ? 'on' : 'off'); } catch { /* kept until the page closes */ }
});
// "Check this address on the network" (wallet-src/recipient-activity.js): code, transactions sent and holdings of the
// typed recipient on the connected network, read through the connected wallet. Read-only; remembered for this page
// session only (a reload or sign-out forgets it) and never changes or blocks the transfer.
function recipientNetwork() { return connection?.address ? connection.network : null; }
function renderRecipientNetwork(result) {
  const box = $('#rcpt-net'), button = $('#rcpt-net-check');
  if (!box) return;
  // Not offered for typos (a failed built-in check): the address itself is wrong, so its network facts would mislead.
  const valid = Boolean(result?.address && result.grouped) && result.state !== 'invalid';
  box.hidden = !valid;
  if (!valid) return;
  const network = recipientNetwork();
  const saved = network ? recipientFacts.get(activityKey(network.id, result.address)) : null;
  const fresh = saved && Date.now() - saved.checkedAt < ACTIVITY_FRESH_MS;
  button.textContent = !network ? 'Check this address on the network' : saved ? `Check again on ${network.name}` : `Check this address on ${network.name}`;
  button.disabled = !network || busy;
  setText('#rcpt-net-hint', network ? (saved ? '' : 'Reads code, transactions sent and holdings. Nothing is sent.') : 'Connect your wallet in Step 1 to check it on the network.');
  show('#rcpt-net-result', Boolean(saved));
  if (!saved) return;
  const verdict = describeActivity(saved.facts, saved.network);
  $('#rcpt-net-result').className = `rcpt-net-result is-${verdict.state}`;
  if (verdict.usdcBlocked) $('#rcpt-net-result').classList.add('is-blocked');
  setText('#rcpt-net-badge', verdict.usdcBlocked ? 'USDC blocked' : { contract: 'Contract', delegated: 'Upgraded', active: 'In use', 'received-only': 'Receives only', unused: 'Unused' }[verdict.state]);
  setText('#rcpt-net-title', verdict.title);
  const list = $('#rcpt-net-lines'); list.replaceChildren();
  for (const line of verdict.lines) list.append(el('li', `is-${line.tone}`, line.text));
  setText('#rcpt-net-when', `Checked at ${new Date(saved.checkedAt).toLocaleTimeString()} on ${saved.network.name} (block ${saved.facts.block.toLocaleString('en-US')})${fresh ? '' : ' · more than 10 minutes ago, check again before sending'}.`);
}
function checkRecipientOnNetwork(button, auto = false) {
  const typed = checkRecipient($('#recipient').value, recipientContext());
  if (!typed.address) return;
  if (auto && connection?.network) recipientAuto.add(activityKey(connection.network.id, typed.address));
  if (auto) setText('#rcpt-net-hint', 'Checking the pasted address on the network…');
  return run(button, async checkSession => {
    const current = connection;
    if (!current?.address) throw new Error('Connect your wallet first.');
    const epoch = await current.assertCurrent(), network = current.network;
    const facts = await readRecipient(request => current.provider.request(request), typed.address, network);
    checkSession(); await current.assertCurrent(epoch);
    if (current !== connection) throw new Error('Wallet changed.');
    recipientFacts.set(activityKey(network.id, typed.address), { facts, network, checkedAt: Date.now() });
    const verdict = describeActivity(facts, network);
    setText('#rcpt-net-status', `${auto ? 'Checked automatically after paste' : 'Network check'}: ${verdict.title}.`);
  }, '#rcpt-net-status').then(() => { renderRecipientCheck(); if (!auto) $('#rcpt-net-check').focus(); });
}
$('#rcpt-net-check').addEventListener('click', event => checkRecipientOnNetwork(event.currentTarget));
// Pasting a full address runs the same read-only check once (Crypto tools → Step 3 "Check pasted addresses
// automatically"). Typing never triggers it, and keyboard focus stays in the address box.
function maybeAutoCheck(result) {
  const pasted = recipientPasted; recipientPasted = false;
  const network = recipientNetwork();
  if (!pasteCheckDue({ enabled: recipientAutoOn, pasted, result, network, attempted: recipientAuto, busy })) return;
  if (recipientFacts.has(activityKey(network.id, result.address))) return;
  queueMicrotask(() => checkRecipientOnNetwork($('#rcpt-net-check'), true));
}
// After a transfer from this page to a wallet without a name has confirmed, offer to name it right here, so the
// recipient check (and the history) recognise it next time. Look-alikes stay flagged: only a confirmed transfer you
// made yourself unlocks the offer, never a received one.
function renderRecipientName(result) {
  const box = $('#rcpt-name');
  if (!box) return;
  const network = recipientNetwork();
  const offer = result?.address && result.state !== 'danger' && network ? nameOffer(journal.values(), result.address, network.id, walletNames) : null;
  box.hidden = !offer;
  if (!offer) { nameOfferFor = ''; return; }
  if (nameOfferFor !== result.address) { nameOfferFor = result.address; $('#rcpt-name-input').value = ''; setText('#rcpt-name-status', ''); }
  setText('#rcpt-name-text', `✓ Your transfer to this wallet confirmed on ${network.name}${offer.at ? ` (${new Date(offer.at).toLocaleTimeString()})` : ''}. Give it a name so FYNX recognises it next time.`);
}
function saveRecipientName() {
  const address = nameOfferFor;
  if (!address) return;
  const result = setLabel(walletNames, address, $('#rcpt-name-input').value);
  if (result.error) { setText('#rcpt-name-status', result.error); $('#rcpt-name-input').focus(); return; }
  if (!labelOf(result.labels, address)) { setText('#rcpt-name-status', 'Type a short name first.'); $('#rcpt-name-input').focus(); return; }
  walletNames = result.labels;
  const saved = saveWalletNames();
  const name = labelOf(walletNames, address);
  if (lastHistory) renderHistory(); else renderRecipientCheck();
  setText('#rcpt-say', saved ? `Saved the name “${name}” in this browser.` : `Named “${name}” until you reload: this browser blocked saving.`);
  $('#recipient').focus();
}
$('#rcpt-name-save').addEventListener('click', saveRecipientName);
$('#rcpt-name-input').addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); saveRecipientName(); }
  if (event.key === 'Escape') { event.preventDefault(); $('#rcpt-name-input').value = ''; $('#recipient').focus(); }
});
// Saved wallets (wallet-src/address-book.js) in Step 3: your own names for wallets, most recently used first, to
// choose a recipient from your own records instead of a transaction history. Choosing only fills in the address box;
// the recipient check and the transfer review run as for a typed address. Names stay in this browser (same store as
// the names in Portfolio & history and the "name this wallet" offer after a confirmed transfer).
let bookOpen = false, bookUndo = null, bookSuggestion = null;
function bookContext() { return { ...recipientContext(), historyChainId: lastHistory?.chainId ?? null, journal: [...journal.values()], query: $('#book-query')?.value || '' }; }
function renderBook() {
  const list = $('#book-list'); if (!list) return;
  const ctx = bookContext(), all = bookEntries({ ...ctx, query: '' }), shown = ctx.query ? bookEntries(ctx) : all;
  const network = recipientNetwork() || selectedNetwork(), current = $('#recipient').value.trim().toLowerCase();
  show('#book-query', all.length > BOOK_SHOWN || Boolean(ctx.query));
  setText('#book-intro', all.length ? 'Choose a wallet you saved instead of copying an address from a transaction history, where look-alike scam addresses hide. Choosing only fills in the address: the checks and your review stay the same.' : 'No saved wallets yet. Save the wallets you send to (for example your second test wallet) with “Add or manage”, then choose them here instead of copying an address from a history.');
  list.replaceChildren();
  for (const e of shown.slice(0, ctx.query ? 20 : BOOK_SHOWN)) {
    const li = el('li'), b = el('button', `book-pick${e.lookalike ? ' is-twin' : ''}${e.offNetwork ? ' is-off' : ''}`); b.type = 'button'; b.dataset.address = e.address;
    b.setAttribute('aria-pressed', String(current === e.key));
    b.append(el('span', 'book-name', e.label), el('code', 'book-addr', e.short), el('span', 'book-note', e.lookalike ? `Looks like “${e.lookalike.label}”: check which is right` : entryNote(e, { networkName: network?.name || '' })));
    b.setAttribute('aria-label', `Send to ${e.label}, ${e.short}. ${e.lookalike ? `Warning: looks like ${e.lookalike.label}.` : entryNote(e, { networkName: network?.name || '' })}`);
    b.addEventListener('click', () => pickBookWallet(e));
    li.append(b); list.append(li);
  }
  const hidden = shown.length - (ctx.query ? Math.min(shown.length, 20) : Math.min(shown.length, BOOK_SHOWN));
  setText('#book-more', ctx.query && !shown.length ? 'No saved wallet matches.' : hidden > 0 ? `${hidden} more saved — type a name above to find one.` : '');
  show('#book-more', Boolean($('#book-more').textContent));
  $('#book-manage').setAttribute('aria-expanded', String(bookOpen)); show('#book-panel', bookOpen);
  if (bookOpen) renderBookManage(all);
  renderBookSuggestion(ctx);
}
// One offer at a time (wallet-src/address-book.js networkSuggestions): a saved wallet without a network note whose
// confirmed sends all went over one network. "Note it" saves the same note as the "Used on" choice; nothing else changes.
function renderBookSuggestion(ctx) {
  const box = $('#book-suggest'); if (!box) return;
  bookSuggestion = networkSuggestions(ctx, bookDismissed)[0] || null;
  show('#book-suggest', Boolean(bookSuggestion));
  if (!bookSuggestion) return;
  setText('#book-suggest-text', suggestionText(bookSuggestion));
  $('#book-suggest-yes').textContent = `Note “only on ${bookSuggestion.netName}”`;
}
$('#book-suggest-yes').addEventListener('click', () => {
  const s = bookSuggestion; if (!s) return;
  const result = setWalletNetwork(walletNames, s.key, s.net);
  if (result.error) { setText('#book-status', result.error); return; }
  walletNames = result.labels; const saved = saveWalletNames(); afterBookChange();
  setText('#book-status', `Noted: “${s.label}” is used only on ${s.netName}${saved ? '' : ' (until you reload: this browser blocked saving)'}. Change it any time under Add or manage → Rename.`);
  ($('#book-suggest:not([hidden]) #book-suggest-yes') || $('#book-manage')).focus();
});
$('#book-suggest-no').addEventListener('click', () => {
  const s = bookSuggestion; if (!s) return;
  bookDismissed.add(s.key); afterBookChange();
  setText('#book-status', `Left “${s.label}” as used on every network.`);
  ($('#book-suggest:not([hidden]) #book-suggest-no') || $('#book-manage')).focus();
});
function renderBookManage(all) {
  const list = $('#book-manage-list'); list.replaceChildren();
  for (const e of all) {
    const li = el('li', e.lookalike ? 'is-twin' : '');
    const text = el('div', 'book-manage-text'); text.append(el('strong', '', e.label), el('code', 'book-addr', e.grouped));
    if (e.net) text.append(el('span', 'book-net-note', `Used only on ${e.netName}`));
    if (e.usedOn) text.append(el('span', 'book-used', e.usedOn));
    if (e.lookalike) text.append(el('span', 'book-warn', `Shares the first ${e.lookalike.start} and last ${e.lookalike.end} characters with “${e.lookalike.label}” (${e.lookalike.short}). One of them may be a look-alike: check both with the receiving wallet and forget the wrong one.`));
    const actions = el('div', 'book-actions');
    const rename = el('button', 'text-button', 'Rename'); rename.type = 'button';
    rename.setAttribute('aria-label', `Rename ${e.label}`);
    rename.addEventListener('click', () => { $('#book-address').value = e.address; $('#book-name').value = e.label; $('#book-net').value = e.net ? String(e.net) : 'any'; $('#book-name').focus(); $('#book-name').select(); setText('#book-status', `Type the new name for ${e.short}, then press Save wallet.`); });
    const forget = el('button', 'text-button danger-text', 'Forget'); forget.type = 'button';
    forget.setAttribute('aria-label', `Forget ${e.label}`);
    forget.addEventListener('click', () => {
      const result = forgetWallet(walletNames, e.key);
      if (!result.removed) return;
      walletNames = result.labels; bookUndo = result.removed;
      const saved = saveWalletNames();
      afterBookChange();
      showBookUndo(`Forgot “${e.label}”.${saved ? '' : ' This browser blocked saving: it comes back after a reload.'}`);
    });
    actions.append(rename, forget); li.append(text, actions); list.append(li);
  }
  if (!all.length) list.append(el('li', 'book-empty hint', 'Nothing saved yet.'));
  $('#book-copy').disabled = !all.length;
}
function showBookUndo(message) {
  const status = $('#book-status'); status.replaceChildren(document.createTextNode(`${message} `));
  const undo = el('button', 'text-button', 'Undo'); undo.type = 'button';
  undo.addEventListener('click', () => {
    if (!bookUndo) return;
    walletNames = restoreWallet(walletNames, bookUndo); const name = bookUndo.label; bookUndo = null;
    saveWalletNames(); afterBookChange(); setText('#book-status', `“${name}” is back.`); $('#book-address').focus();
  });
  status.append(undo); undo.focus();
}
function afterBookChange() { if (lastHistory) renderHistory(); else renderRecipientCheck(); }
function pickBookWallet(entry) {
  const input = $('#recipient');
  input.value = entry.address;
  renderRecipientCheck(); updateWalletControls();
  setText('#rcpt-say', `Recipient set to ${entry.label}, ${entry.short}.${entry.offNetwork ? ` Careful: you saved it as used only on ${entry.netName}.` : ''} Compare it with the receiving wallet before you approve.`);
  $('#amount').focus();
}
function saveBookWallet() {
  const result = addWallet(walletNames, $('#book-address').value, $('#book-name').value, { ...recipientContext(), net: $('#book-net').value });
  if (result.error) { setText('#book-status', result.error); $({ name: '#book-name', network: '#book-net' }[result.field] || '#book-address').focus(); return; }
  walletNames = result.labels; bookUndo = null;
  const saved = saveWalletNames();
  $('#book-address').value = ''; $('#book-name').value = ''; $('#book-net').value = 'any';
  afterBookChange();
  setText('#book-status', `${result.renamed ? 'Updated' : 'Saved'} “${result.label}” (${result.address.slice(0, 6)}…${result.address.slice(-4)}${result.net ? `, used only on ${NETWORK_NAMES[result.net]}` : ''})${saved ? ' in this browser' : ' until you reload: this browser blocked saving'}.`);
  $('#book-address').focus();
}
$('#book-manage').addEventListener('click', () => { bookOpen = !bookOpen; renderBook(); if (bookOpen) $('#book-address').focus(); });
$('#book-query').addEventListener('input', () => renderBook());
$('#book-save').addEventListener('click', saveBookWallet);
// These boxes sit inside the transfer form: Enter saves the wallet (or does nothing) instead of starting a review.
for (const id of ['#book-address', '#book-name', '#book-query']) $(id).addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  if (id !== '#book-query') saveBookWallet();
  else $('#book-list .book-pick')?.focus();
});
$('#book-copy').addEventListener('click', async () => {
  const text = bookText(bookEntries({ ...bookContext(), query: '' }));
  try { await navigator.clipboard.writeText(text); setText('#book-status', 'List copied: names and public addresses only.'); }
  catch { setText('#book-status', 'This browser blocked copying.'); }
});
for (const id of ['#hx-direction', '#hx-token']) $(id).addEventListener('change', () => { historyEditing = ''; renderHistory(); });
$('#hx-query').addEventListener('input', () => { historyEditing = ''; renderHistory(); });
$('#hx-clear').addEventListener('click', () => { $('#hx-direction').value = 'all'; $('#hx-token').value = 'all'; $('#hx-query').value = ''; historyEditing = ''; renderHistory(); $('#hx-direction').focus(); });
$('#hx-csv').addEventListener('click', () => {
  if (!lastHistory) return;
  const shown = filterTransfers(cleanTransfers(lastHistory.items), historyFilter());
  const url = URL.createObjectURL(new Blob([historyCSV(shown, lastHistory, { labels: walletNames, known: pilotRegister.entries })], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = historyCsvName(lastHistory); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setText('#hx-status', `Downloaded ${shown.length} transfer${shown.length === 1 ? '' : 's'} as a spreadsheet (exact amounts, full addresses and transaction IDs). Keep it private.`);
});
$('#hx-fee-csv').addEventListener('click', () => {
  if (!lastHistory || !Array.isArray(lastHistory.fees)) return;
  const all = cleanTransfers(lastHistory.items), count = feeReport(lastHistory.fees, all).count;
  const url = URL.createObjectURL(new Blob([feesCSV(lastHistory.fees, all, lastHistory)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = feesCsvName(lastHistory); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setText('#hx-status', `Downloaded the fees of ${count} transaction${count === 1 ? '' : 's'} as a spreadsheet (exact ETH, transaction IDs). Keep it private.`);
});
$('#hx-copy').addEventListener('click', async () => {
  if (!lastHistory) return;
  const filter = historyFilter(), shown = filterTransfers(cleanTransfers(lastHistory.items), filter);
  const feeLines = Array.isArray(lastHistory.fees) ? feeSummaryLines(lastHistory.fees, cleanTransfers(lastHistory.items), { more: Boolean(lastHistory.cursor) }) : [];
  try { await navigator.clipboard.writeText(historySummary(shown, lastHistory, { filter, more: lastHistory.more }) + (feeLines.length ? `${feeLines.join('\n')}\n` : '')); setText('#hx-status', 'Summary copied: totals, months and fees only, no wallet addresses or transaction IDs.'); }
  catch { setText('#hx-status', 'Copying was blocked by the browser. Use “Download spreadsheet” instead.'); }
});
$('#hx-forget').addEventListener('click', () => {
  if (!window.confirm('Forget every wallet name you saved in this browser?')) return;
  walletNames = {}; saveWalletNames(); historyEditing = ''; renderHistory(); setText('#hx-status', 'Wallet names forgotten in this browser.'); $('#hx-query').focus();
});
// Automatic re-load (wallet-src/reconcile.js historyRetry): only for confirmed transactions the provider has not listed
// yet, after a short wait, at most twice for the same transactions. Paused while the page is hidden or busy; stops on sign-out.
function stopHistoryAuto(reset = true) {
  clearTimeout(historyAuto.timer); historyAuto.timer = 0;
  if (reset) Object.assign(historyAuto, { key: '', attempts: 0, cancelled: false });
}
function showHistoryAuto(plan, at) {
  const text = plan ? retryText(plan, at) : '';
  setText('#rc-auto-text', text); show('#rc-auto', Boolean(text)); $('#rc-auto-cancel').hidden = !(plan && plan.due);
}
function planHistoryAuto(result) {
  if (!result || historyAuto.generation !== generation) { stopHistoryAuto(); historyAuto.generation = generation; }
  const plan = historyRetry(result, historyAuto);
  if (plan.key !== historyAuto.key) { stopHistoryAuto(); historyAuto.key = plan.key; }
  if (!plan.due) { stopHistoryAuto(false); showHistoryAuto(plan); return false; }
  if (!historyAuto.timer) {
    const chainId = result.chainId, key = plan.key, expected = generation;
    const fire = () => {
      historyAuto.timer = 0;
      if (expected !== generation || !lastHistory || lastHistory.chainId !== chainId || historyAuto.key !== key || historyAuto.cancelled) return;
      if (document.hidden) { document.addEventListener('visibilitychange', () => { if (!historyAuto.timer) historyAuto.timer = setTimeout(fire, 2000); }, { once: true }); return; }
      if (busy) { historyAuto.timer = setTimeout(fire, 5000); return; }
      historyAuto.attempts += 1;
      run(null, checkSession => loadHistory(chainId, checkSession, true), '#pf-status');
    };
    historyAuto.timer = setTimeout(fire, plan.delayMs);
    historyAuto.dueAt = Date.now() + plan.delayMs;
  }
  showHistoryAuto(plan, new Date(historyAuto.dueAt).toLocaleTimeString());
  return true;
}
$('#rc-auto-cancel').addEventListener('click', () => {
  historyAuto.cancelled = true; stopHistoryAuto(false); if (lastReconcile) planHistoryAuto(lastReconcile);
  setText('#pf-status', 'Automatic history re-load turned off for these transactions.'); $('#rc-state').focus();
});
// Reconciliation (pilot / rollback step): history vs this page's transactions vs balances. Read-only, kept in memory only.
const RC_CHECK = { match: 'Matches', fees: 'Lower by network fees', differs: 'Differs', partial: 'History partial', unknown: 'Check balances first' };
function clearReconcile() { stopHistoryAuto(); show('#rc-auto', false); setText('#rc-auto-text', ''); for (const id of ['#rc-rows', '#rc-findings', '#rc-outside-list', '#rc-marked-list']) $(id).replaceChildren(); for (const id of ['#rc-state', '#rc-register', '#rc-updated']) setText(id, ''); show('#rc-updated', false); show('#rc-box', false); }
// Pilot transfer register (wallet-src/pilot-register.js): public transaction IDs only, in this browser only.
let pilotRegister;
try { pilotRegister = cleanRegister(JSON.parse(localStorage.getItem(REGISTER_KEY) || '{}')); } catch { pilotRegister = { entries: [] }; }
function savePilotRegister() { try { localStorage.setItem(REGISTER_KEY, JSON.stringify(pilotRegister)); return true; } catch { setText('#pf-status', 'This browser blocked saving. Remembered transfers last until you close the page.'); return false; } }
const txWhen = t => t.time ? new Date(t.time).toLocaleString() : `block ${t.block ?? '—'}`;
function explorerLink(hash) {
  const link = el('a', 'text-button', 'View ↗'); link.href = `${lastHistory.explorer}/tx/${hash}`; link.target = '_blank'; link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `View transaction ${hash.slice(0, 10)} on the explorer`); return link;
}
function renderReconcileLists(result) {
  const outside = $('#rc-outside-list'), marked = $('#rc-marked-list'); outside.replaceChildren(); marked.replaceChildren();
  for (const t of result.outside) {
    const li = el('li', `rc-item${t.aboveLimit ? ' is-over' : ''}`), main = el('div'), id = `rc-reason-${t.hash.slice(2, 12)}`;
    main.append(el('strong', '', `Sent ${amountText(t.amount)} ${t.token}${t.aboveLimit ? ' · above the limit' : ''}`), el('span', 'hint', `To ${t.to ? `${t.to.slice(0, 6)}…${t.to.slice(-4)}` : 'unknown'} · ${txWhen(t)} · ${t.hash.slice(0, 10)}…`));
    const label = el('label', 'visually-hidden-label', `How was the ${amountText(t.amount)} ${t.token} transfer sent?`); label.htmlFor = id;
    const select = el('select'); select.id = id; select.append(new Option('How was it sent?', ''));
    for (const [value, text] of Object.entries(RC_REASONS)) select.append(new Option(text, value));
    const mark = el('button', 'button secondary', 'Mark as mine'); mark.type = 'button'; mark.dataset.hash = t.hash;
    mark.setAttribute('aria-label', `Mark as mine: sent ${amountText(t.amount)} ${t.token}, ${txWhen(t)}`);
    mark.addEventListener('click', () => {
      if (!select.value) { setText('#pf-status', 'Choose how the transfer was sent first.'); select.focus(); return; }
      pilotRegister = markKnown(pilotRegister, { hash: t.hash, chainId: result.chainId, reason: select.value });
      const saved = savePilotRegister(); renderReconcile();
      if (saved) setText('#pf-status', `Marked as yours: ${reasonLabel(select.value).toLowerCase()}. Remembered in this browser.`);
      ($('#rc-outside-list .button') || $('#rc-state')).focus();
    });
    li.append(main, label, select, explorerLink(t.hash), mark); outside.append(li);
  }
  for (const t of result.explained) {
    const li = el('li', `rc-item${t.aboveLimit ? ' is-over' : ''}`), main = el('div');
    main.append(el('strong', '', `Sent ${amountText(t.amount)} ${t.token}`), el('span', 'hint', `${reasonLabel(t.reason)} · ${txWhen(t)} · ${t.hash.slice(0, 10)}…`));
    const undo = el('button', 'text-button', 'Undo'); undo.type = 'button'; undo.setAttribute('aria-label', `Undo marking: sent ${amountText(t.amount)} ${t.token}, ${txWhen(t)}`);
    undo.addEventListener('click', () => {
      pilotRegister = unmark(pilotRegister, { hash: t.hash, chainId: result.chainId }); savePilotRegister(); renderReconcile();
      setText('#pf-status', 'No longer marked. The transfer is back on the list to check.');
      ($('#rc-marked-list .text-button:not([href])') || $('#rc-outside-list select') || $('#rc-state')).focus();
    });
    li.append(main, explorerLink(t.hash), undo); marked.append(li);
  }
  show('#rc-outside', result.outside.length > 0); show('#rc-marked', result.explained.length > 0);
  const sum = registerSummary(pilotRegister);
  setText('#rc-register', sum.page || sum.marked ? `Remembered in this browser since ${new Date(sum.since).toLocaleDateString()}: ${sum.page} transaction${sum.page === 1 ? '' : 's'} submitted from FYNX and ${sum.marked} marked as yours (public transaction IDs only). They travel to your other devices in the Launch readiness test report.${checkedCount(pilotRegister) ? ` What the last status check said travels too (${checkedCount(pilotRegister)} of the ${sum.page} FYNX transfer${sum.page === 1 ? '' : 's'} checked).` : ''}` : 'Transactions you submit from this page are remembered in this browser, so a later reconciliation knows they came from FYNX.');
  $('#rc-forget').hidden = !(sum.page || sum.marked);
}
function renderReconcile() {
  if (!lastHistory) return;
  const balances = lastPortfolio?.rows?.find(r => r.chainId === lastHistory.chainId) || null;
  const result = lastReconcile = reconcile({ history: lastHistory, journal: [...journal.values()], balances, wallet: lastHistory.address || lastPortfolio?.address || null, policy: mainnetPolicy(), known: forNetwork(pilotRegister, lastHistory.chainId) });
  const state = $('#rc-state'); state.className = `rc-state is-${result.state}`; state.textContent = `${result.network} · ${RC_STATE[result.state]}`;
  const body = $('#rc-rows'); body.replaceChildren();
  for (const token of ['ETH', 'USDC']) {
    const t = result.totals[token], b = result.balance[token], tr = document.createElement('tr');
    const cells = [['Asset', token, ''], ['Received', `${amountText(t.in)} (${t.inCount})`, ''], ['Sent', `${amountText(t.out)} (${t.outCount})`, ''], ['Net', t.net.startsWith('-') ? `−${amountText(t.net.slice(1))}` : amountText(t.net), ''], ['Balance', b.actual === null ? '—' : amountText(b.actual), ''], ['Check', RC_CHECK[b.state], `is-${b.state}`]];
    for (const [label, text, cls] of cells) { const td = document.createElement('td'); td.dataset.label = label; td.textContent = text; if (cls) td.className = cls; tr.append(td); }
    body.append(tr);
  }
  const list = $('#rc-findings'); list.replaceChildren();
  for (const f of result.findings) list.append(el('li', `is-${f.tone}`, f.text));
  renderReconcileLists(result);
  show('#rc-box', true);
  return planHistoryAuto(result);
}
$('#rc-copy').addEventListener('click', async () => {
  if (!lastReconcile) return;
  try { await navigator.clipboard.writeText(reconcileReport(lastReconcile)); setText('#pf-status', 'Reconciliation report copied. It has totals, findings, dates, shortened addresses and public transaction IDs only.'); }
  catch { setText('#pf-status', 'Copying was blocked by the browser. Use Download instead.'); }
});
$('#rc-forget').addEventListener('click', () => {
  if (!window.confirm('Forget every remembered FYNX transaction and every transfer you marked as yours, in this browser? The next reconciliation will list them as “not from FYNX” again.')) return;
  pilotRegister = { entries: [] }; try { localStorage.removeItem(REGISTER_KEY); } catch { /* ignore */ }
  renderReconcile(); setText('#pf-status', 'Remembered transfers forgotten in this browser.'); $('#rc-state').focus();
});
$('#rc-download').addEventListener('click', () => {
  if (!lastReconcile) return;
  const url = URL.createObjectURL(new Blob([reconcileReport(lastReconcile)], { type: 'text/markdown' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-reconciliation-${lastReconcile.network.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${lastReconcile.checkedAt.slice(0, 10)}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setText('#pf-status', 'Reconciliation report downloaded.');
});
async function ready() {
  if (window.top !== window.self) throw new Error('Open the FYNX workspace directly in its own browser tab.');
  // Keep wallet authentication separate from the main site's default Firebase session.
  const app = initializeApp(firebaseConfig, 'fynx-wallet-owner');
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptchaEnterpriseSiteKey), isTokenAutoRefreshEnabled: true });
  auth = getAuth(app);
  await setPersistence(auth, inMemoryPersistence);
  const callable = httpsCallable(getFunctions(app, functionsRegion), 'fynxWalletWorkspace', { timeout: 30000 });
  api = async data => {
    const expected = generation, result = (await callable(data)).data;
    if (expected !== generation) throw new Error('Your session changed. Sign in again.');
    return result;
  };
  for (const id of ['#google-login', '#email-submit', '#reset-password']) $(id).disabled = false;
  $('#passkey-login').disabled = !browserSupportsWebAuthn();
  setText('#auth-status', '');
  onAuthStateChanged(auth, async user => {
    const current = ++generation;
    clearPrivateWorkspace(); selectTab('dashboard');
    if (!user) return;
    setText('#auth-status', 'Checking owner access…');
    try {
      await readSignInInfo();
      await refreshSession();
      if (current !== generation) return;
      setText('#account-name', user.email || 'Verified owner');
      setText('#auth-status', ''); show('#signin', false); show('#workspace', true);
      $('#password').value = ''; lastActivity = Date.now(); armIdleTimer();
      await loadDashboard();
    } catch (error) {
      if (current !== generation) return;
      setText('#auth-status', errorMessage(error));
      await signOut(auth);
    }
  });
}
$('#google-login').addEventListener('click', event => run(event.currentTarget, async () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
}, '#auth-status'));
$('#email-login').addEventListener('submit', event => { event.preventDefault(); run($('#email-submit'), async () => { try { await signInWithEmailAndPassword(auth, $('#email').value.trim(), $('#password').value); } finally { $('#password').value = ''; } }, '#auth-status'); });
$('#reset-password').addEventListener('click', event => run(event.currentTarget, async () => {
  if (!$('#email').reportValidity() || !$('#email').value.trim()) return;
  await sendPasswordResetEmail(auth, $('#email').value.trim(), { url: 'https://www.fynxfinanceworld.com/wallet/owner.html', handleCodeInApp: false });
  setText('#auth-status', 'If this account supports email recovery, Firebase will send a password setup or reset link.');
}, '#auth-status'));
$('#passkey-login').addEventListener('click', event => run(event.currentTarget, async () => {
  const request = await api({ action: 'passkey-login-options' });
  const response = await startAuthentication({ optionsJSON: request.options });
  const result = await api({ action: 'passkey-login', id: request.id, response });
  await signInWithCustomToken(auth, result.token);
}, '#auth-status'));
$('#logout').addEventListener('click', async () => {
  ++generation; clearPrivateWorkspace();
  await signOut(auth); window.location.assign('./');
});
$('#add-passkey').addEventListener('click', event => run(event.currentTarget, async () => {
  const request = await api({ action: 'passkey-register-options' });
  const response = await startRegistration({ optionsJSON: request.options });
  await api({ action: 'passkey-register', id: request.id, response });
  await refreshSession(); setText('#workspace-status', 'Passkey added. You can use it the next time you sign in.');
}));
for (const button of document.querySelectorAll('[data-tab]')) button.addEventListener('click', () => {
  selectTab(button.dataset.tab);
});
$('#connect-wallet').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  const provider = providers.get($('#wallet-choice').value);
  if (!provider) throw new Error('Open an Ethereum wallet extension, then reload this page. Keep recovery words in your wallet.');
  connection?.close(); clearWallet();
  connection = new AssetConnection(provider, () => { clearWallet(); setText('#workspace-status', 'Wallet account or network changed. Connect and verify again.'); }, selectedNetwork().id);
  const address = await connection.connect();
  checkSession();
  setText('#wallet-address', address); setText('#workspace-status', 'Connected. Review and sign the ownership message next.');
}));
$('#switch-network').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  const provider = providers.get($('#wallet-choice').value);
  if (!provider) throw new Error('Open a wallet extension first.');
  const network = selectedNetwork();
  try { await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: network.hex }] }); }
  catch (error) {
    if (error.code !== 4902) throw error;
    await provider.request({ method: 'wallet_addEthereumChain', params: [{ chainId: network.hex, chainName: network.name, rpcUrls: [network.rpc], blockExplorerUrls: [network.explorer], nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 } }] });
  }
  checkSession();
  setText('#workspace-status', `${network.name} selected. Connect your wallet again.`);
}));
$('#verify-wallet').addEventListener('click', event => run(event.currentTarget, async () => {
  await connection.assertCurrent();
  const address = connection.address;
  challenge = await api({ action: 'wallet-challenge', address, chainId: connection.network.id });
  await connection.assertCurrent();
  if (connection.address !== address) throw new Error('Wallet changed. Try again.');
  setText('#signing-message', challenge.message); show('#signing-review', true);
}));
$('#sign-message').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  const expected = generation, currentConnection = connection, currentChallenge = challenge;
  const signature = await currentConnection.signChallenge(currentChallenge);
  const result = await api({ action: 'wallet-verify', id: currentChallenge.id, signature });
  if (expected !== generation || currentConnection !== connection) throw new Error('Session changed. Connect again.');
  await connection.assertCurrent();
  clearPortfolio(); verifiedAddress = result.wallet.address; session.wallet = result.wallet;
  setText('#wallet-proof', 'Ownership verified by FYNX.'); setText('#receive-address', verifiedAddress);
  show('#signing-review', false); challenge = null;
  await refreshBalances(checkSession); await renderReceive();
  setText('#workspace-status', 'Wallet signature verified and saved.');
}));
$('#cancel-sign').addEventListener('click', () => { challenge = null; show('#signing-review', false); });
$('#unlink-wallet').addEventListener('click', event => run(event.currentTarget, async () => { await api({ action: 'wallet-unlink' }); session.wallet = null; clearPortfolio(); connection?.close(); connection = null; clearWallet(); setText('#workspace-status', 'Wallet unlinked. Your wallet keys and assets remain in your wallet.'); }));
$('#refresh-balance').addEventListener('click', event => run(event.currentTarget, refreshBalances));
$('#copy-address').addEventListener('click', event => run(event.currentTarget, async () => { await connection.assertCurrent(); await navigator.clipboard.writeText(verifiedAddress); setText('#workspace-status', `Address copied. Use ${connection.network.name} only.`); }));
$('#send-form').addEventListener('submit', event => { event.preventDefault(); run($('#review-transfer'), async checkSession => {
  if (!verifiedAddress || connection.address !== verifiedAddress) throw new Error('Verify your wallet first.');
  const symbol = $('#send-asset').value;
  if (symbol === 'USDC') {
    const prepared = await connection.prepareTokenTransfer($('#recipient').value.trim(), $('#amount').value.trim());
    checkSession(); renderAction(prepared); return;
  }
  const prepared = await connection.prepareTransfer($('#recipient').value.trim(), $('#amount').value.trim());
  checkSession(); show('#action-review', false); actionReview = null; review = prepared;
  const details = $('#transfer-details'); details.replaceChildren();
  for (const [name, value] of [['Network', connection.network.name], ['From', review.tx.from], ['Recipient', review.tx.to], ['Amount', `${review.amount} test ETH`], ['Estimated network fee', `${review.fee} test ETH`]]) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = name; dd.textContent = value; details.append(dt, dd); }
  show('#transfer-review', true);
}); });
$('#cancel-transfer').addEventListener('click', () => { connection?.cancelTransfer(); review = null; show('#transfer-review', false); });
$('#send-transfer').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  if (!verifiedAddress || connection?.address !== verifiedAddress) throw new Error('Verify your wallet again.');
  // Consume the review before asking the wallet so a retry cannot double-submit.
  const current = review; review = null; show('#transfer-review', false);
  const hash = await connection.sendTransfer(current);
  checkSession(); pendingHash = hash;
  setText('#transaction-status', 'Submitted to the network. Confirmation is still pending.');
  trackTransaction(hash, 'ETH transfer', current.tx?.to);
  $('#transaction-link').href = `${connection.network.explorer}/tx/${pendingHash}`;
  show('#transaction-link', true); show('#check-receipt', true);
}));
$('#check-receipt').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  const result = await checkStatus(pendingHash, checkSession);
  setText('#transaction-status', `${result.label} on ${connection.network.name}. ${result.detail}`);
  if (isSettled(result)) show('#check-receipt', false);
}));
// Read-only status check: never signs or resends. Remembers the nonce so a
// later check can tell a replaced (sped-up/cancelled) transaction from a dropped one.
async function checkStatus(hash, checkSession) {
  const current = connection;
  if (!current?.address) throw new Error('Connect your wallet first.');
  const item = journal.get(hash);
  if (item && item.network.id !== current.network.id) throw new Error(`Switch to ${item.network.name} to check this transaction.`);
  const epoch = await current.assertCurrent();
  const result = await checkTransaction(request => current.provider.request(request), hash, item ? { from: item.address, nonce: item.nonce, submittedAt: item.submittedAt } : {}, current.network);
  checkSession(); await current.assertCurrent(epoch);
  if (current !== connection) throw new Error('Wallet changed.');
  const before = item?.status;
  rememberOutcome(hash, current.network.id, result);
  // A confirmed USDC send, approval or swap from this wallet teaches the fee card what such a transaction really uses.
  if ((item || (result.from && result.from.toLowerCase() === current.address.toLowerCase())) && result.fee) {
    const next = addMeasured(measuredFees, { chainId: current.network.id, call: result.call || item?.call, status: result.status, fee: result.fee, hash });
    if (next.length !== measuredFees.length) { measuredFees = next; saveMeasuredFees(); renderFees(); }
  }
  if (item) { item.status = result.status; item.result = result; item.checkedAt = Date.now(); if (Number.isSafeInteger(result.nonce)) item.nonce = result.nonce; if (result.call) item.call = result.call; renderJournal(); renderRecipientCheck(); }
  // Just turned out to be replaced: look up the speed-up / cancel that took its place once, by itself.
  if (item && result.status === 'replaced' && before !== 'replaced' && !item.replacement) {
    try { await lookUpReplacement(item, checkSession); } catch (error) { if (/session changed|Wallet changed|Sign in again/i.test(error.message || '')) throw error; item.replacementNote = `The replacement could not be looked up: ${errorMessage(error)}`; renderJournal(); }
  }
  // A swap just confirmed (or failed): read what it really did from its receipt, once, read-only.
  if (item && !item.swap && ((item.isSwap && ['confirmed', 'failed'].includes(result.status)) || looksLikeSwap(result, current.network))) { await loadSwapResult(item, current, checkSession); renderJournal(); }
  // An approval (or revoke) on this network's USDC just confirmed: read the spending permissions again, read-only.
  if (item && result.status === 'confirmed' && before !== 'confirmed' && isApprovalCall(result.call || item.call, current.network)) refreshPermissions({ quiet: true }).catch(() => {});
  // Keep the reconciliation current: a transfer that just settled changes what it expects in the history.
  if (item && lastHistory && settledChange(before, item, lastHistory.chainId)) {
    const auto = renderReconcile();
    setText('#rc-updated', `Updated ${new Date().toLocaleTimeString()}: “${item.label}” is now ${(result.label || result.status).toLowerCase()}. ${auto ? 'The history is loaded again by itself shortly to include it.' : 'Press Load history again to include it in the totals.'}`); show('#rc-updated', true);
  }
  return result;
}

// A settled answer about a transfer submitted from FYNX is kept with it in the pilot register, so Today can say
// whether the last transfer went through without checking again (public facts only; this browser only).
function rememberOutcome(hash, chainId, result) {
  const next = recordOutcome(pilotRegister, { hash, chainId, status: result?.status, deep: result?.deep === true });
  if (next === pilotRegister) return;
  pilotRegister = next; savePilotRegister();
}
// Read-only: finds the transaction that replaced a submitted one (same wallet, same nonce) and keeps it
// with the Track entry, so the list and the reconciliation can show where the transfer went.
async function lookUpReplacement(item, checkSession) {
  const current = connection;
  if (!current?.address) throw new Error('Connect your wallet first.');
  if (item.network.id !== current.network.id) throw new Error(`Switch to ${item.network.name} to look this up.`);
  const epoch = await current.assertCurrent();
  // Outgoing transfers in the loaded history are candidates when the connection cannot read old blocks.
  const candidates = lastHistory && lastHistory.chainId === item.network.id ? (lastHistory.items || []).filter(i => i && i.direction === 'out' && typeof i.hash === 'string' && !journal.has(i.hash)).map(i => i.hash).reverse() : [];
  const found = await findReplacement(request => current.provider.request(request), { hash: item.hash, from: item.address, nonce: item.nonce, original: item.call || null, submittedAt: item.submittedAt, candidates }, current.network);
  checkSession(); await current.assertCurrent(epoch);
  if (current !== connection) throw new Error('Wallet changed.');
  item.replacementCheckedAt = Date.now();
  if (found.state === 'found') {
    const first = !item.replacement || item.replacement.hash !== found.hash;
    item.replacement = found; item.replacementNote = null;
    // Remembered like a FYNX transfer, so a reconciliation in a later session still knows it.
    if (first) { pilotRegister = addSubmitted(pilotRegister, { hash: found.hash, label: `${item.label} (replacement)`.slice(0, 80), network: item.network, address: item.address, submittedAt: Date.now() }); savePilotRegister(); }
    rememberOutcome(found.hash, item.network.id, found);
  } else item.replacementNote = found.detail;
  renderJournal();
  if (lastHistory && lastHistory.chainId === item.network.id) renderReconcile();
  return found;
}

function detailList(id, entries) {
  const list = $(id); list.replaceChildren();
  for (const [name, value] of entries) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = name; dd.textContent = String(value); list.append(dt, dd); }
}
// Step 2 line plus the Step 3 / Step 4 warnings when USDC is chosen and the connected wallet is blocked. Information
// only: the transfer and swap reviews keep their own checks and are not changed by this.
function ownBlockFor() { return ownBlock && connection?.address && ownBlock.key === activityKey(connection.network.id, connection.address) ? ownBlock : null; }
function renderOwnBlock() {
  const saved = ownBlockFor();
  const put = (id, notice) => { const node = $(id); node.className = `own-block is-${notice?.tone || 'info'}`; node.textContent = notice?.text || ''; show(id, !!notice); };
  const balances = saved ? ownBlockNotice(saved.blocked, saved.network, 'balances') : null;
  put('#usdc-block', balances && { ...balances, text: `${balances.text} ${ownBlockAge(saved.checkedAt).text}` });
  put('#send-block', saved && $('#send-asset').value === 'USDC' ? ownBlockNotice(saved.blocked, saved.network, 'send') : null);
  put('#swap-block', saved ? ownBlockNotice(saved.blocked, saved.network, 'swap') : null);
}
// A stale reading (older than 10 minutes) is read again, read-only, when USDC is chosen for a transfer, so the
// warning in Step 3 reflects the list as it is now. Any wallet or network change already clears the reading
// (clearWallet) and it is read again with the balances after verification.
let ownBlockReading = false;
async function rereadOwnBlock() {
  const current = connection, saved = ownBlockFor();
  if (ownBlockReading || !current || !verifiedAddress || current.address !== verifiedAddress || !saved || !ownBlockAge(saved.checkedAt).stale) return;
  ownBlockReading = true;
  try {
    const epoch = current.epoch;
    const blocked = await readOwnBlock(request => current.provider.request(request), current.address, current.network).catch(() => null);
    await current.assertCurrent(epoch);
    if (current !== connection) return;
    ownBlock = { key: activityKey(current.network.id, current.address), network: current.network, blocked, checkedAt: Date.now() };
  } catch { /* wallet changed while reading: clearWallet already reset the status */ }
  finally { ownBlockReading = false; renderOwnBlock(); }
}
$('#send-asset').addEventListener('change', () => { renderOwnBlock(); if ($('#send-asset').value === 'USDC') rereadOwnBlock(); });
// Keep "Checked n minutes ago" current while Crypto tools is open.
setInterval(() => { if (ownBlock && !$('#tab-wallet').hidden && !document.hidden) renderOwnBlock(); }, 60000);
// Spending permissions (wallet-src/spend-permissions.js): read-only USDC allowance checks for the connected wallet.
// Reads go through the connected wallet's own read calls; nothing is approved, revoked, signed or sent from here.
const REVOKE_STEP = 'swaps/revoke';
function permNetwork() { if (connection?.network) return connection.network; try { return selectedNetwork(); } catch { return {}; } }
function permFor() {
  const n = permNetwork();
  return permReading && connection?.address && permReading.chainId === Number(n.id) && permReading.owner === connection.address.toLowerCase() ? permReading : null;
}
function saveSpenders() { try { localStorage.setItem(SPENDERS_KEY, JSON.stringify(spenders)); } catch { setText('#sp-form-status', 'This browser blocked saving. The address is checked for this visit only.'); } }
async function refreshPermissions({ quiet = false } = {}) {
  const current = connection;
  if (permBusy || !current?.address) return;
  const network = current.network;
  if (!network.usdc) { setText('#sp-status', `${network.name} has no USDC in FYNX, so there are no USDC permissions to check.`); return; }
  permBusy = true; updateWalletControls();
  if (!quiet) setText('#sp-status', 'Reading the USDC contract…');
  try {
    const epoch = current.epoch;
    const reading = await readPermissions(request => current.provider.request(request), current.address, permissionTargets(network, spenders), network);
    await current.assertCurrent(epoch);
    if (current !== connection) return;
    permReading = reading; permReadingAt = Date.now();
    setText('#sp-status', quiet ? 'Read again by itself after your approval confirmed.' : '');
  } catch (error) { if (current === connection) setText('#sp-status', /Wallet changed|session/i.test(error?.message || '') ? 'Your wallet or network changed. Check again.' : errorMessage(error)); }
  finally { permBusy = false; renderPermissions(); renderCryptoTests(); updateWalletControls(); }
}
function revokeRecord() { return launchRecords[REVOKE_STEP] || null; }
function addRevokeEvidence(line, status) {
  const entry = stepIndex(launchPlan).get(REVOKE_STEP); if (!entry) return;
  const note = evidenceNote(line, revokeRecord()?.note);
  if (!note) { setText(status, 'The test note is full. Edit the note in the test list first.'); return; }
  recordWalletStep(entry.gate, entry.step, { note }, '.sp-add-evidence');
  setText(status, 'Reading added to the note of “Revoke swap allowance”. Record Passed there when you have checked it yourself.');
  renderPermissions();
}
function renderPermissions() {
  const list = $('#sp-list'), network = permNetwork(), reading = permFor();
  list.replaceChildren();
  const targets = permissionTargets(network, spenders);
  const byAddress = new Map((reading?.rows || []).map(r => [r.address, r]));
  const head = $('#sp-headline');
  if (reading) {
    const text = permissionsHeadline({ rows: targets.map(t => byAddress.get(t.address) || { ...t, units: null, error: 'Added after the last reading: press Check permissions.' }) }, network);
    head.textContent = `${text} ${readingAge(permReadingAt).text}`;
    head.className = `sp-headline${reading.rows.some(r => allowanceState(r.units) === 'unlimited') ? ' is-bad' : ''}`;
    show('#sp-headline', true);
  } else {
    show('#sp-headline', false);
    if (!connection?.address && !$('#sp-status').textContent) setText('#sp-status', network.usdc ? 'Connect your wallet (Step 1) to check its permissions.' : '');
  }
  if (!network.usdc) { setText('#sp-status', `${network.name || 'This network'} has no USDC in FYNX, so there are no USDC permissions to check.`); return; }
  for (const target of targets) {
    const row = byAddress.get(target.address) || { ...target, units: null, error: reading ? 'Added after the last reading: press Check permissions.' : 'Not read yet.' };
    const words = describePermission({ ...row, name: target.name }, { network, balance: reading?.balance ?? null });
    const li = el('li', `sp-row is-${words.tone}`), main = el('div', 'sp-main');
    const name = el('span', 'sp-name', target.name || 'Saved address'); name.append(el('span', 'sp-badge', words.badge));
    main.append(name, el('span', 'sp-addr', target.address), el('p', '', words.text));
    const actions = el('div', 'sp-actions');
    if (network.explorer) { const a = el('a', '', 'View on explorer ↗'); a.href = `${network.explorer}/address/${target.address}`; a.target = '_blank'; a.rel = 'noopener noreferrer'; actions.append(a); }
    if (target.pinned && typeof row.units === 'bigint' && row.units > 0n && !$('#revoke-allowance').disabled) {
      const go = el('button', 'text-button', 'Go to Revoke swap allowance'); go.type = 'button';
      go.addEventListener('click', () => { $('#revoke-allowance').scrollIntoView({ block: 'center' }); $('#revoke-allowance').focus({ preventScroll: true }); });
      actions.append(go);
    }
    if (!target.pinned) {
      const remove = el('button', 'text-button', 'Remove'); remove.type = 'button'; remove.setAttribute('aria-label', `Remove ${target.name || target.address} from the list`);
      remove.addEventListener('click', () => { spenders = removeSpender(spenders, network.id, target.address); saveSpenders(); setText('#sp-form-status', 'Removed from the list.'); renderPermissions(); $('#sp-address').focus(); });
      actions.append(remove);
    }
    main.append(actions); li.append(main); list.append(li);
  }
  const line = reading ? revokeEvidence(reading, network, permReadingAt) : '';
  if (line) {
    const rec = revokeRecord(), added = (rec?.note || '').includes(line.replace(/\.$/, ''));
    const box = el('li', 'sp-evidence');
    box.append(el('span', '', rec?.result === 'pass' ? 'Zero allowance for the swap router, and “Revoke swap allowance” is recorded as Passed.' : 'Zero allowance for the swap router: the result the “Revoke swap allowance” launch test asks you to confirm.'));
    const b = el('button', 'text-button sp-add-evidence', added ? 'Reading added to the test note ✓' : 'Add this reading to the test note'); b.type = 'button'; b.disabled = added;
    b.addEventListener('click', () => addRevokeEvidence(line, '#sp-status'));
    box.append(b); list.append(box);
  }
}
$('#sp-check').addEventListener('click', () => { setText('#sp-form-status', ''); refreshPermissions(); });
$('#sp-form').addEventListener('submit', event => {
  event.preventDefault();
  const network = permNetwork();
  const { saved, error } = addSpender(spenders, network, $('#sp-address').value, $('#sp-label').value, { own: connection?.address || verifiedAddress });
  if (error) { setText('#sp-form-status', error); $('#sp-address').focus(); return; }
  spenders = saved; saveSpenders(); $('#sp-form').reset();
  setText('#sp-form-status', connection?.address ? 'Added. Reading its permission now…' : 'Added. Connect your wallet to read its permission.');
  renderPermissions();
  if (connection?.address) refreshPermissions().then(() => setText('#sp-form-status', 'Added and checked.'));
});
setInterval(() => { if (permReading && !$('#tab-wallet').hidden && !document.hidden) renderPermissions(); }, 60000);

// Network fees (wallet-src/fee-check.js): what sending ETH, sending USDC, an approval and a swap cost right now on
// the network the wallet is on, read-only through the connected wallet. In this page only; nothing is saved.
async function refreshFees() {
  const current = connection;
  if (feeBusy || !current?.address) return;
  feeBusy = true; updateWalletControls(); setText('#fc-status', 'Reading the network fee…');
  try {
    const epoch = current.epoch;
    const reading = await readFees(request => current.provider.request(request), current.network, { owner: current.address });
    await current.assertCurrent(epoch);
    if (current !== connection) return;
    feeReading = reading; feeHistory = addFeeReading(feeHistory, reading);
    if (reading.chainId === 8453) { baseFeeReading = reading; renderPilotEmail(); }
    setText('#fc-status', reading.l1Missing ? 'Read. The Base data fee could not be read, so amounts marked “>” are only part of the fee.' : '');
  } catch (error) { if (current === connection) setText('#fc-status', /Wallet changed|session|Switch your wallet/i.test(error?.message || '') ? 'Your wallet or network changed. Check again.' : errorMessage(error)); }
  finally { feeBusy = false; renderFees(); updateWalletControls(); }
}
function feeFor() {
  return feeReading && connection?.address && feeReading.chainId === Number(connection.network.id) && feeReading.owner === connection.address.toLowerCase() ? feeReading : null;
}
function renderFees() {
  const box = $('#fc-result'); if (!box) return;
  const reading = feeFor();
  if (!reading) {
    show('#fc-result', false);
    if (!connection?.address) setText('#fc-status', $('#fc-status').textContent.startsWith('Read') ? '' : 'Connect your wallet (Step 1) to read the fees on its network.');
    else if (!feeBusy && /^Connect your wallet/.test($('#fc-status').textContent)) setText('#fc-status', 'Press Check fees to read the fees on this network now.');
    return;
  }
  const network = connection.network, opts = { price: ethPrice }, age = feeAge(reading);
  show('#fc-result', true); box.classList.toggle('is-stale', age.stale);
  setText('#fc-headline', feeHeadline(reading, network, opts));
  setText('#fc-meta', `Gas price ${gweiText(reading.gasPrice)} gwei${reading.block !== null ? ` · block ${reading.block.toLocaleString('en-US')}` : ''} · read ${age.text}${age.stale ? ' — fees move block by block, check again before you rely on it' : ''}.${network.testnet || ethPrice ? '' : ' Dollar amounts appear once prices are loaded (Portfolio & history).'}`);
  const rows = feeCosts(reading, network, measuredFees), unit = network.testnet ? 'test ETH' : 'ETH';
  $('#fc-list').replaceChildren(...rows.map(row => {
    const c = costLine(row, network, opts), li = el('li', 'fc-row');
    const amount = el('span', 'fc-amount', c.amount); if (c.money) amount.append(el('span', 'fc-money', c.money));
    const covers = coverCount(reading.balance, row.total);
    const detail = el('span', 'fc-detail', c.detail);
    if (covers !== null) detail.append(document.createTextNode(' · '), el('span', 'fc-cover-n', covers >= 1000 ? 'your ETH covers 1,000+ of these' : covers === 0 ? 'your ETH does not cover this fee' : `your ETH covers about ${covers.toLocaleString('en-US')}`));
    li.append(el('span', 'fc-label', row.label), amount, detail);
    if (c.own) li.append(el('span', 'fc-own', c.own));
    return li;
  }));
  const usdcRow = rows.find(r => r.id === 'usdc'), usdcCovers = usdcRow ? coverCount(reading.balance, usdcRow.total) : null;
  if (reading.balance !== null) {
    $('#fc-cover').textContent = `Your connected wallet holds ${feeEth(reading.balance, 4)} ${unit}.${usdcRow && usdcCovers !== null && usdcCovers < 3 ? ` That is not enough for three USDC transfers at today's fee: ${network.testnet ? 'get more test ETH from a faucet (Test session guide)' : 'add a little ETH before sending USDC'}.` : ''}`;
    show('#fc-cover', true);
  } else show('#fc-cover', false);
  setText('#fc-pilot', pilotLine(reading, network, { ...opts, measured: measuredFees }));
  const measured = measuredSummary(measuredFees, reading.chainId);
  setText('#fc-measured-text', measured || 'Amounts marked “≤” are typical upper amounts. Once your own USDC sends, approvals or swaps on this network confirm in Track, the card also shows what they really used.');
  show('#fc-forget', !!measured);
  const trend = feeTrendText(feeTrend(feeHistory, reading.chainId));
  setText('#fc-trend', trend); show('#fc-trend', !!trend);
}
$('#fc-check').addEventListener('click', refreshFees);
$('#fc-forget').addEventListener('click', () => {
  measuredFees = []; saveMeasuredFees(); renderFees();
  setText('#fc-status', 'Measured transactions forgotten in this browser. The card uses typical amounts again.'); $('#fc-check').focus();
});
$('#fc-copy').addEventListener('click', async () => {
  const reading = feeFor(); if (!reading) return;
  try { await navigator.clipboard.writeText(feeMarkdown(reading, connection.network, { price: ethPrice, history: feeHistory, measured: measuredFees })); setText('#fc-status', 'Fees copied (no wallet address). Paste them into a note, the pilot invitation or a support reply.'); }
  catch { setText('#fc-status', 'Copying was blocked by the browser. Select the figures above instead.'); }
});
setInterval(() => { if (feeReading && !$('#tab-wallet').hidden && !document.hidden) renderFees(); }, 60000);
// Signature check (wallet-src/sign-check.js): explain a signing request, or find who signed a message. Read-only and
// local: the pasted text never leaves this page and is cleared on sign-out.
const SC_LEVEL = { danger: 'Do not sign', caution: 'Check carefully', safe: 'Looks as expected', stop: 'Stop', info: '' };
let scResult = null;
function signContext() {
  const saved = Object.entries(walletNames || {}).map(([address, v]) => ({ address, label: v?.label || '' }));
  const decimals = cleanDecimals($('#sc-decimals')?.value);
  return { own: connection?.address || null, saved, chainId: connection?.network?.id ?? (Number($('#network-choice')?.value) || null), decimals: decimals === undefined ? null : decimals };
}
function setScMode(mode) {
  for (const b of document.querySelectorAll('[data-sc-mode]')) b.setAttribute('aria-pressed', String(b.dataset.scMode === mode));
  show('#sc-explain', mode === 'explain'); show('#sc-verify', mode === 'verify'); setText('#sc-status', '');
}
function renderSignCheck() {
  const badDecimals = cleanDecimals($('#sc-decimals').value) === undefined;
  if (badDecimals) $('#sc-decimals').setAttribute('aria-invalid', 'true'); else $('#sc-decimals').removeAttribute('aria-invalid');
  const r = explainRequest($('#sc-input').value, signContext());
  scResult = r;
  const box = $('#sc-result');
  if (r.kind === 'empty') { show('#sc-result', false); setText('#sc-status', 'Paste a signing request first.'); $('#sc-input').focus(); return; }
  if (r.kind === 'secret') { $('#sc-input').value = ''; }
  box.className = `sc-result is-${r.level}`;
  setText('#sc-verdict', `${SC_LEVEL[r.level] ? `${SC_LEVEL[r.level]}: ` : ''}${r.verdict}`);
  setText('#sc-what', r.what);
  $('#sc-facts').replaceChildren(...r.facts.flatMap(([k, v]) => [el('dt', '', k), el('dd', '', v)]));
  show('#sc-facts', r.facts.length > 0);
  $('#sc-flags').replaceChildren(...r.flags.map(f => el('li', `sc-flag is-${f.level}`, f.text)));
  $('#sc-advice').replaceChildren(...r.advice.map(a => el('li', '', a)));
  show('#sc-copy', r.kind !== 'secret');
  show('#sc-result', true); setText('#sc-status', r.kind === 'secret' ? 'Cleared. Nothing was saved or sent.' : badDecimals ? 'Token decimals must be a whole number from 0 to 36; amounts are shown in raw units.' : ''); box.focus();
}
function clearSignCheck() {
  if (!document.getElementById('sc-input')) return;
  for (const id of ['#sc-input', '#sc-msg', '#sc-sig', '#sc-addr', '#sc-decimals']) $(id).value = '';
  scResult = null; show('#sc-result', false); show('#sc-sig-result', false); setText('#sc-status', ''); setScMode('explain');
}
for (const b of document.querySelectorAll('[data-sc-mode]')) b.addEventListener('click', () => setScMode(b.dataset.scMode));

$('#sc-check').addEventListener('click', renderSignCheck);
$('#sc-input').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); renderSignCheck(); } });
$('#sc-clear').addEventListener('click', () => { $('#sc-input').value = ''; scResult = null; show('#sc-result', false); setText('#sc-status', ''); $('#sc-input').focus(); });
$('#sc-example').addEventListener('click', () => {
  // A made-up request of the most common kind of theft: an unlimited USDC approval to an unknown contract.
  const network = connection?.network || networkFor(Number($('#network-choice').value) || 84532);
  const spender = '000000000000000000000000000000000000dead'.padStart(64, '0');
  $('#sc-input').value = JSON.stringify({ to: network.usdc, data: `0x095ea7b3${spender}${'f'.repeat(64)}`, value: '0x0', chainId: network.id }, null, 2);
  renderSignCheck(); setText('#sc-status', 'Example only: a made-up request of the kind scam sites send.');
});
$('#sc-example-swap').addEventListener('click', () => {
  // A made-up Uniswap app swap of the kind fake swap sites send: the real router, but paid to someone else, no minimum.
  $('#sc-input').value = universalExample(connection?.network?.id ?? (Number($('#network-choice').value) || 84532));
  renderSignCheck(); setText('#sc-status', 'Example only: a made-up swap request that pays someone else and has no minimum.');
});
$('#sc-example-v4').addEventListener('click', () => {
  // The same trick through a Uniswap v4 pool: USDC taken through Permit2, the ETH paid to someone else, no minimum.
  $('#sc-input').value = universalV4Example(connection?.network?.id ?? (Number($('#network-choice').value) || 84532));
  renderSignCheck(); setText('#sc-status', 'Example only: a made-up Uniswap v4 swap request that pays someone else and has no minimum.');
});
$('#sc-copy').addEventListener('click', async () => {
  const text = explainMarkdown(scResult); if (!text) return;
  try { await navigator.clipboard.writeText(text); setText('#sc-status', 'Explanation copied (short addresses only). Paste it into a note or a support reply.'); }
  catch { setText('#sc-status', 'Copying was blocked by the browser. Select the text above instead.'); }
});
$('#sc-proof').addEventListener('click', async () => {
  const addr = $('#sc-addr').value.trim();
  const text = proofMessage({ address: /^0x[0-9a-fA-F]{40}$/.test(addr) ? addr : '' });
  $('#sc-msg').value = text;
  try { await navigator.clipboard.writeText(text); setText('#sc-status', 'Message copied and filled in below. Send it to the customer; they sign it in their wallet and send back the signature.'); }
  catch { setText('#sc-status', 'Message filled in below. Copy it from the box and send it to the customer.'); }
});
$('#sc-verify-btn').addEventListener('click', () => {
  const r = checkSignature({ message: $('#sc-msg').value, signature: $('#sc-sig').value, address: $('#sc-addr').value }, signContext());
  if (!r.ok) { if (r.secret) $('#sc-msg').value = ''; show('#sc-sig-result', false); setText('#sc-status', r.error); return; }
  const box = $('#sc-sig-result');
  box.className = `sc-result is-${r.matches === false ? 'danger' : 'safe'}`;
  setText('#sc-sig-head', r.headline);
  $('#sc-sig-notes').replaceChildren(el('li', '', `Checked as ${r.how}. Full signer address: ${r.signer}${r.label ? ` (${r.label})` : ''}.`), ...r.notes.map(n => el('li', '', n)));
  show('#sc-sig-result', true); setText('#sc-status', ''); box.focus();
});
$('#sc-verify-clear').addEventListener('click', () => { for (const id of ['#sc-msg', '#sc-sig', '#sc-addr']) $(id).value = ''; show('#sc-sig-result', false); setText('#sc-status', ''); $('#sc-msg').focus(); });
async function refreshBalances(checkSession = () => {}) {
  const current = connection, epoch = current.epoch;
  const [eth, usdc, blocked] = await Promise.allSettled([current.balance(), current.tokenBalance(), readOwnBlock(request => current.provider.request(request), current.address, current.network)]);
  checkSession(); await current.assertCurrent(epoch);
  if (current !== connection) throw new Error('Wallet changed.');
  ownBlock = { key: activityKey(current.network.id, current.address), network: current.network, blocked: blocked.status === 'fulfilled' ? blocked.value : null, checkedAt: Date.now() };
  renderOwnBlock();
  setText('#wallet-balance', eth.status === 'fulfilled' ? eth.value + ' ETH' : 'ETH unavailable');
  setText('#token-balance', usdc.status === 'fulfilled' ? usdc.value + ' USDC' : 'USDC unavailable — retry when the network responds');
  lastBalances = { eth: eth.status === 'fulfilled' ? String(eth.value) : null, usdc: usdc.status === 'fulfilled' ? String(usdc.value) : null };
  renderCryptoSetup();
}
// Token check (wallet-src/token-check.js): "Is this token real?" Read-only reads of a pasted token contract through
// the connected wallet, compared with the official contracts FYNX pins. Nothing is saved; cleared on sign-out.
let tcState = null;
function clearTokenCheck(all) {
  if (!document.getElementById('tc-input')) return;
  tcState = null; show('#tc-result', false); setText('#tc-status', '');
  if (all) { $('#tc-input').value = ''; $('#tc-input').removeAttribute('aria-invalid'); }
  renderTokenConnect();
}
function renderTokenConnect() {
  const connected = !!connection?.address && !!session;
  show('#tc-connect', !connected);
  $('#tc-check').disabled = busy || !connected;
  $('#tc-usdc').disabled = busy || !connected || !connection?.network?.usdc;
}
function renderTokenCheck(example = false) {
  const result = tcState?.result;
  if (!result) { show('#tc-result', false); return; }
  const box = $('#tc-result');
  box.className = `sc-result is-${result.level}`;
  const head = $('#tc-verdict'); head.replaceChildren(el('span', 'tc-level', example ? 'Example' : TC_LEVELS[result.level]), document.createTextNode(result.verdict));
  setText('#tc-what', result.what);
  $('#tc-facts').replaceChildren(...result.facts.flatMap(([k, v]) => [el('dt', '', k), el('dd', '', v)]));
  $('#tc-flags').replaceChildren(...result.flags.map(f => el('li', `sc-flag is-${f.level}`, f.text)));
  show('#tc-flags', result.flags.length > 0);
  $('#tc-advice').replaceChildren(...result.advice.map(a => el('li', '', a)));
  const link = $('#tc-explorer');
  if (result.explorer && !example) { link.href = result.explorer; show('#tc-explorer', true); } else { link.removeAttribute('href'); show('#tc-explorer', false); }
  show('#tc-copy', !example);
  show('#tc-result', true); box.focus();
}
function tokenKnown() {
  const known = Object.entries(walletNames || {}).map(([address, v]) => ({ address, label: v?.label ? `your saved wallet “${v.label}”` : 'one of your saved wallets' }));
  if (connection?.address) known.unshift({ address: connection.address, label: 'your connected wallet' });
  return known;
}
async function checkToken(button, raw) {
  const input = $('#tc-input');
  const parsed = parseTokenInput(raw);
  input.removeAttribute('aria-invalid');
  if (parsed.empty) { setText('#tc-status', 'Paste a token contract address first.'); input.focus(); return; }
  if (parsed.secret) { input.value = ''; tcState = null; show('#tc-result', false); setText('#tc-status', 'That looked like a recovery phrase or private key, so it was cleared. Nothing was saved or sent. Never share those with anyone.'); return; }
  if (parsed.error) { input.setAttribute('aria-invalid', 'true'); setText('#tc-status', parsed.error); input.focus(); return; }
  await run(button, async checkSession => {
    const current = connection;
    if (!current?.address) throw new Error('Connect your wallet in Step 1 first: the check reads the token through it.');
    const epoch = await current.assertCurrent(), network = current.network;
    setText('#tc-status', `Asking the token on ${network.name}…`);
    const facts = await readToken(request => current.provider.request(request), parsed.address, network, { owner: current.address });
    checkSession(); await current.assertCurrent(epoch);
    if (current !== connection) throw new Error('Wallet changed. Check again.');
    tcState = { facts, network, result: tokenVerdict(facts, network, { known: tokenKnown() }) };
    renderTokenCheck();
    setText('#tc-status', `${TC_LEVELS[tcState.result.level]}: ${tcState.result.verdict}.${parsed.checksumOk ? '' : ' Note: the capital letters in what you pasted do not match the address’s checksum, so a character may have been mistyped.'}`);
  }, '#tc-status');
}
$('#tc-check').addEventListener('click', event => checkToken(event.currentTarget, $('#tc-input').value));
$('#tc-input').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); if (!$('#tc-check').disabled) checkToken($('#tc-check'), $('#tc-input').value); } });
$('#tc-usdc').addEventListener('click', event => {
  const usdc = connection?.network?.usdc; if (!usdc) return;
  $('#tc-input').value = usdc; checkToken(event.currentTarget, usdc);
});
$('#tc-example').addEventListener('click', () => {
  let network; try { network = connection?.network || networkFor(Number($('#network-choice').value) || 84532); } catch { network = networkFor(84532); }
  const facts = exampleFacts(network);
  tcState = { facts, network, result: tokenVerdict(facts, network) };
  renderTokenCheck(true);
  setText('#tc-status', 'Example only: a made-up token of the kind scammers airdrop. Nothing was read from the network.');
});
$('#tc-clear').addEventListener('click', () => { clearTokenCheck(true); $('#tc-input').focus(); });
$('#tc-connect-btn').addEventListener('click', () => scrollToCard('#wallet-card'));
$('#tc-copy').addEventListener('click', async () => {
  if (!tcState?.result) return;
  try { await navigator.clipboard.writeText(tokenText(tcState.result, tcState.facts, tcState.network)); setText('#tc-status', 'Result copied (short addresses only). Paste it into a note or a support reply.'); }
  catch { setText('#tc-status', 'Copying was blocked by the browser. Select the text above instead.'); }
});
// Transaction check (wallet-src/tx-explain.js): "What did this transaction do?" Read-only reads of one transaction and
// its receipt through the connected wallet: what left and arrived in the wallet, permissions given or removed,
// smart-account upgrades and scam marks. Nothing is saved; cleared on sign-out.
let xcState = null;
function clearTxCheck(all) {
  if (!document.getElementById('xc-input')) return;
  xcState = null; show('#xc-result', false); setText('#xc-status', '');
  if (all) { $('#xc-input').value = ''; $('#xc-wallet').value = ''; $('#xc-input').removeAttribute('aria-invalid'); $('#xc-wallet').removeAttribute('aria-invalid'); }
  renderTxConnect();
}
function renderTxConnect() {
  const connected = !!connection?.address && !!session;
  show('#xc-connect', !connected);
  $('#xc-check').disabled = busy || !connected;
}
function txKnown(wallet = null) {
  return { own: wallet || connection?.address || null, saved: Object.entries(walletNames || {}).map(([address, v]) => ({ address, label: v?.label || '' })), acks: upgradeAcks };
}
function renderTxCheck() {
  const result = xcState?.result, example = !!xcState?.facts?.example;
  if (!result) { show('#xc-result', false); return; }
  const box = $('#xc-result');
  box.className = `sc-result is-${result.level}`;
  $('#xc-verdict').replaceChildren(el('span', 'tc-level', example ? 'Example' : XC_LEVELS[result.level]), document.createTextNode(result.verdict));
  setText('#xc-what', result.what);
  const words = { out: 'Out', in: 'In', fee: 'Fee' };
  $('#xc-you').replaceChildren(...result.you.map(m => { const li = el('li', ''); li.append(el('span', `xc-dir is-${m.dir}`, words[m.dir]), el('span', '', m.text)); return li; }));
  show('#xc-you-box', result.you.length > 0);
  const req = result.request;
  if (req) {
    setText('#xc-call-head', req.heading || 'What you asked for'); setText('#xc-call-verdict', req.verdict); setText('#xc-call-what', req.what);
    $('#xc-call-facts').replaceChildren(...req.facts.flatMap(([k, v]) => [el('dt', '', k), el('dd', '', v)]));
    show('#xc-call-facts', req.facts.length > 0);
    $('#xc-call-notes').replaceChildren(...req.notes.map(f => el('li', `sc-flag is-${f.level}`, f.text)));
    show('#xc-call-notes', req.notes.length > 0);
    const checks = req.checks || [];
    $('#xc-match').replaceChildren(...checks.map(f => el('li', `sc-flag is-${f.level}`, f.text)));
    show('#xc-match-box', checks.length > 0);
  }
  show('#xc-call-box', !!req);
  $('#xc-flags').replaceChildren(...result.events.map(f => el('li', `sc-flag is-${f.level}`, f.text)));
  show('#xc-flags', result.events.length > 0);
  $('#xc-facts').replaceChildren(...result.facts.flatMap(([k, v]) => [el('dt', '', k), el('dd', '', v)]));
  $('#xc-advice').replaceChildren(...result.advice.map(a => el('li', '', a)));
  show('#xc-emergency', result.actions.includes('emergency'));
  show('#xc-permissions', result.actions.includes('permissions'));
  show('#xc-health', result.actions.includes('health') && !example);
  show('#xc-token', !!result.token && !example);
  show('#xc-signcheck', result.actions.includes('signcheck') && !example);
  const link = $('#xc-explorer');
  if (result.explorer && !example) { link.href = result.explorer; show('#xc-explorer', true); } else { link.removeAttribute('href'); show('#xc-explorer', false); }
  show('#xc-copy', !example);
  show('#xc-result', true); box.focus();
}
async function checkTx(button, raw) {
  const input = $('#xc-input');
  const parsed = parseTxInput(raw), walletBox = $('#xc-wallet');
  input.removeAttribute('aria-invalid'); walletBox.removeAttribute('aria-invalid');
  const walletRaw = walletBox.value.trim();
  const wallet = walletRaw ? (walletRaw.match(/^0x[0-9a-fA-F]{40}$/) ? walletRaw.toLowerCase() : null) : '';
  if (wallet === null) { walletBox.setAttribute('aria-invalid', 'true'); setText('#xc-status', 'The wallet to look at must be an address: 0x followed by 40 letters and numbers. Leave it empty to use your connected wallet.'); walletBox.focus(); return; }
  if (parsed.empty) { setText('#xc-status', 'Paste a transaction ID first.'); input.focus(); return; }
  if (parsed.secret) { input.value = ''; xcState = null; show('#xc-result', false); setText('#xc-status', 'That looked like a recovery phrase or private key, so it was cleared. Nothing was saved or sent. Never share those with anyone.'); return; }
  if (parsed.error) { input.setAttribute('aria-invalid', 'true'); setText('#xc-status', parsed.error); input.focus(); return; }
  await run(button, async checkSession => {
    const current = connection;
    if (!current?.address) throw new Error('Connect your wallet in Step 1 first: the check reads the transaction through it.');
    const epoch = await current.assertCurrent(), network = current.network;
    setText('#xc-status', `Reading the transaction on ${network.name}…`);
    const facts = await readTransaction(request => current.provider.request(request), parsed.hash, network);
    checkSession(); await current.assertCurrent(epoch);
    if (current !== connection) throw new Error('Wallet changed. Check again.');
    xcState = { facts, network, result: explainTransaction(facts, network, txKnown(wallet)) };
    xcState.wallet = wallet;
    renderTxCheck();
    setText('#xc-status', `${XC_LEVELS[xcState.result.level]}: ${xcState.result.verdict}.`);
  }, '#xc-status');
}
$('#xc-check').addEventListener('click', event => checkTx(event.currentTarget, $('#xc-input').value));
$('#xc-input').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); if (!$('#xc-check').disabled) checkTx($('#xc-check'), $('#xc-input').value); } });
$('#xc-example').addEventListener('click', () => {
  let network; try { network = connection?.network || networkFor(Number($('#network-choice').value) || 84532); } catch { network = networkFor(84532); }
  const facts = exampleTransaction(network, connection?.address || null);
  xcState = { facts, network, result: explainTransaction(facts, network, { own: facts.logs[0] ? `0x${facts.logs[0].topics[1].slice(26)}` : null }) };
  renderTxCheck();
  setText('#xc-status', 'Example only: a made-up transaction of the kind a drainer sends. Nothing was read from the network.');
});
$('#xc-clear').addEventListener('click', () => { clearTxCheck(true); $('#xc-input').focus(); });
$('#xc-connect-btn').addEventListener('click', () => scrollToCard('#wallet-card'));
$('#xc-emergency').addEventListener('click', () => openEmergencyPlan('phishing'));
$('#xc-permissions').addEventListener('click', () => { selectTab('wallet'); scrollToCard('#permissions-card'); });
$('#xc-health').addEventListener('click', () => { selectTab('security'); scrollToCard('#wallet-health'); });
$('#xc-token').addEventListener('click', event => {
  const token = xcState?.result?.token; if (!token) return;
  $('#tc-input').value = token; scrollToCard('#tokencheck-card');
  if (!$('#tc-check').disabled) checkToken(event.currentTarget, token);
});
$('#xc-signcheck').addEventListener('click', () => {
  const text = callRequestText(xcState?.facts); if (!text) return;
  setScMode('explain'); $('#sc-input').value = text; scrollToCard('#signcheck-card'); renderSignCheck();
  setText('#sc-status', 'Read from the transaction in Transaction check. In this box, “your wallet” is your connected wallet.');
});
$('#xc-copy').addEventListener('click', async () => {
  if (!xcState?.result) return;
  try { await navigator.clipboard.writeText(txText(xcState.result, xcState.facts, xcState.network)); setText('#xc-status', 'Result copied (short addresses only). Paste it into a note or a support reply.'); }
  catch { setText('#xc-status', 'Copying was blocked by the browser. Select the text above instead.'); }
});
// Step 2 "Receive crypto": the QR code and link carry the verified address, the network and (optionally) an amount
// (wallet-src/payment-request.js). "Watch for this payment" compares read-only balance readings; it never signs or sends.
let paymentWatch = null, paymentWatchTimer = null;
function receiveRequest() {
  const symbol = $('#receive-asset').value, parsed = parseRequestAmount($('#receive-amount').value, symbol);
  return { symbol, units: parsed.error ? null : parsed.units, error: parsed.error || '' };
}
function stopPaymentWatch(reason) {
  clearTimeout(paymentWatchTimer); paymentWatchTimer = null;
  if (!paymentWatch) return;
  if (reason) paymentWatch.stopped = paymentWatch.stopped || reason;
  setText('#watch-payment-status', watchLine(paymentWatch, Date.now(), paymentWatch.symbol));
  $('#watch-payment').textContent = 'Watch for this payment';
}
function clearPaymentWatch() {
  clearTimeout(paymentWatchTimer); paymentWatchTimer = null; paymentWatch = null;
  setText('#watch-payment-status', ''); $('#watch-payment').textContent = 'Watch for this payment';
}
async function readAssetBalance(current, symbol) { return String(symbol === 'ETH' ? await current.balance() : await current.tokenBalance(symbol)); }
async function paymentWatchTick() {
  paymentWatchTimer = null;
  const watch = paymentWatch; if (!watch || watch.stopped) return;
  const current = connection, here = { address: current?.address, chainId: current?.network?.id };
  const before = watchNext(watch, Date.now(), here);
  if (!before.go) { stopPaymentWatch(before.reason); return; }
  if (!document.hidden) {
    try {
      const now = await readAssetBalance(current, watch.symbol);
      if (watch !== paymentWatch || current !== connection) return;
      watch.checks += 1; watch.result = compareBalances(watch.symbol, watch.start, now, watch.units);
    } catch { if (watch !== paymentWatch) return; watch.checks += 1; watch.failures = (watch.failures || 0) + 1; if (watch.failures >= 3) { watch.result = { state: 'unreadable' }; stopPaymentWatch('unreadable'); return; } }
  }
  const after = watchNext(watch, Date.now(), here);
  if (!after.go) { stopPaymentWatch(after.reason); return; }
  setText('#watch-payment-status', watchLine(watch, Date.now(), watch.symbol));
  paymentWatchTimer = setTimeout(paymentWatchTick, after.wait);
}
async function startPaymentWatch() {
  if (paymentWatch && !paymentWatch.stopped) { stopPaymentWatch('user'); return; }
  if (!verifiedAddress || connection?.address !== verifiedAddress) return;
  const req = receiveRequest(); if (req.error) { setText('#receive-amount-msg', req.error); $('#receive-amount').focus(); return; }
  const current = connection, start = await readAssetBalance(current, req.symbol);
  if (current !== connection) return;
  clearPaymentWatch();
  paymentWatch = { symbol: req.symbol, units: req.units, start, startText: start, startedAt: Date.now(), checks: 0, address: current.address, chainId: current.network.id, testnet: !!current.network.testnet, result: null, stopped: '' };
  $('#watch-payment').textContent = 'Stop watching';
  setText('#watch-payment-status', watchLine(paymentWatch, Date.now(), req.symbol));
  paymentWatchTimer = setTimeout(paymentWatchTick, 15000);
}
async function renderReceive() {
  const req = receiveRequest();
  setText('#receive-amount-msg', req.error);
  $('#receive-amount').setAttribute('aria-invalid', req.error ? 'true' : 'false');
  if (!verifiedAddress || connection?.address !== verifiedAddress) return;
  const current = connection, epoch = current.epoch, address = verifiedAddress;
  await current.assertCurrent(epoch);
  const canvas = document.createElement('canvas');
  await QRCode.toCanvas(canvas, requestURI(current.network, address, req.symbol, req.units), { width: 200, margin: 2, errorCorrectionLevel: 'M' });
  await current.assertCurrent(epoch);
  if (current !== connection || address !== verifiedAddress) return;
  const target = $('#receive-qr'); target.width = canvas.width; target.height = canvas.height;
  target.getContext('2d').drawImage(canvas, 0, 0); show('#receive-qr', true);
  target.setAttribute('aria-label', `QR code: ${requestCaption(current.network, req.symbol, req.units)}`);
  setText('#receive-caption', req.error ? 'The code below asks for any amount until the amount is fixed.' : requestCaption(current.network, req.symbol, req.units));
  setText('#receive-network', current.network.name + (current.network.testnet ? ' · test assets only, no monetary value' : canTransact(current.network) ? ' · real assets: double-check the network before sending' : ' · real assets, sending is off'));
  if (paymentWatch && !paymentWatch.stopped && (paymentWatch.symbol !== req.symbol || paymentWatch.units !== req.units)) stopPaymentWatch('user');
  updateWalletControls();
}
$('#receive-asset').addEventListener('change', () => run(null, renderReceive));
let receiveAmountTimer = null;
$('#receive-amount').addEventListener('input', () => { clearTimeout(receiveAmountTimer); receiveAmountTimer = setTimeout(() => renderReceive().catch(() => {}), 300); });
$('#copy-request').addEventListener('click', event => run(event.currentTarget, async () => {
  await connection.assertCurrent(); const req = receiveRequest();
  if (req.error) { setText('#receive-amount-msg', req.error); return; }
  const uri = requestURI(connection.network, verifiedAddress, req.symbol, req.units);
  await navigator.clipboard.writeText(requestMessage(connection.network, verifiedAddress, req.symbol, req.units, uri));
  setText('#workspace-status', `Request copied. It names ${connection.network.name} only.`);
}));
$('#download-qr').addEventListener('click', () => {
  if ($('#receive-qr').hidden || !connection) return;
  const req = receiveRequest(), a = document.createElement('a');
  a.href = $('#receive-qr').toDataURL('image/png');
  a.download = `fynx-request-${connection.network.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${req.symbol.toLowerCase()}${req.units ? `-${$('#receive-amount').value.trim()}` : ''}.png`;
  document.body.append(a); a.click(); a.remove();
});
$('#watch-payment').addEventListener('click', event => run(event.currentTarget, startPaymentWatch));
$('#network-choice').addEventListener('change', () => {
  connection?.close(); connection = null; clearWallet();
  renderNetworkNote();
  setText('#lookup-status', ''); renderJournal(); renderLookup(); setText('#queue-status', ''); renderQueue();
});
function renderAction(prepared) {
  review = null; show('#transfer-review', false); actionReview = prepared;
  detailList('#action-details', [['Network', connection.network.name], ['Operation', prepared.displayAmount], ['From', prepared.tx.from], ['Recipient / spender', prepared.recipient], ['Contract', prepared.tx.to], ['Estimated execution fee', prepared.fee + ' ETH'], ['Expires', new Date(prepared.expiresAt).toLocaleTimeString()]]);
  show('#action-review', true);
}
$('#swap-form').addEventListener('submit', event => { event.preventDefault(); run($('#quote-swap'), async checkSession => {
  if (!verifiedAddress || connection?.address !== verifiedAddress) throw new Error('Verify your wallet first.');
  swapQuote = null; actionReview = null; show('#action-review', false); show('#swap-quote', false);
  const quote = await connection.quoteSwap($('#swap-asset').value, $('#swap-amount').value.trim(), Number($('#slippage').value));
  checkSession(); swapQuote = quote;
  detailList('#quote-details', [['Network', connection.network.name], ['Expected receive', quote.output + ' ' + quote.assetOut.symbol], ['Minimum receive', quote.minimumOutput + ' ' + quote.assetOut.symbol], ['Pool fee', (quote.fee / 10000) + '% (included in quote)'], ['Estimated price impact including pool fee', (quote.impactBps / 100) + '%'], ['Slippage limit', (quote.slippageBps / 100) + '%'], ['Router', connection.network.router], ['Expires', new Date(quote.expiresAt).toLocaleTimeString()]]);
  show('#swap-quote', true);
}); });
$('#prepare-swap').addEventListener('click', event => run(event.currentTarget, async checkSession => { const prepared = await connection.prepareSwap(swapQuote); checkSession(); renderAction(prepared); }));
$('#revoke-allowance').addEventListener('click', event => run(event.currentTarget, async checkSession => { const prepared = await connection.prepareRevoke(); checkSession(); renderAction(prepared); }));
$('#cancel-action').addEventListener('click', () => { connection?.cancelAction(); actionReview = null; swapQuote = null; show('#action-review', false); show('#swap-quote', false); });
$('#send-action').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  if (!verifiedAddress || connection?.address !== verifiedAddress) throw new Error('Verify your wallet first.');
  const current = actionReview; actionReview = null; swapQuote = null; show('#action-review', false); show('#swap-quote', false);
  const hash = await connection.sendAction(current); checkSession(); pendingHash = hash;
  trackTransaction(hash, current.displayAmount, current.kind === 'token-transfer' ? current.recipient : null, { swapQuote: swapQuoteOf(current) });
  setText('#transaction-status', current.kind === 'approval' ? 'Approval submitted, not a completed swap. Wait for confirmation, then request a new quote.' : current.kind === 'swap' ? 'Submitted. This is not yet a confirmed swap. Once it confirms, Step 5 · Track shows what you paid and received compared with this quote.' : 'Submitted. This is not yet a confirmed transaction.');
  $('#transaction-link').href = connection.network.explorer + '/tx/' + hash;
  show('#transaction-link', true); show('#check-receipt', true);
}));
// Check every waiting transaction on this network, one after another (read-only, never resends).
async function checkWaiting(checkSession, { auto = false } = {}) {
  const items = waitingItems(journal.values(), selectedNetwork().id), results = [];
  for (const item of items) {
    try { results.push({ hash: item.hash, result: await checkStatus(item.hash, checkSession) }); }
    catch (error) { checkSession(); if (/Wallet changed|Switch to/.test(error.message || '')) throw error; results.push({ hash: item.hash, error }); }
  }
  autoLastRun = Date.now();
  const left = waitingItems(journal.values(), selectedNetwork().id).length;
  setText('#tx-auto-status', `${auto ? 'Automatic check' : 'Checked'} at ${new Date(autoLastRun).toLocaleTimeString()}. ${batchSummary(results)}${left ? ` ${left} still waiting.` : ' Nothing left waiting.'}`);
  if (!left && $('#tx-auto').checked) { $('#tx-auto').checked = false; setText('#tx-auto-status', `${$('#tx-auto-status').textContent} Automatic re-check turned off.`); }
  return results;
}
$('#tx-check-all').addEventListener('click', event => run(event.currentTarget, checkSession => checkWaiting(checkSession), '#tx-auto-status'));
$('#tx-auto').addEventListener('change', () => {
  autoLastRun = null;
  setText('#tx-auto-status', $('#tx-auto').checked ? `On: waiting transactions are re-checked every ${AUTO_CHECK_MS / 1000} seconds while this page is open and visible. Checking never signs or resends anything.` : 'Automatic re-check is off.');
  autoCheckTick();
});
async function autoCheckTick() {
  if (autoRunning || !autoCheckDue({ enabled: $('#tx-auto').checked, hidden: document.hidden, busy, connected: Boolean(connection?.address), waiting: waitingItems(journal.values(), selectedNetwork().id).length, lastRun: autoLastRun, now: Date.now() })) return;
  // Not run(): that would disable every button for a moment and drop keyboard focus while you work.
  // Reads only; a session change or another action starting stops it.
  autoRunning = true;
  const expected = generation, checkSession = () => { if (expected !== generation) throw new Error('Your session changed. Sign in again.'); };
  try { await checkWaiting(checkSession, { auto: true }); }
  catch (error) { if (expected === generation) setText('#tx-auto-status', `Automatic check paused: ${errorMessage(error)}`); }
  finally { autoRunning = false; autoLastRun = Date.now(); updateWalletControls(); }
}
setInterval(autoCheckTick, 5000);
// Automatic re-check of "Check the wallet's numbers". Reads only; never runs through run() so buttons
// and keyboard focus are left alone; pauses while hidden, busy, disconnected or on another network.
async function queueAutoTick() {
  const entry = queueEntry;
  if (!entry?.auto || queueAutoRunning) return;
  const page = queuePageItems(journal.values(), entry.queue, entry.network.id);
  if (!queueAutoDue({ enabled: entry.auto, hidden: document.hidden, busy, connected: Boolean(connection?.address), sameNetwork: connection?.network?.id === entry.network.id && selectedNetwork().id === entry.network.id, queue: entry.queue, pageWaiting: page.waiting.length, lastRun: queueAutoLast, now: Date.now() })) return;
  queueAutoRunning = true;
  const expected = generation, checkSession = () => { if (expected !== generation) throw new Error('Your session changed. Sign in again.'); };
  const active = $('#queue-result').contains(document.activeElement) ? document.activeElement : null, hadFocus = active?.id || '';
  const caret = active && typeof active.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
  try {
    const q = await checkQueue(checkSession, entry.queue.from), now = queueEntry;
    if (now) {
      const left = q.waiting + queuePageItems(journal.values(), q, now.network.id).waiting.length;
      now.autoNote = `Automatic check at ${new Date(now.checkedAt).toLocaleTimeString()}${now.change ? ' (what changed is shown above).' : ': no change yet. Checking again in 30 seconds.'}${left ? '' : ' Nothing is waiting, so the automatic re-check turned itself off.'}`;
      if (!left) now.auto = false;
      setText('#queue-status', `${queueSummary(q, queuePageItems(journal.values(), q, now.network.id)).title}.`);
    }
  } catch (error) {
    if (expected === generation && queueEntry) { queueEntry.autoNote = `Automatic check paused: ${errorMessage(error)}`; }
  } finally {
    queueAutoRunning = false; queueAutoLast = Date.now();
    if (expected === generation) { renderQueue(); const back = hadFocus ? document.getElementById(hadFocus) : null; if (back) { back.focus(); if (caret) try { back.setSelectionRange(...caret); } catch { /* not a text field */ } } }
  }
}
setInterval(queueAutoTick, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) queueAutoTick(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoCheckTick(); });
// Swap result (wallet-src/swap-result.js): what a confirmed swap really paid and received, read from its receipt.
// Read-only; kept with the Track row or the looked-up card for this page session only.
function swapQuoteOf(review) {
  const q = review?.kind === 'swap' ? review.quote : null;
  if (!q || typeof q.amountOut !== 'bigint') return null;
  return Object.freeze({ amountIn: q.amountIn, expectedOut: q.amountOut, minimum: q.minimum, slippageBps: q.slippageBps, inSymbol: q.assetIn.symbol, outSymbol: q.assetOut.symbol });
}
async function loadSwapResult(target, current, checkSession) {
  try {
    const epoch = current.epoch;
    const res = await readSwapResult(request => current.provider.request(request), target.hash, { network: current.network, wallet: current.address, quote: target.swapQuote || null });
    checkSession(); await current.assertCurrent(epoch);
    if (current !== connection) return;
    target.swap = res.state === 'waiting' ? null : res; target.swapError = null;
  } catch (error) {
    if (/session changed|Sign in again/i.test(error?.message || '')) throw error;
    target.swapError = errorMessage(error);
  }
}
const SWAP_STEP_NAMES = Object.freeze({ 'swaps/swap-eth': 'Complete the ETH → USDC swap', 'swaps/swap-usdc': 'Swap USDC back to ETH' });
function swapResultBox(target) {
  const res = target?.swap;
  if (!res && !target?.swapError) return null;
  const box = guideEl('div', `swap-result is-${res ? res.state : 'error'}`);
  box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Swap result');
  const head = guideEl('p', 'swap-result-head');
  head.append(guideEl('strong', '', 'Swap result '), document.createTextNode(res ? res.headline : `could not be read: ${target.swapError} Press Check again to retry.`));
  box.append(head);
  if (res) {
    const dl = guideEl('dl', 'lookup-facts');
    for (const [name, value] of swapRows(res, { testnet: target.network?.testnet !== false })) dl.append(guideEl('dt', '', name), guideEl('dd', '', value));
    if (dl.childNodes.length) box.append(dl);
  }
  const key = res ? swapStep(res, target.network || {}) : null, entry = key ? stepIndex(launchPlan).get(key) : null;
  if (entry) {
    const line = swapEvidence(res), rec = launchRecords[key] || null, added = Boolean(line) && (rec?.note || '').includes(line.replace(/\.$/, ''));
    const ev = guideEl('div', 'swap-evidence');
    ev.append(guideEl('span', '', rec?.result === 'pass' ? `“${SWAP_STEP_NAMES[key]}” is recorded as Passed.` : `This is the swap the launch test “${SWAP_STEP_NAMES[key]}” asks for. Check both balances on the explorer, then record Passed in Your crypto launch tests.`));
    const b = guideEl('button', 'text-button swap-add-evidence', added ? 'Result added to the test note ✓' : 'Add this result to the test note');
    b.type = 'button'; b.disabled = added; b.dataset.hash = target.hash;
    b.addEventListener('click', () => {
      const note = swapEvidenceNote(line, rec?.note || '');
      if (!note) { setText('#lookup-status', 'The test note is full. Edit the note in Your crypto launch tests first.'); return; }
      recordWalletStep(entry.gate, entry.step, { note }, '.swap-add-evidence');
      renderJournal(); renderLookup();
      setText('#lookup-status', `Swap result added to the note of “${SWAP_STEP_NAMES[key]}”. Record Passed there when you have checked both balances yourself.`);
      document.querySelector(`.swap-add-evidence[data-hash="${target.hash}"]`)?.focus();
    });
    ev.append(b); box.append(ev);
  }
  return box;
}
function trackTransaction(hash, label, to = null, { swapQuote = null } = {}) {
  // `to`: the wallet a transfer pays (ETH or USDC), kept on this page only so the recipient check can offer a name once it confirms.
  // `swapQuote`: the quote a swap was approved with, kept on this page only to compare with what the swap really gave.
  const entry = { hash, label, to: typeof to === 'string' ? to.toLowerCase() : null, network: connection.network, address: connection.address, status: 'pending', submittedAt: Date.now(), nonce: null, result: null, checkedAt: null, swapQuote, isSwap: Boolean(swapQuote), swap: null, swapError: null };
  journal.set(hash, entry); renderJournal();
  // Remembered in this browser so a later reconciliation knows this transfer came from FYNX.
  pilotRegister = addSubmitted(pilotRegister, entry); savePilotRegister();
}
function renderJournal() {
  const list = $('#transaction-journal'), focused = list.contains(document.activeElement) ? document.activeElement.dataset.hash : null;
  list.replaceChildren();
  for (const item of [...journal.values()].reverse()) {
    if (item.network.id !== selectedNetwork().id) continue;
    const row = document.createElement('li'), label = document.createElement('p'), link = document.createElement('a');
    row.className = `tx-row is-${item.status}`;
    const badge = guideEl('span', `tx-badge is-${item.status}`, item.result?.label || TX_LABELS[item.status] || item.status);
    label.append(guideEl('strong', '', item.label), document.createTextNode(' '), badge);
    link.textContent = item.hash;
    link.href = item.network.explorer + '/tx/' + item.hash; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.className = 'mono';
    row.append(label);
    if (item.result) {
      row.append(guideEl('p', 'tx-detail', item.result.detail));
      if (['confirmed', 'failed'].includes(item.status)) {
        const meter = guideEl('div', 'tx-meter'), bar = guideEl('span', ''), share = Math.min(100, Math.round(item.result.confirmations / item.result.target * 100));
        meter.setAttribute('role', 'img'); meter.setAttribute('aria-label', `${item.result.confirmations} of ${item.result.target} confirmations`);
        bar.style.width = share + '%'; meter.append(bar); row.append(meter, guideEl('p', 'tx-when', `${Math.min(item.result.confirmations, 9999)} of ${item.result.target} confirmations`));
        if (item.result.fee) row.append(guideEl('p', 'tx-fee', paidFeeText(item.result.fee, item.network)));
      }
    }
    const meta = [`Submitted ${new Date(item.submittedAt || Date.now()).toLocaleTimeString()}`];
    if (Number.isSafeInteger(item.nonce)) meta.push(`nonce ${item.nonce}`);
    if (item.checkedAt) meta.push(`checked ${new Date(item.checkedAt).toLocaleTimeString()}`);
    row.append(link, guideEl('p', 'tx-when', meta.join(' · ')));
    const swapBox = swapResultBox(item);
    if (swapBox) row.append(swapBox);
    if (item.status === 'replaced') row.append(replacementBox(item));
    if (!isSettled(item.result)) {
      const button = guideEl('button', 'text-button tx-check', item.result ? 'Check again' : 'Check status');
      button.type = 'button'; button.setAttribute('aria-label', `${item.result ? 'Check again' : 'Check status'}: ${item.label}`);
      button.disabled = busy || !connection?.address;
      button.dataset.hash = item.hash;
      button.addEventListener('click', async () => {
        await run(button, async checkSession => {
          const result = await checkStatus(item.hash, checkSession);
          setText('#lookup-status', `${item.label}: ${result.label}. ${result.detail}`);
        }, '#lookup-status');
        // The list re-renders; keep keyboard focus on the same transaction.
        const rows = [...document.querySelectorAll('#transaction-journal .tx-check')];
        (rows.find(b => b.dataset.hash === item.hash) || document.querySelector(`#transaction-journal a[href$="${item.hash}"]`))?.focus();
      });
      row.append(button);
    }
    list.append(row);
  }
  const waiting = waitingItems(journal.values(), selectedNetwork().id).length;
  show('#tx-batch', journal.size > 0 && [...journal.values()].some(i => i.network.id === selectedNetwork().id));
  $('#tx-check-all').disabled = busy || autoRunning || !connection?.address || !waiting;
  $('#tx-check-all').textContent = waiting ? `Check all waiting (${waiting})` : 'Check all waiting';
  if (focused) list.querySelector(`.tx-check[data-hash="${focused}"]`)?.focus();
  if (!list.children.length) { const empty = document.createElement('li'); empty.className = 'journal-empty'; empty.textContent = `No transactions submitted on ${selectedNetwork().name} in this page session yet.`; list.append(empty); }
  renderCryptoSetup(); renderQueue();
}
// "Network fee paid: 0.0000123 ETH (US$0.04) · 45,012 gas" for a mined transaction, from its receipt.
function paidFeeText(fee, network) {
  const wei = BigInt(fee.total), unit = network.testnet ? 'test ETH' : 'ETH';
  const money = network.testnet ? '' : feeUsdText(feeUsd(wei, ethPrice));
  return `Network fee paid: ${feeEth(wei, 3)} ${unit}${money ? ` (${money})` : ''} · ${Number(fee.gasUsed).toLocaleString('en-US')} gas${fee.l1 ? ', including the Base data fee' : ''}.`;
}
function replacementBox(item) {
  const box = guideEl('div', 'tx-replacement'), r = item.replacement;
  box.setAttribute('role', 'group'); box.setAttribute('aria-label', `Replacement of ${item.label}`);
  if (r) {
    const head = guideEl('p', 'tx-replacement-head');
    head.append(guideEl('strong', '', 'Replaced by '), guideEl('span', `tx-badge is-${r.status === 'pending' ? 'pending' : r.status}`, `${REPLACEMENT_KINDS[r.kind] || 'Replacement'} · ${r.status === 'confirmed' ? 'Confirmed' : r.status === 'failed' ? 'Failed on-chain' : 'Not confirmed yet'}`));
    const link = guideEl('a', 'mono', r.hash); link.href = `${item.network.explorer}/tx/${r.hash}`; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `Open the replacement ${r.hash} on the explorer`);
    box.append(head, link, guideEl('p', 'tx-detail', r.detail));
  } else {
    box.append(guideEl('p', 'tx-detail', item.replacementNote || 'The wallet used this transaction\'s number for another transaction. Find out which one: FYNX reads the network only, nothing is signed or sent.'));
  }
  if (item.replacementCheckedAt) box.append(guideEl('p', 'tx-when', `Looked up ${new Date(item.replacementCheckedAt).toLocaleTimeString()}`));
  if (!r || !r.deep) {
    const label = r ? 'Check the replacement again' : item.replacementCheckedAt ? 'Look again' : 'Find the replacement';
    const button = guideEl('button', 'text-button tx-find', label);
    button.type = 'button'; button.dataset.hash = item.hash; button.disabled = busy || !connection?.address;
    button.setAttribute('aria-label', `${label}: ${item.label}`);
    button.addEventListener('click', async () => {
      await run(button, async checkSession => {
        const found = await lookUpReplacement(item, checkSession);
        setText('#lookup-status', `${item.label}: ${found.state === 'found' ? `replaced by ${found.hash.slice(0, 10)}…. ${found.detail}` : found.detail}`);
      }, '#lookup-status');
      (document.querySelector(`#transaction-journal .tx-find[data-hash="${item.hash}"]`) || document.querySelector(`#transaction-journal a[href$="${item.hash}"]`))?.focus();
    });
    box.append(button);
  }
  return box;
}
// Looking up any transaction ID (also ones not submitted on this page): a result card with the facts,
// "Check again" while it is unsettled and, when it was replaced, "Find the replacement". Read-only;
// a replacement found here is not added to the pilot register (it was not submitted from FYNX).
const lookupOrigin = (hash, chainId) => journal.has(hash) ? 'page' : forNetwork(pilotRegister, chainId).some(e => e.kind === 'page' && e.hash === hash.toLowerCase()) ? 'register' : null;
async function lookUp(hash, checkSession) {
  const current = connection;
  const result = await checkStatus(hash, checkSession);
  const keep = lookupEntry && lookupEntry.hash.toLowerCase() === hash.toLowerCase() && lookupEntry.network.id === current.network.id ? lookupEntry : null;
  lookupEntry = { hash, network: current.network, result, checkedAt: Date.now(), replacement: keep?.replacement || null, note: keep?.note || null, findCheckedAt: keep?.findCheckedAt || null, nonceDraft: keep?.nonceDraft || null, nonceSearch: keep?.nonceSearch || null, swap: keep?.swap || null, swapError: null };
  // A confirmed transaction sent to the swap router: also say what the swap did (read-only, no quote to compare with).
  if (!lookupEntry.swap && looksLikeSwap(result, current.network)) await loadSwapResult(lookupEntry, current, checkSession);
  return result;
}
// The wallet + number search for a looked-up ID the network no longer knows. Read-only; whatever it
// finds is shown with an explorer link and can be looked up in turn (it is not added to the register).
async function searchLookupByNonce(checkSession, wallet, nonce) {
  const entry = lookupEntry, current = connection;
  if (!entry || !current?.address) throw new Error('Connect your wallet first.');
  if (entry.network.id !== current.network.id) throw new Error(`Switch to ${entry.network.name} to search.`);
  const parsed = parseNonceSearch(wallet, nonce);
  if (!parsed.ok) throw new Error(parsed.error);
  const epoch = await current.assertCurrent();
  const candidates = lastHistory && lastHistory.chainId === entry.network.id ? (lastHistory.items || []).filter(i => i && typeof i.hash === 'string').map(i => i.hash).reverse() : [];
  const found = await findByNonce(request => current.provider.request(request), { from: parsed.from, nonce: parsed.nonce, exclude: entry.hash, candidates }, current.network);
  checkSession(); await current.assertCurrent(epoch);
  if (current !== connection || entry !== lookupEntry) throw new Error('Wallet changed.');
  entry.nonceSearch = { ...found, checkedAt: Date.now() };
  return found;
}
function renderNonceSearch(box, entry) {
  const wrap = guideEl('div', 'nonce-search');
  wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-labelledby', 'nonce-search-title');
  const title = guideEl('p', 'nonce-search-title'); title.id = 'nonce-search-title'; title.append(guideEl('strong', '', 'Search by wallet and number'));
  wrap.append(title, guideEl('p', 'tx-detail', 'Every transaction from a wallet has a number (the nonce). If you know the wallet and the number of the transaction that went missing (the explorer and the wallet\'s activity list show both), FYNX finds the transaction that used that number. FYNX only reads the network.'));
  const draft = entry.nonceDraft || { wallet: entry.nonceSearch?.from || entry.result.from || '', nonce: entry.nonceSearch ? String(entry.nonceSearch.nonce) : Number.isSafeInteger(entry.result.nonce) ? String(entry.result.nonce) : '' };
  const form = guideEl('form', 'nonce-form'); form.id = 'nonce-form'; form.noValidate = true;
  const wl = guideEl('label', '', 'Wallet address'); wl.htmlFor = 'nonce-wallet';
  const wi = guideEl('input', 'mono'); wi.id = 'nonce-wallet'; wi.autocomplete = 'off'; wi.spellcheck = false; wi.maxLength = 42; wi.placeholder = '0x…'; wi.value = draft.wallet;
  const nl = guideEl('label', '', 'Transaction number (nonce)'); nl.htmlFor = 'nonce-number';
  const ni = guideEl('input', ''); ni.id = 'nonce-number'; ni.inputMode = 'numeric'; ni.autocomplete = 'off'; ni.maxLength = 15; ni.placeholder = 'for example 12'; ni.value = draft.nonce;
  const keep = () => { entry.nonceDraft = { wallet: wi.value, nonce: ni.value }; };
  wi.addEventListener('input', keep); ni.addEventListener('input', keep);
  const row = guideEl('div', 'nonce-actions');
  const mine = guideEl('button', 'text-button', 'Use my connected wallet'); mine.type = 'button'; mine.id = 'nonce-mine'; mine.disabled = !connection?.address;
  mine.addEventListener('click', () => { wi.value = connection?.address || ''; keep(); ni.focus(); });
  const go = guideEl('button', 'button secondary', 'Search'); go.type = 'submit'; go.id = 'nonce-go'; go.disabled = busy || !connection?.address;
  row.append(go, mine);
  form.append(wl, wi, nl, ni, row);
  form.addEventListener('submit', async event => {
    event.preventDefault(); keep();
    const parsed = parseNonceSearch(wi.value, ni.value);
    if (!parsed.ok) { setText('#lookup-status', parsed.error); (parsed.field === 'wallet' ? wi : ni).focus(); return; }
    await run(go, async checkSession => {
      const f = await searchLookupByNonce(checkSession, wi.value, ni.value);
      setText('#lookup-status', f.state === 'found' ? `Number ${f.nonce}: ${f.hash.slice(0, 10)}…. ${f.detail}` : f.detail);
    }, '#lookup-status');
    renderLookup(); ($('#nonce-result a') || $('#nonce-go'))?.focus();
  });
  wrap.append(form);
  const res = entry.nonceSearch;
  if (res) {
    const out = guideEl('div', 'nonce-result'); out.id = 'nonce-result';
    if (res.state === 'found') {
      const h = guideEl('p', 'tx-replacement-head');
      h.append(guideEl('strong', '', `Number ${res.nonce} was used by `), guideEl('span', `tx-badge is-${res.status === 'pending' ? 'pending' : res.status}`, `${res.kind === 'cancel' ? 'Cancel · ' : ''}${res.status === 'confirmed' ? 'Confirmed' : res.status === 'failed' ? 'Failed on-chain' : 'Not confirmed yet'}`));
      const a = guideEl('a', 'mono', res.hash); a.href = `${entry.network.explorer}/tx/${res.hash}`; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', `Open ${res.hash} on the explorer`);
      out.append(h, a, guideEl('p', 'tx-detail', res.detail));
      const open = guideEl('button', 'text-button tx-check', 'Look up this transaction'); open.type = 'button'; open.id = 'nonce-open'; open.disabled = busy || !connection?.address;
      open.addEventListener('click', async () => {
        const target = res.hash;
        await run(open, async checkSession => { $('#lookup-hash').value = target; const r = await lookUp(target, checkSession); setText('#lookup-status', `${r.label}. ${r.detail}`); }, '#lookup-status');
        renderLookup(); $('#lookup-result a')?.focus();
      });
      out.append(open);
    } else out.append(guideEl('p', 'tx-detail', res.detail));
    out.append(guideEl('p', 'tx-when', `Searched ${new Date(res.checkedAt).toLocaleTimeString()} · wallet ${res.from.slice(0, 6)}…${res.from.slice(-4)}, number ${res.nonce}`));
    wrap.append(out);
  }
  box.append(wrap);
}
async function findLookupReplacement(checkSession) {
  const entry = lookupEntry, current = connection;
  if (!entry || !current?.address) throw new Error('Connect your wallet first.');
  if (entry.network.id !== current.network.id) throw new Error(`Switch to ${entry.network.name} to look this up.`);
  const epoch = await current.assertCurrent();
  const candidates = lastHistory && lastHistory.chainId === entry.network.id ? (lastHistory.items || []).filter(i => i && i.direction === 'out' && typeof i.hash === 'string').map(i => i.hash).reverse() : [];
  const found = await findReplacement(request => current.provider.request(request), { hash: entry.hash, from: entry.result.from, nonce: entry.result.nonce, original: entry.result.call || null, candidates }, current.network);
  checkSession(); await current.assertCurrent(epoch);
  if (current !== connection || entry !== lookupEntry) throw new Error('Wallet changed.');
  entry.findCheckedAt = Date.now();
  if (found.state === 'found') { entry.replacement = found; entry.note = null; } else entry.note = found.detail;
  return found;
}
function renderLookup() {
  const box = $('#lookup-result'), entry = lookupEntry;
  box.replaceChildren();
  if (!entry || entry.network.id !== selectedNetwork().id) { show('#lookup-result', false); return; }
  const r = entry.result, origin = lookupOrigin(entry.hash, entry.network.id);
  const head = guideEl('p', 'lookup-head');
  head.append(guideEl('strong', '', 'Looked-up transaction'), guideEl('span', `tx-badge is-${r.status}`, r.label));
  const link = guideEl('a', 'mono', entry.hash); link.href = `${entry.network.explorer}/tx/${entry.hash}`; link.target = '_blank'; link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `Open ${entry.hash} on the explorer`);
  box.append(head, link, guideEl('p', 'tx-detail', r.detail));
  if (['confirmed', 'failed'].includes(r.status)) {
    const meter = guideEl('div', 'tx-meter'), bar = guideEl('span', ''), share = Math.min(100, Math.round(r.confirmations / r.target * 100));
    meter.setAttribute('role', 'img'); meter.setAttribute('aria-label', `${r.confirmations} of ${r.target} confirmations`);
    bar.style.width = share + '%'; meter.append(bar); box.append(meter);
  }
  const facts = guideEl('dl', 'lookup-facts');
  for (const [name, value] of lookupFacts(r, { origin })) facts.append(guideEl('dt', '', name), guideEl('dd', /^0x[0-9a-f]{40}$/i.test(value) ? 'mono' : '', value));
  box.append(facts);
  const lookupSwap = swapResultBox(entry);
  if (lookupSwap) box.append(lookupSwap);
  const canFind = canFindReplacement(r);
  if (r.status === 'replaced') {
    const rep = guideEl('div', 'tx-replacement'), found = entry.replacement;
    rep.setAttribute('role', 'group'); rep.setAttribute('aria-label', 'Replacement of the looked-up transaction');
    if (found) {
      const h = guideEl('p', 'tx-replacement-head');
      h.append(guideEl('strong', '', 'Replaced by '), guideEl('span', `tx-badge is-${found.status === 'pending' ? 'pending' : found.status}`, `${REPLACEMENT_KINDS[found.kind] || 'Replacement'} · ${found.status === 'confirmed' ? 'Confirmed' : found.status === 'failed' ? 'Failed on-chain' : 'Not confirmed yet'}`));
      const a = guideEl('a', 'mono', found.hash); a.href = `${entry.network.explorer}/tx/${found.hash}`; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', `Open the replacement ${found.hash} on the explorer`);
      rep.append(h, a, guideEl('p', 'tx-detail', found.detail));
    } else if (entry.note) rep.append(guideEl('p', 'tx-detail', entry.note));
    if (entry.findCheckedAt) rep.append(guideEl('p', 'tx-when', `Looked up ${new Date(entry.findCheckedAt).toLocaleTimeString()}`));
    if (canFind && (!found || !found.deep)) {
      const label = found ? 'Check the replacement again' : entry.findCheckedAt ? 'Look again' : 'Find the replacement';
      const b = guideEl('button', 'text-button tx-find', label); b.type = 'button'; b.id = 'lookup-find'; b.disabled = busy || !connection?.address;
      b.addEventListener('click', async () => {
        await run(b, async checkSession => {
          const f = await findLookupReplacement(checkSession);
          setText('#lookup-status', f.state === 'found' ? `Replaced by ${f.hash.slice(0, 10)}…. ${f.detail}` : f.detail);
        }, '#lookup-status');
        renderLookup(); ($('#lookup-find') || $('#lookup-result a'))?.focus();
      });
      rep.append(b);
    }
    if (rep.childNodes.length) box.append(rep);
  }
  box.append(guideEl('p', 'tx-detail lookup-next', lookupNext(r, { canFind, replacement: entry.replacement })));
  if (offersNonceSearch(r)) renderNonceSearch(box, entry);
  const meta = [`Checked ${new Date(entry.checkedAt).toLocaleTimeString()} on ${entry.network.name}`];
  box.append(guideEl('p', 'tx-when', meta.join(' · ')));
  const actions = guideEl('div', 'lookup-actions');
  if (!isSettled(r)) {
    const again = guideEl('button', 'text-button tx-check', 'Check again'); again.type = 'button'; again.id = 'lookup-again'; again.disabled = busy || !connection?.address;
    again.addEventListener('click', async () => {
      await run(again, async checkSession => { const res = await lookUp(entry.hash, checkSession); setText('#lookup-status', `${res.label}. ${res.detail}`); }, '#lookup-status');
      renderLookup(); ($('#lookup-again') || $('#lookup-result a'))?.focus();
    });
    actions.append(again);
  }
  const clear = guideEl('button', 'text-button', 'Clear'); clear.type = 'button';
  clear.addEventListener('click', () => { lookupEntry = null; renderLookup(); setText('#lookup-status', ''); $('#lookup-hash').focus(); });
  actions.append(clear); box.append(actions);
  show('#lookup-result', true);
}
$('#lookup-form').addEventListener('submit', event => { event.preventDefault(); run($('#lookup-transaction'), async checkSession => {
  const hash = $('#lookup-hash').value.trim();
  if (journal.has(hash)) {
    // Submitted on this page: the Track row already shows everything (and finds a replacement by itself).
    const result = await checkStatus(hash, checkSession);
    setText('#lookup-status', `${journal.get(hash).label}: ${result.label}. ${result.detail} It is in the list above.`);
    return;
  }
  const result = await lookUp(hash, checkSession);
  setText('#lookup-status', `${result.label}. ${result.detail}`);
}, '#lookup-status').then(renderLookup); });
// "Check the wallet's numbers": a standalone look at any wallet's transaction numbers (nonces) — how
// many are used, which one is waiting and holding up the rest — and a search for the transaction that
// used a given number. Read-only; nothing found here is added to the pilot register.
const historyHashes = networkId => lastHistory && lastHistory.chainId === networkId ? (lastHistory.items || []).filter(i => i && typeof i.hash === 'string').map(i => i.hash).reverse() : [];
async function checkQueue(checkSession, wallet) {
  const current = connection;
  if (!current?.address) throw new Error('Connect your wallet first.');
  const epoch = await current.assertCurrent();
  const queue = await walletQueue(request => current.provider.request(request), wallet);
  checkSession(); await current.assertCurrent(epoch);
  if (current !== connection) throw new Error('Wallet changed.');
  const keep = queueEntry && queueEntry.network.id === current.network.id && queueEntry.queue.from === queue.from ? queueEntry : null;
  queueEntry = { network: current.network, queue, checkedAt: Date.now(), search: keep?.search || null, numberDraft: keep?.numberDraft ?? '', auto: keep?.auto || false, autoNote: '', change: keep ? queueChange(keep.queue, queue) : '' };
  return queue;
}
async function searchQueueNumber(checkSession, nonce) {
  const entry = queueEntry, current = connection;
  if (!entry || !current?.address) throw new Error('Connect your wallet first.');
  if (entry.network.id !== current.network.id) throw new Error(`Switch to ${entry.network.name} to search.`);
  const parsed = parseNonceSearch(entry.queue.from, nonce);
  if (!parsed.ok) throw new Error(parsed.error);
  const epoch = await current.assertCurrent();
  const found = await findByNonce(request => current.provider.request(request), { from: parsed.from, nonce: parsed.nonce, candidates: historyHashes(entry.network.id) }, current.network);
  checkSession(); await current.assertCurrent(epoch);
  if (current !== connection || entry !== queueEntry) throw new Error('Wallet changed.');
  const page = found.state === 'not-used' ? pageMatch(journal.values(), parsed.from, parsed.nonce, entry.network.id) : null;
  entry.search = { ...found, page: page ? { hash: page.hash, label: page.label } : null, checkedAt: Date.now() };
  return entry.search;
}
function queueSearchNow(nonce, button) {
  return run(button, async checkSession => {
    const f = await searchQueueNumber(checkSession, nonce);
    setText('#queue-status', f.state === 'found' ? `Number ${f.nonce}: ${f.hash.slice(0, 10)}…. ${f.detail}` : f.detail);
  }, '#queue-status').then(() => { renderQueue(); ($('#queue-search-result a') || $('#queue-number'))?.focus(); });
}
function renderQueue() {
  const box = $('#queue-result'), entry = queueEntry;
  box.replaceChildren();
  if (!entry || entry.network.id !== selectedNetwork().id) { show('#queue-result', false); return; }
  const q = entry.queue, page = queuePageItems(journal.values(), q, entry.network.id), sum = queueSummary(q, page);
  const head = guideEl('p', 'lookup-head');
  head.append(guideEl('strong', '', sum.title), guideEl('span', `tx-badge is-${sum.state === 'waiting' ? 'replaced' : 'confirmed'}`, sum.state === 'waiting' ? `${q.waiting} waiting` : sum.state === 'fresh' ? 'Unused wallet' : 'Queue clear'));
  const link = guideEl('a', 'mono', q.from); link.href = `${entry.network.explorer}/address/${q.from}`; link.target = '_blank'; link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `Open the wallet ${q.from} on the explorer`);
  box.append(head, link);
  const facts = guideEl('dl', 'lookup-facts');
  for (const [name, value] of sum.facts) facts.append(guideEl('dt', '', name), guideEl('dd', '', value));
  box.append(facts, guideEl('p', 'tx-detail', sum.detail));
  if (page.waiting.length || page.settle.length) {
    const list = guideEl('ul', 'queue-page');
    list.setAttribute('aria-label', 'Transactions submitted on this page from this wallet');
    for (const item of [...page.settle, ...page.waiting]) {
      const li = guideEl('li', '');
      const a = guideEl('a', '', `${item.label} · number ${item.nonce}`); a.href = '#transaction-journal';
      a.addEventListener('click', event => { event.preventDefault(); (document.querySelector(`#transaction-journal .tx-check[data-hash="${item.hash}"]`) || document.querySelector(`#transaction-journal a[href$="${item.hash}"]`))?.focus(); });
      li.append(a, guideEl('span', 'tx-when', item.nonce < q.used ? ' · number already used: check again' : ' · not in the queue'));
      list.append(li);
    }
    box.append(list);
  }
  // Search one number.
  const wrap = guideEl('div', 'nonce-search');
  wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-labelledby', 'queue-search-title');
  const title = guideEl('p', 'nonce-search-title'); title.id = 'queue-search-title'; title.append(guideEl('strong', '', 'Which transaction used a number?'));
  wrap.append(title);
  const quick = guideEl('div', 'nonce-actions queue-quick');
  for (const qk of sum.quick) {
    const b = guideEl('button', 'text-button queue-find', qk.label); b.type = 'button'; b.disabled = busy || !connection?.address;
    b.addEventListener('click', () => { entry.numberDraft = String(qk.nonce); queueSearchNow(String(qk.nonce), b); });
    quick.append(b);
  }
  if (quick.childNodes.length) wrap.append(quick);
  const form = guideEl('form', 'nonce-form queue-number-form'); form.noValidate = true;
  const nl = guideEl('label', '', 'Transaction number (nonce)'); nl.htmlFor = 'queue-number';
  const ni = guideEl('input', ''); ni.id = 'queue-number'; ni.inputMode = 'numeric'; ni.autocomplete = 'off'; ni.maxLength = 15; ni.placeholder = `0 to ${Math.max(0, q.next)}`; ni.value = entry.numberDraft;
  ni.addEventListener('input', () => { entry.numberDraft = ni.value; });
  const go = guideEl('button', 'button secondary', 'Find'); go.type = 'submit'; go.id = 'queue-number-go'; go.disabled = busy || !connection?.address;
  const actions = guideEl('div', 'nonce-actions'); actions.append(go);
  form.append(nl, ni, actions);
  form.addEventListener('submit', event => {
    event.preventDefault(); entry.numberDraft = ni.value;
    const parsed = parseNonceSearch(q.from, ni.value);
    if (!parsed.ok) { setText('#queue-status', parsed.error); ni.focus(); return; }
    queueSearchNow(ni.value, go);
  });
  wrap.append(form);
  const res = entry.search;
  if (res) {
    const out = guideEl('div', 'nonce-result'); out.id = 'queue-search-result';
    if (res.state === 'found') {
      const h = guideEl('p', 'tx-replacement-head');
      h.append(guideEl('strong', '', `Number ${res.nonce} was used by `), guideEl('span', `tx-badge is-${res.status === 'pending' ? 'pending' : res.status}`, `${res.kind === 'cancel' ? 'Cancel · ' : ''}${res.status === 'confirmed' ? 'Confirmed' : res.status === 'failed' ? 'Failed on-chain' : 'Not confirmed yet'}`));
      const a = guideEl('a', 'mono', res.hash); a.href = `${entry.network.explorer}/tx/${res.hash}`; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', `Open ${res.hash} on the explorer`);
      out.append(h, a, guideEl('p', 'tx-detail', res.detail));
      const open = guideEl('button', 'text-button tx-check', 'Look up this transaction'); open.type = 'button'; open.disabled = busy || !connection?.address;
      open.addEventListener('click', async () => {
        const target = res.hash;
        await run(open, async checkSession => { $('#lookup-hash').value = target; const r = await lookUp(target, checkSession); setText('#lookup-status', `${r.label}. ${r.detail}`); }, '#queue-status');
        renderLookup(); $('#lookup-result a')?.focus();
      });
      out.append(open);
    } else {
      out.append(guideEl('p', 'tx-detail', res.detail));
      if (res.page) out.append(guideEl('p', 'tx-detail', `Submitted on this page with this number: ${res.page.label} (${res.page.hash.slice(0, 10)}…). It has not been included yet; check it in the list above.`));
    }
    out.append(guideEl('p', 'tx-when', `Searched ${new Date(res.checkedAt).toLocaleTimeString()} · number ${res.nonce}`));
    wrap.append(out);
  }
  box.append(wrap);
  if (entry.change) box.append(guideEl('p', 'tx-detail queue-change', `Since the last check: ${entry.change}`));
  // Optional automatic re-check while something is waiting (same 30-second rule as Track).
  if (sum.state === 'waiting' || page.waiting.length || entry.auto) {
    const autoWrap = guideEl('div', 'queue-auto'), lab = guideEl('label', 'tx-auto'), cb = guideEl('input', '');
    cb.type = 'checkbox'; cb.id = 'queue-auto'; cb.checked = entry.auto; lab.htmlFor = 'queue-auto';
    lab.append(cb, document.createTextNode(` Re-check this wallet every ${AUTO_CHECK_MS / 1000} seconds while something is waiting`));
    const note = guideEl('p', 'hint queue-auto-status', entry.autoNote || (entry.auto ? `On: this wallet's numbers are read again every ${AUTO_CHECK_MS / 1000} seconds while this page is open and visible. Reading never signs, speeds up or cancels anything.` : ''));
    note.id = 'queue-auto-status'; note.setAttribute('aria-live', 'polite'); cb.setAttribute('aria-describedby', note.id);
    cb.addEventListener('change', () => { entry.auto = cb.checked; entry.autoNote = cb.checked ? '' : 'Automatic re-check of this wallet is off.'; queueAutoLast = Date.now(); renderQueue(); $('#queue-auto')?.focus(); });
    autoWrap.append(lab, note); box.append(autoWrap);
  }
  box.append(guideEl('p', 'tx-when', `Checked ${new Date(entry.checkedAt).toLocaleTimeString()} on ${entry.network.name} at block ${q.block}`));
  const row = guideEl('div', 'lookup-actions');
  const again = guideEl('button', 'text-button tx-check', 'Check again'); again.type = 'button'; again.id = 'queue-again'; again.disabled = busy || !connection?.address;
  again.addEventListener('click', () => run(again, async checkSession => { const qq = await checkQueue(checkSession, entry.queue.from); setText('#queue-status', queueSummary(qq, queuePageItems(journal.values(), qq, entry.network.id)).title + '.'); }, '#queue-status').then(() => { renderQueue(); ($('#queue-again') || $('#queue-wallet'))?.focus(); }));
  const clear = guideEl('button', 'text-button', 'Clear'); clear.type = 'button';
  clear.addEventListener('click', () => { queueEntry = null; renderQueue(); setText('#queue-status', ''); $('#queue-wallet').focus(); });
  row.append(again, clear); box.append(row);
  show('#queue-result', true);
}
$('#queue-mine').addEventListener('click', () => { $('#queue-wallet').value = connection?.address || ''; $('#queue-go').focus(); });
$('#queue-form').addEventListener('submit', event => {
  event.preventDefault();
  const wallet = $('#queue-wallet').value.trim() || connection?.address || '';
  const parsed = parseNonceSearch(wallet, '0');
  if (!parsed.ok) { setText('#queue-status', parsed.error); $('#queue-wallet').focus(); return; }
  $('#queue-wallet').value = wallet;
  run($('#queue-go'), async checkSession => {
    const q = await checkQueue(checkSession, wallet);
    setText('#queue-status', `${queueSummary(q, queuePageItems(journal.values(), q, connection.network.id)).title}.`);
  }, '#queue-status').then(() => { renderQueue(); if (queueEntry) $('#queue-result a')?.focus(); });
});
$('#provider-status').addEventListener('click', event => run(event.currentTarget, async () => {
  const result = await api({ action: 'provider-status' }); checkoutReady = result.sandboxReady === true;
  setText('#provider-message', result.message);
}, '#provider-message'));
$('#create-checkout').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  if (!verifiedAddress || connection?.address !== verifiedAddress) throw new Error('Verify your wallet first.');
  await connection.assertCurrent(); show('#checkout-link', false);
  const result = await api({ action: 'fiat-checkout', direction: $('#fiat-direction').value, address: verifiedAddress });
  checkSession(); await connection.assertCurrent();
  const url = new URL(result.url);
  if (url.origin !== 'https://global-stg.transak.com' || url.username || url.password) throw new Error('Unexpected checkout destination.');
  checkoutId = result.id; $('#check-provider-order').disabled = false;
  $('#checkout-link').href = url.href; show('#checkout-link', true);
  setText('#provider-message', 'Sandbox session created. Open it within five minutes. This does not confirm a payment.');
}, '#provider-message'));

$('#fiat-status-form').addEventListener('submit', event => { event.preventDefault(); run($('#check-provider-order'), async () => {
  if (!checkoutId) throw new Error('Create a sandbox session first.');
  const result = await api({ action: 'fiat-status', sessionId: checkoutId, orderId: $('#provider-order').value.trim() });
  setText('#fiat-order-status', result.message);
}, '#fiat-order-status'); });
async function loadRegistrations({ more = false, email = waitlistEmail } = {}) {
  const current = generation, data = await api({ action: 'waitlist', email, ...(more ? { cursor: waitlistCursor } : {}) });
  if (current !== generation) return;
  if (!more) waitlistRecords.clear();
  waitlistEmail = email; waitlistTotal = data.total; waitlistCursor = data.nextCursor;
  for (const record of data.records) waitlistRecords.set(record.id, record);
  renderRegistrations();
}
function renderRegistrations() {
  setText('#waitlist-count', waitlistEmail ? `${waitlistTotal} matching registration${waitlistTotal === 1 ? '' : 's'}` : `${waitlistTotal} registrations · ${waitlistRecords.size} loaded`);
  show('#more-waitlist', !!waitlistCursor);
  waitlistFlags = addressFlags(waitlistRecords.values());
  renderWaitlistInsights(); renderWaitlistTests(); scheduleGuide();
  const body = $('#waitlist-rows'); body.replaceChildren();
  const visible = waitlistEmail ? [...waitlistRecords.values()] : visibleRegistrations();
  if (!visible.length) {
    const row = document.createElement('tr'), cell = document.createElement('td'); cell.colSpan = 4;
    cell.textContent = waitlistEmail ? 'No registration found for this email.' : waitlistRecords.size ? 'No loaded registration matches this filter.' : 'No registrations yet.'; row.append(cell); body.append(row);
  }
  if (!waitlistEmail && visible.length !== waitlistRecords.size) setText('#waitlist-count', `${waitlistTotal} registrations · ${waitlistRecords.size} loaded · ${visible.length} shown`);
  for (const record of visible) {
    const tr = document.createElement('tr');
    const flags = (waitlistFlags.get(record.id) || []).filter(f => f.kind !== 'test');
    for (const [label, value] of [['Email', isTestAddress(record.email) ? `${record.email} (test address)` : record.email], ['Registered', record.createdAt ? new Date(record.createdAt).toLocaleString() : 'Pending timestamp']]) {
      const td = document.createElement('td'); td.dataset.label = label; td.textContent = value;
      if (label === 'Email' && flags.length) { const tags = el('span', 'wl-flags'); for (const f of flags) tags.append(el('span', `wl-flag is-${f.kind}`, f.label)); td.append(tags); }
      tr.append(td);
    }
    const info = document.createElement('td'), details = document.createElement('details'), summary = document.createElement('summary');
    summary.textContent = record.status || 'Unknown status'; details.append(summary);
    for (const value of [`Consent: ${record.consent ? 'Recorded' : 'Not recorded'}`, `Notice: ${record.noticeVersion || 'Not recorded'}`, `Source: ${record.source || 'Not recorded'}`, `Expires: ${record.expiresAt ? new Date(record.expiresAt).toLocaleDateString() : 'Not recorded'}`]) { const line = document.createElement('p'); line.textContent = value; line.className = 'hint'; details.append(line); }
    for (const f of flags) details.append(el('p', `hint wl-flag-detail is-${f.kind}`, `${f.label}: ${f.detail}`));
    if (!isTestAddress(record.email)) {
      const reply = el('button', 'text-button', 'Draft privacy reply'); reply.type = 'button';
      reply.setAttribute('aria-label', `Draft a reply to a privacy request from ${record.email}`);
      reply.addEventListener('click', () => openPrivacyReply('access', record));
      details.append(reply);
    }
    info.dataset.label = 'Status & consent'; info.append(details); tr.append(info);
    const td = document.createElement('td'), remove = document.createElement('button'); remove.className = 'text-button'; remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove registration for ${record.email}`);
    remove.addEventListener('click', () => run(remove, async () => {
      if (!window.confirm(`Permanently remove ${record.email} from the active waitlist?`)) return;
      await api({ action: 'waitlist-remove', id: record.id });
      const removedAt = Date.now(), test = isTestAddress(record.email);
      if (test) removedTest = { record: { ...record }, check: testSignupCheck(record, { now: removedAt }), at: removedAt };
      waitlistRecords.delete(record.id); waitlistTotal = Math.max(0, waitlistTotal - 1); renderRegistrations();
      setText('#workspace-status', test ? 'Test registration removed. You can record the waitlist launch test below.' : 'Registration removed from the active waitlist. A deletion confirmation draft is ready below.');
      if (test) document.querySelector('#wl-recheck')?.focus({ preventScroll: false });
      else openPrivacyReply('deleted', record, removedAt);
    }));
    td.dataset.label = 'Action'; td.append(remove); tr.append(td); body.append(tr);
  }
}
// Waitlist insights: counts, sign-up chart, breakdowns and exports from the rows loaded in this browser only.
const waitlistFilter = () => ({ query: $('#wl-query').value, hideTests: $('#wl-hide-tests').checked, consent: $('#wl-consent').value });
const visibleRegistrations = () => filterRecords(waitlistRecords.values(), waitlistFilter()).filter(r => matchesCheck(r, waitlistFlags, $('#wl-check').value));
function clearWaitlistInsights() {
  waitlistLoadingAll = false; waitlistPeriod = 'day';
  $('#wl-stats').replaceChildren(); $('#wl-chart').replaceChildren(); $('#wl-breakdowns').replaceChildren();
  setText('#wl-coverage', ''); setText('#wl-status', ''); $('#wl-query').value = ''; $('#wl-hide-tests').checked = false; $('#wl-consent').value = 'all'; $('#wl-check').value = 'all';
  show('#waitlist-insights', false); show('#wl-filter', false);
  waitlistFlags = new Map(); removedTest = null; $('#wl-quality').replaceChildren(); closePrivacyReply(false);
  pilotSizeTouched = false; $('#wl-pilot-size').value = ''; $('#wl-pilot-order').value = 'first'; $('#wl-pilot-code').value = ''; $('#wl-pilot-shared').checked = false; pilotResult = null; setText('#wl-pilot-status', ''); setText('#wl-pilot-more', ''); outreachShowAll = false; $('#wl-out-date').value = ''; setText('#wl-out-status', ''); $('#wl-mail-kind').value = 'invite'; setText('#wl-mail-status', ''); renderOutreach();
  $('#wl-testcheck').replaceChildren(); show('#wl-testcheck', false); $('#wl-tests').replaceChildren(); setText('#wl-tests-count', ''); setText('#wl-tests-status', '');
}
const shortDate = (time, opts) => new Date(time).toLocaleDateString(undefined, opts || { month: 'short', day: 'numeric' });
function renderWaitlistChart() {
  const records = [...waitlistRecords.values()].filter(r => !isTestAddress(r.email));
  const buckets = waitlistPeriod === 'week' ? perWeek(records) : perDay(records), max = Math.max(1, ...buckets.map(b => b.count));
  const total = buckets.reduce((n, b) => n + b.count, 0), chart = $('#wl-chart'); chart.replaceChildren();
  for (const b of document.querySelectorAll('[data-wl-period]')) b.setAttribute('aria-pressed', String(b.dataset.wlPeriod === waitlistPeriod));
  setText('#wl-chart-title', waitlistPeriod === 'week' ? `Sign-ups per week · ${total} in 12 weeks` : `Sign-ups per day · ${total} in 30 days`);
  const axis = el('div', 'wl-axis'); axis.setAttribute('aria-hidden', 'true'); axis.append(el('span', '', String(max)), el('span', '', max > 1 ? String(Math.round(max / 2)) : ''), el('span', '', '0'));
  const bars = el('div', 'wl-bars'); bars.setAttribute('role', 'list');
  bars.setAttribute('aria-label', waitlistPeriod === 'week' ? 'Sign-ups per week, oldest first' : 'Sign-ups per day, oldest first');
  const labels = el('div', 'wl-labels'); labels.setAttribute('aria-hidden', 'true');
  const step = waitlistPeriod === 'week' ? 2 : 5;
  buckets.forEach((b, i) => {
    const when = waitlistPeriod === 'week' ? `Week of ${shortDate(b.start)}` : shortDate(b.start, { weekday: 'short', month: 'short', day: 'numeric' });
    const bar = el('div', `wl-bar${b.count ? '' : ' zero'}${i === buckets.length - 1 ? ' today' : ''}`); bar.setAttribute('role', 'listitem');
    const text = `${when}: ${b.count} sign-up${b.count === 1 ? '' : 's'}`; bar.title = text; bar.setAttribute('aria-label', text);
    const fill = el('span'); fill.style.height = `${Math.round(b.count / max * 100)}%`; bar.append(fill); bars.append(bar);
    const k = (buckets.length - 1 - i) / step, labelled = Number.isInteger(k);
    labels.append(el('span', labelled && k % 2 ? 'minor' : '', labelled ? shortDate(b.start) : ''));
  });
  chart.append(axis, bars, labels);
  const s = summarize(waitlistRecords.values(), { total: waitlistTotal });
  if (!s.complete) chart.append(el('p', 'hint wl-chart-note', `Older sign-ups may be missing: only the ${s.loaded} newest registrations are loaded. Use Load all registrations for complete numbers.`));
}
function renderWaitlistInsights() {
  const searching = !!waitlistEmail, has = waitlistRecords.size > 0;
  show('#waitlist-insights', !searching && has); show('#wl-filter', !searching && has);
  if (searching || !has) return;
  const s = summarize(waitlistRecords.values(), { total: waitlistTotal });
  setText('#wl-coverage', s.complete ? `All ${s.total} registrations loaded${s.tests ? ` · ${s.tests} test address${s.tests === 1 ? '' : 'es'} left out` : ''}` : `Based on the ${s.loaded} newest of ${s.total} registrations${s.tests ? ` · ${s.tests} test address${s.tests === 1 ? '' : 'es'} left out` : ''}`);
  show('#wl-load-all', !s.complete);
  const stats = $('#wl-stats'); stats.replaceChildren();
  for (const [value, label] of [
    [String(s.total), `registrations in total${s.complete ? '' : ` · ${s.real} real loaded`}`],
    [String(s.last7), `in the last 7 days · ${trendText(s.last7, s.prev7)}`],
    [String(s.last30), `in the last 30 days · ${s.today} today`],
    [`${s.consentPercent}%`, `consent recorded (${s.consented} of ${s.real})${s.consentMissing ? ` · ${s.consentMissing} missing` : ''}`],
  ]) { const li = el('li'), box = el('div', 'launch-stat'); box.append(el('strong', '', value), el('span', '', label)); li.append(box); stats.append(li); }
  renderWaitlistChart();
  const wrap = $('#wl-breakdowns'); wrap.replaceChildren();
  const retention = [['Ends within 30 days', s.expiring], ['Past retention date', s.expired], ['Without sign-up time', s.noTimestamp]];
  if (s.first) retention.push(['First sign-up', shortDate(s.first, { year: 'numeric', month: 'short', day: 'numeric' })], ['Latest sign-up', shortDate(s.latest, { year: 'numeric', month: 'short', day: 'numeric' })]);
  for (const [title, pairs] of [['Privacy notice version', s.byNotice], ['Where they signed up', s.bySource], ['Status', s.byStatus], ['Retention', retention]]) {
    const box = el('section'); box.append(el('h4', '', title)); const list = el('ul');
    for (const [key, count] of pairs.length ? pairs : [['None yet', '']]) { const li = el('li'); li.append(el('span', '', String(key)), el('strong', '', String(count))); list.append(li); }
    box.append(list); wrap.append(box);
  }
  renderAddressCheck(); renderPilotInvites();
  scheduleGuide();
}
// Address check: counts with a "Show" button that sets the row filter.
function renderAddressCheck() {
  const list = $('#wl-quality'); list.replaceChildren();
  const counts = checkCounts(waitlistRecords.values(), waitlistFlags);
  const items = [
    ['duplicate', counts.groups ? `${counts.groups} inbox${counts.groups === 1 ? '' : 'es'} signed up more than once (${counts.duplicate} rows)` : 'No inbox signed up twice', counts.duplicate, 'Gmail ignores dots and anything after a “+”, so these reach the same person.'],
    ['typo', `${counts.typo} likely mistyped address${counts.typo === 1 ? '' : 'es'}`, counts.typo, 'For example gmial.com or .con. Mail to them will probably bounce; the person can join again with the right address.'],
    ['disposable', `${counts.disposable} throwaway inbox${counts.disposable === 1 ? '' : 'es'}`, counts.disposable, 'Temporary-inbox services; the person may not be reachable at launch.'],
    ['role', `${counts.role} shared mailbox${counts.role === 1 ? '' : 'es'}`, counts.role, 'info@, support@ and similar usually reach a team, not one person.'],
    ['expired', `${counts.expired} past the retention date`, counts.expired, 'Automatic deletion is queued and normally completes within a day.'],
  ];
  for (const [kind, title, count, hint] of items) {
    const li = el('li', `wl-q is-${count ? 'flag' : 'ok'}`), body = el('div');
    body.append(el('strong', '', title), el('span', 'hint', hint)); li.append(el('span', 'wl-q-mark', count ? '!' : '✓'), body);
    li.firstChild.setAttribute('aria-hidden', 'true');
    if (count) {
      const b = el('button', 'text-button', 'Show these'); b.type = 'button'; b.setAttribute('aria-label', `Show only: ${CHECKS.find(c => c[0] === kind)[1]}`);
      b.addEventListener('click', () => { $('#wl-check').value = kind; renderRegistrations(); $('#wl-check').focus(); setText('#wl-status', `Showing: ${CHECKS.find(c => c[0] === kind)[1]}. Choose “Every registration” to see all rows again.`); });
      li.append(b);
    }
    list.append(li);
  }
}
// Privacy request replies: a draft built from the loaded record, shown for copying. Never sent from here.
let replyFocus = null;
let replyKind = '';
function openPrivacyReply(kind, record, removedAt) {
  replyKind = kind; replyFocus = kind === 'access' ? document.activeElement : null;
  setText('#wl-reply-title', kind === 'access' ? `Reply to a request for their data · ${record.email}` : `Deletion confirmation · ${record.email}`);
  $('#wl-reply-text').value = kind === 'access' ? accessReply(record) : deletionReply(record, { removedAt });
  setText('#wl-reply-status', kind === 'access' ? 'If they asked to be removed instead, verify the request came from this mailbox, then press Remove.' : 'Removed. Send this only after you verified the request came from this mailbox.');
  show('#wl-reply', true); $('#wl-reply-title').focus();
}
function closePrivacyReply(restore = true) {
  replyKind = ''; $('#wl-reply-text').value = ''; setText('#wl-reply-status', ''); setText('#wl-reply-title', 'Privacy request reply'); show('#wl-reply', false);
  if (restore && replyFocus?.isConnected) replyFocus.focus(); replyFocus = null;
}
$('#wl-reply-close').addEventListener('click', () => closePrivacyReply());
$('#wl-reply-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#wl-reply-text').value); setText('#wl-reply-status', 'Reply copied. Paste it into your email and check it before sending.'); }
  catch { $('#wl-reply-text').select(); setText('#wl-reply-status', 'Copying was blocked by the browser. The text is selected: copy it with your keyboard.'); }
});
// Privacy request log: arrival date, what was asked, the 30-day due date and the answer. No email addresses; this browser only.
let privacyLog = { entries: [] }, prAnswering = '';
try { privacyLog = cleanLog(JSON.parse(localStorage.getItem(PRIVACY_KEY) || '{}')); } catch { privacyLog = { entries: [] }; }
// Hand-off request dates (sent on / answered on), this browser only; they travel in the test report.
let outsideRequests = { entries: {} };
try { outsideRequests = cleanRequests(JSON.parse(localStorage.getItem(OUTSIDE_KEY) || '{}')); } catch { outsideRequests = { entries: {} }; }
function saveOutsideRequests() { try { localStorage.setItem(OUTSIDE_KEY, JSON.stringify(outsideRequests)); return true; } catch { return false; } }
let outsideEvidence = { entries: {} };
try { outsideEvidence = cleanEvidence(JSON.parse(localStorage.getItem(EVIDENCE_KEY) || '{}')); } catch { outsideEvidence = { entries: {} }; }
function saveOutsideEvidence() { try { localStorage.setItem(EVIDENCE_KEY, JSON.stringify(outsideEvidence)); return true; } catch { return false; } }
function savePrivacyLog() { try { localStorage.setItem(PRIVACY_KEY, JSON.stringify(privacyLog)); } catch { setText('#pr-status', 'This browser blocked saving. The log lasts until you close the page.'); } renderPrivacyBadge(); renderLaunchDates(); }
// Open/overdue privacy requests on the Waitlist tab button, so a due answer is visible from every tab.
function renderPrivacyBadge() {
  const a = privacyAttention(privacyLog, localToday()), badge = $('#wl-tab-badge'), tab = document.querySelector('[data-tab="registrations"]');
  badge.textContent = a.badge; badge.className = `tab-badge is-${a.tone}`; badge.hidden = !a.open;
  badge.title = a.label;
  if (a.open) tab.setAttribute('aria-label', `Waitlist, ${a.label}`); else tab.removeAttribute('aria-label');
}
function openPrivacyRequest(id) {
  selectTab('registrations');
  const item = id ? document.querySelector(`#pr-list li[data-id="${CSS.escape(id)}"]`) : null, target = item || $('#pr-title');
  target.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const focus = item?.querySelector('button') || $('#pr-received'); focus.focus({ preventScroll: true });
}
renderPrivacyBadge();
setInterval(renderPrivacyBadge, 60 * 60000);
const renderAccessTabBadge = () => renderAccessBadge(accessSummary(accessReview, accessToday()));
renderAccessTabBadge();
setInterval(renderAccessTabBadge, 60 * 60000);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
function renderPrivacyLog(focus) {
  scheduleGuide();
  const today = localToday(), s = logSummary(privacyLog, today);
  if (!$('#pr-received').value) $('#pr-received').value = today;
  $('#pr-received').max = today;
  setText('#pr-count', privacyLog.entries.length ? `${plural(s.open, 'open request')}${s.overdue ? ` · ${s.overdue} overdue` : ''}${s.nextDue ? ` · next due ${s.nextDue}` : ''}` : 'No requests logged yet.');
  const stats = $('#pr-stats'); stats.replaceChildren();
  for (const [value, label, cls] of [[s.open, 'Open', ''], [s.overdue, 'Overdue', s.overdue ? 'stat-bad' : ''], [s.dueSoon, `Due within ${DUE_SOON_DAYS} days`, s.dueSoon ? 'stat-you' : ''], [s.answered ? `${s.onTime} of ${s.answered}` : '—', s.answered ? `Answered on time · avg ${s.avgDays} days` : 'Answered on time', s.answered && !s.late ? 'stat-done' : '']]) {
    const li = el('li', `launch-stat ${cls}`.trim()); li.append(el('strong', '', String(value)), el('span', '', label)); stats.append(li);
  }
  const list = $('#pr-list'); list.replaceChildren();
  if (!privacyLog.entries.length) list.append(el('li', 'pr-empty hint', `When someone emails fynxteam5@gmail.com about their data, add it here with the day it arrived. You will see it counting down to its ${TARGET_DAYS}-day due date.`));
  for (const entry of privacyLog.entries) {
    const st = requestState(entry, today), li = el('li', `pr-item is-${st.state}`); li.dataset.id = entry.id;
    const head = el('div', 'pr-head'), what = el('div', 'pr-what');
    what.append(el('strong', '', typeLabel(entry.type)), el('span', 'hint', `Arrived ${entry.received} · due ${st.due}${entry.ref ? ` · ${entry.ref}` : ''}`));
    if (entry.note) what.append(el('span', 'hint', entry.note));
    if (entry.answered) what.append(el('span', 'hint', outcomeLabel(entry.outcome)));
    head.append(what, el('span', `pr-badge is-${st.state}`, st.label)); li.append(head);
    const actions = el('div', 'pr-actions');
    if (!entry.answered && prAnswering === entry.id) {
      const form = el('div', 'pr-answer'), dl = el('label', '', 'Answered on'), date = el('input'), ol = el('label', '', 'Answer'), sel = el('select');
      date.type = 'date'; date.value = today; date.min = entry.received; date.max = today; date.id = `pr-ans-date-${entry.id}`; dl.htmlFor = date.id;
      sel.id = `pr-ans-out-${entry.id}`; ol.htmlFor = sel.id;
      for (const [id, label] of PR_OUTCOMES) { const o = el('option', '', label); o.value = id; o.selected = id === defaultOutcome(entry.type); sel.append(o); }
      const save = el('button', 'button', 'Save answer'), cancel = el('button', 'text-button', 'Cancel'); save.type = cancel.type = 'button';
      save.dataset.prAction = 'save'; cancel.dataset.prAction = 'cancel';
      save.addEventListener('click', () => {
        const r = answerRequest(privacyLog, entry.id, { answered: date.value, outcome: sel.value });
        if (r.error) { setText('#pr-status', r.error); date.focus(); return; }
        privacyLog = r.log; prAnswering = ''; savePrivacyLog(); renderPrivacyLog({ id: entry.id, action: 'reopen' });
        setText('#pr-status', `Answer saved: ${requestState(r.entry, localToday()).label}.`);
      });
      cancel.addEventListener('click', () => { prAnswering = ''; renderPrivacyLog({ id: entry.id, action: 'answer' }); });
      date.addEventListener('keydown', e => { if (e.key === 'Escape') cancel.click(); }); sel.addEventListener('keydown', e => { if (e.key === 'Escape') cancel.click(); });
      const f1 = el('div'), f2 = el('div'); f1.append(dl, date); f2.append(ol, sel);
      form.append(f1, f2, save, cancel); li.append(form);
    } else if (!entry.answered) {
      const b = el('button', 'text-button', 'Mark answered'); b.type = 'button'; b.dataset.prAction = 'answer';
      b.setAttribute('aria-label', `Mark answered: ${typeLabel(entry.type)}, arrived ${entry.received}`);
      b.addEventListener('click', () => { prAnswering = entry.id; renderPrivacyLog(); document.getElementById(`pr-ans-date-${entry.id}`)?.focus(); });
      actions.append(b);
    } else {
      const b = el('button', 'text-button', 'Reopen'); b.type = 'button'; b.dataset.prAction = 'reopen';
      b.addEventListener('click', () => { privacyLog = reopenRequest(privacyLog, entry.id); savePrivacyLog(); renderPrivacyLog({ id: entry.id, action: 'answer' }); setText('#pr-status', 'Request reopened.'); });
      actions.append(b);
    }
    const del = el('button', 'text-button pr-delete', 'Delete'); del.type = 'button';
    del.setAttribute('aria-label', `Delete from the log: ${typeLabel(entry.type)}, arrived ${entry.received}`);
    del.addEventListener('click', () => {
      if (!window.confirm(`Delete this ${entry.answered ? 'answered' : 'open'} request from the log? This does not change the waitlist.`)) return;
      privacyLog = removeRequest(privacyLog, entry.id); if (prAnswering === entry.id) prAnswering = ''; savePrivacyLog(); renderPrivacyLog(); $('#pr-received').focus(); setText('#pr-status', 'Deleted from the log.');
    });
    if (!(prAnswering === entry.id && !entry.answered)) { actions.append(del); li.append(actions); }
    list.append(li);
  }
  if (focus) document.querySelector(`#pr-list [data-id="${CSS.escape(focus.id)}"] [data-pr-action="${focus.action}"]`)?.focus();
}
$('#pr-form').addEventListener('submit', event => {
  event.preventDefault();
  const r = addRequest(privacyLog, { received: $('#pr-received').value, type: $('#pr-type').value, ref: $('#pr-ref').value, note: $('#pr-note').value }, { today: localToday() });
  if (r.error) {
    const field = /^The reference/.test(r.error) ? '#pr-ref' : /^The note/.test(r.error) ? '#pr-note' : /asked/.test(r.error) ? '#pr-type' : '#pr-received';
    if (/recovery phrase/.test(r.error)) $(field).value = '';
    setText('#pr-status', r.error); $(field).focus(); return;
  }
  privacyLog = r.log; savePrivacyLog(); $('#pr-ref').value = ''; $('#pr-note').value = ''; $('#pr-received').value = localToday();
  renderPrivacyLog(); setText('#pr-status', `Added. ${requestState(r.entry, localToday()).label} (${requestState(r.entry, localToday()).due}).`);
});
$('#pr-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(logMarkdown(privacyLog, localToday())); setText('#pr-status', 'Request log copied (dates and request types only, no email addresses).'); }
  catch { setText('#pr-status', 'Copying was blocked by the browser. Use Download log instead.'); }
});
$('#pr-download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([logMarkdown(privacyLog, localToday())], { type: 'text/markdown;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-privacy-requests-${localToday()}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setText('#pr-status', 'Request log downloaded (no email addresses).');
});
$('#wl-reply-log').addEventListener('click', () => {
  $('#pr-type').value = replyKind === 'deleted' ? 'delete' : 'access'; $('#pr-received').value = localToday();
  $('#wl-requests').scrollIntoView({ block: 'start' }); $('#pr-received').focus();
  setText('#pr-status', 'Set the day the request arrived, add a reference if you like, then press Add request. Mark it answered once you have replied.');
});
// First drawn when the Waitlist tab opens (selectTab), after every helper above is defined.
// Website-gate tests recorded right here (same records as Launch readiness, this browser only),
// with a check of the loaded test sign-ups and a one-press record after removing one.
function renderWaitlistTests() {
  scheduleGuide();
  const box = document.getElementById('wl-tests'); if (!box) return;
  const { gate, steps, total, done, failed } = gateTests(launchPlan, launchRecords, 'website');
  setText('#wl-tests-count', total ? `${done} of ${total} recorded${failed ? ` · ${failed} failed` : ''}` : '');
  box.replaceChildren();
  for (const { step, key, state, result, note, fixed } of steps) {
    const li = el('li', `sec-test is-${state}`); li.dataset.step = key;
    const head = el('div', 'sec-test-head');
    head.append(el('span', `launch-mark is-${state}`, fixed ? 'Done' : state === 'done' ? resultLabels[result] || 'Done' : state === 'failed' ? 'Failed' : 'To do'), el('span', 'sec-test-text', step.text));
    li.append(head);
    if (!fixed) {
      const group = el('div', 'launch-results'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', `Result: ${step.text}`);
      for (const r of RESULTS) {
        const b = el('button', `launch-result result-${r}`, resultLabels[r]); b.type = 'button'; b.dataset.result = r; b.setAttribute('aria-pressed', String(result === r));
        b.addEventListener('click', () => recordWaitlistStep(gate, step, { result: result === r ? '' : r }, `[data-result="${r}"]`));
        group.append(b);
      }
      li.append(group, stepNoteEditor(key, note, value => recordWaitlistStep(gate, step, { note: value }, '.step-note-toggle'), '#wl-tests-status'));
    }
    box.append(li);
  }
  renderTestSignupCheck(gate, steps);
}
function renderTestSignupCheck(gate, steps) {
  const wrap = $('#wl-testcheck'); wrap.replaceChildren();
  const tests = [...waitlistRecords.values()].filter(r => isTestAddress(r.email)).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 3);
  const findStep = steps.find(s => s.step.id === 'find-remove');
  for (const record of tests) {
    const c = testSignupCheck(record), section = el('section', `wl-tc is-${c.ok ? 'ok' : 'flag'}`);
    section.append(el('h4', '', `Test sign-up check · ${record.email} · ${c.passed} of ${c.total}`));
    const list = el('ul');
    for (const item of c.checks) { const li = el('li', item.ok ? 'is-ok' : 'is-flag'); li.append(el('span', 'wl-q-mark', item.ok ? '✓' : '!'), el('span', '', `${item.label}${item.detail ? ` · ${item.detail}` : ''}${item.ok ? '' : ' — missing'}`)); li.firstChild.setAttribute('aria-hidden', 'true'); list.append(li); }
    section.append(list, el('p', 'hint', c.ok ? 'Everything the waitlist should record is there. Now press Remove on this row in the table above.' : 'Something the waitlist should record is missing. Record the test as Failed with a note, and tell your developer.'));
    wrap.append(section);
  }
  if (removedTest && findStep && !findStep.fixed && findStep.result !== 'pass') {
    const offer = el('div', 'wl-tc wl-test-offer'); offer.id = 'wl-test-offer';
    const { record, check } = removedTest;
    const { recheck } = removedTest, result = findRemoveResult(check, recheck);
    offer.append(el('p', '', `You removed the test address ${record.email} after ${check.passed} of ${check.total} sign-up checks passed.`));
    if (recheck) offer.append(el('p', `wl-recheck ${recheck.gone ? 'is-ok' : 'is-flag'}`, recheck.gone ? `✓ Checked at ${new Date(recheck.at).toLocaleTimeString()}: an exact search for this address now finds nothing. It is gone from the active waitlist.` : `! Checked at ${new Date(recheck.at).toLocaleTimeString()}: an exact search still finds ${recheck.found} registration${recheck.found === 1 ? '' : 's'} for this address. Removal did not work; record it as Failed and tell your developer.`));
    else offer.append(el('p', 'hint', 'Before recording, check it is really gone: this runs the same exact search you would use for a real request (read-only).'));
    const actions = el('div', 'actions');
    const again = el('button', recheck ? 'text-button' : 'button', recheck ? 'Check again' : 'Check it is gone'); again.type = 'button'; again.id = 'wl-recheck';
    again.addEventListener('click', () => run(again, async () => {
      const current = generation, data = await api({ action: 'waitlist', email: record.email });
      if (current !== generation || !removedTest || removedTest.record.id !== record.id) return;
      removedTest = { ...removedTest, recheck: removalRecheck(record, data) };
      renderWaitlistTests();
      setText('#workspace-status', removedTest.recheck.gone ? 'Exact search finds nothing: the test address is gone.' : 'Exact search still finds this test address.');
      document.querySelector('#wl-test-offer .button')?.focus();
    }));
    const b = el('button', recheck ? 'button' : 'button secondary', result === 'pass' ? 'Record “find and remove” as Passed' : 'Record “find and remove” as Failed'); b.type = 'button';
    b.addEventListener('click', () => { recordWaitlistStep(gate, findStep.step, { result, note: findRemoveNote(record, check, { now: removedTest.at, recheck }) }, `[data-result="${result}"]`); removedTest = null; renderWaitlistTests(); });
    actions.append(recheck ? b : again, recheck ? again : b); offer.append(actions); wrap.append(offer);
  }
  show('#wl-testcheck', wrap.childElementCount > 0);
}
function recordWaitlistStep(gate, step, patch, focusKey) {
  const key = stepKey(gate.id, step.id), prev = launchRecords[key] || { result: '', note: '', at: 0 };
  const next = { ...prev, ...patch, at: Date.now() };
  if (!next.result && !next.note) delete launchRecords[key]; else launchRecords[key] = next;
  saveLaunchRecords(); renderLaunch(); renderWaitlistTests();
  document.querySelector(`#wl-tests [data-step="${CSS.escape(key)}"] ${focusKey}`)?.focus({ preventScroll: true });
  setText('#wl-tests-status', 'note' in patch && !('result' in patch) ? (next.note ? 'Note saved. It also appears in Launch readiness and your test report.' : 'Note removed.') : next.result ? `Recorded: ${resultLabels[next.result]}. It also appears in Launch readiness and your test report.` : 'Result cleared.');
}
// Pilot invite list: who to invite first when the pilot opens, from the loaded rows only. Nothing is sent or saved.
let pilotSizeTouched = false, pilotResult = null;
function pilotOptions() {
  const decided = decidedPilot(decisionAnswers);
  if (!pilotSizeTouched) $('#wl-pilot-size').value = String(decided.size || PILOT_DEFAULT);
  const order = $('#wl-pilot-order').value;
  if (order === 'draw' && !cleanCode($('#wl-pilot-code').value)) $('#wl-pilot-code').value = `draw ${localToday()}`;
  return { decided, size: cleanSize($('#wl-pilot-size').value), order, code: $('#wl-pilot-code').value, includeShared: $('#wl-pilot-shared').checked };
}
function renderPilotInvites() {
  scheduleGuide();
  const o = pilotOptions();
  show('#wl-pilot-code-wrap', o.order === 'draw');
  setText('#wl-pilot-source', o.decided.size
    ? `Your pilot decision: ${o.decided.size} people${o.decided.states ? ` in ${o.decided.states}` : ''}.${pilotSizeTouched && o.size !== o.decided.size ? ' You changed the size here; the decision stays as saved.' : ''}`
    : `No pilot size decided yet${pilotSizeTouched ? '' : `, so ${PILOT_DEFAULT} is used`}. Record it in Launch readiness → Decisions only you can make.`);
  if (!o.size) { pilotResult = null; setText('#wl-pilot-head', 'Enter how many people to invite (a whole number from 1).'); $('#wl-pilot-out').replaceChildren(); $('#wl-pilot-preview').replaceChildren(); setText('#wl-pilot-more', ''); renderOutreach(); return; }
  const r = pilotResult = pilotList(waitlistRecords.values(), waitlistFlags, { size: o.size, order: o.order, code: o.code, includeShared: o.includeShared, total: waitlistTotal });
  setText('#wl-pilot-head', pilotHeadline(r));
  const out = $('#wl-pilot-out'); out.replaceChildren();
  const item = (flag, title, hint) => { const li = el('li', `wl-q is-${flag ? 'flag' : 'ok'}`), body = el('div'); body.append(el('strong', '', title)); if (hint) body.append(el('span', 'hint', hint)); const mark = el('span', 'wl-q-mark', flag ? '!' : '✓'); mark.setAttribute('aria-hidden', 'true'); li.append(mark, body); out.append(li); };
  item(!r.complete, r.complete ? `All ${r.total} registrations are included` : `Only ${r.loaded} of ${r.total} registrations are loaded`, r.complete ? '' : 'Press Load all registrations first, or earlier sign-ups can be missed.');
  item(r.excluded.length > 0, r.excluded.length ? `${r.excluded.reduce((n, x) => n + x[2], 0)} left out` : 'Nobody left out', r.excluded.map(([, label, n]) => `${label}: ${n}`).join(' · '));
  if (r.retentionSoon) item(true, `${r.retentionSoon} invited sign-up${r.retentionSoon === 1 ? ' reaches' : 's reach'} the end of retention within 30 days`, 'They are deleted automatically after that date, so invite them before it.');
  const stops = openStopRequests(privacyLog);
  if (stops) item(true, `${stops} open privacy request${stops === 1 ? '' : 's'} asked for removal or no contact`, 'The log keeps no email addresses: check those people are not on the list before sending invitations.');
  item(true, 'States are not recorded on the waitlist', `Confirm each person lives in ${o.decided.states || 'the pilot states'} before giving access.`);
  const preview = $('#wl-pilot-preview'); preview.replaceChildren();
  for (const x of r.invited.slice(0, 5)) preview.append(el('li', '', `${x.email}${x.note ? ` · ${x.note}` : ''}`));
  setText('#wl-pilot-more', r.invited.length > 5 ? `… and ${r.invited.length - 5} more to invite${r.reserve.length ? `, plus ${r.reserve.length} in reserve,` : ''} in the download.` : r.reserve.length ? `Plus ${r.reserve.length} in reserve in the download.` : '');
  renderOutreach();
}
$('#wl-pilot-size').addEventListener('input', () => { pilotSizeTouched = true; renderPilotInvites(); });
for (const id of ['#wl-pilot-order', '#wl-pilot-shared']) $(id).addEventListener('change', () => { renderPilotInvites(); setText('#wl-pilot-status', ''); });
$('#wl-pilot-code').addEventListener('input', () => renderPilotInvites());
$('#wl-pilot-download').addEventListener('click', () => {
  if (!pilotResult || !pilotResult.invited.length) { setText('#wl-pilot-status', 'Nothing to download: nobody on the loaded waitlist can be invited yet.'); return; }
  const url = URL.createObjectURL(new Blob([inviteCSV(pilotResult)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-pilot-invites-${localToday()}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setText('#wl-pilot-status', `Downloaded ${pilotResult.invited.length} to invite and ${pilotResult.reserve.length} in reserve${pilotResult.complete ? '' : ` (from ${pilotResult.loaded} of ${pilotResult.total} loaded)`}. The file contains email addresses — keep it private. Nothing was sent.`);
});
$('#wl-pilot-copy').addEventListener('click', async () => {
  if (!pilotResult) { setText('#wl-pilot-status', 'Enter how many people to invite first.'); return; }
  try { await navigator.clipboard.writeText(pilotSummary(pilotResult, { states: decidedPilot(decisionAnswers).states, stopRequests: openStopRequests(privacyLog), date: localToday() })); setText('#wl-pilot-status', 'Counts copied (no email addresses).'); }
  catch { setText('#wl-pilot-status', 'Copying was blocked by the browser.'); }
});
$('#wl-pilot-decide').addEventListener('click', () => { selectTab('launch'); openDecision('pilot/limits'); });
$('#wl-open-launch').addEventListener('click', () => { selectTab('launch'); openGate('website'); });
// Invitations sent (pilot-outreach.js): fingerprints + masked hints only, kept in this browser.
let outreachLog = { entries: {} }, outreachShowAll = false;
try { outreachLog = cleanOutreach(JSON.parse(localStorage.getItem(OUTREACH_KEY) || '{}')); } catch { outreachLog = { entries: {} }; }
function saveOutreach() {
  let saved = true;
  try { if (Object.keys(outreachLog.entries).length) localStorage.setItem(OUTREACH_KEY, JSON.stringify(outreachLog)); else localStorage.removeItem(OUTREACH_KEY); }
  catch { setText('#wl-out-status', 'This browser blocked saving. Marks last until you close the page.'); saved = false; }
  renderLaunchOverview(); // "Your next steps" lists invitations that need a reminder
  return saved;
}
const outreachSize = () => (pilotResult ? pilotResult.size : decidedPilot(decisionAnswers).size || 0);
function outreachDate() {
  const today = localToday(), box = $('#wl-out-date');
  box.max = today; if (!box.value) box.value = today;
  return box.value && box.value <= today ? box.value : '';
}
const OUTREACH_ROWS = 30;
function renderOutreach({ focusEmail = '' } = {}) {
  scheduleGuide();
  const today = localToday(); outreachDate();
  const s = outreachSummary(outreachLog, { size: outreachSize(), today });
  setText('#wl-out-head', outreachHeadline(s));
  const stats = $('#wl-out-stats'); stats.replaceChildren();
  for (const [value, label, cls] of [
    [s.size ? `${s.accepted} of ${s.size}` : String(s.accepted), 'Accepted', s.size && s.accepted >= s.size ? 'stat-done' : ''],
    [s.waiting, 'Waiting for an answer', ''],
    [s.due, 'Need you today', s.due ? 'stat-you' : ''],
    [`${s.declined} · ${s.noreply}`, 'Declined · No reply', ''],
  ]) { const li = el('li', `launch-stat ${cls}`.trim()); li.append(el('strong', '', String(value)), el('span', '', label)); stats.append(li); }
  const rows = pilotResult ? [...pilotResult.invited, ...pilotResult.reserve] : [];
  const nextUp = nextToInvite(pilotResult, outreachLog, s.inviteMore);
  setText('#wl-out-next', !rows.length ? 'Load registrations and set the group size above to mark invitations.'
    : !s.size ? 'Set how many people to invite above.'
      : s.inviteMore ? `Invite ${s.inviteMore} more to fill the open places${nextUp.length ? `: next in line ${nextUp.slice(0, 3).map(r => `#${r.order}`).join(', ')}${nextUp.length > 3 ? '…' : ''}` : ', but nobody untracked is left on the list: raise the size or load more registrations'}.`
        : s.seatsLeft ? 'Every open place has an invitation out: wait for answers.' : 'Every place is filled.');
  const nextIds = new Set(nextUp.map(r => r.id));
  const list = $('#wl-out-list'); list.replaceChildren();
  const shown = outreachShowAll ? rows : rows.slice(0, OUTREACH_ROWS);
  let focusNode = null;
  for (const r of shown) {
    const entry = outreachEntry(outreachLog, r.email), st = inviteState(entry, today);
    const li = el('li', `wl-out-row is-${st.state}${st.due ? ' is-due' : ''}${nextIds.has(r.id) ? ' is-next' : ''}`);
    const body = el('div', 'wl-out-who');
    const top = el('div', 'wl-out-top'); top.append(el('span', 'wl-out-order', `#${r.order}`), el('strong', '', r.email));
    if (r.group === 'Reserve') top.append(el('span', 'wl-flag is-role', 'Reserve'));
    top.append(el('span', `wl-out-pill is-${st.state}${st.due ? ' is-due' : ''}`, st.label));
    body.append(top, el('span', 'hint', entry ? st.action : nextIds.has(r.id) ? 'Next to invite' : 'Not invited yet'));
    const acts = el('div', 'wl-out-acts');
    const act = (label, fn, cls = 'button secondary small') => {
      const b = el('button', cls, label); b.type = 'button'; b.setAttribute('aria-label', `${label}: ${r.email}`);
      b.addEventListener('click', () => {
        const day = outreachDate();
        if (!day) { setText('#wl-out-status', 'Pick a date that is today or earlier.'); $('#wl-out-date').focus(); return; }
        const res = fn(day);
        if (res.error) { setText('#wl-out-status', res.error); return; }
        outreachLog = res.log; saveOutreach();
        setText('#wl-out-status', res.entry ? `#${r.order}: ${inviteState(res.entry, localToday()).label}${res.entry.answeredOn ? '' : ` (${day})`}.` : `#${r.order}: invitation forgotten.`);
        renderOutreach({ focusEmail: r.email });
      });
      acts.append(b); return b;
    };
    if (!entry) act('Mark invited', day => markInvited(outreachLog, r.email, day));
    else {
      if (entry.state === 'invited') act('Reminder sent', day => markFollowedUp(outreachLog, r.email, day));
      if (entry.state === 'invited' || entry.state === 'followed') {
        act('Accepted', day => markAnswer(outreachLog, r.email, 'accepted', day));
        act('Declined', day => markAnswer(outreachLog, r.email, 'declined', day));
        if (entry.state === 'followed') act('No reply', day => markAnswer(outreachLog, r.email, 'noreply', day));
      }
      act('Undo', () => outreachUndo(outreachLog, r.email), 'text-button');
    }
    li.append(body, acts); list.append(li);
    if (focusEmail && r.email === focusEmail) focusNode = acts.querySelector('button');
  }
  const more = $('#wl-out-more');
  more.hidden = rows.length <= OUTREACH_ROWS;
  more.textContent = outreachShowAll ? `Show the first ${OUTREACH_ROWS} only` : `Show all ${rows.length} on the list`;
  const elsewhere = waitlistRecords.size ? trackedElsewhere(outreachLog, waitlistRecords.values()) : Object.keys(outreachLog.entries).length;
  setText('#wl-out-elsewhere', elsewhere ? `${elsewhere} marked invitation${elsewhere === 1 ? ' is' : 's are'} for people not in the loaded rows${waitlistRecords.size ? ' (not loaded yet, or removed from the waitlist)' : ''}; they still count in the totals above.` : '');
  if (focusNode) focusNode.focus({ preventScroll: true });
  renderPilotEmail();
}
$('#wl-out-date').addEventListener('change', () => { if (!outreachDate()) setText('#wl-out-status', 'Pick a date that is today or earlier.'); else setText('#wl-out-status', ''); });
$('#wl-out-more').addEventListener('click', () => { outreachShowAll = !outreachShowAll; renderOutreach(); });
$('#wl-out-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(outreachReport(outreachLog, { size: outreachSize(), today: localToday() })); setText('#wl-out-status', 'Invitation counts copied (no email addresses).'); }
  catch { setText('#wl-out-status', 'Copying was blocked by the browser.'); }
});
$('#wl-out-forget').addEventListener('click', () => {
  if (!Object.keys(outreachLog.entries).length) { setText('#wl-out-status', 'No invitations are marked.'); return; }
  if (!window.confirm('Forget every invitation marked in this browser? The people stay on the waitlist; only your marks are removed.')) return;
  outreachLog = { entries: {} }; saveOutreach(); renderOutreach(); setText('#wl-out-status', 'Invitation marks forgotten in this browser.');
});
// Invitation email (pilot-email.js): the invitation and the one reminder, from the owner's decisions.
// Only the terms link and the sign-off are saved (this browser); the draft never holds an address.
let mailSettings = {}, mailDraft = null;
try { mailSettings = cleanEmailSettings(JSON.parse(localStorage.getItem(EMAIL_KEY) || '{}')); } catch { mailSettings = {}; }
function saveMailSettings() {
  try { if (Object.keys(mailSettings).length) localStorage.setItem(EMAIL_KEY, JSON.stringify(mailSettings)); else localStorage.removeItem(EMAIL_KEY); }
  catch { setText('#wl-mail-status', 'This browser blocked saving. The link and sign-off last until you close the page.'); }
}
function renderPilotEmail() {
  const terms = $('#wl-mail-terms'), sign = $('#wl-mail-sign');
  if (document.activeElement !== terms && !terms.value && mailSettings.termsUrl) terms.value = mailSettings.termsUrl;
  if (document.activeElement !== sign && !sign.value && mailSettings.signoff) sign.value = mailSettings.signoff;
  const d = mailDraft = draftEmail($('#wl-mail-kind').value, { answers: decisionAnswers, plan: launchPlan, records: launchRecords, settings: mailSettings, sentOn: outreachDate(), feeKeep: mailFeeKeep() });
  setText('#wl-mail-head', draftHeadline(d));
  $('#wl-mail-text').value = d.text;
  const list = $('#wl-mail-checks'); list.replaceChildren();
  const item = (flag, title, hint, button) => {
    const li = el('li', `wl-q is-${flag ? 'flag' : 'ok'}`), body = el('div'), mark = el('span', 'wl-q-mark', flag ? '!' : '✓');
    mark.setAttribute('aria-hidden', 'true'); body.append(el('strong', '', title)); if (hint) body.append(el('span', 'hint', hint));
    if (button) { const b = el('button', 'text-button', button[0]); b.type = 'button'; b.addEventListener('click', button[1]); body.append(b); }
    li.append(mark, body); list.append(li);
  };
  if (!d.blockers.length) item(false, 'Terms approved and pilot approved', 'The launch steps an invitation waits for are recorded as done.');
  for (const b of d.blockers) item(true, b.text, 'Until this is done the subject starts with [DRAFT – do not send].', ['Open the step ↗', () => { selectTab('launch'); openStep(b.key); }]);
  const decisionGaps = new Map();
  for (const g of d.gaps) if (g.key) decisionGaps.set(g.key, [...(decisionGaps.get(g.key) || []), g.text]);
  for (const [key, texts] of decisionGaps) item(true, `Not decided yet: ${texts.join(', ')}`, `From “${d.gaps.find(g => g.key === key).label}” in Decisions only you can make.`, ['Open the decision ↗', () => { selectTab('launch'); openDecision(key); }]);
  if (d.kind === 'invite') {
    const keep = mailFeeKeep();
    if (keep) item(false, `Fee advice included: keep about ${keep.eth} ETH`, `From your Base fee check at ${new Date(keep.at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}. It leaves the email an hour after that check.`);
    else item(true, 'Optional: say how much ETH to keep for fees', 'Connect your wallet on Base (read-only) and press Check fees in Crypto tools; the invitation then tells people how much ETH to keep so they can send their USDC.', ['Open Network fees ↗', () => { selectTab('wallet'); $('#fee-card').scrollIntoView({ block: 'start' }); $('#fc-check').focus(); }]);
  }
  for (const g of d.gaps) if (!g.key) item(true, `Missing: ${g.text}`, g.text.startsWith('link') ? 'Paste the public address of the approved terms page above once counsel has approved it.' : 'Pick the date in “Date for what you mark” above.', ['Fill it in', () => (g.text.startsWith('link') ? terms : $('#wl-out-date')).focus()]);
}
function mailFeeKeep() { return baseFeeReading ? pilotKeep(baseFeeReading, networkFor(8453), { measured: measuredFees }) : null; }
function mailField(input, cleaner, field, errId) {
  const res = cleaner(input.value), err = $(errId);
  err.textContent = res.error || ''; err.classList.toggle('is-error', !!res.error);
  if (res.error) return;
  if (res.value) mailSettings[field] = res.value; else delete mailSettings[field];
  saveMailSettings(); renderPilotEmail();
}
$('#wl-mail-kind').addEventListener('change', () => { renderPilotEmail(); setText('#wl-mail-status', ''); });
$('#wl-mail-terms').addEventListener('change', event => mailField(event.currentTarget, cleanTermsUrl, 'termsUrl', '#wl-mail-terms-err'));
$('#wl-mail-sign').addEventListener('change', event => mailField(event.currentTarget, cleanSignoff, 'signoff', '#wl-mail-sign-err'));
$('#wl-out-date').addEventListener('change', () => renderPilotEmail());
async function copyMail(what) {
  if (!mailDraft) renderPilotEmail();
  try {
    await navigator.clipboard.writeText(what === 'subject' ? mailDraft.subject : mailDraft.text);
    setText('#wl-mail-status', `${what === 'subject' ? 'Subject' : 'Email'} copied.${mailDraft.ready ? ' Paste it into a new email from the team inbox and add the person as the recipient.' : ` Not ready to send yet: ${mailDraft.blockers.length ? 'the subject says DRAFT' : 'fill the [gaps] first'}.`}`);
  } catch { setText('#wl-mail-status', 'Copying was blocked by the browser. Select the text in the box and copy it.'); }
}
$('#wl-mail-copy').addEventListener('click', () => copyMail('all'));
$('#wl-mail-copy-subject').addEventListener('click', () => copyMail('subject'));
for (const button of document.querySelectorAll('[data-wl-period]')) button.addEventListener('click', () => { waitlistPeriod = button.dataset.wlPeriod; renderWaitlistChart(); });
for (const [id, type] of [['#wl-query', 'input'], ['#wl-hide-tests', 'change'], ['#wl-consent', 'change'], ['#wl-check', 'change']]) $(id).addEventListener(type, () => renderRegistrations());
$('#wl-load-all').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  waitlistLoadingAll = true;
  try {
    for (let page = 0; page < 20 && waitlistCursor && waitlistLoadingAll; page++) {
      setText('#wl-status', `Loading… ${waitlistRecords.size} of ${waitlistTotal}`);
      await loadRegistrations({ more: true }); checkSession();
    }
    setText('#wl-status', waitlistCursor ? `Loaded ${waitlistRecords.size} of ${waitlistTotal}. Press again to continue.` : `All ${waitlistRecords.size} registrations loaded.`);
  } finally { waitlistLoadingAll = false; }
}, '#wl-status'));
$('#wl-download').addEventListener('click', () => {
  const rows = visibleRegistrations();
  if (!rows.length) { setText('#wl-status', 'Nothing to download: no loaded registration matches the filter.'); return; }
  const url = URL.createObjectURL(new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-waitlist-${new Date().toISOString().slice(0, 10)}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setText('#wl-status', `Downloaded ${rows.length} registration${rows.length === 1 ? '' : 's'}${rows.length < waitlistTotal ? ` (of ${waitlistTotal}; only loaded rows matching the filter are included)` : ''}. The file contains email addresses — keep it private.`);
});
$('#wl-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(`${summaryText(summarize(waitlistRecords.values(), { total: waitlistTotal }))}\n${checkSummaryLine(checkCounts(waitlistRecords.values(), waitlistFlags))}`); setText('#wl-status', 'Summary copied (counts only, no email addresses).'); }
  catch { setText('#wl-status', 'Copying was blocked by the browser.'); }
});
$('#load-waitlist').addEventListener('click', event => run(event.currentTarget, () => loadRegistrations()));
$('#more-waitlist').addEventListener('click', event => run(event.currentTarget, () => loadRegistrations({ more: true })));
$('#waitlist-search').addEventListener('submit', event => { event.preventDefault(); run($('#find-registration'), () => loadRegistrations({ email: $('#waitlist-email').value.trim() })); });
$('#clear-waitlist-search').addEventListener('click', event => run(event.currentTarget, async () => { await loadRegistrations({ email: '' }); $('#waitlist-search').reset(); }));
setText('#launch-market', launchPlan.marketPlan);
// Launch readiness: overview, filters, per-gate steps and owner test results kept only in this browser.
let launchRecords = {}, launchFilter = 'all';
try { launchRecords = cleanRecords(JSON.parse(localStorage.getItem(TRACKER_KEY) || '{}'), launchPlan); } catch { launchRecords = {}; }
function saveLaunchRecords() { try { localStorage.setItem(TRACKER_KEY, JSON.stringify(launchRecords)); } catch { setText('#launch-save-status', 'This browser blocked saving. Results last until you close the page.'); } }
const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
function progressBar(done, total, label) {
  const bar = el('span', 'launch-bar'); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', label);
  const fill = el('span'); fill.style.width = `${total ? Math.round(done / total * 100) : 0}%`; bar.append(fill); return bar;
}
function openGate(id, focus = true) {
  if (launchFilter !== 'all' && groupOf(launchPlan.items.find(i => i.id === id)?.status) !== launchFilter) { launchFilter = 'all'; renderLaunch(); }
  const details = document.getElementById(`gate-${id}`); if (!details) return;
  details.open = true; details.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (focus) details.querySelector('summary')?.focus({ preventScroll: true });
}
// "Your pace": the owner's own steps finished per week (from result times in this browser), the time the
// open tests still need and, once there is a steady pace, roughly when the owner's part is done.
let paceChartOpen = false;
function launchPaceBlock() {
  const now = Date.now(), pace = launchPace(launchPlan, launchRecords, { now, log: testTimings });
  const wrap = el('section', 'pace'); wrap.id = 'launch-pace'; wrap.setAttribute('aria-labelledby', 'pace-h');
  const head = el('div', 'pace-head'); const h = el('h3', '', 'Your pace'); h.id = 'pace-h';
  head.append(h, el('span', 'hint', 'Your own steps only. Engineering and outside parties are not in this estimate.')); wrap.append(head);
  const facts = el('ul', 'pace-facts');
  const fact = (big, small) => { const li = el('li'); li.append(el('strong', '', big), el('span', '', small)); facts.append(li); };
  fact(String(pace.last28), `${pace.last28 === 1 ? 'step' : 'steps'} finished in the last 4 weeks${pace.last28 ? ` (${pace.perWeek} a week)` : ''}`);
  const left = pace.ratio !== null && pace.mineLeft !== pace.minutesLeft ? pace.mineLeft : pace.minutesLeft;
  fact(pace.openTests ? `about ${durationText(left)}` : '0', pace.openTests ? `of testing left in ${pace.openTests} open ${pace.openTests === 1 ? 'test' : 'tests'}${left !== pace.minutesLeft ? ` (your measured times; estimates say ${durationText(pace.minutesLeft)})` : ''}` : 'open tests');
  fact(String(pace.otherOpen), `${pace.otherOpen === 1 ? 'decision or sign-off' : 'decisions and sign-offs'} still open`);
  wrap.append(facts);
  const forecast = el('p', 'pace-forecast');
  if (pace.forecast) forecast.append(el('strong', '', `At this pace your ${pace.open} open ${pace.open === 1 ? 'step is' : 'steps are'} done in about ${pace.forecast.weeks} ${pace.forecast.weeks === 1 ? 'week' : 'weeks'}`), document.createTextNode(` (around ${pace.forecast.date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}). A test session of an hour a week keeps it moving.`));
  else forecast.textContent = { done: 'All your own steps are finished. What remains is with engineering and outside parties.', 'not-started': 'No results recorded in this browser yet. Plan a test session below to start; a forecast appears after two finished steps in four weeks.', slow: `Fewer than two steps finished in the last four weeks, so there is no forecast yet.${pace.lastAt ? ` Last result recorded ${daysAgo(pace.lastAt, now) === 0 ? 'today' : `${daysAgo(pace.lastAt, now)} days ago`}.` : ''} Plan a short test session below to get going again.` }[pace.reason] || '';
  wrap.append(forecast);
  const max = Math.max(1, ...pace.buckets.map(b => b.count)), total = pace.buckets.reduce((n, b) => n + b.count, 0);
  const chart = el('div', 'wl-chart pace-chart');
  const axis = el('div', 'wl-axis'); axis.setAttribute('aria-hidden', 'true'); axis.append(el('span', '', String(max)), el('span', '', max > 1 ? String(Math.round(max / 2)) : ''), el('span', '', '0'));
  const bars = el('div', 'wl-bars'); bars.setAttribute('role', 'list'); bars.setAttribute('aria-label', `Your steps finished per week, last 8 weeks, oldest first: ${total} in all`);
  const labels = el('div', 'wl-labels'); labels.setAttribute('aria-hidden', 'true');
  pace.buckets.forEach((b, i) => {
    const bar = el('div', `wl-bar${b.count ? '' : ' zero'}${i === pace.buckets.length - 1 ? ' today' : ''}`); bar.setAttribute('role', 'listitem');
    const text = `${i === pace.buckets.length - 1 ? 'Last 7 days' : `Week to ${shortDate(b.end)}`}: ${b.count} ${b.count === 1 ? 'step' : 'steps'} finished`; bar.title = text; bar.setAttribute('aria-label', text);
    const fill = el('span'); fill.style.height = `${Math.round(b.count / max * 100)}%`; bar.append(fill); bars.append(bar);
    const fromEnd = pace.buckets.length - 1 - i; labels.append(el('span', '', fromEnd === 0 ? 'Now' : fromEnd % 2 ? '' : shortDate(b.end)));
  });
  chart.append(axis, bars, labels);
  const d = el('details', 'pace-more'); d.open = paceChartOpen; d.addEventListener('toggle', () => { paceChartOpen = d.open; }); d.append(el('summary', '', `Steps finished per week · ${total} in 8 weeks`), chart);
  wrap.append(d);
  return wrap;
}
// "Your next steps": an under-way test session, privacy answers due, access reviews, outside reminders,
// evidence to ask for again, evidence to share and the owner's next launch steps, most pressing first.
// Shown in Launch readiness and (first few) in Today on the Dashboard tab. `limit` caps the owner's own steps.
function emergencyNext() {
  if (!session) return [];
  const plan = currentEmergencyPlan();
  return emergencyAttention(plan, sheetFreshness(emergencySaved, plan.state, accessToday()));
}
function nextStepsList(limit = 3) {
  const next = nextActions(launchPlan, launchRecords, limit), privacy = privacyAttention(privacyLog, localToday()), chase = outsideChase(), askAgain = outsideAskAgain(), share = outsideShare().slice(0, 2);
  const access = accessSummary(accessReview, accessToday()).urgent.slice(0, 2);
  const run = testSession && !testSession.finished ? sessionProgress(testSession, launchPlan, launchRecords) : null;
  const list = el('ol');
  // A test session that is under way comes first: the owner is in the middle of it.
  if (run) {
    const li = el('li'); const b = el('button', 'text-button launch-next-link'); b.type = 'button';
    b.append(el('span', 'launch-next-gate', `Test session · ${run.recorded} of ${run.total} recorded`), el('span', '', run.current ? `Continue with: ${shortStep(run.current.step)}` : 'Every test is recorded: finish the session and copy the results.'));
    b.addEventListener('click', () => { const box = $('#test-session'); box?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); (box?.querySelector('.ts-row.is-current .launch-result') || box?.querySelector('#ts-finish'))?.focus({ preventScroll: true }); });
    li.append(b); list.append(li);
  }
  // A privacy answer that is due comes first: it has a date, launch steps do not.
  for (const item of privacy.next) {
    const li = el('li'); const b = el('button', `text-button launch-next-link is-${item.state}`); b.type = 'button';
    b.append(el('span', 'launch-next-gate', `Privacy request · ${item.label}`), el('span', '', `${item.title}${item.ref ? ` (${item.ref})` : ''}: answer by ${item.due}`));
    b.addEventListener('click', () => openPrivacyRequest(item.id)); li.append(b); list.append(li);
  }
  // Pilot invitations waiting for a reminder or a No reply mark (Waitlist → Invitations sent): they have dates too.
  const outreach = outreachAttention(outreachLog, { size: decidedPilot(decisionAnswers).size || 0, today: localToday() });
  if (outreach) {
    const li = el('li'); const b = el('button', 'text-button launch-next-link is-due-soon'); b.type = 'button';
    b.append(el('span', 'launch-next-gate', `Pilot invitations · ${outreach.count} to follow up`), el('span', '', `${outreach.text} (due since ${outreach.oldestDue}).`));
    b.addEventListener('click', () => { selectTab('registrations'); const box = $('#wl-out-box'); box.scrollIntoView({ block: 'start' }); (box.querySelector('.wl-out-row.is-due button') || $('#wl-out-date')).focus({ preventScroll: true }); });
    li.append(b); list.append(li);
  }
  // Then accounts that control FYNX with a security gap or an overdue review (Account security → access review).
  for (const item of access) {
    const li = el('li'); const b = el('button', `text-button launch-next-link ${item.state === 'risk' ? 'is-overdue' : 'is-due-soon'}`); b.type = 'button';
    b.append(el('span', 'launch-next-gate', `Access review · ${item.service.id === 'inbox' ? 'Team inbox' : item.service.name}`), el('span', '', item.state === 'risk' ? `${item.title}: fix it, then record it in Account security.` : `${item.title}: check who has access and record it.`));
    b.addEventListener('click', () => openAccessService(item.service.id)); li.append(b); list.append(li);
  }
  // Then gaps in how the owner gets back in, and a saved emergency sheet that is out of date (Account security).
  for (const item of emergencyNext()) {
    const li = el('li'); const b = el('button', `text-button launch-next-link is-${item.state}`); b.type = 'button';
    b.append(el('span', 'launch-next-gate', item.label), el('span', '', item.text));
    b.addEventListener('click', () => openEmergencyPlan(item.id === 'gaps' ? item.scenario : '')); li.append(b); list.append(li);
  }
  // Then outside requests that have had no answer for CHASE_DAYS: they also have a date.
  for (const item of chase.next) {
    const li = el('li'); const b = el('button', 'text-button launch-next-link is-due-soon'); b.type = 'button';
    const entry = stepIndex(launchPlan).get(item.stepKey);
    b.append(el('span', 'launch-next-gate', `Send a reminder · ${item.party.name}`), el('span', '', `${entry ? shortStep(entry.step) : item.stepKey}: sent ${item.sent}, no answer after ${item.days} days`));
    b.addEventListener('click', () => openOutsideRequest(item.partyId, item.stepKey)); li.append(b); list.append(li);
  }
  // Then answered requests whose evidence is still incomplete CHASE_DAYS after the answer.
  for (const item of askAgain.next) {
    const li = el('li'); const b = el('button', 'text-button launch-next-link is-due-soon'); b.type = 'button';
    const entry = stepIndex(launchPlan).get(item.stepKey), n = item.missing.length;
    b.append(el('span', 'launch-next-gate', `Ask again for missing pieces · ${item.party.name}`), el('span', '', `${entry ? shortStep(entry.step) : item.stepKey}: answered ${item.answered}${item.lastArrived ? `, last piece arrived ${item.lastArrived}` : ''}, ${n} ${n === 1 ? 'piece' : 'pieces'} still missing after ${item.days} days`));
    b.addEventListener('click', () => openOutsideRequest(item.partyId, item.stepKey, true)); li.append(b); list.append(li);
  }
  // Then requests whose evidence has all come back while the step is still open: share the documents.
  for (const item of share) {
    const li = el('li'); const b = el('button', 'text-button launch-next-link'); b.type = 'button';
    const entry = stepIndex(launchPlan).get(item.stepKey);
    b.append(el('span', 'launch-next-gate', `Share the evidence · ${item.party.name}`), el('span', '', `${entry ? shortStep(entry.step) : item.stepKey}: everything came back. Send the documents so the step can be checked and marked done.`));
    b.addEventListener('click', () => openOutsideRequest(item.partyId, item.stepKey)); li.append(b); list.append(li);
  }
  for (const { gate, step, failed } of next) {
    const li = el('li'); const b = el('button', 'text-button launch-next-link'); b.type = 'button';
    b.append(el('span', 'launch-next-gate', `${failed ? 'Retest · ' : ''}${gate.title}`), el('span', '', step.text));
    b.addEventListener('click', () => { const k = stepKey(gate.id, step.id); if (findDecision(k)) openDecision(k); else if (k === DRILL_STEP) openDrill(); else openGate(gate.id); }); li.append(b); list.append(li);
  }
  return { list, count: list.children.length };
}
// "Today" on the Dashboard tab (where the owner lands): what needs the owner now, from this browser's records.
// Counts and fixed words only; every line opens the place where it is done. Re-drawn with Launch readiness
// and whenever the Dashboard tab is opened (so dates move on after midnight).
const TODAY_DATES_SHOWN = 3, TODAY_STEPS_SHOWN = 4;
let todayStatus = '';
function goTo(tab, selector) {
  selectTab(tab);
  const target = document.querySelector(selector); if (!target) return;
  target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const focus = target.querySelector(':scope > h2, :scope > h3, :scope > div > h2, :scope > div > h3') || target;
  if (!focus.matches('button, a, input, select, textarea, summary')) focus.setAttribute('tabindex', '-1');
  focus.focus({ preventScroll: true });
}
const TODAY_TARGETS = {
  launch: () => goTo('launch', '#launch-overview'),
  yours: () => { selectTab('launch'); launchFilter = 'you'; renderLaunch(); goTo('launch', '#launch-checklist'); },
  dates: () => goTo('launch', '#launch-dates'),
  privacy: () => goTo('registrations', '#wl-requests'),
  outside: () => goTo('launch', document.getElementById('lo-out') ? '#lo-out' : '#launch-order'),
  wallet: () => goTo('wallet', '.cg-tests'),
  support: () => goTo('launch', '#spb-tally'),
  rollback: () => openRollback(),
  services: () => goTo('launch', '#services'),
  health: () => openWalletHealth(),
};
function currentTodayBrief() {
  const today = localToday();
  let waiting = 0;
  for (const r of evidenceRows()) if (r.open && ['waiting', 'chase'].includes(outsideRequestState(outsideRequests.entries?.[r.id], today).state)) waiting += 1;
  return todayBrief({
    overview: overview(launchPlan, launchRecords), dates: ownerDates(), privacy: privacyAttention(privacyLog, today),
    outside: { waiting, chase: outsideChase(99).count, share: outsideShare().length },
    session: testSession && !testSession.finished ? sessionProgress(testSession, launchPlan, launchRecords) : null,
    wallet: { ...walletTests(launchPlan, launchRecords), lastSent: lastSentFromFynx() },
    support: briefSupport(tallySummary(supportTally)),
    rollback: briefRollback(rollbackLog),
    services: briefReliability(serviceLog),
    health: briefHealth(healthMemos) || (session?.wallet ? { unchecked: true } : null), now: Date.now(),
  });
}
// Newest transfer this browser remembers submitting from FYNX (pilot register; public facts only).
function lastSentFromFynx() {
  const last = lastSubmitted(pilotRegister);
  if (!last) return null;
  const day = localToday(new Date(last.at));
  return { day, when: shortDay(day), network: registerNetwork(last.chainId), status: lastSentStatus(last.outcome, last.deep) };
}
// "Since your last visit": one small record in this browser (step keys and evidence piece ids only).
let visitRecord = null, visitStarted = false;
const visitArgs = () => ({ now: Date.now(), snap: visitSnapshot(launchPlan, outsideEvidence, { privacy: privacyLog, outside: outsideRequests }), day: localToday() });
function saveVisit() { try { localStorage.setItem(VISIT_KEY, JSON.stringify(visitRecord)); } catch { /* storage blocked: the line still works for this page */ } }
function currentVisit() {
  if (!visitStarted) {
    let stored = null; try { stored = JSON.parse(localStorage.getItem(VISIT_KEY) || 'null'); } catch { stored = null; }
    visitRecord = startVisit(stored, visitArgs()); visitStarted = true;
    addEventListener('pagehide', () => { visitRecord = touchVisit(visitRecord, visitArgs()); saveVisit(); });
  } else visitRecord = touchVisit(visitRecord, visitArgs());
  saveVisit();
  return visitRecord;
}
const sinceInputs = () => ({ plan: launchPlan, records: launchRecords, dates: ownerDates(), privacy: privacyLog, outside: outsideRequests, today: localToday() });
const RESULT_WORDS = { pass: 'Passed', fail: 'Failed', skip: 'Not applicable' };
function sinceBlock() {
  const s = sinceLastVisit(currentVisit(), sinceInputs()), now = Date.now();
  const wrap = el('section', `tb-since${s.total ? ' has-news' : ''}`); wrap.setAttribute('aria-labelledby', 'tb-since-title');
  const top = el('div', 'tb-since-head'), h = el('h3', '', s.first ? 'Since your last visit' : `${s.seen ? 'Since you marked it as seen' : 'Since your last visit'} · ${agoLabel(s.at, now)}`); h.id = 'tb-since-title';
  top.append(h);
  if (!s.first && s.total) {
    const seen = el('button', 'text-button tb-seen', 'Mark as seen'); seen.type = 'button'; seen.id = 'tb-seen';
    seen.addEventListener('click', () => { visitRecord = markSeen(visitRecord, visitArgs()); saveVisit(); todayStatus = 'Marked as seen. New changes will show here from now on.'; renderTodayBrief(); document.getElementById('tb-since-title')?.setAttribute('tabindex', '-1'); document.getElementById('tb-since-title')?.focus(); });
    top.append(seen);
  }
  wrap.append(top, el('p', 'tb-since-line', sinceHeadline(s)));
  if (s.first || !s.total) return wrap;
  const list = el('ul', 'tb-since-list');
  const row = (kind, text, open, label) => {
    const li = el('li'); li.append(el('span', `tb-since-kind is-${kind.toLowerCase().replace(/[^a-z]+/g, '-')}`, kind));
    if (open) { const b = el('button', 'text-button tb-since-open', text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', open); li.append(b); }
    else li.append(el('span', '', text));
    list.append(li);
  };
  const SHOWN = 6; let shown = 0;
  for (const x of s.overdue) if (shown++ < SHOWN) row('Now overdue', `${shortDay(x.date)} · ${x.title}`, () => { if (x.kind !== 'privacy' && x.kind !== 'access') selectTab('launch'); openDateItem(x); }, `Open: ${x.title}`);
  for (const x of s.results.items) if (shown++ < SHOWN) row(x.result === 'fail' ? 'Failed' : RESULT_WORDS[x.result], x.text, () => { selectTab('launch'); openGate(x.gateId); }, `Open ${x.text}`);
  for (const a of s.asks) if (shown++ < SHOWN) row('Answered', `${a.party} · ${a.stepText} (${daysText(a.days)})`, () => goTo('launch', document.getElementById('lo-out') ? '#lo-out' : '#launch-order'), `Open the ${a.party} request: ${a.stepText}`);
  for (const p of s.logged) if (shown++ < SHOWN) row('New request', `${p.type}: received ${shortDay(p.received)}${p.answered ? ` · answered ${shortDay(p.answered)}` : p.due ? ` · answer by ${shortDay(p.due)}` : ''}${p.overdue ? ' · overdue' : ''}`, () => goTo('registrations', '#wl-requests'), `Open the privacy request log: ${p.type}, received ${p.received}`);
  for (const x of s.sent) if (shown++ < SHOWN) row('Sent', `${x.party} · ${x.stepText} (sent ${shortDay(x.sent)})`, () => goTo('launch', document.getElementById('lo-out') ? '#lo-out' : '#launch-order'), `Open the ${x.party} request: ${x.stepText}`);
  for (const p of s.privacy) if (shown++ < SHOWN) row('Privacy', `${p.type}: answered ${shortDay(p.answered)} · ${p.outcome}${p.late ? ' · late' : ''}`, () => goTo('registrations', '#wl-requests'), `Open the privacy request log: ${p.type}, answered ${p.answered}`);
  for (const e of s.evidence) if (shown++ < SHOWN) row('Evidence', `${e.party}: ${e.pieces.length} of ${e.total} for “${e.stepText}”`, () => goTo('launch', document.getElementById('lo-out') ? '#lo-out' : '#launch-order'));
  for (const x of s.steps) if (shown++ < SHOWN) row('Done', `${x.gate} · ${x.text}`, () => { selectTab('launch'); openGate(x.gateId); }, `Open ${x.text}`);
  wrap.append(list);
  const rows = s.overdue.length + s.results.items.length + s.steps.length + s.asks.length + s.privacy.length + s.evidence.length + s.logged.length + s.sent.length;
  if (rows > SHOWN) {
    const more = el('button', 'text-button', `See everything in What's been finished (${rows - SHOWN} more)`); more.type = 'button';
    more.addEventListener('click', () => goTo('launch', '#launch-history')); wrap.append(more);
  }
  return wrap;
}
// Open pilot support alerts on Today: the rollback trigger (same complaint from two pilot users within a day)
// and security / rollback-type requests to explain within 1 hour. Fixed titles and counts only.
function todaySupportBlock(alerts) {
  const wrap = el('section', 'tb-support'); wrap.setAttribute('aria-labelledby', 'tb-support-title');
  if (alerts.some(a => a.level === 'stop')) wrap.setAttribute('role', 'alert');
  const h = el('h3', '', 'Pilot support'); h.id = 'tb-support-title'; wrap.append(h);
  const list = el('ul', 'tb-support-list');
  for (const a of alerts) {
    const li = el('li', `is-${a.level}`), body = el('div', 'tb-support-body');
    body.append(el('strong', '', a.level === 'stop' ? 'Rollback trigger' : 'Explain within 1 hour'),
      el('span', '', a.level === 'stop' ? `“${a.title}” from ${a.people} pilot users in the last 24 hours. Your rollback plan says to stop the pilot: turn off real-money sending, unless you already know the cause and it is not a fault in FYNX.` : `“${a.title}”, last logged ${tallyTime(a.lastAt)}. If you cannot explain it within 1 hour, turn off real-money sending and follow the rollback plan.`));
    const row = el('div', 'tb-support-actions');
    const open = el('button', 'text-button', 'Open support requests'); open.type = 'button'; open.setAttribute('aria-label', `Open support requests: ${a.title}`);
    open.addEventListener('click', () => TODAY_TARGETS.support());
    const ex = el('button', 'text-button', 'Mark as explained'); ex.type = 'button'; ex.setAttribute('aria-label', `Mark as explained: ${a.title}`);
    ex.addEventListener('click', () => { supportTally = markExplained(supportTally, a.id); todayStatus = `Marked as explained: ${a.title}. A new request of this kind raises it again.`; afterTallyChange(); document.getElementById('tb-title')?.setAttribute('tabindex', '-1'); document.getElementById('tb-title')?.focus(); });
    const plan = el('a', 'text-button', 'When to roll back ↗'); plan.href = LINKS.rollback; plan.target = '_blank'; plan.rel = 'noopener noreferrer';
    row.append(open, ex, plan);
    if (a.level === 'stop') { const rb = el('button', 'text-button', rollbackLog.current ? 'Open the rollback record' : 'Start a rollback record'); rb.type = 'button'; rb.addEventListener('click', () => openRollback('support')); row.append(rb); }
    body.append(row); li.append(body); list.append(li);
  }
  wrap.append(list);
  return wrap;
}
function renderTodayBrief() {
  scheduleGuide();
  const box = document.getElementById('today-brief'); if (!box) return;
  const b = currentTodayBrief(), today = localToday();
  box.replaceChildren();
  const head = el('div', 'tb-head'), title = el('div');
  const day = new Date(`${today}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
  const h = el('h2', '', 'What needs you'); h.id = 'tb-title';
  title.append(el('span', 'eyebrow', `TODAY · ${day.toUpperCase()}`), h);
  const open = el('button', 'button secondary tb-open', 'Open Launch readiness'); open.type = 'button';
  open.addEventListener('click', () => goTo('launch', '#launch-overview'));
  head.append(title, open);
  box.append(head, el('p', `tb-headline is-${b.tone}`, b.headline));
  if (b.supportAlerts.length) box.append(todaySupportBlock(b.supportAlerts));
  if (b.health?.alarm && b.headline === b.health.alarm.headline) {
    const row = el('div', 'tb-support-actions tb-health-actions');
    const check = el('button', 'text-button', 'Check my wallet again'); check.type = 'button'; check.addEventListener('click', () => TODAY_TARGETS.health());
    const plan = el('button', 'text-button', 'Open the emergency plan'); plan.type = 'button'; plan.addEventListener('click', () => openEmergencyPlan(b.health.alarm.problems.includes('upgrade:bad') ? 'phishing' : ''));
    row.append(check, plan); box.append(row);
  }
  const stats = el('ul', `tb-stats has-${b.stats.length}`);
  for (const s of b.stats) {
    const li = el('li'), btn = el('button', `tb-stat is-${s.tone}`); btn.type = 'button'; btn.dataset.today = s.id;
    btn.setAttribute('aria-label', `${s.value} ${s.label}, ${s.detail}. Open.`);
    btn.append(el('strong', '', s.value), el('span', 'tb-stat-label', s.label), el('span', 'tb-stat-detail', s.detail));
    btn.addEventListener('click', () => TODAY_TARGETS[s.id]?.());
    li.append(btn); stats.append(li);
  }
  box.append(stats, sinceBlock());
  const cols = el('div', 'tb-cols');
  const datesCol = el('div', 'tb-col'); datesCol.append(el('h3', '', 'Dated items'));
  if (b.urgent.length) {
    const list = el('ol', 'od-list tb-dates');
    for (const item of b.urgent.slice(0, TODAY_DATES_SHOWN)) {
      const li = el('li', `od-row is-${item.state}`);
      const when = el('div', 'od-when'); when.append(el('strong', '', shortDay(item.date)), el('span', '', item.when));
      const body = el('div', 'od-body'); body.append(el('span', 'od-kind', DATE_KINDS[item.kind]), el('strong', 'od-title', item.title));
      const go = el('button', 'text-button od-open', 'Open'); go.type = 'button'; go.setAttribute('aria-label', `Open: ${item.title}`);
      go.addEventListener('click', () => { if (!['privacy', 'access', 'emergency'].includes(item.kind)) selectTab('launch'); openDateItem(item); });
      li.append(when, body, go); list.append(li);
    }
    datesCol.append(list);
    if (b.urgent.length > TODAY_DATES_SHOWN) {
      const more = el('button', 'text-button', `All ${b.urgent.length} dates in the next 7 days`); more.type = 'button';
      more.addEventListener('click', () => TODAY_TARGETS.dates()); datesCol.append(more);
    }
  } else datesCol.append(el('p', 'muted tb-empty', 'Nothing overdue or due in the next 7 days. Dates come from privacy requests, outside requests and access reviews.'));
  const stepsCol = el('div', 'tb-col'); stepsCol.append(el('h3', '', 'Next steps'));
  const steps = nextStepsList(2);
  if (steps.count) {
    while (steps.list.children.length > TODAY_STEPS_SHOWN) steps.list.lastElementChild.remove();
    steps.list.classList.add('tb-steps');
    // Launch-readiness targets need that tab open first; privacy and access items open their own tab.
    steps.list.addEventListener('click', event => { if (event.target.closest('button')) selectTab('launch'); }, true);
    const wrap = el('div', 'launch-next tb-next'); wrap.append(steps.list); stepsCol.append(wrap);
  } else stepsCol.append(el('p', 'muted tb-empty', 'All your steps are recorded. What remains is with engineering and outside parties.'));
  cols.append(datesCol, stepsCol);
  box.append(cols);
  const actions = el('div', 'od-actions tb-actions'), status = el('p', 'hint tb-status', todayStatus); status.setAttribute('role', 'status');
  const copy = el('button', 'text-button', 'Copy today'); copy.type = 'button'; copy.id = 'tb-copy';
  copy.addEventListener('click', async () => {
    const since = sinceText(sinceLastVisit(visitRecord, sinceInputs()), Date.now());
    try { await navigator.clipboard.writeText(briefText(currentTodayBrief(), { today: localToday() }) + (since ? `\n\n${since}` : '')); todayStatus = 'Copied: counts and fixed words only, no notes or references.'; }
    catch { todayStatus = 'Copying was blocked by the browser.'; }
    status.textContent = todayStatus;
  });
  actions.append(copy);
  box.append(actions, status, el('p', 'hint', 'From the results and dates saved in this browser. Results from another device count once you bring them in (Launch readiness → Bring in results from another device). The preview below uses sample balances.'));
}
function renderLaunchOverview() {
  const o = overview(launchPlan, launchRecords), box = $('#launch-overview'); box.replaceChildren();
  const head = el('div', 'launch-headline');
  head.append(el('strong', 'launch-percent', `${o.percent}%`), el('span', 'muted', `${o.done} of ${o.total} launch steps done across ${o.gates} gates`));
  box.append(head, progressBar(o.done, o.total, `${o.percent}% of launch steps done`));
  const stats = el('ul', 'launch-stats');
  for (const [key, value] of [['done', o.counts.done], ['you', o.counts.you], ['others', o.counts.others]]) {
    const li = el('li'); const b = el('button', `launch-stat stat-${key}`); b.type = 'button';
    b.append(el('strong', '', String(value)), el('span', '', `${value === 1 ? 'gate' : 'gates'} · ${groupLabels[key].toLowerCase()}`));
    b.addEventListener('click', () => { launchFilter = key; renderLaunch(); $('#launch-checklist').scrollIntoView({ block: 'start' }); });
    li.append(b); stats.append(li);
  }
  const mine = el('li'); mine.append(el('div', 'launch-stat stat-mine', ''));
  mine.firstChild.append(el('strong', '', `${o.yoursDone}/${o.yours}`), el('span', '', `your tests and decisions done${o.failed ? ` · ${o.failed} failed` : ''}`));
  stats.append(mine); box.append(stats);
  box.append(launchPaceBlock());
  const steps = nextStepsList();
  const wrap = el('div', 'launch-next'); wrap.append(el('h3', '', steps.count ? 'Your next steps' : 'All your steps are recorded'));
  if (steps.count) wrap.append(steps.list);
  else wrap.append(el('p', 'muted', 'Copy the report below and share it so the checklist evidence can be updated.'));
  box.append(wrap);
  renderTodayBrief();
  renderLaunchUpdate();
  renderLaunchHistory();
  renderLaunchDates();
}
// Launch order: what can be done now, what frees the most other work, and what still waits on another step.
const launchIndex = stepIndex(launchPlan);
function openStep(key) {
  const entry = launchIndex.get(key); if (!entry) return;
  openGate(entry.gate.id, false);
  const row = document.querySelector(`#launch-checklist [data-step="${CSS.escape(key)}"]`);
  if (!row) return;
  row.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  row.classList.add('is-highlight'); setTimeout(() => row.classList.remove('is-highlight'), 2400);
  (row.querySelector('.launch-result') || row.querySelector('.launch-step-text'))?.focus?.({ preventScroll: true });
}
function orderRow(row, { showWaits = false, showFrees = true } = {}) {
  const li = el('li', `lo-row${row.failed ? ' is-failed' : ''}`);
  const b = el('button', 'text-button lo-link'); b.type = 'button';
  b.append(el('span', 'lo-meta', `${byLabels[row.step.by]} · ${row.gate.title}${row.failed ? ' · failed, retest' : ''}`), el('span', 'lo-text', shortStep(row.step)));
  b.addEventListener('click', () => openStep(row.key));
  li.append(b);
  if (showFrees && row.unblocks) li.append(el('span', 'lo-frees', `frees ${row.unblocks} ${row.unblocks === 1 ? 'step' : 'steps'}`));
  if (showWaits && row.on.length) {
    const w = el('p', 'lo-waits'); w.append(el('span', '', 'Waits for: '));
    row.on.forEach(({ gate, step }, i) => {
      const k = stepKey(gate.id, step.id), link = el('button', 'text-button lo-dep', `${shortStep(step)}${gate.id === row.gate.id ? '' : ` (${gate.title})`}`); link.type = 'button';
      link.addEventListener('click', () => openStep(k));
      if (i) w.append(document.createTextNode(' · '));
      w.append(link);
    });
    li.append(w);
  }
  return li;
}
function renderLaunchOrder() {
  const box = $('#launch-order'); if (!box) return;
  const wasOpen = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.part));
  const o = launchOrder(launchPlan, launchRecords); box.replaceChildren();
  const head = el('div', 'lo-head');
  head.append(el('h3', '', 'What can move now'), el('p', 'hint', 'Some steps only make sense after others (a passkey has to be added before you can sign in with it; counsel has to be hired before they can review). This is a suggested order: you can still record any result at any time.'));
  box.append(head);
  const stats = el('ul', 'lo-stats');
  for (const [part, n, label] of [['you', o.readyYou.length, 'ready for you now'], ['others', o.readyOthers.length, 'ready for engineering or outside parties'], ['waiting', o.waiting.length, 'waiting on another step']]) {
    const li = el('li'), b = el('button', `lo-stat lo-${part}`); b.type = 'button';
    b.append(el('strong', '', String(n)), el('span', '', label));
    b.addEventListener('click', () => { const d = box.querySelector(`details[data-part="${part}"]`); if (d) { d.open = true; d.querySelector('summary').focus(); d.scrollIntoView({ block: 'nearest' }); } });
    li.append(b); stats.append(li);
  }
  box.append(stats);
  if (!o.ready.length && !o.waiting.length) { box.append(el('p', 'muted', 'Every step is done or recorded.')); return; }
  const top = o.top.slice(0, 3);
  if (top.length) {
    const t = el('div', 'lo-top'); t.append(el('h4', '', 'Do these first: they free the most other steps'));
    const ol = el('ol', 'lo-list'); for (const row of top) ol.append(orderRow(row)); t.append(ol); box.append(t);
  }
  for (const [part, rows, title, opts] of [
    ['you', o.readyYou, 'Ready for you now', {}],
    ['others', o.readyOthers, 'Ready for engineering or outside parties', {}],
    ['waiting', o.waiting, 'Waiting on another step', { showWaits: true, showFrees: false }],
  ]) {
    const d = el('details', 'lo-part'); d.dataset.part = part; d.open = wasOpen.has(part);
    d.append(el('summary', '', `${title} (${rows.length})`));
    if (rows.length) { const ol = el('ol', 'lo-list'); for (const row of rows) ol.append(orderRow(row, opts)); d.append(ol); }
    else d.append(el('p', 'muted', part === 'waiting' ? 'Nothing is waiting: every open step can start now.' : 'Nothing in this group can start right now.'));
    box.append(d);
  }
  box.append(engineeringBox(o, wasOpen.has('eng-preview')));
  box.append(outsideBox(wasOpen.has('out-preview')));
}
// "What engineering can start now": a short list to paste to the engineer or Claude (checklist text and results only, no notes).
function engineeringBox(o, previewOpen = false) {
  const eng = [...o.ready, ...o.waiting].filter(r => r.step.by === 'engineering');
  const ready = o.ready.filter(r => r.step.by === 'engineering').length;
  const wrap = el('div', 'lo-eng'); wrap.id = 'lo-eng';
  wrap.append(el('h4', '', 'Hand off to engineering'), el('p', 'hint', eng.length
    ? `${ready} engineering ${ready === 1 ? 'step can' : 'steps can'} start now and ${eng.length - ready} ${eng.length - ready === 1 ? 'is' : 'are'} waiting. Copy the list and paste it into a message to your engineer or Claude: it says what to build first, what is still waiting, and what only you (or an outside party) can do to unblock it. Notes are left out.`
    : 'Every engineering step is done or recorded.'));
  if (!eng.length) return wrap;
  const status = el('p', 'status'); status.id = 'lo-eng-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const brief = () => engineeringBrief(launchPlan, launchRecords);
  const actions = el('div', 'actions');
  const copy = el('button', 'button secondary', 'Copy what engineering can start now'); copy.type = 'button'; copy.id = 'lo-eng-copy';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(brief()); status.textContent = 'Copied. Paste it into a message to your engineer or Claude.'; }
    catch { status.textContent = 'Copying was blocked by the browser. Use Download instead.'; }
  });
  const dl = el('button', 'text-button', 'Download'); dl.type = 'button'; dl.id = 'lo-eng-download';
  dl.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([brief()], { type: 'text/markdown;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = `fynx-engineering-next-${new Date().toISOString().slice(0, 10)}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'Engineering list downloaded.';
  });
  actions.append(copy, dl);
  const preview = el('details', 'lo-part lo-eng-preview'); preview.dataset.part = 'eng-preview';
  preview.append(el('summary', '', 'Preview the list'));
  const pre = el('pre', 'lo-eng-pre'); preview.addEventListener('toggle', () => { if (preview.open) pre.textContent = brief(); });
  preview.append(pre);
  if (previewOpen) { preview.open = true; pre.textContent = brief(); }
  wrap.append(actions, preview, status);
  return wrap;
}
// "Hand off to outside parties": per party (lawyer, payment provider, security reviewer, market data),
// what can be asked now, what waits and on what, the questions to answer and the evidence to ask back.
let outsideParty = PARTIES[0].id;
const evidenceOpen = new Set(); // "What came back" lists the owner opened by hand (kept across re-renders)
function outsideBox(previewOpen = false) {
  const all = partyStatus(launchPlan, launchRecords, decisionAnswers), today = localToday();
  const s = all.find(x => x.party.id === outsideParty) || all[0];
  const tracked = x => x.rows.filter(r => r.state !== 'not-needed').map(r => r.key);
  const wrap = el('div', 'lo-eng lo-out'); wrap.id = 'lo-out';
  wrap.append(el('h4', '', 'Hand off to outside parties'), el('p', 'hint', 'Pick who you are writing to. The list says what you can ask them now, what has to happen first, the questions they need to answer and what to ask them to send back. It uses your decision answers; notes are left out. Questions, not legal or security advice.'));
  const pick = el('div', 'lo-out-pick'); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'Outside party');
  for (const x of all) {
    const b = el('button', `lo-out-party${x.party.id === s.party.id ? ' is-on' : ''}`); b.type = 'button'; b.dataset.party = x.party.id;
    b.setAttribute('aria-pressed', String(x.party.id === s.party.id));
    const reqLine = partyRequestLine(partyRequests(outsideRequests, x.party.id, x.rows.filter(r => r.state === 'ready' || r.state === 'waiting').map(r => r.key), today));
    b.append(el('strong', '', x.party.name), el('span', '', partyLine(x)));
    if (reqLine) b.append(el('span', `lo-out-req${/to chase/.test(reqLine) ? ' is-chase' : ''}`, reqLine));
    const evLine = partyEvidenceLine(partyEvidence(outsideEvidence, x.party.id, tracked(x)));
    if (evLine) b.append(el('span', 'lo-out-ev', evLine));
    const askAgain = missingAttention(outsideRequests, outsideEvidence, x.rows.filter(r => r.state === 'ready' || r.state === 'waiting').map(r => requestId(x.party.id, r.key)), today).count;
    if (askAgain) b.append(el('span', 'lo-out-req is-chase', `${askAgain} to ask again for missing pieces`));
    b.addEventListener('click', () => { outsideParty = x.party.id; const next = outsideBox(); wrap.replaceWith(next); next.querySelector(`[data-party="${CSS.escape(x.party.id)}"]`)?.focus(); });
    pick.append(b);
  }
  wrap.append(pick);
  wrap.append(el('p', 'lo-out-who', `Who: ${s.contact.text}`));
  wrap.append(el('p', 'hint lo-req-hint', `Record the day you send each request and the day the answer arrives. After ${CHASE_DAYS} days without an answer the request shows “Send a reminder” here and in Your next steps, and the copied list says when you first asked. The same happens when they answered but pieces of evidence are still missing ${CHASE_DAYS} days after their answer (or after the last piece that arrived, if that is later). Dates only, kept in this browser and carried in your test report.`));
  const ol = el('ul', 'lo-out-steps');
  for (const r of s.rows) {
    const li = el('li', `lo-out-step is-${r.state}`);
    const b = el('button', 'text-button lo-link'); b.type = 'button';
    b.append(el('span', 'lo-meta', `${handoffStateText[r.state]} · ${r.gate.title}`), el('span', 'lo-text', shortStep(r.step)));
    b.addEventListener('click', () => openStep(r.key));
    li.append(b);
    if (r.state === 'waiting') {
      const w = el('p', 'lo-waits'); w.append(el('span', '', 'First: '));
      r.on.forEach(({ gate, step }, i) => {
        const k = stepKey(gate.id, step.id), link = el('button', 'text-button lo-dep', `${shortStep(step)} (${byLabels[step.by]})`); link.type = 'button';
        link.addEventListener('click', () => openStep(k));
        if (i) w.append(document.createTextNode(' · '));
        w.append(link);
      });
      li.append(w);
    } else if (r.state === 'not-needed') li.append(el('p', 'lo-waits', r.spec.onlyIf.reason));
    if (r.state !== 'not-needed') li.append(requestTracker(s.party, r, today), evidenceTracker(s.party, r));
    ol.append(li);
  }
  wrap.append(ol);
  const status = el('p', 'status'); status.id = 'lo-out-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  if (outsideStatus) { status.textContent = outsideStatus; outsideStatus = ''; }
  const sentDates = Object.fromEntries(tracked(s).map(k => [k, outsideRequests.entries[requestId(s.party.id, k)]]).filter(([, e]) => e?.sent));
  const evStates = Object.fromEntries(tracked(s).map(k => { const id = requestId(s.party.id, k); return [k, evidenceState(id, outsideEvidence.entries[id])]; }));
  const brief = () => outsideBrief(launchPlan, launchRecords, s.party.id, decisionAnswers, { sent: sentDates, evidence: evStates });
  const actions = el('div', 'actions');
  const copy = el('button', 'button secondary', `Copy the list for the ${s.party.short}`); copy.type = 'button'; copy.id = 'lo-out-copy';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(brief()); status.textContent = `Copied. Paste it into an email to the ${s.party.short}.`; }
    catch { status.textContent = 'Copying was blocked by the browser. Use Download instead.'; }
  });
  const dl = el('button', 'text-button', 'Download'); dl.type = 'button'; dl.id = 'lo-out-download';
  dl.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([brief()], { type: 'text/markdown;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = `fynx-handoff-${s.party.id}-${new Date().toISOString().slice(0, 10)}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = `List for the ${s.party.short} downloaded.`;
  });
  const evCopy = el('button', 'text-button', 'Copy evidence summary'); evCopy.type = 'button'; evCopy.id = 'lo-out-ev-copy';
  evCopy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(evidenceSummary(outsideEvidence, evidenceRows())); status.textContent = 'Evidence summary copied (all parties). Send it together with the documents themselves: a tick alone does not mark a step done.'; }
    catch { status.textContent = 'Copying was blocked by the browser. The ticks are also in your test report under “Outside evidence received”.'; }
  });
  actions.append(copy, dl, evCopy);
  const preview = el('details', 'lo-part lo-eng-preview'); preview.dataset.part = 'out-preview';
  preview.append(el('summary', '', 'Preview the list'));
  const pre = el('pre', 'lo-eng-pre'); preview.addEventListener('toggle', () => { if (preview.open) pre.textContent = brief(); });
  preview.append(pre);
  if (previewOpen) { preview.open = true; pre.textContent = brief(); }
  wrap.append(actions, preview, status);
  return wrap;
}
// Sent on / answered on for one hand-off request. Dates only; saved in this browser; in the test report.
let outsideStatus = '';
function requestTracker(party, r, today) {
  const id = requestId(party.id, r.key), entry = outsideRequests.entries[id], st = outsideRequestState(entry, today);
  const base = `lo-req-${party.id}-${r.key.replace(/[^a-z0-9-]/gi, '-')}`;
  const box = el('div', `lo-req is-${st.state}`); box.dataset.req = id;
  box.append(el('p', 'lo-req-state', r.state === 'done' && st.state === 'not-sent' ? 'Step done · no request dates recorded' : st.label));
  const change = (field, value, focusId) => {
    const res = setRequestDate(outsideRequests, id, field, value, { today: localToday() });
    if (res.error) { outsideStatus = res.error; }
    else if (res.unchanged) { outsideStatus = 'Dates unchanged.'; }
    else {
      outsideRequests = res.log;
      const saved = saveOutsideRequests(), ns = outsideRequestState(outsideRequests.entries[id], localToday());
      outsideStatus = `${party.name}, ${shortStep(r.step)}: ${ns.label}.${saved ? '' : ' This browser blocked saving; the dates last until you close the page.'}`;
    }
    renderLaunchOverview(); renderLaunchOrder();
    document.getElementById(focusId)?.focus();
  };
  for (const [field, label] of [['sent', 'Sent on'], ['answered', 'Answered on']]) {
    if (field === 'answered' && !entry?.sent) continue;
    const wrap = el('span', 'lo-req-field'), input = el('input'), lab = el('label', '', label);
    input.type = 'date'; input.id = `${base}-${field}`; input.max = today; input.value = entry?.[field] || ''; lab.htmlFor = input.id;
    input.setAttribute('aria-describedby', 'lo-out-status');
    input.addEventListener('change', () => change(field, input.value, input.id));
    wrap.append(lab, input); box.append(wrap);
  }
  const quick = el('button', 'text-button lo-req-today'); quick.type = 'button';
  if (!entry?.sent) { quick.textContent = 'Sent today'; quick.id = `${base}-sent-today`; quick.addEventListener('click', () => change('sent', localToday(), `${base}-answered-today`)); box.append(quick); }
  else if (!entry.answered) { quick.textContent = 'Answered today'; quick.id = `${base}-answered-today`; quick.addEventListener('click', () => change('answered', localToday(), `${base}-answered`)); box.append(quick); }
  if (entry?.sent) {
    const clear = el('button', 'text-button lo-req-clear', 'Clear dates'); clear.type = 'button'; clear.id = `${base}-clear`;
    clear.setAttribute('aria-label', `Clear the request dates for ${shortStep(r.step)}`);
    clear.addEventListener('click', () => change('sent', '', `${base}-sent-today`)); box.append(clear);
  }
  return box;
}
// "What came back": tick each piece of evidence the party was asked to send back. Ticks only, this browser.
function evidenceTracker(party, r) {
  const id = requestId(party.id, r.key), items = evidenceItems(id), st = evidenceState(id, outsideEvidence.entries[id]);
  const base = `lo-ev-${party.id}-${r.key.replace(/[^a-z0-9-]/gi, '-')}`;
  const entry = outsideRequests.entries[id];
  // Folded until something can have come back (a tick or an answer date), so long lists stay short.
  const missing = r.state !== 'done' ? missingAfterAnswer(id, entry, outsideEvidence.entries[id], localToday()) : null;
  const outer = el('details', `lo-ev is-${st.state}${missing?.due ? ' is-ask-again' : ''}`); outer.dataset.ev = id; outer.open = Boolean(st.count || entry?.answered || evidenceOpen.has(id));
  outer.addEventListener('toggle', () => { if (outer.open) evidenceOpen.add(id); else evidenceOpen.delete(id); });
  const sum = el('summary'); sum.append(el('span', 'lo-ev-title', 'What came back'), el('span', 'lo-ev-count', st.count ? `${st.count} of ${st.total}` : `${st.total} to come back`)); outer.append(sum);
  const box = el('fieldset', 'lo-ev-set'); outer.append(box);
  box.append(el('legend', 'visually-hidden-label', `What came back from the ${party.short}`));
  const stateLine = el('p', 'lo-ev-state', st.label); stateLine.id = `${base}-state`; box.append(stateLine);
  const ul = el('ul', 'lo-ev-list');
  for (const it of items) {
    const li = el('li'), input = el('input'), lab = el('label');
    input.type = 'checkbox'; input.id = `${base}-${it.id}`; input.checked = st.received.includes(it); input.setAttribute('aria-describedby', stateLine.id);
    lab.htmlFor = input.id; lab.append(input, el('span', '', it.label));
    const saveAndSay = () => {
      const saved = saveOutsideEvidence(), ns = evidenceState(id, outsideEvidence.entries[id]);
      outsideStatus = `${party.name}, ${shortStep(r.step)}: ${ns.label}.${saved ? '' : ' This browser blocked saving; the ticks last until you close the page.'}`;
    };
    input.addEventListener('change', () => {
      const res = setEvidenceItem(outsideEvidence, id, it.id, input.checked);
      if (res.error) outsideStatus = res.error;
      else if (!res.unchanged) {
        outsideEvidence = res.log;
        // A new tick is dated today; change the date next to it if it arrived earlier.
        if (input.checked) { const d = setReceivedDate(outsideEvidence, id, it.id, localToday(), { today: localToday() }); if (!d.error && !d.unchanged) outsideEvidence = d.log; }
        saveAndSay();
      }
      renderLaunchOverview(); renderLaunchOrder();
      document.getElementById(input.id)?.focus();
    });
    li.append(lab);
    if (input.checked) {
      const when = el('span', 'lo-ev-when'), dl = el('label', '', 'Arrived'), di = el('input');
      di.type = 'date'; di.id = `${input.id}-on`; di.min = EVIDENCE_FIRST_DAY; di.max = localToday(); di.value = st.receivedOn[it.id] || ''; dl.htmlFor = di.id;
      di.setAttribute('aria-label', `Date it arrived: ${it.label}`); di.setAttribute('aria-describedby', 'lo-out-status');
      di.addEventListener('change', () => {
        const res = setReceivedDate(outsideEvidence, id, it.id, di.value, { today: localToday() });
        if (res.error) outsideStatus = res.error;
        else if (res.unchanged) outsideStatus = 'Date unchanged.';
        else { outsideEvidence = res.log; saveAndSay(); }
        renderLaunchOverview(); renderLaunchOrder();
        document.getElementById(di.id)?.focus();
      });
      when.append(dl, di); li.append(when);
    }
    ul.append(li);
  }
  box.append(ul);
  if (missing) {
    const note = el('p', `lo-ev-note${missing.due ? ' is-due' : ''}`, `${missing.label}.${missing.nothingTicked ? ' If some of it already arrived, tick it above first.' : ''}`);
    note.id = `${base}-missing`; box.append(note);
  }
  if (st.count && r.state !== 'done') {
    if (st.state === 'complete') box.append(el('p', 'lo-ev-note is-ready', 'Everything is in. Check the documents, then share them with “Copy evidence summary” so this step can be marked done in the checklist. Ticking does not mark it done by itself.'));
    else box.append(el('p', 'lo-ev-note', 'The copied list now thanks them for what arrived and asks only for what is still missing.'));
    if (!entry?.answered) box.append(el('p', 'lo-ev-note', entry?.sent ? 'Tip: also record the “Answered on” date above.' : 'Tip: also record when you sent the request and when they answered, above.'));
  }
  return outer;
}
// Every hand-off request (party + step, not-needed ones left out) in display order, with a short title.
function evidenceRows() {
  const out = [];
  for (const s of partyStatus(launchPlan, launchRecords, decisionAnswers)) for (const r of s.rows) if (r.state !== 'not-needed') out.push({ id: requestId(s.party.id, r.key), title: shortStep(r.step), open: r.state !== 'done' });
  return out;
}
function outsideShare() { return readyToShare(outsideEvidence, evidenceRows().filter(r => r.open).map(r => r.id)); }
// Requests still needing an answer (open steps only) that have waited CHASE_DAYS or more.
function outsideChase(limit = 2) {
  const skip = new Set();
  for (const s of partyStatus(launchPlan, launchRecords, decisionAnswers)) for (const r of s.rows) if (r.state === 'done' || r.state === 'not-needed') skip.add(requestId(s.party.id, r.key));
  return outsideAttention(outsideRequests, localToday(), { limit, skip });
}
// Answered requests (open steps only) whose evidence is still incomplete CHASE_DAYS after the answer.
function outsideAskAgain(limit = 2) {
  return missingAttention(outsideRequests, outsideEvidence, evidenceRows().filter(r => r.open).map(r => r.id), localToday(), { limit });
}
// "Your dates": privacy answers, outside reminders, evidence to ask again for and access reviews, soonest
// first, with a calendar file. Fixed words only (no references, notes or typed text) go into the copy and
// the .ics file, because calendars are usually synced to an outside service.
const DATES_SHOWN = 6;
let datesExpanded = false;
const ownerLink = () => (location.protocol === 'https:' ? `${location.origin}${location.pathname}` : '');
const ownerDates = () => collectDates({ privacy: privacyLog, requests: outsideRequests, evidence: outsideEvidence, openRequests: evidenceRows().filter(r => r.open), access: accessReview, emergency: { saved: emergencySaved, state: session ? currentEmergencyPlan().state : null }, rollback: rollbackDate(rollbackLog), today: localToday() });
const shortDay = day => { const d = new Date(`${day}T12:00:00Z`); return Number.isNaN(d.getTime()) ? day : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }); };
function openDateItem(item) {
  if (item.kind === 'privacy') openPrivacyRequest(item.ref.id);
  else if (item.kind === 'access') openAccessService(item.ref.serviceId);
  else if (item.kind === 'emergency') openEmergencyPlan();
  else if (item.kind === 'rollback') openRollback();
  else openOutsideRequest(item.ref.partyId, item.ref.stepKey, item.kind === 'evidence');
}
function renderLaunchDates() {
  const box = document.getElementById('launch-dates'); if (!box) return;
  const d = ownerDates(), status = el('p', 'hint ld-status'); status.setAttribute('role', 'status');
  box.replaceChildren();
  const head = el('div', 'lo-head');
  head.append(el('h3', '', 'Your dates'), el('p', 'hint', 'Everything in this workspace that has a date: privacy answers, reminders to outside parties, evidence to ask for again, the 90-day access reviews, when to save a fresh emergency sheet and an open pilot rollback. Add them to your calendar so nothing is missed between visits.'));
  box.append(head);
  const line = el('p', `od-headline ${d.overdue ? 'is-overdue' : d.today || d.soon ? 'is-due-soon' : ''}`, datesHeadline(d)); box.append(line);
  if (!d.items.length) {
    box.append(el('p', 'muted od-empty', 'Dates appear here when you log a privacy request (Waitlist tab), record the day you sent a request to an outside party (What can move now → Hand off to outside parties), record an access review or save your emergency sheet (Account security).'));
    return;
  }
  const list = el('ol', 'od-list'), shown = datesExpanded ? d.items : d.items.slice(0, DATES_SHOWN);
  for (const item of shown) {
    const li = el('li', `od-row is-${item.state}`);
    const when = el('div', 'od-when'); when.append(el('strong', '', shortDay(item.date)), el('span', '', item.when));
    const body = el('div', 'od-body'); body.append(el('span', 'od-kind', DATE_KINDS[item.kind]), el('strong', 'od-title', item.title), el('span', 'od-detail', item.detail));
    const go = el('button', 'text-button od-open', 'Open'); go.type = 'button';
    go.setAttribute('aria-label', `Open: ${item.title}`);
    go.addEventListener('click', () => openDateItem(item));
    li.append(when, body, go); list.append(li);
  }
  box.append(list);
  if (d.items.length > DATES_SHOWN) {
    const more = el('button', 'text-button od-more', datesExpanded ? 'Show fewer' : `Show all ${d.items.length} dates`); more.type = 'button'; more.setAttribute('aria-expanded', String(datesExpanded));
    more.addEventListener('click', () => { datesExpanded = !datesExpanded; renderLaunchDates(); document.querySelector('#launch-dates .od-more')?.focus(); });
    box.append(more);
  }
  if (d.later) box.append(el('p', 'hint', `${d.later} more ${d.later === 1 ? 'date is' : 'dates are'} further than six months away.`));
  const actions = el('div', 'od-actions');
  const ics = el('button', 'button secondary', 'Add to calendar (.ics)'); ics.type = 'button'; ics.id = 'od-ics';
  ics.addEventListener('click', () => {
    const today = localToday(), url = URL.createObjectURL(new Blob([datesIcs(ownerDates(), { today, link: ownerLink() })], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = `fynx-owner-dates-${today}.ics`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = `Calendar file downloaded with ${d.items.length} ${d.items.length === 1 ? 'date' : 'dates'}. Open it to add them to your calendar; overdue items land on today. Download it again after changes: the same events are updated, finished ones are not removed by the file.`;
  });
  const copy = el('button', 'text-button', 'Copy dates'); copy.type = 'button'; copy.id = 'od-copy';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(datesText(ownerDates(), localToday())); status.textContent = 'Dates copied (fixed words only: no references or notes).'; }
    catch { status.textContent = 'Copying was blocked by the browser. Use Add to calendar instead.'; }
  });
  actions.append(ics, copy); box.append(actions, status,
    el('p', 'hint', 'The calendar file holds only fixed words (request types, party names, step and service names). Your references and notes stay in this browser.'));
}
// "Progress update": a plain-language note on the last 7, 14 or 30 days for the team, an adviser or an
// investor. Fixed words, dates and counts only (wallet-src/progress-update.js); notes and references stay out.
let updateDays = 7, updatePreviewOpen = false;
function currentUpdate() {
  let drillState = null; try { drillState = drill; } catch { drillState = null; }
  return progressUpdate({ plan: launchPlan, records: launchRecords, answers: decisionAnswers, requests: outsideRequests, privacy: privacyLog, drill: drillState, dates: ownerDates(), timings: testTimings, days: updateDays, today: localToday() });
}
function renderLaunchUpdate(focusSel = '') {
  const box = document.getElementById('launch-update'); if (!box) return;
  const u = currentUpdate(), status = el('p', 'hint ld-status'); status.id = 'pu-status'; status.setAttribute('role', 'status');
  box.replaceChildren();
  const head = el('div', 'lo-head');
  head.append(el('h3', '', 'Progress update'), el('p', 'hint', 'A short note on how the launch is going, ready to paste into an email or chat for your team, an adviser or an investor. It is written from what this browser has recorded: test results, outside requests, dates and counts.'));
  box.append(head);
  const pick = el('div', 'pu-periods'); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'Period');
  for (const d of UPDATE_PERIODS) {
    const b = el('button', `pu-period${d === updateDays ? ' is-on' : ''}`, `Last ${d} days`); b.type = 'button'; b.dataset.days = String(d);
    b.setAttribute('aria-pressed', String(d === updateDays));
    b.addEventListener('click', () => { updateDays = d; renderLaunchUpdate(`[data-days="${d}"]`); });
    pick.append(b);
  }
  box.append(pick, el('p', 'pu-headline', updateHeadline(u)));
  const facts = el('ul', 'pace-facts pu-facts');
  const fact = (big, small) => { const li = el('li'); li.append(el('strong', '', big), el('span', '', small)); facts.append(li); };
  const moved = u.overall.percent - u.overall.startPercent;
  fact(`${u.overall.percent}%`, moved > 0 ? `done, up from ${u.overall.startPercent}%` : 'done, no change in this period');
  const doneCount = u.finished.length + u.checklist.length;
  fact(String(doneCount), `${doneCount === 1 ? 'step' : 'steps'} finished${u.checklist.length ? ` (${u.finished.length} yours, ${u.checklist.length} engineering or outside)` : ''}${u.failed.length ? ` · ${u.failed.length} to retest` : ''}`);
  const waiting = u.outside.reduce((n, p) => n + p.rows.filter(r => r.state !== 'answered').length, 0), answered = u.outside.reduce((n, p) => n + p.rows.filter(r => r.state === 'answered').length, 0);
  fact(String(waiting), `${waiting === 1 ? 'request' : 'requests'} waiting on outside parties${answered ? ` · ${answered} answered` : ''}`);
  fact(String(u.coming.length), `${u.coming.length === 1 ? 'date' : 'dates'} overdue or in the next 14 days`);
  box.append(facts);
  if (u.finished.length) {
    const list = el('ul', 'pu-done'); list.setAttribute('aria-label', `Finished in the last ${u.days} days`);
    for (const f of u.finished.slice(0, 5)) {
      const li = el('li'); const b = el('button', 'text-button lo-link'); b.type = 'button';
      b.append(el('span', 'lo-meta', `${f.result === 'skip' ? 'Not applicable' : 'Passed'} · ${shortDay(new Date(f.at).toISOString().slice(0, 10))} · ${f.gate}`), el('span', 'lo-text', f.text));
      b.addEventListener('click', () => openStep(f.key)); li.append(b); list.append(li);
    }
    box.append(list);
    if (u.finished.length > 5) box.append(el('p', 'hint', `and ${u.finished.length - 5} more in the full update.`));
  }
  if (u.checklist.length) {
    const list = el('ul', 'pu-done'); list.setAttribute('aria-label', `Recorded done in the checklist in the last ${u.days} days`);
    for (const c of u.checklist.slice(0, 5)) {
      const li = el('li'); const b = el('button', 'text-button lo-link'); b.type = 'button';
      b.append(el('span', 'lo-meta', `${byLabels[c.by]} · recorded done ${shortDay(c.date)} · ${c.gate}`), el('span', 'lo-text', c.text));
      b.addEventListener('click', () => openStep(c.key)); li.append(b); list.append(li);
    }
    box.append(list);
    if (u.checklist.length > 5) box.append(el('p', 'hint', `and ${u.checklist.length - 5} more in the full update.`));
  }
  if (!u.finished.length && !u.checklist.length) box.append(el('p', 'muted pu-empty', `Nothing finished in the last ${u.days} days. Record results in the checklist below (or plan a test session) and they show up here.`));
  const text = () => updateMarkdown(currentUpdate());
  const actions = el('div', 'od-actions');
  const copy = el('button', 'button secondary', 'Copy update'); copy.type = 'button'; copy.id = 'pu-copy';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text()); status.textContent = 'Update copied. It contains fixed words, dates and counts only: no notes, references, email or wallet addresses.'; }
    catch { status.textContent = 'Copying was blocked by the browser. Use Download instead.'; }
  });
  const short = el('button', 'text-button', 'Copy one-line summary'); short.type = 'button'; short.id = 'pu-short';
  short.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(updateHeadline(currentUpdate())); status.textContent = 'One-line summary copied.'; }
    catch { status.textContent = 'Copying was blocked by the browser.'; }
  });
  const dl = el('button', 'text-button', 'Download (.md)'); dl.type = 'button'; dl.id = 'pu-download';
  dl.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([text()], { type: 'text/markdown;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = `fynx-progress-update-${localToday()}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'Update downloaded.';
  });
  actions.append(copy, short, dl);
  const preview = el('details', 'lo-part pu-preview'); preview.append(el('summary', '', 'Preview the update'));
  const pre = el('pre', 'lo-eng-pre'); preview.append(pre);
  preview.addEventListener('toggle', () => { updatePreviewOpen = preview.open; if (preview.open) pre.textContent = text(); });
  if (updatePreviewOpen) { preview.open = true; pre.textContent = text(); }
  box.append(actions, preview, status, el('p', 'hint', 'Results recorded on another device count once you bring them in with “Bring in results from another device” below. The update never claims a launch date or that FYNX is live.'));
  if (focusSel) box.querySelector(focusSel)?.focus();
}
// "What's been finished": every finished launch step with its date (checklist doneOn + this browser's
// results), by week, with a running total. Fixed words and dates only (wallet-src/launch-history.js).
let historyWho = 'all', historyAll = false, historyPreviewOpen = false;
const HISTORY_WEEKS_SHOWN = 3;
function currentHistory() { return launchHistory(launchPlan, launchRecords, { who: historyWho, today: localToday(), arrivals: evidenceArrivals(launchPlan, outsideEvidence, launchRecords).arrivals, undatedArrivals: evidenceArrivals(launchPlan, outsideEvidence, launchRecords).undated }); }
// One evidence arrival in "What's been finished": who sent what for which step, and what it unlocks. Opens the request.
function arrivalRow(a) {
  const li = el('li', 'lh-row lh-arrival is-outside');
  const b = el('button', 'text-button lo-link'); b.type = 'button';
  b.append(el('span', 'lo-meta', `${shortDay(a.date)} · Evidence arrived · ${a.party}`), el('span', 'lo-text', arrivalLine(a)), el('span', 'lh-unlocks', arrivalNext(a)));
  b.addEventListener('click', () => openOutsideRequest(a.partyId, a.step, true));
  li.append(b); return li;
}
function historyRow(e) {
  const li = el('li', `lh-row is-${e.by}`);
  const b = el('button', 'text-button lo-link'); b.type = 'button';
  b.append(el('span', 'lo-meta', `${e.date ? `${shortDay(e.date)} · ` : ''}${entryLabel(e)} · ${e.gate}`), el('span', 'lo-text', e.text));
  b.addEventListener('click', () => openStep(e.key));
  li.append(b); return li;
}
function renderLaunchHistory(focusSel = '') {
  const box = document.getElementById('launch-history'); if (!box) return;
  const h = currentHistory(), status = el('p', 'hint ld-status'); status.id = 'lh-status'; status.setAttribute('role', 'status');
  box.replaceChildren();
  const head = el('div', 'lo-head');
  head.append(el('h3', '', 'What’s been finished'), el('p', 'hint', 'Every finished launch step with its date: engineering and outside-party work from the checklist, and your own tests from this browser. Outside parties’ evidence appears in the week it arrived (from the “Arrived” dates), with the steps it unlocks. Open any line to see the step.'));
  box.append(head, el('p', 'pu-headline', historyHeadline(h)));
  const pick = el('div', 'pu-periods'); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'Show work by');
  for (const w of HISTORY_WHO) {
    const b = el('button', `pu-period${w === historyWho ? ' is-on' : ''}`, `${whoLabels[w]} (${h.counts[w] || 0})`); b.type = 'button'; b.dataset.who = w;
    b.setAttribute('aria-pressed', String(w === historyWho));
    b.addEventListener('click', () => { historyWho = w; historyAll = false; renderLaunchHistory(`[data-who="${w}"]`); });
    pick.append(b);
  }
  box.append(pick);
  // Running total, last 8 weeks (all parties).
  const run = el('ol', 'lh-run'); run.setAttribute('aria-label', 'Launch steps done by the end of each week, last 8 weeks, oldest first');
  for (const r of h.running) {
    const li = el('li', `lh-week${r.current ? ' is-now' : ''}`);
    const label = `${r.current ? 'This week' : weekTitle(r.week)}: ${r.done} of ${h.total} done (${r.percent}%)${r.added ? `, ${r.added} added` : ''}`;
    li.setAttribute('aria-label', label); li.title = label;
    const bar = el('span', 'lh-bar'); const fill = el('span', 'lh-fill'); fill.style.width = `${r.percent}%`; bar.append(fill);
    li.append(el('span', 'lh-when', r.current ? 'This week' : shortDay(r.week)), bar, el('span', 'lh-num', `${r.percent}%${r.added ? ` · +${r.added}` : ''}`));
    run.append(li);
  }
  const chart = el('details', 'pace-more lh-chart'); chart.open = true; chart.append(el('summary', '', 'Done by the end of each week'), run);
  box.append(chart);
  if (!h.shown) box.append(el('p', 'muted pu-empty', historyWho === 'you' ? 'None of your own steps are finished yet. Record Passed or Not applicable in the checklist below (or plan a test session) and they appear here with the date.' : `Nothing finished yet for ${whoLabels[historyWho].toLowerCase()}.`));
  const weeks = historyAll ? h.weeks : h.weeks.slice(0, HISTORY_WEEKS_SHOWN);
  for (const w of weeks) {
    const sec = el('div', 'lh-group');
    const parts = ['you', 'engineering', 'outside'].filter(k => w.by[k]).map(k => `${w.by[k]} ${whoLabels[k].toLowerCase()}`);
    sec.append(el('h4', 'lh-title', `${weekTitle(w.week)} · ${weekCount(w)}${historyWho === 'all' && parts.length > 1 ? ` (${parts.join(', ')})` : ''}`));
    const list = el('ul', 'pu-done'); for (const e of w.entries) list.append(historyRow(e)); for (const a of w.arrivals) list.append(arrivalRow(a)); sec.append(list); box.append(sec);
  }
  if (h.weeks.length > HISTORY_WEEKS_SHOWN) {
    const more = el('button', 'text-button lh-more', historyAll ? 'Show fewer weeks' : `Show all ${h.weeks.length} weeks`); more.type = 'button'; more.setAttribute('aria-expanded', String(historyAll));
    more.addEventListener('click', () => { historyAll = !historyAll; renderLaunchHistory('.lh-more'); });
    box.append(more);
  }
  if (h.undatedEvidence.length) {
    const n = h.undatedEvidence.reduce((t, a) => t + a.count, 0);
    const d = el('details', 'lo-part lh-group'); d.append(el('summary', '', `Evidence ticked without an “Arrived” date · ${n} ${n === 1 ? 'piece' : 'pieces'}`));
    const ul = el('ul', 'pu-done');
    for (const a of h.undatedEvidence) {
      const li = el('li', 'lh-row lh-arrival is-outside'), b = el('button', 'text-button lo-link'); b.type = 'button';
      b.append(el('span', 'lo-meta', `${a.party} · date not recorded`), el('span', 'lo-text', `For “${a.stepText}”: ${undatedLine(a)}`), el('span', 'lh-unlocks', 'Open the evidence list and enter the day each piece arrived, so it shows in its week and the “ask again” reminder counts from the right day.'));
      b.addEventListener('click', () => openOutsideRequest(a.partyId, a.step, true));
      li.append(b); ul.append(li);
    }
    d.append(ul); box.append(d);
  }
  for (const [list, title] of [[h.undated, 'Finished, date not recorded'], [h.baseline, `Already done when the checklist started${h.started ? ` (${shortDay(h.started)})` : ''}`]]) {
    if (!list.length) continue;
    const d = el('details', 'lo-part lh-group'); d.append(el('summary', '', `${title} · ${list.length}`));
    const ul = el('ul', 'pu-done'); for (const e of list) ul.append(historyRow(e)); d.append(ul); box.append(d);
  }
  const text = () => historyMarkdown(currentHistory(), { product: launchPlan.product });
  const actions = el('div', 'od-actions');
  const copy = el('button', 'button secondary', 'Copy history'); copy.type = 'button'; copy.id = 'lh-copy';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text()); status.textContent = `History copied (${whoLabels[historyWho].toLowerCase()}). Fixed words and dates only: no notes.`; }
    catch { status.textContent = 'Copying was blocked by the browser. Use Download instead.'; }
  });
  const dl = el('button', 'text-button', 'Download (.md)'); dl.type = 'button'; dl.id = 'lh-download';
  dl.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([text()], { type: 'text/markdown;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = `fynx-launch-history-${localToday()}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'History downloaded.';
  });
  actions.append(copy, dl);
  const preview = el('details', 'lo-part pu-preview'); preview.append(el('summary', '', 'Preview the history'));
  const pre = el('pre', 'lo-eng-pre'); preview.append(pre);
  preview.addEventListener('toggle', () => { historyPreviewOpen = preview.open; if (preview.open) pre.textContent = text(); });
  if (historyPreviewOpen) { preview.open = true; pre.textContent = text(); }
  box.append(actions, preview, status, el('p', 'hint', 'Checklist dates are the day a step was recorded as done in the FYNX launch checklist. Your own dates are when you recorded the result in this browser; results from another device count once you bring them in below.'));
  if (focusSel) box.querySelector(focusSel)?.focus();
}
function openOutsideRequest(partyId, stepKey, toEvidence = false) {
  outsideParty = partyId; renderLaunchOrder();
  const id = CSS.escape(requestId(partyId, stepKey));
  const box = toEvidence ? document.querySelector(`#lo-out [data-ev="${id}"]`) || document.querySelector(`#lo-out [data-req="${id}"]`) : document.querySelector(`#lo-out [data-req="${id}"]`);
  if (!box) return;
  if (box.tagName === 'DETAILS') box.open = true;
  box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  box.classList.add('is-highlight'); setTimeout(() => box.classList.remove('is-highlight'), 2400);
  box.querySelector('input')?.focus({ preventScroll: true });
}
// Gate summary line: which open steps the gate's waiting steps still wait for.
function gateBlockedLine(item) {
  const { waiting, blockers } = gateBlockers(launchPlan, launchRecords, item.id, launchIndex);
  if (!waiting) return null;
  const line = el('p', 'lo-waits launch-blocked');
  line.append(el('strong', '', `Blocked by (${waiting} ${waiting === 1 ? 'step waits' : 'steps wait'}): `));
  blockers.forEach((b, i) => {
    const link = el('button', 'text-button lo-dep', `${shortStep(b.step)}${b.gate.id === item.id ? '' : ` (${b.gate.title})`} · ${byLabels[b.step.by]}${b.count > 1 ? ` · holds ${b.count}` : ''}`); link.type = 'button';
    link.addEventListener('click', () => openStep(b.key));
    if (i) line.append(document.createTextNode(' · '));
    line.append(link);
  });
  return line;
}
// Test session planner: one sitting's worth of the owner's open tests, in a sensible order.
let testSession = null;
try { testSession = cleanSession(JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'), launchPlan); } catch { testSession = null; }
const sessionDraft = { minutes: 30, have: new Set(testSession?.have || ['test-wallet']), mine: true };
let sessionStatus = '';
// How long each test really took, measured in finished sessions (whole minutes per step; this browser only).
let testTimings = {};
try { testTimings = cleanTimings(JSON.parse(localStorage.getItem(TIMING_KEY) || 'null'), launchPlan); } catch { testTimings = {}; }
function saveTestTimings() { try { if (Object.keys(testTimings).length) localStorage.setItem(TIMING_KEY, JSON.stringify(testTimings)); else localStorage.removeItem(TIMING_KEY); } catch { /* the times last until the page closes */ } }
// Keep the times of a session that ends (finished or stopped). Adding the same session twice changes nothing.
function archiveSessionTimes() {
  if (!testSession) return 0;
  const { log, added } = addTimings(testTimings, sessionTimings(testSession, launchPlan, launchRecords));
  if (added) { testTimings = log; saveTestTimings(); }
  return added;
}
function saveTestSession() { try { if (testSession) localStorage.setItem(SESSION_KEY, JSON.stringify(testSession)); else localStorage.removeItem(SESSION_KEY); } catch { sessionStatus = 'This browser blocked saving. The session lasts until you close the page.'; } }
function sessionNeeds(needs) {
  const wrap = el('span', 'ts-needs');
  for (const n of needs) wrap.append(el('span', 'ts-need', needShort[n]));
  return wrap;
}
async function copySession(text, done) {
  try { await navigator.clipboard.writeText(text); sessionStatus = done; }
  catch { sessionStatus = 'Copying was blocked by the browser. Use Copy test report further down instead.'; }
  renderTestSession();
}
function recordSessionStep(key, result) {
  const entry = launchIndex.get(key); if (!entry) return;
  const prev = launchRecords[key] || { result: '', note: '', at: 0 }, rec = launchRecords[key];
  const fresh = Boolean(rec?.result) && (rec.at || 0) >= (testSession?.started || 0);
  const next = { ...prev, result: fresh && rec.result === result ? '' : result, at: Date.now() };
  if (!next.result && !next.note) delete launchRecords[key]; else launchRecords[key] = next;
  saveLaunchRecords();
  const p = sessionProgress(testSession, launchPlan, launchRecords, measuredTimes(testTimings));
  sessionStatus = next.result ? `${resultLabels[next.result]}: ${shortStep(entry.step)}. ${p.complete ? 'Every test in this session is recorded.' : `${p.total - p.recorded} to go.`}` : `Result cleared: ${shortStep(entry.step)}.`;
  renderLaunch(); renderCryptoTests();
  const box = $('#test-session');
  (box?.querySelector('.ts-row.is-current .launch-result') || box?.querySelector('#ts-finish') || box?.querySelector(`[data-key="${CSS.escape(key)}"] .launch-result`))?.focus({ preventScroll: false });
}
function renderSessionPlanner(box) {
  box.append(el('div', 'lo-head'));
  box.firstChild.append(el('h3', '', 'Plan a test session'), el('p', 'hint', 'Say how long you have and what is at hand. FYNX picks your open tests that fit, failed ones first for a retest, in the order the checklist suggests (a passkey is added before you sign in with it). Times are estimates.'));
  const form = el('div', 'ts-form');
  const lenSet = el('fieldset', 'ts-set'); lenSet.append(el('legend', '', 'How long do you have?'));
  const chips = el('div', 'ts-chips');
  for (const m of LENGTHS) {
    const b = el('button', 'launch-chip', m < 60 ? `${m} min` : `${m / 60 === 1 ? '1 hour' : `${m / 60} hours`}`); b.type = 'button'; b.setAttribute('aria-pressed', String(sessionDraft.minutes === m));
    b.addEventListener('click', () => { sessionDraft.minutes = m; renderTestSession(); $('#test-session')?.querySelector('.ts-chips [aria-pressed="true"]')?.focus(); });
    chips.append(b);
  }
  lenSet.append(chips);
  const haveSet = el('fieldset', 'ts-set'); haveSet.append(el('legend', '', 'What do you have with you?'));
  const list = el('div', 'ts-have');
  for (const [n, label] of Object.entries(NEEDS)) {
    const l = el('label', 'ts-check'), c = el('input'); c.type = 'checkbox'; c.checked = sessionDraft.have.has(n); c.dataset.need = n;
    c.addEventListener('change', () => { if (c.checked) sessionDraft.have.add(n); else sessionDraft.have.delete(n); renderTestSession(); $('#test-session')?.querySelector(`[data-need="${n}"]`)?.focus(); });
    l.append(c, el('span', '', label)); list.append(l);
  }
  haveSet.append(list); form.append(lenSet, haveSet); box.append(form);
  const times = measuredTimes(testTimings), measuredCount = Object.keys(times).length, useMine = sessionDraft.mine && measuredCount > 0;
  if (measuredCount) {
    const l = el('label', 'ts-check ts-mine'), c = el('input'); c.type = 'checkbox'; c.checked = sessionDraft.mine; c.id = 'ts-use-mine';
    c.addEventListener('change', () => { sessionDraft.mine = c.checked; renderTestSession(); $('#ts-use-mine')?.focus(); });
    l.append(c, el('span', '', `Plan with my own times (${measuredCount} ${measuredCount === 1 ? 'test' : 'tests'} measured in earlier sessions; the others use the estimate)`)); box.append(l);
  }
  const planned = planSession(launchPlan, launchRecords, { minutes: sessionDraft.minutes, have: [...sessionDraft.have], times: useMine ? times : null });
  if (!planned.openTests) { box.append(el('p', 'muted', 'All your tests are recorded. Copy the test report below and share it so the checklist evidence can be updated.')); return; }
  const head = el('p', 'ts-total');
  head.append(el('strong', '', planned.steps.length ? `${planned.steps.length} ${planned.steps.length === 1 ? 'test' : 'tests'} · about ${planned.total} of ${planned.minutes} minutes` : 'Nothing fits this session yet'), el('span', 'muted', ` · ${planned.openTests} open ${planned.openTests === 1 ? 'test' : 'tests'} in all`));
  box.append(head);
  if (planned.steps.length) {
    const ol = el('ol', 'ts-plan');
    for (const s of planned.steps) {
      const li = el('li', `ts-plan-row${s.retest ? ' is-failed' : ''}`);
      const b = el('button', 'text-button lo-link'); b.type = 'button';
      b.append(el('span', 'lo-meta', `${s.retest ? 'Retest · ' : ''}${s.gate.title} · about ${s.minutes} min${s.measured ? ` (your time; estimate ${s.estimate})` : ''}`), el('span', 'lo-text', shortStep(s.step)));
      b.addEventListener('click', () => openStep(s.key));
      li.append(b); if (s.needs.length) li.append(sessionNeeds(s.needs)); ol.append(li);
    }
    box.append(ol);
  } else box.append(el('p', 'muted', planned.gear.length ? 'Your open tests need something you have not ticked above, or more time.' : 'Your open tests need more time than this, or wait on steps by others first.'));
  const out = [];
  if (planned.gear.length) out.push(['gear', `${planned.gear.length} need something you did not tick`, planned.gear.map(s => `${shortStep(s.step)} (needs ${s.missing.map(n => needShort[n]).join(', ')})`)]);
  if (planned.noTime.length) out.push(['time', `${planned.noTime.length} did not fit the time`, planned.noTime.map(s => `${shortStep(s.step)} (about ${s.minutes} min)`)]);
  if (planned.waiting.length) out.push(['waiting', `${planned.waiting.length} wait on another step first`, planned.waiting.map(s => `${shortStep(s.step)} (after: ${s.on.map(o => shortStep(o.step)).join('; ')})`)]);
  if (out.length) {
    const d = el('details', 'ts-out'); d.append(el('summary', '', `Left out: ${out.map(o => o[1]).join(' · ')}`));
    for (const [, title, rows] of out) { d.append(el('h4', '', title)); const ul = el('ul'); for (const r of rows) ul.append(el('li', '', r)); d.append(ul); }
    box.append(d);
  }
  if (planned.elsewhere) box.append(el('p', 'hint', `${planned.elsewhere} of your open steps are decisions, sign-offs or paperwork rather than tests. They are answered in the decision worksheet below or in the checklist.`));
  const actions = el('div', 'actions');
  const start = el('button', 'button', 'Start this session'); start.type = 'button'; start.id = 'ts-start'; start.disabled = !planned.steps.length;
  start.addEventListener('click', () => {
    testSession = startSession(planned, { minutes: sessionDraft.minutes, have: [...sessionDraft.have], mine: useMine }); saveTestSession();
    sessionStatus = `Session started: ${planned.steps.length} ${planned.steps.length === 1 ? 'test' : 'tests'}. Record each result here as you go.`;
    renderLaunch(); $('#test-session')?.querySelector('.ts-row.is-current .launch-result')?.focus();
  });
  const copy = el('button', 'button secondary', 'Copy plan'); copy.type = 'button'; copy.disabled = !planned.steps.length;
  copy.addEventListener('click', () => copySession(planMarkdown(planned, { have: [...sessionDraft.have] }), 'Plan copied. Paste it into your notes to keep beside you.'));
  actions.append(start, copy); box.append(actions);
  renderMeasuredTimes(box);
}
// What earlier sessions measured, and which estimates in the checklist are clearly off.
function renderMeasuredTimes(box) {
  const measured = Object.keys(testTimings).length;
  const d = el('details', 'ts-out ts-times'); d.id = 'ts-times';
  if (!measured) {
    d.append(el('summary', '', 'Your measured times'), el('p', 'hint', 'Not measured yet. During a session, FYNX times each test from one result to the next (a gap of more than three times the estimate counts as a break and is not timed). Finished sessions keep the times here, and later plans can use them. Times measured on another device come in with “Bring in results from another device”.'));
    box.append(d); return;
  }
  const fixes = estimateCorrections(launchPlan, testTimings), ratio = paceRatio(launchPlan, testTimings), times = measuredTimes(testTimings);
  d.append(el('summary', '', `Your measured times: ${measured} ${measured === 1 ? 'test' : 'tests'}${fixes.length ? ` · ${fixes.length} ${fixes.length === 1 ? 'estimate' : 'estimates'} to correct` : ''}`));
  if (ratio !== null) d.append(el('p', 'hint', ratio >= 1.1 ? `Your tests take about ${Math.round((ratio - 1) * 100)}% longer than the estimates.` : ratio <= 0.9 ? `Your tests take about ${Math.round((1 - ratio) * 100)}% less time than the estimates.` : 'Your tests take about as long as the estimates.'));
  d.append(el('p', 'hint', 'These times travel inside your test report (Copy test report or Download report), so your phone, iPad and computer can plan with the same times.'));
  const ul = el('ul', 'ts-times-list');
  for (const [key, { gate, step }] of launchIndex) {
    if (times[key] === undefined) continue;
    const fix = fixes.find(f => f.key === key), li = el('li', fix ? 'is-off' : '');
    li.append(el('span', '', `${shortStep(step)} (${gate.title})`), el('span', 'ts-times-num', `${times[key]} min · estimate ${step.minutes}${testTimings[key].length > 1 ? ` · ${testTimings[key].length} times` : ''}${fix ? ' · off' : ''}`));
    ul.append(li);
  }
  d.append(ul);
  const actions = el('div', 'actions');
  const copy = el('button', 'button secondary', 'Copy estimates to correct'); copy.type = 'button';
  copy.addEventListener('click', () => copySession(correctionsMarkdown(launchPlan, testTimings), fixes.length ? `Copied ${fixes.length} ${fixes.length === 1 ? 'estimate' : 'estimates'} to correct. Share the list so the checklist times can be updated.` : 'Copied: every measured test is close to its estimate.'));
  const forget = el('button', 'text-button', 'Forget measured times'); forget.type = 'button';
  forget.addEventListener('click', () => { if (!window.confirm('Forget every measured test time in this browser? Your test results are kept.')) return; testTimings = {}; saveTestTimings(); sessionStatus = 'Measured times forgotten. Results are kept.'; renderLaunch(); });
  actions.append(copy, forget); d.append(actions); box.append(d);
}
function renderSessionRun(box) {
  const p = sessionProgress(testSession, launchPlan, launchRecords, measuredTimes(testTimings)), timing = sessionTimings(testSession, launchPlan, launchRecords);
  const head = el('div', 'lo-head');
  head.append(el('h3', '', testSession.finished ? 'Test session finished' : 'Test session in progress'), el('p', 'hint', `Started ${new Date(testSession.started).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · planned ${testSession.minutes} minutes. Results are the same as the checklist below and stay in this browser. Add notes (browser, device, transaction ID) in the checklist with “Add a note”.`));
  box.append(head);
  box.append(progressBar(p.recorded, p.total, `${p.recorded} of ${p.total} tests recorded`));
  const line = el('p', 'ts-total');
  line.append(el('strong', '', `${p.recorded} of ${p.total} recorded`), el('span', 'muted', ` · ${p.passed} passed · ${p.failed} failed · ${p.skipped} not applicable${p.complete ? '' : ` · about ${p.minutesLeft} min left`}${timing.timed ? ` · took ${durationText(timing.actual)} so far (estimate ${durationText(timing.estimate)})` : ''}`));
  box.append(line);
  const ol = el('ol', 'ts-run');
  for (const r of p.rows) {
    const current = !testSession.finished && p.current?.key === r.key;
    const li = el('li', `ts-row${current ? ' is-current' : ''}${r.recorded ? ` is-${r.result}` : ''}`); li.dataset.key = r.key;
    const top = el('div', 'ts-row-top');
    const t = r.recorded ? timing.byKey[r.key] : null;
    top.append(el('span', 'lo-meta', `${current ? 'Now · ' : ''}${r.gate.title} · ${t ? (t.took === null ? `not timed (a break) · estimate ${r.estimate} min` : `took ${t.took} min · estimate ${r.estimate} min`) : `about ${r.minutes} min${r.minutes !== r.estimate ? ` (your time; estimate ${r.estimate})` : ''}`}`), el('span', 'launch-mark', r.recorded ? resultLabels[r.result] : current ? 'Up next' : 'To do'));
    li.append(top, el('p', 'launch-step-text', r.step.text));
    if (r.needs.length) li.append(sessionNeeds(r.needs));
    const controls = el('div', 'launch-step-controls');
    const group = el('div', 'launch-results'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', `Result: ${shortStep(r.step)}`);
    for (const result of RESULTS) {
      const b = el('button', `launch-result result-${result}`, resultLabels[result]); b.type = 'button';
      b.setAttribute('aria-pressed', String(r.recorded && r.result === result));
      b.addEventListener('click', () => recordSessionStep(r.key, result)); group.append(b);
    }
    controls.append(group);
    if (r.step.tab) {
      const go = el('button', 'text-button launch-go', `Open ${tabLabels[r.step.tab]} ↗`); go.type = 'button';
      go.addEventListener('click', () => { if (r.step.tab === 'public') window.open('./', '_blank', 'noopener'); else { selectTab(r.step.tab); window.scrollTo(0, 0); } });
      controls.append(go);
    }
    if (r.key === DRILL_STEP) { const go = el('button', 'text-button launch-go', 'Run it with the practice guide ↓'); go.type = 'button'; go.addEventListener('click', () => openDrill()); controls.append(go); }
    const note = el('button', 'text-button launch-go', launchRecords[r.key]?.note ? 'Edit note in the checklist ↓' : 'Add a note in the checklist ↓'); note.type = 'button';
    note.addEventListener('click', () => { openStep(r.key); document.querySelector(`#launch-checklist [data-step="${CSS.escape(r.key)}"] .launch-note`)?.focus({ preventScroll: true }); });
    controls.append(note); li.append(controls); ol.append(li);
  }
  box.append(ol);
  const actions = el('div', 'actions');
  if (!testSession.finished) {
    const finish = el('button', p.complete ? 'button' : 'button secondary', p.complete ? 'Finish session' : 'Finish early'); finish.type = 'button'; finish.id = 'ts-finish';
    finish.addEventListener('click', () => { testSession = { ...testSession, finished: Date.now() }; saveTestSession(); const kept = archiveSessionTimes(); sessionStatus = `Session finished: ${p.passed} passed, ${p.failed} failed, ${p.skipped} not applicable${p.total - p.recorded ? `, ${p.total - p.recorded} not recorded` : ''}.${kept ? ` Kept the times of ${kept} ${kept === 1 ? 'test' : 'tests'} for your next plans.` : ''}`; renderLaunch(); $('#ts-copy')?.focus(); });
    actions.append(finish);
  }
  const copy = el('button', testSession.finished ? 'button' : 'button secondary', 'Copy session results'); copy.type = 'button'; copy.id = 'ts-copy';
  copy.addEventListener('click', () => copySession(sessionSummary(testSession, launchPlan, launchRecords, { appendix: timingLines(sessionTimings(testSession, launchPlan, launchRecords)) }), 'Session results copied (results only, no notes). Share them, or the full test report, so the checklist evidence can be updated.'));
  const again = el('button', 'text-button', testSession.finished ? 'Plan another session' : 'Stop and plan again'); again.type = 'button';
  again.addEventListener('click', () => {
    if (!testSession.finished && p.recorded && !window.confirm('Stop this session? The results you recorded are kept.')) return;
    archiveSessionTimes();
    sessionDraft.minutes = testSession.minutes; sessionDraft.have = new Set(testSession.have); sessionDraft.mine = testSession.mine || sessionDraft.mine; testSession = null; saveTestSession();
    sessionStatus = 'Session closed. Your recorded results are kept.'; renderLaunch(); $('#ts-start')?.focus();
  });
  actions.append(copy, again); box.append(actions);
  if (testSession.finished && p.failed) box.append(el('p', 'hint', 'Failed tests come first in your next session, for a retest once the problem is fixed.'));
}
function renderTestSession() {
  const box = $('#test-session'); if (!box) return;
  const wasOpen = box.querySelector('.ts-out:not(.ts-times)')?.open, timesOpen = box.querySelector('#ts-times')?.open;
  box.replaceChildren();
  if (testSession) renderSessionRun(box); else renderSessionPlanner(box);
  const out = box.querySelector('.ts-out:not(.ts-times)'); if (out && wasOpen) out.open = true;
  const tbox = box.querySelector('#ts-times'); if (tbox && timesOpen) tbox.open = true;
  const status = el('p', 'status'); status.id = 'ts-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); status.textContent = sessionStatus; sessionStatus = '';
  box.append(status);
}
// Pilot go / no-go (Launch readiness): everything the workspace knows before the owner's written approval
// for the pilot (step pilot/approve), with a printable approval. Read-only; never approves or switches anything.
let pilotGateOpen = false, pilotGateStatus = '';
function currentPilotReadiness() {
  const emergency = session ? currentEmergencyPlan() : null;
  return pilotReadiness({
    plan: launchPlan, records: launchRecords, answers: decisionAnswers, drill, register: pilotRegister, mainnet: mainnetPolicy(), price: ethPrice,
    emergency, sheet: emergency ? sheetFreshness(emergencySaved, emergency.state, accessToday()) : null,
    access: accessSummary(accessReview, accessToday()), privacy: privacyAttention(privacyLog, localToday()),
    support: tallySummary(supportTally), rollback: rollbackLog, reliability: serviceLog,
  });
}
function pilotGateAction(action) {
  if (!action) return;
  if (action.kind === 'step') { selectTab('launch'); openStep(action.key); return; }
  if (action.kind === 'decision') { selectTab('launch'); openDecision(action.key); return; }
  if (action.kind === 'drill') { drillPreferred = 'pilot'; selectTab('launch'); renderDrill(); openDrill(); return; }
  if (action.kind === 'mainnet') { selectTab('wallet'); scrollToCard('#mainnet-card'); return; }
  if (action.kind === 'tokencheck') { selectTab('wallet'); scrollToCard('#tokencheck-card'); $('#tc-input')?.focus(); return; }
  if (action.kind === 'signcheck') { selectTab('wallet'); scrollToCard('#signcheck-card'); $('#sc-input')?.focus(); return; }
  if (action.kind === 'price') { checkPilotPrice(); return; }
  if (action.kind === 'reconcile') { selectTab('wallet'); scrollToCard('#portfolio-card'); return; }
  if (action.kind === 'wallet') { selectTab('wallet'); scrollToCard('#crypto-guide'); return; }
  if (action.kind === 'privacy') { openPrivacyRequest(privacyAttention(privacyLog, localToday()).next[0]?.id); return; }
  if (action.kind === 'access') { selectTab('security'); openAccessService(accessSummary(accessReview, accessToday()).attention[0]?.service.id); return; }
  if (action.kind === 'emergency') { openEmergencyPlan(); return; }
  if (action.kind === 'support') { selectTab('launch'); scrollToCard('#spb-tally'); return; }
  if (action.kind === 'rollback') { openRollback(); return; }
  if (action.kind === 'services') { selectTab('launch'); scrollToCard('#services'); return; }
  if (action.kind === 'failed') {
    const failed = nextActions(launchPlan, launchRecords, 200).find(a => a.failed);
    selectTab('launch'); if (failed) openStep(stepKey(failed.gate.id, failed.step.id));
  }
}
const PILOT_STATE = { ok: ['OK', 'is-ok'], warn: ['Look at', 'is-warn'], block: ['To finish', 'is-block'], info: ['Note', 'is-info'] };
const PILOT_GO = { price: 'Check at today’s price', step: 'Open the step', decision: 'Open the decision', drill: 'Open the practice run', mainnet: 'Open Real-money sending', reconcile: 'Open Portfolio & history', wallet: 'Open Crypto tools', privacy: 'Open the request', access: 'Open the access review', emergency: 'Open the emergency plan', support: 'Open the support requests', rollback: 'Open the rollback record', services: 'Open Your services', failed: 'Open the failed test' };
async function checkPilotPrice() {
  if (!session) { setText('#pg-status', 'Sign in to read the ETH price.'); return; }
  const expected = generation; setText('#pg-status', 'Reading the ETH price…');
  try {
    const p = await readEthPrice(); if (expected !== generation) return;
    pilotGateOpen = true; pilotGateStatus = `ETH price read: ${dollars(p.usd)}${p.source ? ` from ${p.source}` : ''}. The ETH limit check below uses it; it is kept in this page only.`;
  } catch (error) { if (expected !== generation) return; pilotGateStatus = notDeployed(error) ? SERVER_UPDATE : errorMessage(error); }
  renderPilotGate();
}
function pilotApprovalText() { return approvalMarkdown(currentPilotReadiness(), { plan: launchPlan, answers: decisionAnswers, mainnet: mainnetPolicy(), price: ethPrice }); }
function renderPilotGate() {
  scheduleGuide();
  const box = document.getElementById('pilot-gate'); if (!box) return;
  const r = currentPilotReadiness();
  box.replaceChildren();
  const head = el('div', 'lo-head');
  head.append(el('h3', '', 'Pilot go / no-go'), el('p', 'hint', 'Before you give written approval to open FYNX to a small pilot group, this gathers what the workspace knows: the steps the approval waits for, whether your pilot limits fit the wallet, the rollback practice and anything overdue. It reads this browser only and never approves or switches anything on.'));
  box.append(head);
  const line = el('p', `pg-headline is-${r.verdict}`, r.headline); line.setAttribute('role', 'status'); box.append(line);
  const stats = el('p', 'pg-counts');
  stats.append(el('span', 'pg-count is-ok', `${r.ok} OK`), el('span', 'pg-count is-block', `${r.blockers} to finish`), el('span', 'pg-count is-warn', `${r.warnings} to look at`));
  box.append(stats);
  const det = el('details', 'ts-out pg-details'); det.open = pilotGateOpen;
  det.addEventListener('toggle', () => { pilotGateOpen = det.open; });
  det.append(el('summary', '', `Show all ${r.checks.length} checks`));
  for (const [id, label] of PILOT_GROUPS) {
    const rows = r.checks.filter(c => c.group === id); if (!rows.length) continue;
    det.append(el('h4', 'pg-group', label));
    const ul = el('ul', 'pg-list');
    for (const c of rows) {
      const [word, cls] = PILOT_STATE[c.state];
      const li = el('li', `pg-row ${cls}`), badge = el('span', 'pg-badge', word), body = el('div', 'pg-body');
      body.append(el('strong', 'pg-title', c.title), el('span', 'pg-detail', c.detail));
      li.append(badge, body);
      if (c.action && c.state !== 'ok') { const b = el('button', 'text-button pg-go', PILOT_GO[c.action.kind] || 'Open'); b.type = 'button'; b.setAttribute('aria-label', `${PILOT_GO[c.action.kind] || 'Open'}: ${c.title}`); b.addEventListener('click', () => pilotGateAction(c.action)); li.append(b); }
      ul.append(li);
    }
    det.append(ul);
  }
  box.append(det);
  const actions = el('div', 'od-actions');
  const copy = el('button', 'button secondary', r.verdict === 'blocked' ? 'Copy approval draft' : 'Copy approval to sign'); copy.type = 'button';
  const dl = el('button', 'button secondary', 'Download approval'); dl.type = 'button';
  const prev = el('details', 'ts-out pg-preview'); prev.append(el('summary', '', 'Preview the approval'));
  const pre = el('pre', 'pg-pre'); prev.addEventListener('toggle', () => { if (prev.open) pre.textContent = pilotApprovalText(); }); prev.append(pre);
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(pilotApprovalText()); pilotGateStatus = r.verdict === 'blocked' ? 'Approval draft copied. It says it is not ready to sign until every check is finished.' : 'Approval copied. Print or paste it, sign it, then record the approval step as Passed with the date.'; }
    catch { pilotGateStatus = 'Copying was blocked by the browser. Use Download approval instead.'; }
    setText('#pg-status', pilotGateStatus); pilotGateStatus = '';
  });
  dl.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([pilotApprovalText()], { type: 'text/markdown' })), a = document.createElement('a');
    a.href = url; a.download = `fynx-pilot-approval-${new Date().toISOString().slice(0, 10)}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    setText('#pg-status', 'Approval downloaded. It holds your pilot decisions, the checks and a signature line; no addresses or keys.');
  });
  const approve = el('button', 'text-button', 'Open the approval step'); approve.type = 'button'; approve.addEventListener('click', () => openStep('pilot/approve'));
  actions.append(copy, dl, approve);
  box.append(actions, prev);
  const status = el('p', 'status ld-status'); status.id = 'pg-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); status.textContent = pilotGateStatus; pilotGateStatus = '';
  box.append(status);
}
// Pilot support playbook (Launch readiness): ready replies for pilot customers, filled in with the owner's
// support and limit decisions, and a finder for a pasted message. The pasted text lives in this page only.
const spbOpen = new Set();
function playbookContext() { return supportContext(decisionAnswers); }
function spbStatus(text) { setText('#spb-status', text); }
async function spbCopy(text, done) {
  try { await navigator.clipboard.writeText(text); spbStatus(done); } catch { spbStatus('Copying was blocked by the browser. Select the text and copy it yourself, or use Download playbook.'); }
}
function spbAction(action, found = {}) {
  if (action.kind === 'lookup') {
    selectTab('wallet'); const input = $('#lookup-hash'); if (found.hash) input.value = found.hash;
    input.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); input.focus({ preventScroll: true });
    setText('#lookup-status', found.hash ? 'Transaction ID filled in from the customer message. Choose the network the customer named above, then press Check transaction.' : 'Paste the customer’s transaction ID, choose their network above, then press Check transaction.');
    return;
  }
  if (action.kind === 'queue') {
    selectTab('wallet'); const input = $('#queue-wallet'); if (found.address) input.value = found.address;
    input.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); input.focus({ preventScroll: true });
    return;
  }
  if (action.kind === 'txcheck') {
    selectTab('wallet'); scrollToCard('#txcheck-card');
    if (found.hash) $('#xc-input').value = found.hash;
    if (found.address) $('#xc-wallet').value = found.address;
    $('#xc-input').focus({ preventScroll: true });
    setText('#xc-status', found.hash || found.address ? 'Filled in from the customer message. Switch your wallet to the customer’s network, then press Check transaction.' : 'Paste the customer’s transaction ID and their wallet address, switch your wallet to their network, then press Check transaction.');
    return;
  }
  if (action.kind === 'signcheck') { selectTab('wallet'); scrollToCard('#signcheck-card'); $('#sc-input')?.focus({ preventScroll: true }); return; }
  if (action.kind === 'tokencheck') { selectTab('wallet'); scrollToCard('#tokencheck-card'); $('#tc-input')?.focus({ preventScroll: true }); return; }
  if (action.kind === 'reconcile') { selectTab('wallet'); scrollToCard('#portfolio-card'); return; }
  if (action.kind === 'mainnet') { selectTab('wallet'); scrollToCard('#mainnet-card'); return; }
  if (action.kind === 'privacy') { goTo('registrations', '#wl-requests'); const d = $('#pr-received'); if (d && !d.value) d.value = localToday(); d?.focus(); return; }
  if (action.kind === 'decision') { selectTab('launch'); openDecision(action.key); }
}
function spbActions(situation, ctx, found = {}) {
  const row = el('div', 'spb-actions');
  const copy = el('button', 'button secondary', 'Copy reply'); copy.type = 'button'; copy.setAttribute('aria-label', `Copy reply: ${situation.title}`);
  copy.addEventListener('click', () => spbCopy(replyText(situation, ctx), `Reply copied: ${situation.title}. Read it once more, then send it yourself from the support inbox.`));
  const log = el('button', 'text-button spb-log', 'Log this request'); log.type = 'button'; log.setAttribute('aria-label', `Log this request: ${situation.title}`);
  log.addEventListener('click', () => logSupportRequest(situation.id));
  row.append(copy, log);
  for (const a of situation.actions) {
    if (a.kind === 'doc') { const link = el('a', 'text-button', a.label); link.href = LINKS[a.link]; link.target = '_blank'; link.rel = 'noopener noreferrer'; row.append(link); continue; }
    const b = el('button', 'text-button', a.label); b.type = 'button'; b.addEventListener('click', () => spbAction(a, found)); row.append(b);
  }
  return row;
}
function spbSituation(situation, ctx) {
  const det = el('details', `spb-item is-${situation.urgency}`); det.dataset.situation = situation.id; det.open = spbOpen.has(situation.id);
  det.addEventListener('toggle', () => { if (det.open) spbOpen.add(situation.id); else spbOpen.delete(situation.id); });
  const sum = el('summary', 'spb-sum');
  sum.append(el('span', `spb-badge is-${situation.urgency}`, URGENCY[situation.urgency].label), el('span', 'spb-name', situation.title), el('span', 'spb-time', replyTarget(situation, ctx)));
  det.append(sum);
  const body = el('div', 'spb-body');
  if (situation.ask.length) { body.append(el('h4', '', 'Ask for')); const ul = el('ul', 'spb-points'); for (const a of situation.ask) ul.append(el('li', '', a)); body.append(ul); }
  body.append(el('h4', '', 'Check')); const ul = el('ul', 'spb-points'); for (const c of situation.check) ul.append(el('li', '', c)); body.append(ul);
  if (situation.escalate) body.append(el('p', `spb-escalate${situation.rollback ? ' is-rollback' : ''}`, `${situation.rollback ? 'Rollback trigger: ' : 'Escalate: '}${situation.escalate}`));
  body.append(el('h4', '', 'Reply'), el('pre', 'spb-reply', replyText(situation, ctx)), spbActions(situation, ctx));
  det.append(body);
  return det;
}
function openSituation(id) {
  spbOpen.add(id); const all = $('#spb-all'); all.open = true; renderSupportPlaybook();
  const item = document.querySelector(`#spb-list [data-situation="${CSS.escape(id)}"]`); if (!item) return;
  item.open = true; item.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); item.querySelector('summary')?.focus({ preventScroll: true });
}
function renderSupportMatches() {
  const box = document.getElementById('spb-matches'); if (!box) return;
  box.replaceChildren();
  const text = $('#spb-message').value, r = matchMessage(text), ctx = playbookContext();
  if (r.empty) return;
  if (r.secret) {
    const warn = el('div', 'spb-secret'); warn.setAttribute('role', 'alert');
    warn.append(el('strong', '', 'This message may contain a recovery phrase or private key.'), el('span', '', ' Do not copy or forward it. Use the answer below, then delete the email from the inbox and empty the trash.'));
    const clear = el('button', 'text-button', 'Clear the box now'); clear.type = 'button'; clear.addEventListener('click', clearSupportFinder); warn.append(clear);
    box.append(warn);
  }
  const found = { hash: r.hashes[0] || '', address: r.addresses[0] || '' };
  if (found.hash || found.address) {
    const p = el('p', 'spb-found');
    if (found.hash) { const b = el('button', 'text-button', `Look up ${found.hash.slice(0, 10)}…${found.hash.slice(-6)} in Track confirmation ↗`); b.type = 'button'; b.addEventListener('click', () => spbAction({ kind: 'lookup' }, found)); p.append(b); }
    if (found.address) { const b = el('button', 'text-button', `Check the numbers of wallet ${found.address.slice(0, 8)}…${found.address.slice(-4)} ↗`); b.type = 'button'; b.addEventListener('click', () => spbAction({ kind: 'queue' }, found)); p.append(b); }
    box.append(p);
  }
  if (!r.matches.length) { box.append(el('p', 'hint', 'No ready answer fits this message. Open All answers below, or reply yourself following the rules in the playbook.')); return; }
  box.append(el('p', 'spb-lead', r.matches.length === 1 ? 'Best answer:' : `Best answers (${r.matches.length}), most likely first:`));
  for (const [i, m] of r.matches.entries()) {
    const s = m.situation, card = el('div', `spb-match is-${s.urgency}`);
    const head = el('p', 'spb-match-head'); head.append(el('span', `spb-badge is-${s.urgency}`, URGENCY[s.urgency].label), el('strong', '', s.title));
    card.append(head, el('p', 'spb-time', replyTarget(s, ctx)));
    if (i === 0) card.append(el('pre', 'spb-reply', replyText(s, ctx)));
    const row = spbActions(s, ctx, found);
    const more = el('button', 'text-button', 'Open the full answer'); more.type = 'button'; more.addEventListener('click', () => openSituation(s.id)); row.append(more);
    card.append(row); box.append(card);
  }
}
function clearSupportFinder() {
  const t = document.getElementById('spb-message'); if (!t) return;
  t.value = ''; $('#spb-matches').replaceChildren(); spbStatus('');
}
function renderSupportPlaybook() {
  const who = document.getElementById('spb-who'); if (!who) return;
  const ctx = playbookContext();
  who.replaceChildren();
  const facts = el('ul', 'spb-facts');
  const fact = (label, value) => { const li = el('li', value ? '' : 'is-missing'); li.append(el('span', '', label), el('strong', '', value || 'Not decided yet')); facts.append(li); };
  fact('Who answers', ctx.who); fact('First reply within', ctx.reply); fact('Support hours', ctx.hours); fact('Pilot limit per transfer', ctx.perTx);
  who.append(facts);
  for (const m of ctx.missing) {
    const p = el('p', 'spb-missing'); p.append(el('span', '', `Decide “${m.title}” for ${m.why}. `));
    const b = el('button', 'text-button', 'Open the decision'); b.type = 'button'; b.setAttribute('aria-label', `Open the decision: ${m.title}`); b.addEventListener('click', () => spbAction({ kind: 'decision', key: m.key })); p.append(b);
    who.append(p);
  }
  const list = $('#spb-list'); list.replaceChildren();
  for (const s of [...SITUATIONS].sort((a, b) => URGENCY[a.urgency].order - URGENCY[b.urgency].order)) list.append(spbSituation(s, ctx));
  setText('#spb-all-summary', `All ${SITUATIONS.length} answers`);
  if ($('#spb-preview').open) $('#spb-pre').textContent = playbookMarkdown(ctx);
  if ($('#spb-message').value.trim()) renderSupportMatches();
}
$('#spb-find').addEventListener('click', () => { renderSupportMatches(); if (!$('#spb-message').value.trim()) { spbStatus('Paste a customer message first.'); $('#spb-message').focus(); } else spbStatus(''); });
let spbTimer = 0;
$('#spb-message').addEventListener('input', () => { clearTimeout(spbTimer); spbTimer = setTimeout(renderSupportMatches, 250); });
$('#spb-clear').addEventListener('click', () => { clearSupportFinder(); $('#spb-message').focus(); });
$('#spb-preview').addEventListener('toggle', () => { if ($('#spb-preview').open) $('#spb-pre').textContent = playbookMarkdown(playbookContext()); });
$('#spb-copy').addEventListener('click', () => spbCopy(playbookMarkdown(playbookContext()), 'Playbook copied. Share it with whoever answers pilot support; it holds no customer data.'));
$('#spb-download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([playbookMarkdown(playbookContext())], { type: 'text/markdown;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-pilot-support-playbook-${localToday()}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  spbStatus('Playbook downloaded. It holds your support decisions and the ready replies; no customer data.');
});
function renderLaunchFilters() {
  const nav = $('#launch-filters'); nav.replaceChildren();
  for (const key of Object.keys(groupLabels)) {
    const count = key === 'all' ? launchPlan.items.length : launchPlan.items.filter(i => groupOf(i.status) === key).length;
    const b = el('button', 'launch-chip', `${groupLabels[key]} (${count})`); b.type = 'button'; b.setAttribute('aria-pressed', String(launchFilter === key));
    b.addEventListener('click', () => { launchFilter = key; renderLaunch(); }); nav.append(b);
  }
}
// Support requests during the pilot: the kind of request and the time only, kept in this browser.
// Spots the rollback rule "same complaint from two pilot users within a day" and feeds Pilot go / no-go.
let tallyLast = null;
function afterTallyChange(status) { saveSupportTally(); if (status) tallyStatus = tallyStatus || status; renderSupportTally(); renderPilotGate(); renderTodayBrief(); }
function logSupportRequest(id) {
  const before = supportTally.entries.length;
  supportTally = logRequest(supportTally, { situation: id });
  if (supportTally.entries.length === before) return;
  tallyLast = supportTally.entries[supportTally.entries.length - 1].id;
  afterTallyChange(`Logged: ${SITUATIONS.find(s => s.id === id).title}. Only the kind of request and the time are kept.`);
  spbStatus('Request logged in “Support requests during the pilot” below.');
}
function tallyTime(ms) { return new Date(ms).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
function renderSupportTally() {
  const box = document.getElementById('spb-tally'); if (!box) return;
  const sum = tallySummary(supportTally);
  box.replaceChildren();
  const head = el('div', 'spt-head');
  head.append(el('h4', '', 'Support requests during the pilot'), el('span', `launch-mark${sum.stop ? ' is-stop' : sum.check ? ' is-check' : ''}`, sum.total ? `${sum.last24} today · ${sum.last7} this week` : 'None logged'));
  box.append(head, el('p', 'hint', 'Each time a pilot customer writes in, press Log this request on the answer you used. Only the kind of request and the time are kept in this browser: no names, emails, addresses or message text. Two pilot users with the same complaint within a day is a rollback trigger, and it shows up here and in Pilot go / no-go.'));
  if (tallyLast) {
    const last = supportTally.entries.find(e => e.id === tallyLast);
    if (last) {
      const undo = el('div', 'spt-last'); undo.append(el('span', '', `Just logged: ${SITUATIONS.find(s => s.id === last.situation).title}.`));
      const again = el('label', 'spt-again'), cb = el('input'); cb.type = 'checkbox'; cb.checked = last.again;
      cb.addEventListener('change', () => { supportTally = setAgain(supportTally, last.id, cb.checked); afterTallyChange(cb.checked ? 'Marked as a follow-up from someone already counted; it does not count as a second user.' : 'Counted as a new person.'); });
      again.append(cb, el('span', '', 'Same person as an earlier request (a follow-up)'));
      const u = el('button', 'text-button', 'Undo'); u.type = 'button'; u.addEventListener('click', () => { supportTally = removeTallyRequest(supportTally, last.id); tallyLast = null; afterTallyChange('Removed the request you just logged.'); });
      undo.append(again, u); box.append(undo);
    } else tallyLast = null;
  }
  for (const a of sum.alerts) {
    const div = el('div', `spt-alert is-${a.level}`); if (a.level === 'stop') div.setAttribute('role', 'alert');
    div.append(el('strong', '', a.level === 'stop' ? 'Rollback trigger' : 'To explain'), el('span', '', ` ${a.text}`));
    const row = el('div', 'spb-actions');
    const ex = el('button', 'text-button', 'Mark as explained'); ex.type = 'button'; ex.setAttribute('aria-label', `Mark as explained: ${a.situation.title}`);
    ex.addEventListener('click', () => { supportTally = markExplained(supportTally, a.situation.id); afterTallyChange(`Marked as explained: ${a.situation.title}. A new request of this kind raises it again.`); });
    const open = el('button', 'text-button', 'Open the answer'); open.type = 'button'; open.addEventListener('click', () => openSituation(a.situation.id));
    const plan = el('a', 'text-button', 'When to roll back ↗'); plan.href = LINKS.rollback; plan.target = '_blank'; plan.rel = 'noopener noreferrer';
    row.append(ex, open, plan);
    if (a.level === 'stop') { const rb = el('button', 'text-button', rollbackLog.current ? 'Open the rollback record' : 'Start a rollback record'); rb.type = 'button'; rb.addEventListener('click', () => openRollback('support')); row.append(rb); }
    div.append(row); box.append(div);
  }
  if (sum.total) {
    const days = el('div', 'spt-days'); days.setAttribute('role', 'img');
    days.setAttribute('aria-label', `Requests per day, last 7 days (UTC): ${sum.days.map(d => `${d.day.slice(5)} ${d.count}`).join(', ')}`);
    const top = Math.max(1, ...sum.days.map(d => d.count));
    for (const d of sum.days) {
      const col = el('div', 'spt-day'), bar = el('span', 'spt-bar'); bar.style.height = `${Math.round((d.count / top) * 100)}%`;
      const wrap = el('span', 'spt-barwrap'); wrap.append(bar);
      col.append(el('span', 'spt-n', String(d.count)), wrap, el('span', 'spt-d', d.day.slice(5))); days.append(col);
    }
    box.append(days);
    const table = el('table', 'spt-table'), thead = el('thead'), tr = el('tr');
    for (const h of ['Request', '24 h', '7 days', 'All']) tr.append(el('th', '', h));
    thead.append(tr); table.append(thead);
    const tbody = el('tbody');
    for (const r of sum.rows) {
      const row = el('tr'), name = el('td'); name.append(el('span', `spb-badge is-${r.situation.urgency}`, URGENCY[r.situation.urgency].label), el('span', 'spt-name', r.situation.title));
      row.append(name, el('td', '', String(r.last24)), el('td', '', String(r.last7)), el('td', '', String(r.total))); tbody.append(row);
    }
    table.append(tbody);
    const scroll = el('div', 'spt-scroll'); scroll.append(table); box.append(scroll);
    const det = el('details', 'ts-out spt-recent'); det.append(el('summary', '', `Latest ${sum.recent.length} logged`));
    const ul = el('ul', 'spt-list');
    for (const e of sum.recent) {
      const li = el('li'); li.append(el('span', 'spt-when', tallyTime(e.at)), el('span', 'spt-name', `${e.title}${e.again ? ' (follow-up)' : ''}`));
      const rm = el('button', 'text-button', 'Remove'); rm.type = 'button'; rm.setAttribute('aria-label', `Remove: ${e.title}, ${tallyTime(e.at)}`);
      rm.addEventListener('click', () => { supportTally = removeTallyRequest(supportTally, e.id); if (tallyLast === e.id) tallyLast = null; afterTallyChange('Request removed from the tally.'); });
      li.append(rm); ul.append(li);
    }
    det.append(ul); box.append(det);
    const actions = el('div', 'od-actions');
    const copy = el('button', 'button secondary', 'Copy support summary'); copy.type = 'button';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(tallyMarkdown(tallySummary(supportTally))); setText('#spt-status', 'Summary copied. Counts only: keep it with the pilot records.'); } catch { setText('#spt-status', 'Copying was blocked by the browser.'); } });
    const clear = el('button', 'text-button', 'Clear the tally'); clear.type = 'button';
    clear.addEventListener('click', () => { if (!confirm('Clear every logged support request in this browser? Copy the summary first if you need it for the pilot records.')) return; supportTally = clearTally(supportTally); tallyLast = null; afterTallyChange('Tally cleared. The cleared requests stay cleared when you bring in a report from another device.'); });
    actions.append(copy, clear); box.append(actions);
  }
  const status = el('p', 'status'); status.id = 'spt-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); status.textContent = tallyStatus; tallyStatus = '';
  box.append(status);
}
// Rollback record (Launch readiness): the UTC time of each rollback step while a real rollback or a practice of
// one is under way, the reopening conditions and how it ended. Kept in this browser; never switches anything.
let rollbackStatus = '', rollbackPreset = '';
const RB_PLACES = {
  mainnet: ['Open Real-money sending', () => { selectTab('wallet'); scrollToCard('#mainnet-card'); }],
  support: ['Open the support playbook', () => goTo('launch', '#support-playbook')],
  reconcile: ['Open Portfolio & history', () => { selectTab('wallet'); scrollToCard('#portfolio-card'); }],
};
const RB_RELEASE = 'https://github.com/elhamamini1/FYNX-Wallet/blob/main/docs/RELEASE-PROCESS.md#backend-changes-and-rollback';
const RB_PLAN = 'https://github.com/elhamamini1/FYNX-Wallet/blob/main/docs/PILOT-ROLLBACK.md#roll-back-step-by-step';
function saveRollbackLog() {
  try { if (rollbackLog.current || rollbackLog.past.length) localStorage.setItem(ROLLBACK_KEY, JSON.stringify(rollbackLog)); else localStorage.removeItem(ROLLBACK_KEY); } catch { /* storage blocked: the record still works on this page */ }
}
function afterRollbackChange(status, focus = '') {
  saveRollbackLog(); if (status) rollbackStatus = status;
  renderRollbackLog(); renderPilotGate(); renderTodayBrief(); renderLaunchDates();
  if (focus) { const n = document.querySelector(focus); if (n) { if (!n.matches('button, input, select, textarea')) n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: true }); } }
}
function openRollback(trigger = '') {
  if (trigger && !rollbackLog.current) rollbackPreset = trigger;
  renderRollbackLog(); goTo('launch', '#rollback-log');
}
const rbClock = ms => { const d = new Date(ms); return `${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${d.toISOString().slice(11, 16)} UTC)`; };
const rbProblem = p => (p === 'secret' ? 'That looks like a recovery phrase or key, so it was not saved. Never type one into any website.' : p);
function rollbackDownload(run) {
  const url = URL.createObjectURL(new Blob([rollbackMarkdown(run)], { type: 'text/markdown' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-${run.practice ? 'rollback-practice' : 'rollback'}-${new Date(run.startedAt).toISOString().slice(0, 10)}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function rollbackCopyButtons(run, label = 'record') {
  const copy = el('button', 'button secondary', `Copy ${label}`); copy.type = 'button';
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(rollbackMarkdown(run)); setText('#rbl-status', 'Record copied. Keep it with the reconciliation reports.'); } catch { setText('#rbl-status', 'Copying was blocked by the browser. Use Download instead.'); } });
  const dl = el('button', 'button secondary', `Download ${label}`); dl.type = 'button';
  dl.addEventListener('click', () => { rollbackDownload(run); setText('#rbl-status', 'Record downloaded: times, step names and your notes only; no keys, addresses or customer details.'); });
  return [copy, dl];
}
function rollbackStartForm() {
  const form = el('div', 'rbl-start');
  const kind = el('fieldset', 'rbl-kind'); kind.append(el('legend', '', 'What is this?'));
  for (const [value, text, hint] of [['practice', 'A practice', 'Walk through the seven steps once with someone, before the pilot.'], ['real', 'A real rollback', 'Something in “When to roll back” happened during the pilot.']]) {
    const lab = el('label', 'rbl-radio'), r = el('input'); r.type = 'radio'; r.name = 'rbl-kind'; r.value = value; r.checked = rollbackPreset ? value === 'real' : value === 'practice';
    const txt = el('span'); txt.append(el('strong', '', text), el('span', 'muted', ` ${hint}`)); lab.append(r, txt); kind.append(lab);
  }
  const tl = el('label', 'rbl-field'); tl.append(el('span', '', 'Why'));
  const sel = el('select'); sel.id = 'rbl-trigger';
  for (const t of TRIGGERS) { const o = el('option', '', t.title); o.value = t.id; sel.append(o); }
  if (rollbackPreset) sel.value = rollbackPreset;
  tl.append(sel);
  const nl = el('label', 'rbl-field'); nl.append(el('span', '', 'Short note (optional)'));
  const note = el('input'); note.type = 'text'; note.id = 'rbl-note'; note.maxLength = MAX_NOTE; note.autocomplete = 'off'; note.spellcheck = false; note.placeholder = 'For example: practice with Sam, or which complaint';
  nl.append(note);
  const start = el('button', 'button', 'Start the record'); start.type = 'button'; start.id = 'rbl-begin';
  start.addEventListener('click', () => {
    const practice = form.querySelector('input[name="rbl-kind"]:checked')?.value !== 'real';
    if (!practice && !confirm('Start a real rollback record? Today and Pilot go / no-go will show the pilot as stopped until you close it. Nothing is switched off by this button: do step 1 yourself in Real-money sending.')) return;
    const r = startRollback(rollbackLog, { trigger: sel.value, practice, note: note.value });
    if (r.problem) { if (r.problem === 'secret') note.value = ''; setText('#rbl-status', rbProblem(r.problem)); return; }
    rollbackLog = r.log; rollbackPreset = '';
    afterRollbackChange(practice ? 'Practice record started. Press Done now as you walk through each step.' : 'Rollback record started. Do step 1 now: turn off real-money sending.', '#rbl-steps');
  });
  form.append(kind, tl, nl, el('div', 'actions'));
  form.lastChild.append(start);
  return form;
}
function rollbackStepRow(run, step, index, p) {
  const e = run.steps[step.id], isNext = p.next?.id === step.id;
  const li = el('li', `rbl-step${e ? (e.skip ? ' is-skip' : ' is-done') : isNext ? ' is-next' : ''}`); li.dataset.rbStep = step.id;
  const top = el('div', 'rbl-step-top');
  top.append(el('span', 'rbl-num', String(index + 1)), el('strong', 'rbl-step-title', step.title),
    el('span', `launch-mark${e && !e.skip ? ' is-ok' : ''}`, e ? (e.skip ? 'Not needed' : `Done ${rbClock(e.at)}`) : isNext ? 'Next' : 'To do'));
  li.append(top, el('p', 'hint rbl-how', step.how));
  if (step.id === 'reopen' && !run.practice) {
    const box = el('div', 'rbl-checks');
    for (const c of REOPEN_CHECKS) {
      const lab = el('label', 'rbl-check'), cb = el('input'); cb.type = 'checkbox'; cb.checked = !!run.checks[c.id]; cb.dataset.rbCheck = c.id;
      cb.addEventListener('change', () => { rollbackLog = setCheck(rollbackLog, c.id, cb.checked); afterRollbackChange(cb.checked ? `Ticked: ${c.title}.` : `Unticked: ${c.title}.`, `[data-rb-check="${c.id}"]`); });
      lab.append(cb, el('span', '', c.title)); box.append(lab);
    }
    li.append(box);
  }
  const row = el('div', 'rbl-actions');
  if (!e) {
    const done = el('button', isNext ? 'button' : 'button secondary', run.practice ? 'Walked through' : 'Done now'); done.type = 'button'; done.setAttribute('aria-label', `${run.practice ? 'Walked through' : 'Done now'}: ${step.title}`);
    done.addEventListener('click', () => { const r = markStep(rollbackLog, step.id, { note: note.value }); if (r.problem) { setText('#rbl-status', rbProblem(r.problem)); if (r.problem === 'secret') note.value = ''; return; } rollbackLog = r.log; afterRollbackChange(`Step ${index + 1} recorded at ${rbClock(Date.now())}.`, `[data-rb-step="${step.id}"] .rbl-undo`); });
    row.append(done);
    if (step.optional) {
      const skip = el('button', 'text-button', 'Not needed'); skip.type = 'button'; skip.setAttribute('aria-label', `Not needed: ${step.title}`);
      skip.addEventListener('click', () => { const r = markStep(rollbackLog, step.id, { skip: true, note: note.value }); if (r.problem) { setText('#rbl-status', rbProblem(r.problem)); return; } rollbackLog = r.log; afterRollbackChange(`Step ${index + 1} marked as not needed.`, `[data-rb-step="${step.id}"] .rbl-undo`); });
      row.append(skip);
    }
  } else {
    const undo = el('button', 'text-button rbl-undo', 'Undo'); undo.type = 'button'; undo.setAttribute('aria-label', `Undo: ${step.title}`);
    undo.addEventListener('click', () => { rollbackLog = unmarkStep(rollbackLog, step.id); afterRollbackChange(`Step ${index + 1} is open again.`, `[data-rb-step="${step.id}"] button`); });
    row.append(undo);
  }
  const place = RB_PLACES[step.place];
  if (place) { const go = el('button', 'text-button', place[0]); go.type = 'button'; go.addEventListener('click', place[1]); row.append(go); }
  else if (step.place === 'release') { const a = el('a', 'text-button', 'Release and rollback steps ↗'); a.href = RB_RELEASE; a.target = '_blank'; a.rel = 'noopener noreferrer'; row.append(a); }
  const note = el('input', 'rbl-step-note'); note.type = 'text'; note.maxLength = MAX_NOTE; note.autocomplete = 'off'; note.spellcheck = false; note.value = e?.note || '';
  note.placeholder = 'Note (optional)'; note.setAttribute('aria-label', `Note for step ${index + 1}: ${step.title}`);
  if (e) note.addEventListener('change', () => { const r = markStep(rollbackLog, step.id, { skip: !!e.skip, note: note.value }); if (r.problem) { note.value = e.note || ''; setText('#rbl-status', rbProblem(r.problem)); return; } rollbackLog = r.log; saveRollbackLog(); setText('#rbl-status', 'Note saved.'); });
  li.append(row, note);
  return li;
}
function renderRollbackLog() {
  const box = document.getElementById('rollback-log'); if (!box) return;
  const wasOpen = box.querySelector('.rbl-past')?.open;
  const run = rollbackLog.current, p = rollbackProgress(run);
  box.replaceChildren();
  const head = el('div', 'lo-head rbl-head'), h = el('h3', '', 'Rollback record'); h.id = 'rbl-title';
  const mark = el('span', `launch-mark${run && !run.practice ? ' is-stop' : ''}`, run ? `${run.practice ? 'Practice' : 'Under way'} · ${p.done} of ${p.total}` : 'None open');
  const top = el('div', 'spt-head'); top.append(h, mark);
  head.append(top, el('p', 'hint', 'Write down the time of each rollback step as you do it, the way the rollback plan asks, then keep the record with the reconciliation reports. Use it once as a practice before the pilot. Nothing here switches anything off or on: each step says where to do it. Kept in this browser only.'));
  box.append(head);
  if (!run) box.append(rollbackStartForm());
  else {
    const sum = el('div', `rbl-summary${run.practice ? '' : ' is-real'}`); if (!run.practice && !run.steps.stop) sum.setAttribute('role', 'alert');
    const trig = TRIGGERS.find(t => t.id === run.trigger).title;
    sum.append(el('strong', '', run.practice ? 'Practice under way' : 'Rollback under way'),
      el('span', '', ` Started ${rbClock(run.startedAt)} · ${trig}${run.note ? ` · ${run.note}` : ''}. `),
      el('span', 'rbl-elapsed', `${rbDuration(p.minutes)} so far${p.stopMinutes !== null ? `; transfers stopped after ${rbDuration(p.stopMinutes)}` : ''}.`));
    box.append(sum);
    const list = el('ol', 'rbl-steps'); list.id = 'rbl-steps'; list.setAttribute('aria-label', 'Rollback steps');
    STEPS.forEach((s, i) => list.append(rollbackStepRow(run, s, i, p)));
    box.append(list);
    const close = el('div', 'rbl-close'); close.append(el('h4', '', 'Close the record'));
    for (const o of closeOptions(run)) {
      const wrap = el('div', 'rbl-close-row'), b = el('button', o.outcome === 'cancelled' ? 'text-button' : 'button secondary', o.outcome === 'cancelled' ? 'Discard (started by mistake)' : OUTCOMES[o.outcome]); b.type = 'button'; b.disabled = !o.ok;
      b.addEventListener('click', () => {
        if (o.outcome === 'reopened' && !confirm('Close the record as reopened? Turn real-money sending back on yourself in Real-money sending; this button does not.')) return;
        const r = closeRollback(rollbackLog, { outcome: o.outcome }); if (r.problem) { setText('#rbl-status', r.problem); return; }
        rollbackLog = r.log;
        afterRollbackChange(o.outcome === 'cancelled' ? 'Record discarded.' : `Record closed: ${OUTCOMES[o.outcome]}. Copy or download it below for the pilot records.`, '#rbl-title');
      });
      wrap.append(b); if (o.why) wrap.append(el('span', 'muted', o.why)); close.append(wrap);
    }
    const actions = el('div', 'od-actions'); actions.append(...rollbackCopyButtons(run));
    const plan = el('a', 'text-button', 'Rollback plan ↗'); plan.href = RB_PLAN; plan.target = '_blank'; plan.rel = 'noopener noreferrer'; actions.append(plan);
    box.append(close, actions);
  }
  if (rollbackLog.past.length) {
    const det = el('details', 'ts-out rbl-past'); det.open = !!wasOpen; det.append(el('summary', '', `Earlier records (${rollbackLog.past.length})`));
    const ul = el('ul', 'rbl-past-list');
    for (const r of rollbackLog.past) {
      const pr = rollbackProgress(r), li = el('li');
      li.append(el('span', 'rbl-past-when', new Date(r.startedAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'),
        el('span', 'rbl-past-what', `${r.practice ? 'Practice' : 'Rollback'} · ${OUTCOMES[r.outcome]} · ${rbDuration(pr.minutes)}${pr.stopMinutes !== null ? ` · stopped after ${rbDuration(pr.stopMinutes)}` : ''}`));
      const row = el('div', 'rbl-actions'); row.append(...rollbackCopyButtons(r, 'record').map(b => { b.className = 'text-button'; return b; }));
      const rm = el('button', 'text-button', 'Remove'); rm.type = 'button'; rm.setAttribute('aria-label', `Remove the record from ${new Date(r.startedAt).toISOString().slice(0, 10)}`);
      rm.addEventListener('click', () => { if (!confirm('Remove this record from this browser? Copy or download it first if you need it.')) return; rollbackLog = removePast(rollbackLog, r.id); afterRollbackChange('Record removed from this browser.', '#rbl-title'); });
      row.append(rm); li.append(row); ul.append(li);
    }
    det.append(ul); box.append(det);
  }
  const status = el('p', 'status'); status.id = 'rbl-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); status.textContent = rollbackStatus; rollbackStatus = '';
  box.append(status);
}
// Keep "… so far" current without re-drawing (and losing a half-typed note).
setInterval(() => {
  const run = rollbackLog.current, span = document.querySelector('#rollback-log .rbl-elapsed'); if (!run || !span) return;
  const p = rollbackProgress(run); span.textContent = `${rbDuration(p.minutes)} so far${p.stopMinutes !== null ? `; transfers stopped after ${rbDuration(p.stopMinutes)}` : ''}.`;
}, 60000);
function recordStep(gate, step, patch) {
  const key = stepKey(gate.id, step.id), prev = launchRecords[key] || { result: '', note: '', at: 0 };
  const next = { ...prev, ...patch, at: Date.now() };
  if (!next.result && !next.note) delete launchRecords[key]; else launchRecords[key] = next;
  saveLaunchRecords(); renderLaunch({ keepOpen: gate.id, focusStep: key }); renderCryptoTests();
}
function stepRow(gate, step) {
  const key = stepKey(gate.id, step.id), state = stepState(gate, step, launchRecords), rec = launchRecords[key];
  const li = el('li', `launch-step is-${state}`); li.dataset.step = key;
  const top = el('div', 'launch-step-top');
  top.append(el('span', `launch-by by-${step.by}`, byLabels[step.by]), el('p', 'launch-step-text', step.text));
  const waits = state === 'done' ? [] : waitingOn(launchPlan, launchRecords, key, launchIndex);
  const mark = el('span', 'launch-mark', state === 'done' ? (step.done ? 'Done' : resultLabels[rec?.result] || 'Done') : state === 'failed' ? 'Failed' : waits.length ? 'Waiting' : step.by === 'you' ? 'To do' : 'Open');
  top.append(mark); li.append(top);
  if (waits.length) {
    const w = el('p', 'lo-waits launch-waits'); w.append(el('span', '', 'Best done after: '));
    waits.forEach(({ gate: g, step: s }, i) => {
      const k = stepKey(g.id, s.id), link = el('button', 'text-button lo-dep', `${shortStep(s)}${g.id === gate.id ? '' : ` (${g.title})`}`); link.type = 'button';
      link.addEventListener('click', () => openStep(k));
      if (i) w.append(document.createTextNode(' · '));
      w.append(link);
    });
    li.append(w);
  }
  if (step.by !== 'you' || step.done) return li;
  const controls = el('div', 'launch-step-controls');
  const group = el('div', 'launch-results'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', `Result: ${step.text}`);
  for (const result of RESULTS) {
    const b = el('button', `launch-result result-${result}`, resultLabels[result]); b.type = 'button'; b.dataset.result = result;
    b.setAttribute('aria-pressed', String(rec?.result === result));
    b.addEventListener('click', () => recordStep(gate, step, { result: rec?.result === result ? '' : result }));
    group.append(b);
  }
  controls.append(group);
  if (step.tab) {
    const go = el('button', 'text-button launch-go', `Open ${tabLabels[step.tab]} ↗`); go.type = 'button';
    go.addEventListener('click', () => { if (step.tab === 'public') window.open('./', '_blank', 'noopener'); else { selectTab(step.tab); window.scrollTo(0, 0); } });
    controls.append(go);
  }
  if (findDecision(key)) {
    const go = el('button', 'text-button launch-go', 'Answer in the decision worksheet ↓'); go.type = 'button';
    go.addEventListener('click', () => openDecision(key)); controls.append(go);
  }
  if (key === DRILL_STEP) {
    const go = el('button', 'text-button launch-go', 'Run it with the practice guide ↓'); go.type = 'button';
    go.addEventListener('click', () => openDrill()); controls.append(go);
  }
  li.append(controls);
  const noteId = `note-${gate.id}-${step.id}`, label = el('label', 'launch-note-label', 'Note (browser, device, transaction ID; never keys or recovery words)'); label.htmlFor = noteId;
  const note = el('input', 'launch-note'); note.id = noteId; note.maxLength = 280; note.autocomplete = 'off'; note.spellcheck = false; note.value = rec?.note || '';
  const warn = el('p', 'launch-note-warn'); warn.setAttribute('role', 'status');
  note.addEventListener('change', () => {
    if (looksSecret(note.value)) { warn.textContent = 'This looks like a recovery phrase or key, so it was not saved. Delete it and never type it into any website.'; note.value = rec?.note || ''; return; }
    recordStep(gate, step, { note: note.value.trim() });
  });
  li.append(label, note, warn);
  if (rec?.at) li.append(el('p', 'launch-when', `Recorded ${new Date(rec.at).toLocaleString()}`));
  return li;
}
function renderLaunch({ keepOpen = '', focusStep = '' } = {}) {
  const open = new Set([...document.querySelectorAll('#launch-checklist details[open]')].map(d => d.dataset.gate));
  if (keepOpen) open.add(keepOpen);
  renderLaunchOverview(); renderLaunchOrder(); renderTestSession(); renderPilotGate(); renderSupportPlaybook(); renderSupportTally(); renderRollbackLog(); renderReliability(); renderLaunchFilters();
  const list = $('#launch-checklist'); list.replaceChildren();
  for (const item of launchPlan.items) {
    if (launchFilter !== 'all' && groupOf(item.status) !== launchFilter) continue;
    const p = gateProgress(item, launchRecords), blocked = gateBlockers(launchPlan, launchRecords, item.id, launchIndex);
    const details = el('details', `launch-item group-${groupOf(item.status)}`); details.id = `gate-${item.id}`; details.dataset.gate = item.id; details.open = open.has(item.id);
    const summary = el('summary'), title = el('strong', '', item.title), state = el('span', 'launch-state', statusLabels[item.status]);
    const meter = el('span', 'launch-meter'); meter.append(progressBar(p.done, p.total, `${p.done} of ${p.total} steps done`), el('span', '', `${p.done}/${p.total}${p.failed ? ` · ${p.failed} failed` : ''}${blocked.waiting ? ` · ${blocked.waiting} waiting` : ''}`));
    summary.append(title, state, meter); details.append(summary);
    for (const [label, text] of [['Current', item.current], ['To finish', item.next], ['Responsible', item.responsibility]]) {
      const line = el('p'), lead = el('strong', '', `${label}: `); line.append(lead, document.createTextNode(text)); details.append(line);
    }
    const blockedLine = gateBlockedLine(item); if (blockedLine) details.append(blockedLine);
    if (item.id === 'pilot') { const go = el('button', 'text-button pg-link', 'Open the pilot go / no-go check'); go.type = 'button'; go.addEventListener('click', () => goTo('launch', '#pilot-gate')); details.append(go); }
    const steps = el('ol', 'launch-steps'); for (const step of item.steps || []) steps.append(stepRow(item, step));
    details.append(el('h3', 'launch-steps-h', 'Steps'), steps);
    const link = el('a', '', 'Evidence and context ↗'); link.href = `https://github.com/elhamamini1/FYNX-Wallet/blob/main/${item.evidence}`; link.target = '_blank'; link.rel = 'noopener noreferrer';
    details.append(link); list.append(details);
  }
  if (!list.children.length) list.append(el('p', 'muted', 'No gates in this view.'));
  if (focusStep) list.querySelector(`[data-step="${CSS.escape(focusStep)}"] [aria-pressed="true"], [data-step="${CSS.escape(focusStep)}"] .launch-note`)?.focus({ preventScroll: true });
  renderDecisions();
}
const launchReport = () => reportMarkdown(launchPlan, launchRecords, { browser: browserSummary(navigator.userAgent), appendix: [...decisionReportLines(decisionAnswers, decisionSavedTimes()), ...privacyReportLines(privacyLog), ...drillReportLines(drill), ...registerReportLines(pilotRegister), ...requestReportLines(outsideRequests), ...evidenceReportLines(outsideEvidence), ...timingReportLines(testTimings, launchPlan), ...accessReportLines(accessReview, accessToday()), ...tallyReportLines(supportTally), ...reliabilityReportLines(serviceLog), ...rollbackReportLines(rollbackLog), ...outreachReportLines(outreachLog)] });
$('#copy-launch-report').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(launchReport()); setText('#launch-save-status', 'Report copied. Paste it into a message to your engineer or Claude so the checklist evidence can be updated.'); }
  catch { setText('#launch-save-status', 'Copying was blocked by the browser. Use Download report instead.'); }
});
$('#download-launch-report').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([launchReport()], { type: 'text/markdown' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-launch-tests-${new Date().toISOString().slice(0, 10)}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setText('#launch-save-status', 'Report downloaded.');
});
$('#clear-launch-results').addEventListener('click', () => {
  if (!Object.keys(launchRecords).length || !window.confirm('Clear all test results and notes saved in this browser?')) return;
  launchRecords = {}; try { localStorage.removeItem(TRACKER_KEY); } catch { /* ignore */ }
  renderLaunch(); renderCryptoTests(); setText('#launch-save-status', 'Saved results cleared from this browser.');
});
// A short note (browser, device, transaction ID) edited in place on the Account security and Crypto tools tabs.
// Same records as Launch readiness; secret-looking text is refused and never saved.
function stepNoteEditor(key, note, save, statusId) {
  const wrap = guideEl('div', 'step-note-edit'), id = `inline-note-${key.replace(/[^a-z0-9-]/gi, '-')}`;
  if (note) wrap.append(guideEl('p', 'cg-note', `Note: ${note}`));
  const toggle = guideEl('button', 'text-button step-note-toggle', note ? 'Edit note' : 'Add a note'); toggle.type = 'button'; toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-controls', id);
  const form = guideEl('form', 'step-note-form'); form.id = id; form.hidden = true;
  const label = guideEl('label', 'visually-hidden-label', 'Note (browser, device, transaction ID; never keys or recovery words)'); label.htmlFor = `${id}-input`;
  const input = guideEl('input'); input.id = `${id}-input`; input.maxLength = 280; input.autocomplete = 'off'; input.spellcheck = false; input.value = note; input.placeholder = 'e.g. Safari 18 on iPhone 15';
  const ok = guideEl('button', 'button secondary', 'Save note'), cancel = guideEl('button', 'text-button', 'Cancel'); cancel.type = 'button';
  const warn = guideEl('p', 'launch-note-warn'); warn.setAttribute('role', 'status');
  form.append(label, input, ok, cancel, warn);
  const close = () => { form.hidden = true; toggle.hidden = false; toggle.setAttribute('aria-expanded', 'false'); input.value = note; warn.textContent = ''; toggle.focus(); };
  toggle.addEventListener('click', () => { form.hidden = false; toggle.hidden = true; toggle.setAttribute('aria-expanded', 'true'); input.focus(); });
  cancel.addEventListener('click', close);
  input.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); close(); } });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (looksSecret(input.value)) { input.value = ''; warn.textContent = 'This looks like a recovery phrase or key, so it was not saved. Never type it into any website.'; input.focus(); return; }
    const value = input.value.replace(/\s+/g, ' ').trim();
    if (value === note) { close(); setText(statusId, 'Note unchanged.'); return; }
    save(value);
  });
  wrap.append(toggle, form);
  return wrap;
}
// Bring in results from another device: read a copied or downloaded test report and merge it,
// newest result per step wins. Read in this browser only; nothing is uploaded.
let pendingImport = null;
function clearReportImport() {
  pendingImport = null;
  const text = document.getElementById('import-report'); if (text) text.value = '';
  const file = document.getElementById('import-file'); if (file) file.value = '';
  const box = document.getElementById('import-preview'); if (box) { box.replaceChildren(); box.hidden = true; }
  setText('#import-status', '');
}
const launchStepIndex = () => new Map(launchPlan.items.flatMap(gate => (gate.steps || []).map(step => [stepKey(gate.id, step.id), { gate, step }])));
function previewReport(text) {
  const box = $('#import-preview'); box.replaceChildren(); box.hidden = true; pendingImport = null;
  if (!text.trim()) { setText('#import-status', 'Paste a test report or choose a report file first.'); return; }
  const parsed = parseReport(text, launchPlan), count = Object.keys(parsed.records).length;
  if (parsed.secret) { clearReportImport(); setText('#import-status', 'This text looks like it contains a recovery phrase or key, so it was cleared and not read. Never paste those into any website.'); return; }
  const dec = parseDecisions(text), decCount = Object.keys(dec.answers).length;
  const prIn = parsePrivacyReport(text), prCount = prIn.log.entries.length, prDeleted = prIn.log.deleted.length, drIn = parseDrillReport(text), drCount = drIn.runs.length;
  const rgIn = parseRegisterReport(text), rgCount = rgIn.register.entries.length;
  const rqIn = parseRequestReport(text), rqCount = Object.keys(rqIn.log.entries).length;
  const evIn = parseEvidenceReport(text), evCount = Object.keys(evIn.log.entries).length;
  const tmIn = parseTimingReport(text, launchPlan), tmCount = tmIn.count;
  const arIn = parseAccessReport(text, accessToday()), arCount = arIn.count;
  const stIn = parseTallyReport(text), stCount = stIn.count + stIn.explained + stIn.removed;
  const svIn = parseReliabilityReport(text), svCount = svIn.count, rbIn = parseRollbackReport(text), rbCount = rbIn.count;
  const ouIn = parseOutreachReport(text), ouCount = ouIn.count;
  if (!count && !decCount && !prCount && !prDeleted && !drCount && !rgCount && !rqCount && !evCount && !tmCount && !arCount && !stCount && !svCount && !rbCount && !ouCount) { setText('#import-status', parsed.looksLikeReport ? 'This report has no recorded results to bring in.' : 'This does not look like a FYNX launch test report. Use Copy test report or Download report on your other device.'); return; }
  const m = mergeRecords(launchRecords, parsed.records), index = launchStepIndex();
  const dm = mergeDecisions(decisionAnswers, decisionSavedTimes(), dec.answers, dec.times);
  const pm = mergePrivacyLogs(privacyLog, prIn.log), drm = mergeDrills(drill, drIn.runs), rgm = mergeRegisters(pilotRegister, rgIn.register);
  const rqm = mergeRequests(outsideRequests, rqIn.log), evm = mergeEvidence(outsideEvidence, evIn.log), tmm = mergeTimings(testTimings, tmIn.log, launchPlan);
  const arm = mergeAccessReviews(accessReview, arIn.review, accessToday());
  const stm = mergeTallies(supportTally, stIn.tally);
  const svm = mergeServiceChecks(serviceLog, svIn.log), rbm = mergeRollbacks(rollbackLog, rbIn), oum = mergeOutreach(outreachLog, ouIn.log);
  pendingImport = { records: m.merged, decisions: dm, privacy: pm, drill: drm, register: rgm, requests: rqm, evidence: evm, timings: tmm, access: arm, support: stm, services: svm, rollbacks: rbm, outreach: oum };
  const sum = guideEl('ul', 'launch-import-sum');
  for (const [cls, n, label] of [['is-add', m.added.length, 'new here'], ['is-update', m.updated.length, 'newer than this browser'], ['is-same', m.same.length, 'already here'], ['is-kept', m.kept.length, 'kept: this browser is newer']]) if (n) sum.append(guideEl('li', cls, `${n} ${label}`));
  if (parsed.refused) sum.append(guideEl('li', 'is-kept', `${parsed.refused} note${parsed.refused === 1 ? '' : 's'} left out: looked like a key`));
  if (parsed.unknown.length) sum.append(guideEl('li', 'is-kept', `${parsed.unknown.length} line${parsed.unknown.length === 1 ? '' : 's'} not matched to a current step`));
  if (count || sum.children.length) box.append(guideEl('h4', '', `${count} result${count === 1 ? '' : 's'} found in the report`), sum);
  const list = guideEl('ul', 'launch-import-list'), what = { added: 'New', updated: 'Newer', kept: 'Kept yours', same: 'Same' };
  for (const kind of ['added', 'updated', 'kept', 'same']) for (const key of m[kind]) {
    const hit = index.get(key), rec = parsed.records[key]; if (!hit) continue;
    const li = guideEl('li'), body = guideEl('div');
    body.append(guideEl('span', '', hit.step.text), guideEl('small', '', `${hit.gate.title} · ${rec.result ? resultLabels[rec.result] : 'Note only'}${rec.at ? ` · recorded ${new Date(rec.at).toLocaleString()}` : ''}${rec.note ? ` · Note: ${rec.note}` : ''}${kind === 'kept' ? ` · this browser has ${launchRecords[key]?.result ? resultLabels[launchRecords[key].result] : 'a note'} from later` : ''}`));
    li.append(guideEl('span', `import-mark import-${kind}`, what[kind]), body); list.append(li);
  }
  box.append(list);
  if (decCount) {
    const dsum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', dm.added.length, 'new here'], ['is-update', dm.updated.length, 'saved later than this browser'], ['is-same', dm.same.length, 'already here'], ['is-kept', dm.kept.length, 'kept: this browser saved later']]) if (n) dsum.append(guideEl('li', cls, `${n} ${label}`));
    if (dec.refused) dsum.append(guideEl('li', 'is-kept', `${dec.refused} answer${dec.refused === 1 ? '' : 's'} left out: looked like a key`));
    box.append(guideEl('h4', '', `${decCount} decision${decCount === 1 ? '' : 's'} found in the report`), dsum);
    const dl = guideEl('ul', 'launch-import-list');
    for (const kind of ['added', 'updated', 'kept', 'same']) for (const key of dm[kind]) {
      const d = findDecision(key); if (!d) continue;
      const li = guideEl('li'), body = guideEl('div'), at = dec.times[key];
      body.append(guideEl('span', '', d.title), guideEl('small', '', `${answerText(d, dec.answers[key])}${at ? ` · saved ${new Date(at).toLocaleString()}` : ''}${kind === 'kept' ? ' · this browser’s answer is newer and stays' : ''}`));
      li.append(guideEl('span', `import-mark import-${kind}`, what[kind]), body); dl.append(li);
    }
    box.append(dl);
  }
  if (prCount || prDeleted) {
    const psum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', pm.added.length, 'new here'], ['is-update', pm.updated.length, 'changed later than this browser'], ['is-same', pm.same.length, 'already here'], ['is-kept', pm.kept.length, 'kept: this browser changed it later'], ['is-update', pm.removed.length, 'deleted on the other device, will be deleted here'], ['is-same', pm.gone.length, 'already deleted here, not brought back'], ['is-kept', pm.keptDeleted.length, 'deleted on the other device but changed here later, kept']]) if (n) psum.append(guideEl('li', cls, `${n} ${label}`));
    if (prIn.unknown) psum.append(guideEl('li', 'is-kept', `${prIn.unknown} line${prIn.unknown === 1 ? '' : 's'} not understood`));
    box.append(guideEl('h4', '', prCount ? `${prCount} privacy request${prCount === 1 ? '' : 's'} found in the report${prDeleted ? ` (and ${prDeleted} deletion${prDeleted === 1 ? '' : 's'})` : ''}` : `${prDeleted} privacy request deletion${prDeleted === 1 ? '' : 's'} found in the report`), psum);
    const pl = guideEl('ul', 'launch-import-list'), byId = new Map(prIn.log.entries.map(e => [e.id, e]));
    for (const kind of ['added', 'updated', 'kept']) for (const id of pm[kind]) {
      const e = byId.get(id); if (!e) continue;
      const li = guideEl('li'), body = guideEl('div');
      body.append(guideEl('span', '', typeLabel(e.type)), guideEl('small', '', `Arrived ${e.received} · ${e.answered ? `answered ${e.answered} (${outcomeLabel(e.outcome)})` : `open, due ${requestState(e, localToday()).due}`}${kind === 'kept' ? ' · this browser’s version is newer and stays' : ''}`));
      li.append(guideEl('span', `import-mark import-${kind}`, what[kind]), body); pl.append(li);
    }
    for (const e of pm.removed) {
      const li = guideEl('li'), body = guideEl('div');
      body.append(guideEl('span', '', typeLabel(e.type)), guideEl('small', '', `Arrived ${e.received} · deleted on the other device${e.ref ? ` · this browser’s reference “${e.ref}” goes with it` : ''}`));
      li.append(guideEl('span', 'import-mark import-updated', 'Delete'), body); pl.append(li);
    }
    if (pl.children.length) box.append(pl);
    box.append(guideEl('p', 'hint', 'References and notes are not in the report; they stay on the device where you typed them. Deleting a request travels too: it is deleted here unless you changed it here after it was deleted.'));
  }
  if (drCount) {
    const newRuns = drm.added.length - drm.dropped, dsum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', newRuns, `practice run${newRuns === 1 ? '' : 's'} new here`], ['is-update', drm.ticked, `follow-up${drm.ticked === 1 ? '' : 's'} ticked off on the other device`], ['is-same', drm.same.length, 'already here'], ['is-kept', drm.dropped, 'older than the five runs kept, left out']]) if (n) dsum.append(guideEl('li', cls, `${n} ${label}`));
    if (drIn.refused) dsum.append(guideEl('li', 'is-kept', `${drIn.refused} item${drIn.refused === 1 ? '' : 's'} left out: looked like a key`));
    box.append(guideEl('h4', '', `${drCount} practice run${drCount === 1 ? '' : 's'} found in the report`), dsum);
    const rl = guideEl('ul', 'launch-import-list');
    for (const run of drm.added) {
      if (!drm.drill.history.includes(run)) continue;
      const li = guideEl('li'), body = guideEl('div'), f = r => Object.values(r.answers).filter(a => a.followUp).length;
      body.append(guideEl('span', '', findScenario(run.scenario)?.title || 'Practice run'), guideEl('small', '', `Finished ${new Date(run.finishedAt).toLocaleString()} · ${run.people.length} people · ${f(run)} follow-up${f(run) === 1 ? '' : 's'}`));
      li.append(guideEl('span', 'import-mark import-added', 'New'), body); rl.append(li);
    }
    if (rl.children.length) box.append(rl);
  }
  if (rgCount) {
    const rsum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', rgm.added.length, 'new here'], ['is-update', rgm.updated.length, 'marked later than this browser'], ['is-update', rgm.checks.length, 'checked later on the other device'], ['is-same', rgm.same.length, 'already here'], ['is-kept', rgm.kept.length, 'kept: this browser marked it later'], ['is-kept', rgm.dropped, 'older than the newest 300 kept, left out']]) if (n) rsum.append(guideEl('li', cls, `${n} ${label}`));
    if (rgIn.unknown) rsum.append(guideEl('li', 'is-kept', `${rgIn.unknown} line${rgIn.unknown === 1 ? '' : 's'} not understood`));
    box.append(guideEl('h4', '', `${rgCount} remembered pilot transfer${rgCount === 1 ? '' : 's'} found in the report`), rsum);
    const gl = guideEl('ul', 'launch-import-list'), shown = [...rgm.added.map(e => ['added', e]), ...rgm.updated.map(e => ['updated', e])];
    for (const [kind, e] of shown.slice(0, 20)) {
      const li = guideEl('li'), body = guideEl('div');
      body.append(guideEl('span', '', e.kind === 'page' ? `From FYNX: ${e.label}` : `Marked as mine: ${reasonLabel(e.reason)}`), guideEl('small', '', `${e.hash.slice(0, 10)}…${e.hash.slice(-6)} · ${registerNetwork(e.chainId)} · ${new Date(e.at).toLocaleString()}`));
      li.append(guideEl('span', `import-mark import-${kind}`, what[kind]), body); gl.append(li);
    }
    for (const e of rgm.checks.slice(0, Math.max(0, 20 - shown.length))) {
      const li = guideEl('li'), body = guideEl('div');
      body.append(guideEl('span', '', `From FYNX: ${e.label} · now ${lastSentStatus(e.outcome, e.deep)}`), guideEl('small', '', `${e.hash.slice(0, 10)}…${e.hash.slice(-6)} · ${registerNetwork(e.chainId)} · checked ${new Date(e.outcomeAt).toLocaleString()} · here: ${e.before ? lastSentStatus(e.before, e.beforeDeep) : 'not checked yet'}`));
      li.append(guideEl('span', 'import-mark import-updated', what.updated), body); gl.append(li);
    }
    if (shown.length + rgm.checks.length > 20) gl.append(guideEl('li', 'hint', `and ${shown.length + rgm.checks.length - 20} more`));
    if (gl.children.length) box.append(gl);
    box.append(guideEl('p', 'hint', 'Only public transaction IDs and the last status-check answer travel; wallet addresses stay on each device. “Undo” on a mark and “Forget remembered transfers” do not travel: do them on each device.'));
  }
  if (rqCount) {
    const qsum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', rqm.added.length, 'new here'], ['is-update', rqm.updated.length, 'changed later than this browser'], ['is-same', rqm.same.length, 'already here'], ['is-kept', rqm.kept.length, 'kept: this browser changed it later']]) if (n) qsum.append(guideEl('li', cls, `${n} ${label}`));
    if (rqIn.unknown) qsum.append(guideEl('li', 'is-kept', `${rqIn.unknown} line${rqIn.unknown === 1 ? '' : 's'} not understood`));
    box.append(guideEl('h4', '', `${rqCount} outside request date${rqCount === 1 ? '' : 's'} found in the report`), qsum);
    const ql = guideEl('ul', 'launch-import-list');
    for (const kind of ['added', 'updated', 'kept']) for (const id of rqm[kind]) {
      const e = rqIn.log.entries[id], [pid, key] = [id.slice(0, id.indexOf('|')), id.slice(id.indexOf('|') + 1)], hit = index.get(key);
      const li = guideEl('li'), body = guideEl('div');
      body.append(guideEl('span', '', `${PARTIES.find(p => p.id === pid)?.name || pid}: ${hit ? shortStep(hit.step) : key}`), guideEl('small', '', `${e.sent ? `Sent ${e.sent}${e.answered ? ` · answered ${e.answered}` : ' · no answer yet'}` : 'Dates cleared on the other device'}${kind === 'kept' ? ' · this browser’s dates are newer and stay' : ''}`));
      li.append(guideEl('span', `import-mark import-${kind}`, what[kind]), body); ql.append(li);
    }
    if (ql.children.length) box.append(ql);
  }
  if (evCount) {
    const esum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', evm.added.length, 'new here'], ['is-update', evm.updated.length, 'changed later than this browser'], ['is-same', evm.same.length, 'already here'], ['is-kept', evm.kept.length, 'kept: this browser changed it later']]) if (n) esum.append(guideEl('li', cls, `${n} ${label}`));
    if (evIn.unknown) esum.append(guideEl('li', 'is-kept', `${evIn.unknown} line${evIn.unknown === 1 ? '' : 's'} not understood`));
    box.append(guideEl('h4', '', `Evidence ticks for ${evCount} outside request${evCount === 1 ? '' : 's'} found in the report`), esum);
    const el2 = guideEl('ul', 'launch-import-list');
    for (const kind of ['added', 'updated', 'kept']) for (const id of evm[kind]) {
      const e = evIn.log.entries[id], pid = id.slice(0, id.indexOf('|')), key = id.slice(id.indexOf('|') + 1), hit = index.get(key), st = evidenceState(id, e);
      const li = guideEl('li'), body = guideEl('div');
      body.append(guideEl('span', '', `${PARTIES.find(p => p.id === pid)?.name || pid}: ${hit ? shortStep(hit.step) : key}`), guideEl('small', '', `${st.count ? `${st.count} of ${st.total} pieces received` : 'Ticks cleared on the other device'}${kind === 'kept' ? ' · this browser’s ticks are newer and stay' : ''}`));
      li.append(guideEl('span', `import-mark import-${kind}`, what[kind]), body); el2.append(li);
    }
    if (el2.children.length) box.append(el2);
  }
  if (tmCount || tmIn.unknown || tmIn.leftOut) {
    const tsum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', tmm.added, `measurement${tmm.added === 1 ? '' : 's'} new here`], ['is-same', tmm.same, 'already here'], ['is-kept', tmm.older, `older than the newest ${KEEP_TIMES} kept per test, left out`], ['is-kept', tmIn.leftOut, 'left out (repeats, or tests that are no longer timed)'], ['is-kept', tmIn.unknown, `line${tmIn.unknown === 1 ? '' : 's'} not understood`]]) if (n) tsum.append(guideEl('li', cls, `${n} ${label}`));
    box.append(guideEl('h4', '', `${tmCount} measured test time${tmCount === 1 ? '' : 's'} found in the report`), tsum);
    const tl = guideEl('ul', 'launch-import-list'), mineNow = measuredTimes(testTimings), after = measuredTimes(tmm.log);
    for (const key of tmm.tests.slice(0, 20)) {
      const hit = index.get(key); if (!hit) continue;
      const li = guideEl('li'), body = guideEl('div');
      body.append(guideEl('span', '', shortStep(hit.step)), guideEl('small', '', `${hit.gate.title} · your time ${mineNow[key] !== undefined && mineNow[key] !== after[key] ? `${mineNow[key]} → ${after[key]}` : after[key]} min · estimate ${hit.step.minutes} min`));
      li.append(guideEl('span', 'import-mark import-added', 'New'), body); tl.append(li);
    }
    if (tmm.tests.length > 20) tl.append(guideEl('li', 'hint', `and ${tmm.tests.length - 20} more`));
    if (tl.children.length) box.append(tl);
    box.append(guideEl('p', 'hint', 'Only the step, the minutes and when each result was recorded travel. “Forget measured times” does not travel: do it on each device.'));
  }
  if (arCount || arIn.unknown) {
    const asum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', arm.added.length, 'new here'], ['is-update', arm.updated.length, 'changed later than this browser'], ['is-same', arm.same.length, 'already here'], ['is-kept', arm.kept.length, 'kept: this browser changed it later'], ['is-kept', arIn.unknown, `line${arIn.unknown === 1 ? '' : 's'} not understood`]]) if (n) asum.append(guideEl('li', cls, `${n} ${label}`));
    box.append(guideEl('h4', '', `${arCount} access review answer${arCount === 1 ? '' : 's'} found in the report`), asum);
    const al = guideEl('ul', 'launch-import-list'), states = accessSummary(arm.review, accessToday()).rows;
    for (const kind of ['added', 'updated', 'kept']) for (const id of arm[kind]) {
      const r = states.find(x => x.service.id === id), inc = arIn.review[id]; if (!r || !inc) continue;
      const li = guideEl('li'), body = guideEl('div');
      body.append(guideEl('span', '', r.service.name), guideEl('small', '', `${inc.unused ? 'Not used yet' : inc.reviewed ? `Reviewed ${inc.reviewed}` : 'Not reviewed'}${kind === 'kept' ? ' · this browser’s answers are newer and stay' : ''}`));
      li.append(guideEl('span', `import-mark import-${kind}`, what[kind]), body); al.append(li);
    }
    if (al.children.length) box.append(al);
  }
  if (stCount || stIn.unknown) {
    const ssum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', stm.added.length, 'new here'], ['is-same', stm.same.length, 'already here'], ['is-kept', stm.kept.length, 'kept: this browser’s follow-up mark stays'], ['is-update', stm.removed.length, 'removed on the other device, will be removed here'], ['is-update', stm.explained.length, `“explained” mark${stm.explained.length === 1 ? '' : 's'} newer than this browser`], ['is-kept', stm.dropped, `beyond the newest ${1000} kept, left out`], ['is-kept', stIn.leftOut, `older than 90 days, left out`], ['is-kept', stIn.unknown, `line${stIn.unknown === 1 ? '' : 's'} not understood`]]) if (n) ssum.append(guideEl('li', cls, `${n} ${label}`));
    box.append(guideEl('h4', '', `${stIn.count} pilot support request${stIn.count === 1 ? '' : 's'} found in the report`), ssum);
    const sl = guideEl('ul', 'launch-import-list'), byId = new Map(stIn.tally.entries.map(e => [e.id, e]));
    for (const id of stm.added.slice(0, 20)) {
      const e = byId.get(id); if (!e) continue;
      const li = guideEl('li'), body = guideEl('div');
      body.append(guideEl('span', '', `${SITUATIONS.find(x => x.id === e.situation)?.title || e.situation}${e.again ? ' (follow-up)' : ''}`), guideEl('small', '', `Logged ${new Date(e.at).toLocaleString()}`));
      li.append(guideEl('span', 'import-mark import-added', what.added), body); sl.append(li);
    }
    if (stm.added.length > 20) sl.append(guideEl('li', 'hint', `and ${stm.added.length - 20} more`));
    if (sl.children.length) box.append(sl);
    box.append(guideEl('p', 'hint', 'Only the kind of request, its time and the follow-up mark travel. Removing a request or clearing the tally travels too; nothing a customer wrote is ever in the report.'));
  }
  if (svCount || svIn.unknown) {
    const vsum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', svm.added, `check${svm.added === 1 ? '' : 's'} new here`], ['is-same', svm.same, 'already here'], ['is-kept', svm.dropped, 'beyond the newest 1,500 kept, left out'], ['is-kept', svIn.leftOut, 'older than 90 days, left out'], ['is-kept', svIn.unknown, `line${svIn.unknown === 1 ? '' : 's'} not understood`]]) if (n) vsum.append(guideEl('li', cls, `${n} ${label}`));
    box.append(guideEl('h4', '', `${svCount} service check${svCount === 1 ? '' : 's'} found in the report`), vsum);
    if (svm.added) {
      const before = reliabilitySummary(serviceLog, { days: 14 }), after = reliabilitySummary(svm.log, { days: 14 });
      box.append(guideEl('p', 'hint', `Last 14 days after adding them: ${after.count} check${after.count === 1 ? '' : 's'} on ${after.dayCount} day${after.dayCount === 1 ? '' : 's'} (now ${before.count} on ${before.dayCount}). Pilot go / no-go counts them together.`));
    }
    box.append(guideEl('p', 'hint', 'Only the time of each check and each service’s state and answer time travel. “Forget kept checks” does not travel: do it on each device.'));
  }
  if (rbCount || rbIn.unknown) {
    const bsum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', rbm.added.length, `record${rbm.added.length === 1 ? '' : 's'} new here`], ['is-update', rbm.updated.length, `with steps or an ending recorded on the other device`], ['is-same', rbm.same.length, 'already here'], ['is-kept', rbm.conflict.length, 'still open on the other device, left out because another record is open here'], ['is-kept', rbIn.unknown, `line${rbIn.unknown === 1 ? '' : 's'} not understood`]]) if (n) bsum.append(guideEl('li', cls, `${n} ${label}`));
    box.append(guideEl('h4', '', `${rbCount} rollback record${rbCount === 1 ? '' : 's'} found in the report`), bsum);
    const bl = guideEl('ul', 'launch-import-list'), all = [...rbIn.open, ...rbIn.past];
    for (const [kind, ids] of [['added', rbm.added], ['updated', rbm.updated], ['kept', rbm.conflict]]) for (const id of ids) {
      const r = all.find(x => x.id === id); if (!r) continue;
      const li = guideEl('li'), body = guideEl('div'), done = Object.keys(r.steps).length;
      body.append(guideEl('span', '', `${r.practice ? 'Practice' : 'Rollback'}: ${TRIGGERS.find(t => t.id === r.trigger)?.title || r.trigger}`), guideEl('small', '', `Started ${new Date(r.startedAt).toLocaleString()} · ${done} of ${STEPS.length} steps${r.outcome ? ` · ${OUTCOMES[r.outcome]}` : ' · open'}${rbm.ended.includes(id) ? ' · ended on the other device, ends here too' : ''}${kind === 'kept' ? ' · finish the open record here first' : ''}`));
      li.append(guideEl('span', `import-mark import-${kind}`, kind === 'kept' ? 'Left out' : what[kind]), body); bl.append(li);
    }
    if (bl.children.length) box.append(bl);
    box.append(guideEl('p', 'hint', 'Only the reason, the time of each step, the ticked reopening conditions and how it ended travel. Notes stay on the device where you typed them. Removing an earlier record or unticking a condition does not travel.'));
  }
  if (ouCount || ouIn.unknown) {
    const osum = guideEl('ul', 'launch-import-sum');
    for (const [cls, n, label] of [['is-add', oum.added.length, 'new here'], ['is-update', oum.updated.length, 'further along on the other device (a reminder or an answer)'], ['is-same', oum.same.length, 'already here'], ['is-kept', oum.kept.length, 'kept: this browser’s dates or answer stay'], ['is-kept', ouIn.unknown, `line${ouIn.unknown === 1 ? '' : 's'} not understood`]]) if (n) osum.append(guideEl('li', cls, `${n} ${label}`));
    box.append(guideEl('h4', '', `${ouCount} pilot invitation${ouCount === 1 ? '' : 's'} found in the report`), osum);
    const ol = guideEl('ul', 'launch-import-list'), outToday = localToday();
    for (const [kind, ids] of [['added', oum.added], ['updated', oum.updated]]) for (const fp of ids.slice(0, 20)) {
      const e = ouIn.log.entries[fp]; if (!e) continue;
      const li = guideEl('li'), body = guideEl('div'), st = inviteState(e, outToday);
      body.append(guideEl('span', '', `${st.label} · invited ${e.invitedOn}`), guideEl('small', '', `${st.action || ''}${kind === 'updated' && outreachLog.entries[fp]?.hint ? ` · ${outreachLog.entries[fp].hint}` : ''}`));
      li.append(guideEl('span', `import-mark import-${kind}`, what[kind]), body); ol.append(li);
    }
    if (oum.added.length + oum.updated.length > 20) ol.append(guideEl('li', 'hint', `and ${oum.added.length + oum.updated.length - 20} more`));
    if (ol.children.length) box.append(ol);
    box.append(guideEl('p', 'hint', 'Only a fingerprint of each inbox, where the invitation stands and its dates travel: no email address. Load the waitlist here to see who is who. Undo and Forget all do not travel: do them on each device.'));
  }
  const actions = guideEl('div', 'actions'), results = m.added.length + m.updated.length, decisions = dm.added.length + dm.updated.length;
  const requests = pm.added.length + pm.updated.length + pm.removed.length, logChanged = requests || pm.keptDeleted.length, runs = Math.max(0, drm.added.length - drm.dropped), ticks = drm.ticked, transfers = rgm.added.length + rgm.updated.length + rgm.checks.length, asks = rqm.added.length + rqm.updated.length, evTicks = evm.added.length + evm.updated.length, timesIn = tmm.added, accessIn = arm.added.length + arm.updated.length, supportIn = stm.changes, checksIn = svm.added, rollbacksIn = rbm.changes, invitesIn = oum.changes, changes = results + decisions + requests + runs + ticks + transfers + asks + evTicks + timesIn + accessIn + supportIn + checksIn + rollbacksIn + invitesIn;
  const n = (k, word) => (k ? `${k} ${word}${k === 1 ? '' : 's'}` : '');
  const list3 = [n(results, 'result'), n(decisions, 'decision'), n(pm.added.length + pm.updated.length, 'privacy request'), n(pm.removed.length, 'privacy request deletion'), n(runs, 'practice run'), n(ticks, 'follow-up tick'), n(rgm.added.length + rgm.updated.length, 'pilot transfer'), n(rgm.checks.length, 'transfer status answer'), n(asks, 'outside request date'), n(evTicks, 'evidence list'), n(timesIn, 'measured test time'), n(accessIn, 'access review answer'), n(stm.added.length, 'support request'), n(stm.removed.length, 'support request removal'), n(stm.explained.length, '“explained” mark'), n(checksIn, 'service check'), n(rollbacksIn, 'rollback record'), n(invitesIn, 'pilot invitation')].filter(Boolean);
  const parts = list3.length > 1 ? `${list3.slice(0, -1).join(', ')} and ${list3[list3.length - 1]}` : list3[0] || '';
  const apply = guideEl('button', 'button', changes ? `Add ${parts} to this browser` : 'Nothing new to add'); apply.type = 'button'; apply.id = 'import-apply'; apply.disabled = !changes;
  apply.addEventListener('click', () => {
    if (!pendingImport) return;
    const { records, decisions: d, privacy: pmi, drill: dri, register: rgi, requests: rqi, evidence: evi, timings: tmi, access: ari, support: sti, services: svi, rollbacks: rbi, outreach: oui } = pendingImport;
    launchRecords = cleanRecords(records, launchPlan); saveLaunchRecords();
    if (decisions) {
      for (const key of [...d.added, ...d.updated]) discardDrafts.add(key);
      decisionAnswers = cleanAnswers(d.answers); decisionTimes = cleanTimes(d.times, decisionAnswers); saveDecisionAnswers();
    }
    if (logChanged) { privacyLog = pmi.log; savePrivacyLog(); renderPrivacyLog(); }
    if (runs || ticks) { drill = dri.drill; saveDrill(); }
    if (transfers) { pilotRegister = rgi.register; savePilotRegister(); renderReconcile(); }
    if (asks) { outsideRequests = rqi.log; saveOutsideRequests(); }
    if (evTicks) { outsideEvidence = evi.log; saveOutsideEvidence(); }
    if (timesIn) { testTimings = tmi.log; saveTestTimings(); }
    if (accessIn) { accessReview = ari.review; saveAccessReview(); renderAccessTabBadge(); renderSecurity(); }
    if (sti.changes || Object.keys(sti.tally.gone).length > Object.keys(supportTally.gone || {}).length) { supportTally = sti.tally; tallyLast = null; afterTallyChange(); }
    if (svi.added) { serviceLog = svi.log; saveServiceLog(); renderReliability(); }
    if (rbi.changes) { rollbackLog = rbi.log; saveRollbackLog(); renderRollbackLog(); }
    if (oui.changes) { outreachLog = oui.log; saveOutreach(); renderOutreach(); }
    clearReportImport(); renderLaunch(); renderCryptoTests(); renderSecurityTests(); renderWaitlistTests();
    setText('#import-status', `${parts} added. Progress, next steps, the decision worksheet, the privacy request log, the practice runs, the pilot reconciliation, the outside hand-off dates and evidence ticks, your measured test times, the access review, the pilot support tally, the service checks, the rollback records, the pilot invitations and your test report now include them.`);
    $('#import-check').focus();
  });
  const cancel = guideEl('button', 'text-button', 'Cancel'); cancel.type = 'button'; cancel.addEventListener('click', () => { clearReportImport(); setText('#import-status', 'Nothing was changed.'); $('#import-report').focus(); });
  actions.append(apply, cancel); box.append(actions); box.hidden = false;
  setText('#import-status', changes ? 'Check the list, then press Add to keep these results.' : 'Everything in this report is already here or older than this browser’s results.');
}
$('#import-check').addEventListener('click', () => previewReport($('#import-report').value));
$('#import-clear').addEventListener('click', () => { clearReportImport(); $('#import-report').focus(); });
$('#import-file').addEventListener('change', async event => {
  const file = event.currentTarget.files?.[0]; if (!file) return;
  if (file.size > 200000) { clearReportImport(); setText('#import-status', 'That file is too large to be a FYNX test report.'); return; }
  try { const text = await file.text(); $('#import-report').value = text.slice(0, 100000); previewReport($('#import-report').value); }
  catch { setText('#import-status', 'This browser could not read that file. Paste the report instead.'); }
});
// Owner decisions worksheet: structured answers for the twelve decision steps, kept only in this browser.
// A complete answer records the matching launch step as Passed with a short "Decision: …" note.
let decisionAnswers = {}, decisionTimes = {};
try { decisionAnswers = cleanAnswers(JSON.parse(localStorage.getItem(DECISIONS_KEY) || '{}')); } catch { decisionAnswers = {}; }
try { decisionTimes = cleanTimes(JSON.parse(localStorage.getItem(DECISION_TIMES_KEY) || '{}'), decisionAnswers); } catch { decisionTimes = {}; }
function saveDecisionAnswers() {
  decisionTimes = cleanTimes(decisionTimes, decisionAnswers);
  try { localStorage.setItem(DECISIONS_KEY, JSON.stringify(decisionAnswers)); localStorage.setItem(DECISION_TIMES_KEY, JSON.stringify(decisionTimes)); return true; } catch { setText('#ld-status', 'This browser blocked saving. Answers last until you close the page.'); return false; }
}
// When each answer was saved (older answers fall back to the time their step was recorded), so imports keep the latest.
const decisionSavedTimes = () => Object.fromEntries(Object.keys(decisionAnswers).map(key => [key, decisionTimes[key] || launchRecords[key]?.at || 0]));
const decisionStateLabels = { decided: 'Decided', draft: 'In progress', open: 'To decide' };
function openDecision(key) {
  const details = document.querySelector(`#ld-list details[data-decision="${CSS.escape(key)}"]`); if (!details) return;
  details.open = true; details.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  (details.querySelector('input:not([type="radio"]), select, input:checked') || details.querySelector('input'))?.focus({ preventScroll: true });
}
function decisionField(decision, field, value, onWarn) {
  const id = `ld-${decision.gate}-${decision.step}-${field.id}`;
  if (field.type === 'choice') {
    const set = el('fieldset', 'ld-choice'); set.append(el('legend', '', `${field.label}${field.required ? '' : ' (optional)'}`));
    for (const o of field.options) {
      const lab = el('label', `ld-option${o.value === value ? ' is-checked' : ''}`), input = el('input');
      input.type = 'radio'; input.name = id; input.value = o.value; input.checked = o.value === value; input.dataset.field = field.id;
      input.addEventListener('change', () => { for (const l of set.querySelectorAll('.ld-option')) l.classList.toggle('is-checked', l.querySelector('input').checked); });
      const text = el('span', 'ld-option-text'); text.append(el('span', '', o.label)); if (o.hint) text.append(el('small', '', o.hint));
      lab.append(input, text); set.append(lab);
    }
    return set;
  }
  const wrap = el('div', 'ld-field'), lab = el('label', '', field.label); lab.htmlFor = id;
  let input;
  if (field.type === 'select') {
    input = el('select'); input.append(new Option('Choose…', ''));
    for (const o of field.options) input.append(new Option(o.label, o.value, false, o.value === value));
  } else {
    input = el('input'); input.type = field.type === 'number' ? 'text' : field.type; input.value = value || '';
    if (field.type === 'number') { input.inputMode = 'decimal'; }
    if (field.type === 'text') input.maxLength = 80;
    if (field.placeholder) input.placeholder = field.placeholder;
    input.autocomplete = 'off'; input.spellcheck = false;
  }
  input.id = id; input.dataset.field = field.id;
  input.addEventListener('change', () => { if (looksSecret(input.value)) { input.value = ''; onWarn('That looks like a recovery phrase or key, so it was removed. Never type one into any website.'); } });
  wrap.append(lab, input); if (field.hint) wrap.append(el('p', 'hint', field.hint));
  return wrap;
}
function readDecisionForm(decision, form) {
  const out = {}, rejected = [];
  for (const field of decision.fields) {
    const raw = field.type === 'choice' ? form.querySelector(`input[data-field="${field.id}"]:checked`)?.value : form.querySelector(`[data-field="${field.id}"]`)?.value;
    const v = cleanValue(field, raw);
    if (v) out[field.id] = v; else if (raw && String(raw).trim()) rejected.push(field.label);
  }
  return { out, rejected };
}
function saveDecision(decision, form, warn) {
  const key = decisionKey(decision), { out, rejected } = readDecisionForm(decision, form);
  if (rejected.length) { warn.textContent = `Check ${rejected.join(', ')}: the value was not accepted.`; return; }
  if (!Object.keys(out).length) { warn.textContent = 'Nothing to save yet.'; return; }
  const savedAt = Date.now();
  decisionAnswers[key] = out; decisionTimes[key] = savedAt; saveDecisionAnswers();
  const issues = problems(decision, out), gate = launchPlan.items.find(g => g.id === decision.gate);
  const prev = launchRecords[key] || { result: '', note: '', at: 0 };
  if (!issues.length) launchRecords[key] = { result: 'pass', note: decisionNote(decision, out), at: savedAt };
  else if (prev.result === 'pass' || prev.result === 'skip') launchRecords[key] = { ...prev, result: '', at: savedAt };
  saveLaunchRecords();
  renderLaunch({ keepOpen: gate.id }); renderCryptoTests(); if (waitlistRecords.size && !waitlistEmail) renderPilotInvites();
  const details = document.querySelector(`#ld-list details[data-decision="${CSS.escape(key)}"]`);
  if (details) { details.open = true; details.querySelector('.ld-save')?.focus({ preventScroll: true }); }
  setText('#ld-status', issues.length ? `${decision.title}: saved as in progress. ${issues[0]}` : `${decision.title}: decided and marked done in the checklist.`);
}
// Unsaved typing survives a re-render (for example after recording a test elsewhere on the tab). Memory only.
const discardDrafts = new Set();
function decisionDrafts(list) {
  const drafts = {};
  for (const details of list.querySelectorAll('details[data-decision]')) {
    const key = details.dataset.decision, decision = findDecision(key), form = details.querySelector('form');
    if (!decision || !form || discardDrafts.has(key)) continue;
    const raw = {};
    for (const field of decision.fields) {
      raw[field.id] = field.type === 'choice' ? form.querySelector(`input[data-field="${field.id}"]:checked`)?.value || '' : form.querySelector(`[data-field="${field.id}"]`)?.value ?? '';
    }
    const changed = unsavedFields(decision, raw, decisionAnswers[key] || {});
    if (Object.keys(changed).length) drafts[key] = changed;
  }
  discardDrafts.clear();
  return drafts;
}
function markDecisionDirty(details, dirty) {
  details.classList.toggle('is-dirty', dirty);
  const note = details.querySelector('.ld-unsaved'); if (note) note.hidden = !dirty;
}
function applyDecisionDraft(details, decision, draft) {
  const form = details.querySelector('form');
  for (const [id, value] of Object.entries(draft)) {
    const field = decision.fields.find(f => f.id === id); if (!field) continue;
    if (field.type === 'choice') {
      for (const input of form.querySelectorAll(`input[data-field="${id}"]`)) { input.checked = input.value === value; input.closest('.ld-option')?.classList.toggle('is-checked', input.checked); }
    } else { const input = form.querySelector(`[data-field="${id}"]`); if (input) input.value = value; }
  }
  markDecisionDirty(details, true);
}
function renderDecisions() {
  scheduleGuide();
  const list = document.getElementById('ld-list'); if (!list) return;
  const open = new Set([...list.querySelectorAll('details[open]')].map(d => d.dataset.decision));
  const drafts = decisionDrafts(list), focused = list.contains(document.activeElement) && document.activeElement.id ? document.activeElement.id : '';
  const p = decisionsProgress(launchPlan, launchRecords, decisionAnswers), score = $('#ld-score');
  score.replaceChildren(el('strong', '', `${p.decided}/${p.total}`), el('span', '', p.decided === p.total ? 'all decided' : 'decided'));
  score.className = `sec-score ${p.decided === p.total ? 'is-done' : ''}`; score.setAttribute('aria-label', `${p.decided} of ${p.total} decisions recorded`);
  list.replaceChildren();
  let group = '';
  for (const decision of DECISIONS) {
    const key = decisionKey(decision), state = decisionState(launchPlan, decision, launchRecords, decisionAnswers);
    if (state === 'missing') continue;
    const gate = launchPlan.items.find(g => g.id === decision.gate);
    if (gate.id !== group) { group = gate.id; list.append(el('h3', 'ld-group', gate.title)); }
    const answers = decisionAnswers[key] || {};
    const details = el('details', `ld-item is-${state}`); details.dataset.decision = key; details.open = open.has(key);
    const summary = el('summary'), head = el('span', 'ld-summary');
    head.append(el('strong', '', decision.title), el('span', 'ld-answer', state === 'open' ? 'Not answered yet' : answerText(decision, answers)));
    summary.append(head, el('span', `launch-mark ld-mark is-${state}`, decisionStateLabels[state])); details.append(summary);
    details.append(el('p', 'ld-why', decision.why));
    const form = el('form', 'ld-form'); form.noValidate = true;
    const warn = el('p', 'launch-note-warn'); warn.setAttribute('role', 'status');
    for (const field of decision.fields) form.append(decisionField(decision, field, answers[field.id], text => { warn.textContent = text; }));
    const issues = state === 'open' ? [] : problems(decision, answers);
    if (state === 'draft' && issues.length) form.append(el('p', 'ld-issue', issues.join(' ')));
    const chosen = answers[decision.fields[0].id], next = decision.unlocks && (decision.unlocks[chosen] || decision.unlocks.any);
    if (state === 'decided' && next) form.append(el('p', 'ld-next', `What happens next: ${next}`));
    const actions = el('div', 'ld-actions'), save = el('button', 'button ld-save', state === 'decided' ? 'Update decision' : 'Save decision'); save.type = 'submit';
    actions.append(save);
    if (state !== 'open') {
      const clear = el('button', 'text-button', 'Clear this answer'); clear.type = 'button';
      clear.addEventListener('click', () => {
        delete decisionAnswers[key]; saveDecisionAnswers(); discardDrafts.add(key);
        const rec = launchRecords[key]; if (rec && rec.note === decisionNote(decision, answers)) delete launchRecords[key];
        saveLaunchRecords(); renderLaunch({ keepOpen: gate.id }); renderCryptoTests(); setText('#ld-status', `${decision.title}: answer cleared.`);
      });
      actions.append(clear);
    }
    const rec = launchRecords[key];
    if (state === 'decided' && rec?.at) actions.append(el('span', 'launch-when', `Recorded ${new Date(rec.at).toLocaleString()}`));
    const unsaved = el('p', 'ld-unsaved', 'You have changes that are not saved yet. Press the button above to keep them.'); unsaved.hidden = true;
    form.append(actions, unsaved, warn);
    form.addEventListener('submit', event => { event.preventDefault(); warn.textContent = ''; discardDrafts.add(key); saveDecision(decision, form, warn); });
    const syncDirty = () => { const raw = {}; for (const field of decision.fields) raw[field.id] = field.type === 'choice' ? form.querySelector(`input[data-field="${field.id}"]:checked`)?.value || '' : form.querySelector(`[data-field="${field.id}"]`)?.value ?? ''; markDecisionDirty(details, Object.keys(unsavedFields(decision, raw, decisionAnswers[key] || {})).length > 0); };
    form.addEventListener('input', syncDirty); form.addEventListener('change', syncDirty);
    details.append(form); list.append(details);
    if (drafts[key]) { applyDecisionDraft(details, decision, drafts[key]); details.open = true; }
  }
  if (focused) { const target = document.getElementById(focused); if (target && list.contains(target)) target.focus({ preventScroll: true }); }
  setText('#ld-counsel-preview', counselSheet(launchPlan, decisionAnswers));
  renderDrill();
}
async function copyDecisionText(text, done) {
  try { await navigator.clipboard.writeText(text); setText('#ld-status', done); }
  catch { setText('#ld-status', 'Copying was blocked by the browser. Use Download lawyer sheet, or select the preview text.'); }
}
$('#ld-copy-record').addEventListener('click', () => copyDecisionText(decisionRecord(launchPlan, launchRecords, decisionAnswers), 'Decision record copied. Share it with your engineer or Claude so the checklist can be updated.'));
$('#ld-copy-counsel').addEventListener('click', () => copyDecisionText(counselSheet(launchPlan, decisionAnswers), 'Lawyer questions copied. Paste them into an email or document for your first call with counsel.'));
$('#ld-download-counsel').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([counselSheet(launchPlan, decisionAnswers)], { type: 'text/markdown' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-questions-for-counsel-${new Date().toISOString().slice(0, 10)}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setText('#ld-status', 'Lawyer sheet downloaded.');
});
$('#ld-clear').addEventListener('click', () => {
  if (!Object.keys(decisionAnswers).length || !window.confirm('Clear all decision answers saved in this browser? Steps already marked done stay done until you clear them in the checklist.')) return;
  decisionAnswers = {}; decisionTimes = {}; for (const d of DECISIONS) discardDrafts.add(decisionKey(d)); try { localStorage.removeItem(DECISIONS_KEY); localStorage.removeItem(DECISION_TIMES_KEY); } catch { /* ignore */ }
  renderDecisions(); setText('#ld-status', 'Decision answers cleared from this browser.');
});
// Incident practice run: a facilitator guide for the "operations/drill" launch step.
// One made-up incident, seven stages from docs/OPERATIONS.md, kept only in this browser.
let drill = { current: null, history: [] }, drillFocus = '', drillPreferred = '';
try { drill = cleanDrill(JSON.parse(localStorage.getItem(DRILL_KEY) || '{}')); } catch { drill = { current: null, history: [] }; }
function saveDrill() { try { localStorage.setItem(DRILL_KEY, JSON.stringify(drill)); } catch { setText('#dr-status', 'This browser blocked saving. The practice run lasts until you close the page.'); } }
function openDrill() {
  const card = document.getElementById('launch-drill'); if (!card) return;
  card.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  (card.querySelector('.dr-stage.is-current h4, input[name="dr-scenario"]:checked, input[name="dr-scenario"]') || card.querySelector('h2'))?.focus({ preventScroll: true });
}
const drillAgo = ms => { const m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return m < 1 ? 'just now' : m === 1 ? '1 minute ago' : `${m} minutes ago`; };
async function copyDrill(text, done) {
  try { await navigator.clipboard.writeText(text); setText('#dr-status', done); }
  catch { setText('#dr-status', 'Copying was blocked by the browser. Use Download record instead.'); }
}
function downloadDrill(run) {
  const url = URL.createObjectURL(new Blob([drillRecord(launchPlan, run)], { type: 'text/markdown' })), a = document.createElement('a');
  a.href = url; a.download = `fynx-incident-practice-${new Date(run.startedAt || Date.now()).toISOString().slice(0, 10)}.md`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setText('#dr-status', 'Practice-run record downloaded.');
}
function drillStartForm(body) {
  const form = el('form', 'dr-start'); form.noValidate = true;
  const set = el('fieldset', 'ld-choice'); set.append(el('legend', '', 'Choose a made-up incident'));
  const pick = Math.max(0, SCENARIOS.findIndex(sc => sc.id === drillPreferred));
  SCENARIOS.forEach((sc, i) => {
    const lab = el('label', `ld-option${i === pick ? ' is-checked' : ''}`), input = el('input');
    input.type = 'radio'; input.name = 'dr-scenario'; input.value = sc.id; input.checked = i === pick;
    input.addEventListener('change', () => { for (const l of set.querySelectorAll('.ld-option')) l.classList.toggle('is-checked', l.querySelector('input').checked); });
    const text = el('span', 'ld-option-text'); text.append(el('span', '', sc.title), el('small', '', sc.story));
    lab.append(input, text); set.append(lab);
  });
  const field = el('div', 'ld-field'), lab = el('label', '', 'Who is taking part (names or roles, separated by commas)'); lab.htmlFor = 'dr-people';
  const people = el('input'); people.id = 'dr-people'; people.maxLength = 300; people.autocomplete = 'off'; people.spellcheck = false; people.placeholder = 'for example Elham, co-founder, support';
  field.append(lab, people, el('p', 'hint', `At least ${MIN_PEOPLE} people for the run to count. One person reads the situation and the questions aloud; everyone answers before anyone opens the procedure.`));
  const warn = el('p', 'launch-note-warn'); warn.setAttribute('role', 'status');
  const actions = el('div', 'ld-actions'), go = el('button', 'button', 'Start the practice run'); go.type = 'submit'; actions.append(go);
  form.append(set, field, actions, warn);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (looksSecret(people.value)) { people.value = ''; warn.textContent = 'That looks like a recovery phrase or key, so it was removed. Never type one into any website.'; return; }
    const run = startRun(form.querySelector('input[name="dr-scenario"]:checked')?.value, people.value); if (!run) return;
    drill = { ...drill, current: run }; saveDrill(); drillFocus = STAGES[0].id; renderDrill();
    setText('#dr-status', `Practice run started: ${findScenario(run.scenario).title}.`);
  });
  body.append(form);
}
function drillStage(run, stage, index, current) {
  const a = run.answers[stage.id], sc = findScenario(run.scenario);
  const state = a ? `is-${a.result}` : current?.id === stage.id ? 'is-current' : 'is-later';
  const li = el('li', `dr-stage ${state}`); li.dataset.stage = stage.id;
  const head = el('h4', '', `${index + 1}. ${stage.title}`); head.tabIndex = -1; li.append(head);
  if (a) {
    li.append(el('p', 'dr-outcome', a.result === 'gap' ? `Gap found${a.followUp ? `: ${a.followUp}` : ''}` : `Handled${a.followUp ? `. Note: ${a.followUp}` : ''}`));
    const change = el('button', 'text-button', 'Change'); change.type = 'button';
    change.addEventListener('click', () => { const answers = { ...drill.current.answers }; delete answers[stage.id]; drill = { ...drill, current: { ...drill.current, answers } }; saveDrill(); drillFocus = stage.id; renderDrill(); });
    li.append(change); return li;
  }
  if (current?.id !== stage.id) return li;
  li.append(el('p', 'dr-prompt', sc.prompts[stage.id]));
  const proc = el('details', 'dr-procedure'); proc.append(el('summary', '', 'Discussed it? Show what the procedure says'), el('p', '', stage.procedure)); li.append(proc);
  const id = `dr-follow-${stage.id}`, lab = el('label', 'launch-note-label', 'What needs to change, or a note (optional unless you found a gap)'); lab.htmlFor = id;
  const input = el('input', 'launch-note'); input.id = id; input.maxLength = 140; input.autocomplete = 'off'; input.spellcheck = false; input.placeholder = 'for example add a second person to the Google account recovery';
  const warn = el('p', 'launch-note-warn'); warn.setAttribute('role', 'status');
  const group = el('div', 'launch-results dr-results'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', `Outcome: ${stage.title}`);
  for (const [result, label] of Object.entries(DRILL_RESULTS)) {
    const b = el('button', `launch-result ${result === 'gap' ? 'result-fail' : 'result-pass'}`, label); b.type = 'button';
    b.addEventListener('click', () => {
      if (looksSecret(input.value)) { input.value = ''; warn.textContent = 'That looks like a recovery phrase or key, so it was removed. Never type one into any website.'; return; }
      const text = cleanFollowUp(input.value);
      if (result === 'gap' && !text) { warn.textContent = 'Write in a few words what needs to change, then press Gap found.'; input.focus(); return; }
      drill = { ...drill, current: answerStage(drill.current, stage.id, result, text) }; saveDrill();
      setText('#dr-status', `${stage.title}: ${result === 'gap' ? 'gap noted' : 'handled'}.`);
      drillFocus = currentStage(drill.current)?.id || 'summary'; renderDrill();
    });
    group.append(b);
  }
  li.append(lab, input, group, warn); return li;
}
function drillSummaryBox(run) {
  const s = runSummary(run), box = el('div', 'dr-summary'); box.id = 'dr-summary';
  const h = el('h4', '', s.complete ? 'All seven stages discussed' : 'Not finished yet'); h.tabIndex = -1; box.append(h);
  box.append(el('p', '', `${s.handled} of ${s.total} stages handled · ${s.gaps.length} gap${s.gaps.length === 1 ? '' : 's'} · ${s.minutes} min so far`));
  if (s.followUps.length) { const ul = el('ul', 'dr-follow'); for (const f of s.followUps) ul.append(el('li', '', `${f.stage.title}: ${f.text}`)); box.append(el('strong', '', 'Follow-ups'), ul); }
  if (s.reasons.length) { const ul = el('ul', 'dr-reasons'); for (const r of s.reasons) ul.append(el('li', '', r)); box.append(ul); }
  const actions = el('div', 'ld-actions'), done = el('button', 'button', 'Finish and mark the step done'); done.type = 'button'; done.disabled = !s.canRecord;
  done.addEventListener('click', () => {
    const now = Date.now(), finished = { ...drill.current, finishedAt: now };
    drill = finishRun(drill, now); saveDrill();
    launchRecords[DRILL_STEP] = { result: 'pass', note: drillNote(finished, now), at: now }; saveLaunchRecords();
    drillFocus = 'history'; renderLaunch({ keepOpen: 'operations' }); renderCryptoTests();
    setText('#dr-status', 'Practice run recorded. The step is marked done in the checklist and the follow-ups are in its note and the record below.');
  });
  actions.append(done);
  const copy = el('button', 'button secondary', 'Copy practice-run record'); copy.type = 'button';
  copy.addEventListener('click', () => copyDrill(drillRecord(launchPlan, drill.current), 'Practice-run record copied. Share it with your team so the follow-ups get done.'));
  const dl = el('button', 'button secondary', 'Download record'); dl.type = 'button'; dl.addEventListener('click', () => downloadDrill(drill.current));
  const stop = el('button', 'text-button', 'Abandon this run'); stop.type = 'button';
  stop.addEventListener('click', () => { if (!window.confirm('Abandon this practice run? Its answers are removed from this browser.')) return; drill = { ...drill, current: null }; saveDrill(); drillFocus = 'start'; renderDrill(); setText('#dr-status', 'Practice run abandoned.'); });
  actions.append(copy, dl, stop); box.append(actions);
  return box;
}
function renderDrill() {
  scheduleGuide();
  const body = document.getElementById('dr-body'); if (!body) return;
  const run = drill.current, rec = launchRecords[DRILL_STEP], recorded = rec?.result === 'pass' || rec?.result === 'skip';
  const score = $('#dr-score'), s = runSummary(run);
  score.replaceChildren(el('strong', '', run ? `${s.answered}/${s.total}` : recorded ? '✓' : '0/7'), el('span', '', run ? 'stages discussed' : recorded ? 'practice recorded' : 'not practised yet'));
  score.className = `sec-score ${!run && recorded ? 'is-done' : ''}`; score.setAttribute('aria-label', run ? `${s.answered} of ${s.total} stages discussed` : recorded ? 'Practice run recorded' : 'No practice run recorded yet');
  body.replaceChildren();
  if (!run) {
    if (recorded) body.append(el('p', 'ld-next', `Practice run recorded ${rec.at ? new Date(rec.at).toLocaleDateString() : ''}. Run another after big changes, new team members, or once a year.`));
    drillStartForm(body);
  } else {
    const sc = findScenario(run.scenario), head = el('div', 'dr-run');
    head.append(el('h3', '', sc.title), el('blockquote', 'dr-story', sc.story));
    const meta = el('p', 'muted dr-meta'); meta.append(document.createTextNode(`${run.people.length ? run.people.join(', ') : 'No one listed yet'} · started `));
    const ago = el('span', '', drillAgo(run.startedAt)); ago.id = 'dr-elapsed'; meta.append(ago); head.append(meta);
    const edit = el('details', 'dr-edit-people'); edit.append(el('summary', '', 'Change who is taking part'));
    const lab = el('label', 'launch-note-label', 'Names or roles, separated by commas'); lab.htmlFor = 'dr-people-edit';
    const input = el('input', 'launch-note'); input.id = 'dr-people-edit'; input.maxLength = 300; input.autocomplete = 'off'; input.spellcheck = false; input.value = run.people.join(', ');
    const save = el('button', 'text-button', 'Save people'); save.type = 'button';
    save.addEventListener('click', () => { if (looksSecret(input.value)) { input.value = run.people.join(', '); return; } drill = { ...drill, current: { ...drill.current, people: parsePeople(input.value) } }; saveDrill(); renderDrill(); setText('#dr-status', 'People updated.'); });
    edit.append(lab, input, save); head.append(edit);
    const current = currentStage(run), list = el('ol', 'dr-stages');
    STAGES.forEach((stage, i) => list.append(drillStage(run, stage, i, current)));
    head.append(list, drillSummaryBox(run)); body.append(head);
  }
  renderFollowUps();
  const hist = $('#dr-history'); hist.replaceChildren();
  if (!drill.history.length) hist.append(el('p', 'muted', 'None yet. Finished runs appear here (the last five).'));
  else {
    const ul = el('ul', 'dr-history');
    for (const past of drill.history) {
      const ps = runSummary(past), li = el('li');
      li.append(el('span', '', `${new Date(past.finishedAt).toLocaleDateString()} · ${ps.scenario.title} · ${past.people.length} people · ${ps.handled}/${ps.total} handled${ps.gaps.length ? ` · ${ps.gaps.length} gap${ps.gaps.length === 1 ? '' : 's'}` : ''}`));
      const c = el('button', 'text-button', 'Copy record'); c.type = 'button'; c.addEventListener('click', () => copyDrill(drillRecord(launchPlan, past), 'Practice-run record copied.'));
      li.append(c); ul.append(li);
    }
    hist.append(ul);
  }
  if (drillFocus) {
    const target = drillFocus === 'summary' ? $('#dr-summary h4') : drillFocus === 'history' ? $('#dr-history') : drillFocus === 'start' ? document.querySelector('input[name="dr-scenario"]') : document.querySelector(`.dr-stage[data-stage="${CSS.escape(drillFocus)}"] ${drillFocus === currentStage(drill.current)?.id ? 'input' : 'h4'}`);
    if (drillFocus === 'history') hist.setAttribute('tabindex', '-1');
    target?.focus({ preventScroll: false }); drillFocus = '';
  }
}
// Follow-ups from finished runs as a to-do list. Ticking one off is saved with the run, in this browser only.
function renderFollowUps() {
  const box = document.getElementById('dr-followups'); if (!box) return;
  const items = followUpList(drill), p = followUpProgress(drill), count = $('#dr-follow-count');
  count.textContent = p.total ? (p.done === p.total ? `All ${p.total} done` : `${p.done} of ${p.total} done`) : 'None yet';
  count.className = `launch-mark ${p.total && p.done === p.total ? 'is-done' : p.total ? 'is-open' : ''}`;
  box.replaceChildren();
  if (!items.length) { box.append(el('p', 'muted', 'No follow-ups yet. When a stage turns up a gap, the follow-up you write appears here after the run is finished.')); return; }
  const ul = el('ul', 'dr-todo');
  items.forEach(item => {
    const id = `dr-todo-${item.runAt}-${item.stage.id}`, li = el('li', item.doneAt ? 'is-done' : '');
    const input = el('input'); input.type = 'checkbox'; input.id = id; input.checked = Boolean(item.doneAt);
    const lab = el('label'); lab.htmlFor = id;
    lab.append(el('span', 'dr-todo-text', item.text), el('small', '', `${item.stage.title} · ${item.scenario?.title || 'Practice run'} · ${new Date(item.runAt).toLocaleDateString()}${item.doneAt ? ` · done ${new Date(item.doneAt).toLocaleDateString()}` : ''}`));
    input.addEventListener('change', () => {
      drill = setFollowUpDone(drill, item.runAt, item.stage.id, input.checked ? Date.now() : 0); saveDrill(); renderFollowUps();
      document.getElementById(id)?.focus({ preventScroll: true });
      const np = followUpProgress(drill);
      setText('#dr-status', `${input.checked ? 'Marked done' : 'Opened again'}: ${item.text}. ${np.done} of ${np.total} follow-ups done.`);
    });
    li.append(input, lab); ul.append(li);
  });
  const actions = el('div', 'actions'), copy = el('button', 'button secondary', 'Copy follow-up list'); copy.type = 'button';
  copy.addEventListener('click', () => copyDrill(followUpText(launchPlan, drill), 'Follow-up list copied. Share it with your team.'));
  actions.append(copy); box.append(ul, actions);
}
setInterval(() => { const ago = document.getElementById('dr-elapsed'); if (ago && drill.current) ago.textContent = drillAgo(drill.current.startedAt); }, 30000);
renderLaunch();

// Crypto tools test guide: setup progress from this page's state plus the owner's wallet launch tests.
// It only reads state and scrolls to controls; it never signs, sends or prepares a transaction.
function guideEl(tag, className, text) { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }
function goToControl(id) {
  const target = document.getElementById(id); if (!target) return;
  target.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  let focusable = id === 'send-form' ? $('#recipient') : target;
  if (focusable.disabled) { focusable = target.closest('.card')?.querySelector('h2'); focusable?.setAttribute('tabindex', '-1'); }
  focusable?.focus({ preventScroll: true });
}
function renderCryptoSetup() {
  scheduleGuide();
  const list = document.getElementById('cg-steps'); if (!list) return;
  let network; try { network = selectedNetwork(); } catch { return; }
  const verified = !!verifiedAddress && connection?.address === verifiedAddress;
  const result = setupSteps({ walletsFound: providers.size > 0, network, connected: !!connection?.address, verified, eth: verified ? lastBalances.eth : null, usdc: verified ? lastBalances.usdc : null, transactions: [...journal.values()] });
  const score = $('#cg-score'); score.replaceChildren(guideEl('strong', '', `${result.done}/${result.total}`), guideEl('span', '', result.ready ? 'ready to test' : 'setup steps'));
  score.className = `sec-score ${result.ready ? 'is-done' : ''}`; score.setAttribute('aria-label', `${result.done} of ${result.total} setup steps done`);
  list.replaceChildren();
  result.steps.forEach((step, index) => {
    const li = guideEl('li', `cg-step is-${step.state}`); if (step.state === 'current') li.setAttribute('aria-current', 'step');
    const mark = guideEl('span', 'cg-mark', step.done ? '✓' : String(index + 1)); mark.setAttribute('aria-hidden', 'true');
    const body = guideEl('div', 'cg-body');
    body.append(guideEl('strong', '', `${step.title}${step.optional ? ' · optional' : ''}`), guideEl('p', '', step.detail));
    if (!step.done && step.state === 'current') { const b = guideEl('button', 'text-button', step.faucet ? 'Show faucets ↓' : 'Go there ↓'); b.type = 'button'; b.addEventListener('click', () => step.faucet ? goToControl('cg-faucets') : goToControl(step.target)); body.append(b); }
    li.append(mark, body); list.append(li);
  });
  const faucets = faucetsFor(network.id), box = $('#cg-faucets'); box.replaceChildren();
  if (network.testnet && (faucets.eth.length || faucets.usdc.length)) {
    box.tabIndex = -1;
    box.append(guideEl('h3', '', `Free test assets for ${network.name}`));
    for (const [kind, label] of [['eth', 'Test ETH (pays network fees)'], ['usdc', 'Test USDC']]) {
      const row = guideEl('div', 'cg-faucet-row'); row.append(guideEl('span', 'cg-faucet-kind', label));
      for (const f of faucets[kind]) { const a = guideEl('a', 'cg-faucet', `${f.label} ↗`); a.href = f.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; row.append(a); }
      box.append(row);
    }
    box.append(guideEl('p', 'hint', 'Use a wallet that holds no real money. Faucets never need your recovery phrase or a private key: anyone who asks for one is a scam. Test assets have no monetary value; daily limits apply.'));
    show('#cg-faucets', true);
  } else show('#cg-faucets', false);
}
function latestTransaction() {
  let id; try { id = selectedNetwork().id; } catch { return null; }
  return [...journal.values()].filter(t => t.network.id === id).pop() || null;
}
function recordWalletStep(gate, step, patch, focusKey) {
  const key = stepKey(gate.id, step.id), prev = launchRecords[key] || { result: '', note: '', at: 0 };
  const next = { ...prev, ...patch, at: Date.now() };
  if (!next.result && !next.note) delete launchRecords[key]; else launchRecords[key] = next;
  saveLaunchRecords(); renderLaunch(); renderCryptoTests();
  document.querySelector(`#cg-tests [data-step="${CSS.escape(key)}"] ${focusKey}`)?.focus({ preventScroll: true });
}
function renderCryptoTests() {
  const box = document.getElementById('cg-tests'); if (!box) return;
  const { groups, total, done, failed } = walletTests(launchPlan, launchRecords);
  setText('#cg-tests-count', `${done} of ${total} recorded${failed ? ` · ${failed} failed` : ''}`);
  const wasOpen = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.gate)), first = !box.children.length;
  const firstOpen = groups.find(g => g.steps.some(s => s.state !== 'done'))?.gate.id;
  box.replaceChildren();
  const latest = latestTransaction();
  for (const { gate, steps } of groups) {
    const section = guideEl('details', 'cg-gate'); section.dataset.gate = gate.id;
    section.open = first ? gate.id === firstOpen : wasOpen.has(gate.id);
    const recorded = steps.filter(s => s.state === 'done').length, bad = steps.filter(s => s.state === 'failed').length;
    const summary = guideEl('summary'); summary.append(guideEl('strong', '', gate.title), guideEl('span', `cg-gate-count${recorded === steps.length ? ' is-done' : ''}`, `${recorded}/${steps.length}${bad ? ` · ${bad} failed` : ''}`));
    section.append(summary);
    const list = guideEl('ol', 'cg-test-list');
    for (const { step, key, state, result } of steps) {
      const li = guideEl('li', `cg-test is-${state}`); li.dataset.step = key;
      li.append(guideEl('p', 'cg-test-text', step.text));
      const controls = guideEl('div', 'launch-step-controls'), group = guideEl('div', 'launch-results');
      group.setAttribute('role', 'group'); group.setAttribute('aria-label', `Result: ${step.text}`);
      for (const r of RESULTS) {
        const b = guideEl('button', `launch-result result-${r}`, resultLabels[r]); b.type = 'button'; b.dataset.result = r; b.setAttribute('aria-pressed', String(result === r));
        b.addEventListener('click', () => recordWalletStep(gate, step, { result: result === r ? '' : r }, `[data-result="${r}"]`)); group.append(b);
      }
      controls.append(group);
      if (TX_STEPS.has(key) && latest) {
        const note = txNote(latest, launchRecords[key]?.note);
        const add = guideEl('button', 'text-button cg-add-tx', note && note === (launchRecords[key]?.note || '').trim() ? 'Latest transaction added ✓' : 'Add latest transaction ID to note'); add.type = 'button';
        add.disabled = !note || note === (launchRecords[key]?.note || '').trim();
        add.addEventListener('click', () => { const value = txNote(latest, launchRecords[key]?.note); if (!value) { setText('#cg-status', 'The note is full. Edit the note first.'); return; } recordWalletStep(gate, step, { note: value }, '.cg-add-tx'); setText('#cg-status', 'Transaction ID added to the note for this step.'); });
        controls.append(add);
      }
      if (key === REVOKE_STEP) {
        const line = permFor() ? revokeEvidence(permFor(), permNetwork(), permReadingAt) : '';
        if (line) {
          const added = (launchRecords[key]?.note || '').includes(line.replace(/\.$/, ''));
          const b = guideEl('button', 'text-button cg-add-tx sp-add-evidence', added ? 'Allowance reading added ✓' : 'Add zero-allowance reading to note'); b.type = 'button'; b.disabled = added;
          b.addEventListener('click', () => addRevokeEvidence(line, '#cg-status'));
          controls.append(b);
        }
      }
      li.append(controls);
      li.append(stepNoteEditor(key, launchRecords[key]?.note || '', value => { recordWalletStep(gate, step, { note: value }, '.step-note-toggle'); setText('#cg-status', value ? 'Note saved. It also appears in Launch readiness and your test report.' : 'Note removed.'); }, '#cg-status'));
      list.append(li);
    }
    section.append(list); box.append(section);
  }
}
$('#cg-copy-tests').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(walletTestSummary(launchPlan, launchRecords)); setText('#cg-status', 'Summary copied. It lists each test and its result only: no notes, addresses or transaction IDs.'); }
  catch { setText('#cg-status', 'Copying was blocked by the browser.'); }
});
$('#cg-open-launch').addEventListener('click', () => { selectTab('launch'); openGate('signing'); });
$('#run-connection-checks').addEventListener('click', event => run(event.currentTarget, async checkSession => {
  $('#connection-results').replaceChildren(); setText('#connection-status', 'Checking your current connection…');
  const results = await checkConnections({ call: api, wallet: connection });
  checkSession();
  for (const result of results) {
    const row = document.createElement('li'), title = document.createElement('strong'), detail = document.createElement('p');
    title.textContent = `${result.state === 'passed' ? 'Passed' : result.state === 'failed' ? 'Needs attention' : 'Not tested'} · ${result.label}`;
    detail.textContent = result.detail; row.append(title, detail); $('#connection-results').append(row);
  }
  setText('#connection-status', `Checked ${new Date().toLocaleString()}. Results describe this moment only; they do not certify signing, transfers or launch readiness.`);
}, '#connection-status'));
// Section guide: a sticky row of jump buttons on the long tabs (Launch readiness, Crypto tools), each with a
// short live status from what this browser already knows. Read-only; it only scrolls and moves focus.
function scheduleGuide() {
  if (guideFrame || typeof requestAnimationFrame !== 'function') return;
  guideFrame = requestAnimationFrame(() => { guideFrame = 0; try { renderSectionGuide(); } catch { /* the guide must never break the page */ } });
}
function visibleGuideTab() {
  for (const tab of GUIDE_TABS) { const panel = document.getElementById(`tab-${tab}`); if (panel && !panel.hidden) return tab; }
  return null;
}
function guideChips(tab) {
  if (tab === 'security') {
    const { result, passkeys } = securityState(), sum = accessSummary(accessReview, accessToday()), plan = session ? currentEmergencyPlan() : null;
    return securityChips({
      checkup: session ? { done: result.done, total: result.total } : null, tests: identityTests(launchPlan, launchRecords),
      access: { fine: sum.fine, total: sum.total, urgent: sum.urgent.length, risk: sum.risk },
      emergency: plan ? { done: plan.ready, total: plan.total } : null, passkeys: session ? passkeys.length : NaN,
      walletHealth: (() => { const { saved, result } = walletHealthState(); return result ? { bad: result.bad, warn: result.warn, stale: healthAge(saved.facts.checkedAt).stale } : null; })(),
    });
  }
  if (tab === 'registrations') {
    const loaded = waitlistRecords.size && !waitlistEmail ? { loaded: waitlistRecords.size, total: Math.max(waitlistTotal, waitlistRecords.size) } : waitlistRecords.size ? undefined : null;
    let last7 = NaN, quality = null;
    if (loaded) { last7 = summarize(waitlistRecords.values(), { total: waitlistTotal }).last7; quality = checkCounts(waitlistRecords.values(), waitlistFlags); }
    const p = logSummary(privacyLog, localToday());
    return waitlistChips({
      loaded, last7, quality, invited: loaded && pilotResult ? pilotResult.invited.length : NaN,
      outreachDue: outreachSummary(outreachLog, { size: outreachSize(), today: localToday() }).due,
      privacy: privacyLog.entries.length ? p : null, tests: gateTests(launchPlan, launchRecords, 'website'),
    });
  }
  if (tab === 'wallet') {
    let waiting = 0; try { waiting = waitingItems(journal.values(), selectedNetwork().id).length; } catch { waiting = 0; }
    const verified = !!verifiedAddress && connection?.address === verifiedAddress;
    return walletChips({ tests: walletTests(launchPlan, launchRecords), wallet: verified ? 'verified' : connection?.address ? 'connected' : 'none', waiting, mainnet: !!mainnetPolicy().enabled });
  }
  const o = overview(launchPlan, launchRecords);
  const drillEntry = launchIndex.get('operations/drill');
  return launchChips({
    overview: o, dates: ownerDates(), readyYou: launchOrder(launchPlan, launchRecords).readyYou.length,
    session: testSession && !testSession.finished ? sessionProgress(testSession, launchPlan, launchRecords) : null,
    pilot: currentPilotReadiness(), support: briefSupport(tallySummary(supportTally)), rollback: briefRollback(rollbackLog),
    services: briefReliability(serviceLog), decisions: decisionsProgress(launchPlan, launchRecords, decisionAnswers),
    drill: { done: !!drillEntry && stepState(drillEntry.gate, drillEntry.step, launchRecords) === 'done', running: !!drill?.current },
  });
}
function renderSectionGuide() {
  const tab = visibleGuideTab(); if (!tab) return;
  const nav = document.getElementById(`sec-guide-${tab}`); if (!nav) return;
  const items = guideItems(tab, guideChips(tab), sectionShown);
  const focusedId = nav.contains(document.activeElement) ? document.activeElement.dataset.section : null;
  const keepLeft = nav.querySelector('ol')?.scrollLeft || 0;
  const list = el('ol', 'sec-guide-list');
  for (const item of items) {
    const li = el('li'), b = el('button', 'sec-link'); b.type = 'button'; b.dataset.section = item.id; b.dataset.target = item.target;
    b.append(el('span', 'sec-link-label', item.label));
    if (item.chip) { const c = el('span', `sec-chip is-${item.chip.tone}`, item.chip.text); c.setAttribute('aria-hidden', 'true'); b.append(c); }
    b.setAttribute('aria-label', itemLabel(item));
    b.addEventListener('click', () => jumpToSection(item.target));
    li.append(b); list.append(li);
  }
  nav.replaceChildren(list); nav.hidden = items.length < 2;
  list.scrollLeft = keepLeft;
  if (focusedId) list.querySelector(`[data-section="${CSS.escape(focusedId)}"]`)?.focus({ preventScroll: true });
  markActiveSection(false);
}
// A part counts only while it is on screen (it and every parent shown), e.g. Sign-up insights after loading.
function sectionShown(target) { const node = document.querySelector(target); return !!node && !node.hidden && node.getClientRects().length > 0; }
// Coming back to a tab returns to the part you were reading (remembered in this browser; ids only).
function saveResume(next) { resumeParts = next; try { localStorage.setItem(RESUME_KEY, JSON.stringify(next)); } catch { /* private mode: remember for this page only */ } }
function activePartId(tab) {
  const nav = document.getElementById(`sec-guide-${tab}`); if (!nav || nav.hidden) return null;
  const buttons = [...nav.querySelectorAll('.sec-link')]; if (!buttons.length) return null;
  const tops = buttons.map(b => { const node = document.querySelector(b.dataset.target); return node && node.getClientRects().length ? node.getBoundingClientRect().top : NaN; });
  const index = activeIndex(tops, guideLine(nav));
  return index >= 0 ? buttons[index].dataset.section : null;
}
function rememberActivePart(tab) { try { const id = activePartId(tab); if (id) saveResume(rememberPart(resumeParts, tab, id)); } catch { /* never block a tab change */ } }
function resumePart(tab) {
  try { renderSectionGuide(); } catch { return; }
  const target = resumeTarget(resumeParts, tab, sectionShown);
  if (!target) return;
  document.querySelector(target)?.scrollIntoView({ block: 'start', behavior: 'auto' });
  markActiveSection();
}
function guideLine(nav) { return (nav?.getBoundingClientRect().height || 0) + 28; }
function jumpToSection(target) {
  const node = document.querySelector(target); if (!node) return;
  node.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const heading = node.matches('h2, h3') ? node : node.querySelector('h2, h3');
  if (heading) { if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  else if (node.hasAttribute('tabindex')) node.focus({ preventScroll: true });
  const tab = visibleGuideTab(), item = tab && document.querySelector(`#sec-guide-${tab} [data-target="${CSS.escape(target)}"]`);
  if (item) saveResume(rememberPart(resumeParts, tab, item.dataset.section));
}
function markActiveSection(follow = true) {
  const tab = visibleGuideTab(); if (!tab) return;
  const nav = document.getElementById(`sec-guide-${tab}`); if (!nav || nav.hidden) return;
  const buttons = [...nav.querySelectorAll('.sec-link')]; if (!buttons.length) return;
  const tops = buttons.map(b => { const node = document.querySelector(b.dataset.target); return node ? node.getBoundingClientRect().top : NaN; });
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  let index = activeIndex(tops, guideLine(nav));
  if (atEnd) { let last = -1; tops.forEach((t, i) => { if (Number.isFinite(t) && t < window.innerHeight) last = i; }); if (last > index) index = last; }
  buttons.forEach((b, i) => { if (i === index) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  const active = buttons[index], list = nav.querySelector('ol');
  if (follow && active && list) {
    const l = active.offsetLeft - list.offsetLeft, r = l + active.offsetWidth;
    if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) list.scrollLeft = Math.max(0, l - 16);
  }
}
window.addEventListener('scroll', () => {
  if (guideScrollFrame) return;
  guideScrollFrame = requestAnimationFrame(() => { guideScrollFrame = 0; markActiveSection(); });
}, { passive: true });
window.addEventListener('resize', () => markActiveSection(false), { passive: true });
// Check the deadline before accepting input. A suspended tab can wake after the timeout.
let idleTimer;
function armIdleTimer() {
  clearTimeout(idleTimer);
  if (session) idleTimer = setTimeout(checkIdleDeadline, idleLeft(lastActivity));
}
function checkIdleDeadline() {
  if (!session || !auth?.currentUser) return true;
  if (idleLeft(lastActivity) > 0) { armIdleTimer(); return true; }
  ++generation;
  clearPrivateWorkspace();
  setText('#auth-status', 'Signed out after 15 minutes of inactivity.');
  signOut(auth).catch(() => location.reload());
  return false;
}
function recordActivity() {
  if (!session) return true;
  if (!idleLeft(lastActivity)) return checkIdleDeadline();
  lastActivity = Date.now();
  armIdleTimer();
  return true;
}
for (const event of ['pointerdown', 'keydown', 'touchstart', 'click']) window.addEventListener(event, e => {
  if (e.isTrusted && !recordActivity()) { e.preventDefault(); e.stopImmediatePropagation(); }
}, { capture: true });
window.addEventListener('pageshow', checkIdleDeadline);
window.addEventListener('focus', checkIdleDeadline);
document.addEventListener('visibilitychange', checkIdleDeadline);
// Find in workspace: one box above the tabs that finds any tab, part, launch step, decision, support or
// emergency situation, or account in the access review, and opens it. Read-only: it only switches tabs and scrolls.
const findInput = $('#ws-find-input'), findList = $('#ws-find-list'), findPop = $('#ws-find-pop');
function findIndexNow() {
  const decisionStates = Object.fromEntries(DECISIONS.map(d => [decisionKey(d), decisionState(launchPlan, d, launchRecords, decisionAnswers)]));
  return buildFindIndex({ plan: launchPlan, records: launchRecords, decisionStates, decisionAnswers, walletNames, rollbacks: rollbackLog, drill });
}
function currentTabName() { return document.querySelector('[data-tab][aria-selected="true"]')?.dataset.tab || ''; }
function setFindOpen(open) {
  findPop.hidden = !open; findInput.setAttribute('aria-expanded', String(open));
  if (!open) { findActive = -1; findInput.removeAttribute('aria-activedescendant'); }
}
function paintFindActive() {
  const options = [...findList.querySelectorAll('[role="option"]')];
  options.forEach((o, i) => o.setAttribute('aria-selected', String(i === findActive)));
  const active = options[findActive];
  if (active) { findInput.setAttribute('aria-activedescendant', active.id); active.scrollIntoView({ block: 'nearest' }); }
  else findInput.removeAttribute('aria-activedescendant');
}
function renderFind() {
  const query = findClean(findInput.value);
  if (!query.trim()) { findResults = []; findList.replaceChildren(); setText('#ws-find-count', ''); setText('#ws-find-live', ''); setFindOpen(false); return; }
  const r = findSearch(findIndexNow(), query, { tab: currentTabName() });
  findResults = r.results; findActive = r.results.length ? 0 : -1;
  const items = r.results.map((e, i) => {
    const li = el('li', `ws-find-item is-${e.kind}${e.state ? ` state-${e.state}` : ''}`); li.id = `ws-find-opt-${i}`; li.setAttribute('role', 'option');
    li.setAttribute('aria-label', findLabel(e));
    const top = el('span', 'ws-find-top');
    top.append(el('span', 'ws-find-kind', FIND_KINDS[e.kind] || ''));
    if (e.stateText) top.append(el('span', `ws-find-state${e.state ? ` is-${e.state}` : ''}`, e.stateText));
    const title = el('span', 'ws-find-title');
    for (const piece of findHighlight(e.title, query)) title.append(piece.match ? el('mark', '', piece.text) : document.createTextNode(piece.text));
    li.append(top, title, el('span', 'ws-find-where', e.where));
    if (e.snippet) {
      const mine = el('span', 'ws-find-mine'); mine.append(el('span', 'ws-find-mine-label', `${e.mineLabel || 'Your words'}: `));
      for (const piece of findHighlight(e.snippet, query)) mine.append(piece.match ? el('mark', '', piece.text) : document.createTextNode(piece.text));
      li.append(mine);
    }
    li.addEventListener('pointerdown', event => event.preventDefault()); // keep focus in the box until the click lands
    li.addEventListener('click', () => openFindResult(i));
    return li;
  });
  findList.replaceChildren(...items);
  const line = findCountLine(r);
  setText('#ws-find-count', line); setText('#ws-find-live', line);
  setFindOpen(true); paintFindActive();
}
function afterTabPaint(fn) { requestAnimationFrame(() => requestAnimationFrame(fn)); }
function openFindResult(index) {
  const e = findResults[index]; if (!e) return;
  const go = e.go;
  findInput.value = ''; renderFind(); findInput.blur();
  setText('#workspace-status', '');
  if (go.type === 'tab') { selectTab(go.tab); window.scrollTo({ top: Math.max(0, $('.tabs').getBoundingClientRect().top + window.scrollY - 16), behavior: 'auto' }); document.querySelector(`[data-tab="${go.tab}"]`)?.focus({ preventScroll: true }); return; }
  if (go.type === 'scenario') { openEmergencyPlan(go.id); return; }
  if (go.type === 'service') { openAccessService(go.id); return; }
  if (currentTabName() !== e.tab) selectTab(e.tab);
  if (go.type === 'name') { afterTabPaint(() => openWalletName(go.address, go.label)); return; }
  afterTabPaint(() => {
    if (go.type === 'part') {
      if (sectionShown(go.target)) jumpToSection(go.target);
      else { document.querySelector(`[data-tab="${go.tab}"]`)?.focus(); setText('#workspace-status', `“${e.title}” appears on ${FIND_TABS[go.tab]} once its information is loaded or switched on.`); }
    } else if (go.type === 'step') openStep(go.key);
    else if (go.type === 'decision') openDecision(go.key);
    else if (go.type === 'situation') openSituation(go.id);
  });
}
// A wallet name found by the search: with the history loaded, filter it to that wallet; otherwise say how.
function openWalletName(address, label) {
  const short = `${address.slice(0, 6)}…${address.slice(-4)}`;
  if (lastHistory && sectionShown('#hx-tools')) {
    $('#hx-direction').value = 'all'; $('#hx-token').value = 'all'; $('#hx-query').value = address; historyEditing = ''; renderHistory();
    jumpToSection('#hx-tools'); $('#hx-query').focus({ preventScroll: true });
    setText('#hx-status', `Showing transfers with “${label}” (${short}). Clear filters to see everything again.`);
    return;
  }
  jumpToSection('#portfolio-card');
  setText('#workspace-status', `“${label}” is your name for ${short}. Press Load history in Portfolio & history to see its transfers; the search then filters to them.`);
}
function clearFind() { if (!findInput) return; findInput.value = ''; findResults = []; findList.replaceChildren(); setText('#ws-find-count', ''); setText('#ws-find-live', ''); setFindOpen(false); }
findInput.addEventListener('input', renderFind);
findInput.addEventListener('focus', () => { if (findInput.value.trim()) renderFind(); });
findInput.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== findInput) setFindOpen(false); }, 120));
findInput.addEventListener('keydown', event => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    if (!findResults.length) return;
    event.preventDefault();
    if (findPop.hidden) setFindOpen(true);
    findActive = findMove(findActive, event.key === 'ArrowDown' ? 1 : -1, findResults.length); paintFindActive();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    if (findResults.length) openFindResult(findActive >= 0 ? findActive : 0);
  } else if (event.key === 'Escape') {
    if (findInput.value) { event.preventDefault(); clearFind(); } else findInput.blur();
  }
});
document.addEventListener('keydown', event => {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
  const t = event.target;
  if (t instanceof Element && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
  if ($('#workspace').hidden) return;
  event.preventDefault(); findInput.focus(); findInput.select();
});
renderOutreach();
renderPermissions();
renderFees();
ready().catch(error => setText('#auth-status', errorMessage(error)));
