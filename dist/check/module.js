import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { couplingSaid, officialModules } from './module-coupling.js';
import { helpFailures, iconSaid, introFailures, manifestsBuilt, portFailures, strictFailures, usesFailures, versionFailures, } from './module-manifest.js';
import { pageSaid } from './module-page.js';
import { rowsDrift } from './module-rows.js';
import { servicesSaid, skillsSaid } from './module-skills.js';
import { storageFailures } from './module-storage.js';
import { sourcesOf } from './parts.js';
const failing = (failures) => ({ failures, notes: [] });
/** Every part of the check over one module directory. */
export async function checkWholeModule(dir, options = {}) {
    const at = realpathSync(resolve(dir));
    const check = { module: at, failures: [], warnings: [], notes: [] };
    const add = (part, said) => {
        for (const one of new Set(said.failures))
            check.failures.push({ part, said: one });
        for (const one of new Set(said.warnings ?? []))
            check.warnings.push({ part, said: one });
        for (const one of new Set(said.notes))
            check.notes.push({ part, said: one });
    };
    const built = await manifestsBuilt(at);
    add('manifest', { failures: [], notes: built.notes });
    const served = built.reads.at(-1);
    if (!served) {
        add('manifest', failing(['no manifest was built: manifest.ts (or doors.ts) builds none with manifestSchema.']));
        return check;
    }
    check.module = typeof served.raw.id === 'string' ? served.raw.id : at;
    const raw = served.raw;
    add('manifest', failing(strictFailures(built.reads)));
    add('uses', failing(usesFailures(raw)));
    add('icon', iconSaid(raw));
    add('port', portFailures(built.exported));
    add('help', helpFailures(raw));
    add('intro', failing(introFailures(at, raw)));
    add('version', failing(versionFailures(at, raw)));
    add('skills', await skillsSaid(at, raw));
    const code = sourcesOf(at);
    add('services', servicesSaid(raw, code));
    const official = await officialModules(options.official);
    if (official)
        add('coupling', { ...couplingSaid(at, check.module, raw, code, official), notes: [] });
    else
        add('coupling', { failures: [], notes: ['The official module list could not be read: whether it names another module is not checked.'] });
    add('page', pageSaid(at));
    add('storage', failing(storageFailures(at)));
    add('rows', await rowsDrift(at));
    return check;
}
/** What the command prints for one module. */
export function saidModule(check) {
    return [
        `${check.failures.length ? 'FAIL' : 'ok  '}  ${check.module}`,
        ...check.failures.map((one) => `      ! ${one.part}: ${one.said}`),
        ...check.warnings.map((one) => `      ~ ${one.part} (warning): ${one.said}`),
        ...check.notes.map((one) => `        ${one.part}: ${one.said}`),
    ].join('\n');
}
