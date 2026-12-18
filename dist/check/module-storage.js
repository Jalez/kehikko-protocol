import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
/**
 * 2.205.0. The storage boundary for one module (`kehikot-check-module`), the rule of the host's `check:storage`
 * (Jalez/kehikko `dev/storage-boundary.ts`) for a module's own files, so it holds in the module's CI and not only on a
 * machine that has the host. A project's data goes only under `<project>/.kehikot/<module>/`, built with the
 * protocol's helpers (`KEHIKOT_DIR`, `kehikotDir`, `moduleDir`, `moduleFile`): never a `data/` folder beside the
 * program, never a path under the home folder, never a write anchored where the program is. The machine-level
 * places the host allows a module are allowed here (each with the host's reason, shortened); a one-off says
 * `kehikot-storage: allow <reason>` on its line or the one above, as the host's check reads it.
 */
const ALLOW = [
    /* ~/Library/Application Support/Kehikot (an XDG data dir elsewhere): the machine's Kehikot state. */
    { match: /Application Support['"`]?\s*,\s*['"`]Kehikot|Application Support\/Kehikot|['"`]\.local['"`]\s*,\s*['"`]share|XDG_DATA_HOME/ },
    /* The Browser module's Chromium profile, in that machine folder. */
    { match: /browser-profile/, file: /(^|\/)browser\/engine\.ts$/ },
    /* ~/Library/Caches/Kehikot (the system's cache dir): what a module can make again. */
    { match: /Caches['"`]?\s*,\s*['"`]Kehikot|Caches\/Kehikot|XDG_CACHE_HOME.*['"`]kehikot['"`]|['"`]\.cache['"`]\s*\)?\s*,\s*['"`]kehikot|LOCALAPPDATA.*['"`]Kehikot['"`]\s*,\s*['"`]Cache/ },
    /* Machine folders the host names by variable: keys, Try's store, the launch secret. */
    { match: /KEHIKOT_KEYS_DIR|review-factory\.key|KEHIKOT_TRY_DIR|KEHIKOT_LAUNCH_DIR/ },
    /* ~/.claude*: Claude Code's own configuration, where Claude looks for it. */
    { match: /\.claude\b/ },
    /* ~/.agents/skills: where Codex reads a person's skills, each folder marked by the module that wrote it. */
    { match: /['"`]\.agents['"`]\s*,\s*['"`]skills['"`]|\.agents\/skills/ },
    /* ~/Library/Logs/Kehikot: where macOS keeps the output of the modules the host starts. */
    { match: /Library['"`]?\s*,\s*['"`]Logs|Library\/Logs/ },
    /* Temporary folders are scratch, and an in-memory database stores nothing. */
    { match: /tmpdir\(\)|mkdtemp|['"`]\/tmp\b|\$TMPDIR|\bTMPDIR\b|:memory:/ },
];
const INLINE = /kehikot-storage:\s*allow\s+\S/;
const SOURCE = /*#__PURE__*/ new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.sh']);
const SKIP_DIRS = /*#__PURE__*/ new Set(['node_modules', 'dist', 'build', 'target', 'coverage', '.git', '.claude', '.kehikot', 'test', 'tests', '__tests__', 'dev']);
const SKIP_FILE = /\.(test|spec)\.[cm]?[jt]sx?$|\.d\.ts$/;
const HELPERS = /\bKEHIKOT_DIR\b|\bkehikotDir\b|\bmoduleDir\b|\bmoduleFile\b|\bprojectFile\b/;
const RULES = [
    { rule: 'a data/ folder beside the program', code: true, match: /\b(?:join|resolve|joinPath)\([^;]*?['"`]data['"`]/ },
    { rule: 'a data/ folder beside the program', code: true, match: /['"`](?:\.\/)?data\/[\w.-]/ },
    { rule: 'a data/ folder beside the program', shell: true, match: /(?:^|[\s"'=/}])data\/[\w.-]/ },
    { rule: 'a path under the home folder', code: true, match: /\b(?:join|resolve|joinPath)\(\s*(?:os\.)?(?:homedir\(\)|process\.env\.HOME\b)|\$\{\s*(?:(?:os\.)?homedir\(\)|process\.env\.HOME)\s*\}\// },
    { rule: 'a path under the home folder', shell: true, match: /\b(?:mkdir|touch|tee|cp|mv|ln)\b[^#]*(?:\$HOME|\$\{HOME\}|~)\/|>>?\s*["']?(?:\$HOME|\$\{HOME\}|~)\// },
    {
        rule: 'a write anchored where the program is',
        code: true,
        match: /(?:writeFileSync|appendFileSync|mkdirSync|createWriteStream|Bun\.write|new Database)\([^;]*(?:import[.]meta[.]dir(?:name)?|__dirname|process\.cwd\(\)|\bHERE\b|\bROOT\b)/,
    },
];
/** One line without its comments (a shell `#`, or `//` and block comments), given whether a block is open. */
function codeOf(line, shell, state) {
    if (shell)
        return line.trimStart().startsWith('#') ? '' : line.replace(/\s#\s.*$/, '');
    let out = '';
    let rest = line;
    while (rest) {
        if (state.block) {
            const end = rest.indexOf('*/');
            if (end < 0)
                return out;
            state.block = false;
            rest = rest.slice(end + 2);
            continue;
        }
        const open = rest.indexOf('/*');
        const at = rest.search(/(^|\s)\/\//);
        const slashes = at < 0 ? -1 : rest.indexOf('//', at);
        if (open >= 0 && (slashes < 0 || open < slashes)) {
            out += rest.slice(0, open);
            state.block = true;
            rest = rest.slice(open + 2);
            continue;
        }
        return out + (slashes >= 0 ? rest.slice(0, slashes) : rest);
    }
    return out;
}
/** One file's lines that keep data outside the project's `.kehikot/`. */
function scan(text, file) {
    const shell = extname(file) === '.sh';
    const lines = text.split('\n');
    const state = { block: false };
    const found = [];
    lines.forEach((raw, n) => {
        const was = state.block;
        const stripped = !shell && !was && /^\*(?:\s|\/|$)/.test(raw.trimStart()) ? '' : codeOf(raw, shell, state);
        if (!stripped.trim() || INLINE.test(raw) || INLINE.test(lines[n - 1] ?? ''))
            return;
        if (ALLOW.some((entry) => entry.match.test(stripped) && (!entry.file || entry.file.test(file))))
            return;
        let rule = RULES.find((one) => (shell ? one.shell : one.code) && one.match.test(stripped))?.rule;
        if (!rule && !shell && !HELPERS.test(text) && /new Database\(/.test(stripped))
            rule = 'a database outside .kehikot/<module>/';
        if (rule)
            found.push(`${file}:${n + 1}: ${rule}: ${raw.trim().slice(0, 140)}`);
    });
    return found;
}
/** Every line of the module's own files that stores outside `<project>/.kehikot/<module>/`. */
export function storageFailures(dir) {
    const found = [];
    const walk = (at) => {
        if (!existsSync(at))
            return;
        for (const entry of readdirSync(at, { withFileTypes: true })) {
            if (SKIP_DIRS.has(entry.name))
                continue;
            const path = join(at, entry.name);
            if (entry.isDirectory())
                walk(path);
            else if (SOURCE.has(extname(entry.name)) && !SKIP_FILE.test(entry.name))
                found.push(...scan(readFileSync(path, 'utf8'), relative(dir, path)));
        }
    };
    walk(dir);
    return found;
}
