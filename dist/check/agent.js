import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { AGENT_DELIVERY, AGENT_SETUP, AGENT_TASKS, serviceDescriptor } from '../services.js';
import { UNINSTALL_SCRIPT } from '../uninstall.js';
import { manifestOf, sourcesOf } from './parts.js';
/** 2.200.0. The conformance as a feature: the module's behaviour runs `agent-conformance.feature` with its steps. */
const CONFORMANCE_FEATURE = /kehikot-module-protocol\/testing['"][\s\S]*\b(?:agentConformanceSteps|agentConformanceFeature|AGENT_CONFORMANCE_FEATURE)\b|agent-conformance\.feature/;
/**
 * The conformance as one test (2.96.0).
 * TODO(remove-agent-conformance-test): drop this, and `OLD_WITH_TASKS`, once all five agent modules (Claude, Codex,
 * Vibe, OpenCode, Antigravity) run agent-conformance.feature and have deleted test/agent-conformance.test.ts.
 */
const CONFORMANCE_TEST = /kehikot-module-protocol\/testing['"][\s\S]*\b(?:expectAgentConformance|agentConformance)\s*\(/;
const runsConformance = (text) => CONFORMANCE_FEATURE.test(text) || CONFORMANCE_TEST.test(text);
/** 2.99.0. The conformance given `tasks` (`tasks:` or the shorthand `tasks,` / `tasks }`). */
const OLD_WITH_TASKS = /\b(?:expectAgentConformance|agentConformance)\s*\(\s*\{[\s\S]*?\btasks\s*[:,}]/;
/** 2.200.0. The steps given `tasks`: in the options, or in what makes them. */
const WITH_TASKS = /\bagentConformanceSteps\s*\([\s\S]*?\btasks\s*[:,}]/;
const givesTasks = (text) => WITH_TASKS.test(text) || OLD_WITH_TASKS.test(text);
/** Test files under a module directory (test/, tests/, behaviour/, or `*.test.*` anywhere outside node_modules). */
function testsOf(dir) {
    const out = [];
    const walk = (at, inTests) => {
        if (!existsSync(at))
            return;
        for (const entry of readdirSync(at, { withFileTypes: true })) {
            if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist')
                continue;
            const full = join(at, entry.name);
            if (entry.isDirectory())
                walk(full, inTests || entry.name === 'test' || entry.name === 'tests' || entry.name === 'behaviour');
            else if (/\.(?:[cm]?[jt]sx?)$/.test(entry.name) && (inTests || /\.(?:test|spec)\./.test(entry.name)))
                out.push({ path: relative(dir, full), text: readFileSync(full, 'utf8') });
        }
    };
    walk(dir, false);
    return out;
}
const AGENT_SERVICES = [AGENT_DELIVERY, AGENT_TASKS, AGENT_SETUP];
const LISTS_MESSAGE_TOOLS = /\bmessageToolsFor\s*\(/;
/**
 * 2.108.2. Does this module run conversations? It messages, and it provides an `agent.*` service or
 * lists the message tools on its door. A module that only sends (`messages.tell`) does neither.
 */
export function isAgentModule(manifest, sources) {
    if (!(manifest.declares?.uses ?? []).includes('agents:message'))
        return false;
    if (AGENT_SERVICES.some((name) => manifest.services?.[name] != null))
        return true;
    return sources.some((one) => LISTS_MESSAGE_TOOLS.test(one.text));
}
/** The check over a manifest and the module's files. Pure but for what it is handed. */
export function checkAgentFiles(manifest, sources, tests) {
    const module = manifest.id ?? 'This module';
    if (!isAgentModule(manifest, sources) && !tests.some((one) => runsConformance(one.text)))
        return { module, agent: false, failures: [] };
    const failures = [];
    if (!serviceDescriptor(AGENT_DELIVERY, manifest.services?.[AGENT_DELIVERY])) {
        failures.push(`${module} messages (agents:message) and provides no agent.delivery whose descriptor parses: services['agent.delivery'] = { name, program, deliver, adopt }.`);
    }
    if (!tests.some((one) => runsConformance(one.text))) {
        failures.push(`${module} has no test that runs the shared conformance: run agent-conformance.feature from its behaviour/features.test.ts with agentConformanceSteps (kehikot-module-protocol/testing), given its door.`);
    }
    if (serviceDescriptor(AGENT_TASKS, manifest.services?.[AGENT_TASKS]) && !tests.some((one) => givesTasks(one.text))) {
        failures.push(`${module} provides agent.tasks and its conformance gives no tasks ({ start, program }): pass them, so that start is held to answering within a second against a program that is slow to boot.`);
    }
    const cleanUp = sources.find((one) => one.path === UNINSTALL_SCRIPT);
    if (!cleanUp || !/\brunUninstall\s*\(/.test(cleanUp.text)) {
        failures.push(`${module} has no ${UNINSTALL_SCRIPT} at its root that calls runUninstall (kehikot-module-protocol/serve): add one that removes what it writes outside its folder (session folders, agent settings or skills), so Uninstall takes it all away.`);
    }
    /* 2.110.0: a conversation a restart cut off is woken to carry on (`restart.ts`). */
    const all = sources.map((one) => one.text).join('\n');
    const resumes = /\bresumeLine\s*\(/.test(all) && /\bcutOffByRestart\s*\(/.test(all) && /\bkeepsCutOffMark\s*\(/.test(all);
    if (serviceDescriptor(AGENT_DELIVERY, manifest.services?.[AGENT_DELIVERY]) && !resumes) {
        failures.push(`${module} does not wake the conversations a restart cut off: keep a mark with keepsCutOffMark, find them at start with cutOffByRestart, and wake each once with resumeLine (kehikot-module-protocol).`);
    }
    const gated = sources.filter((one) => /\?\s*(?:await\s*)?messageToolsFor\s*\(|messageToolsFor\s*\([^)]*\)\s*\)?\s*:\s*\[\s*\]/.test(one.text)).map((one) => one.path);
    if (gated.length)
        failures.push(`${gated.join(', ')}: the message tools are listed only behind a token. List them to every caller; an unknown conversation is answered in words.`);
    return { module, agent: true, failures };
}
/** One module directory, read and checked. */
export async function checkAgentModule(dir) {
    const at = resolve(dir);
    let manifest;
    try {
        manifest = await manifestOf(at);
    }
    catch (error) {
        return { module: at, agent: false, failures: [`${at}: its manifest could not be loaded (${error instanceof Error ? error.message : String(error)}).`] };
    }
    if (!manifest)
        return { module: at, agent: false, failures: [] };
    /* 2.155.0: with the code of the packages built for modules it runs (the agent kit), which is the module's own once moved there. */
    return checkAgentFiles(manifest, sourcesOf(at, { follow: true }), testsOf(at));
}
/** What the command prints for one module. */
export function saidAgent(check) {
    const head = check.failures.length ? `FAIL  ${check.module}` : check.agent ? `ok    ${check.module} — agent module, conformance wired` : `ok    ${check.module} — not an agent module`;
    return [head, ...check.failures.map((failure) => `      ! ${failure}`)].join('\n');
}
