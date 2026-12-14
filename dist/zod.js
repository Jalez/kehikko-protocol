/**
 * zod, as every schema in this package is built with it: each schema's methods bound on first use.
 *
 * ## Why
 *
 * zod 3 binds 24 of its methods (`parse`, `safeParse`, `optional`, `array`, …) onto every schema, in the
 * constructor, whether or not anything ever calls them: 25 functions per schema. This package builds
 * about 4,300 schemas when it is imported, so the host and every module held ~107,000 functions and
 * ~12 MB of heap they never used (the host's performance recording counted them), in every process.
 *
 * Here, before any schema is built (every file of this package takes `z` from this one), each of those
 * methods becomes an accessor on `ZodType.prototype`:
 *
 *  - read from a schema, it binds the method to that schema and keeps the bound function on it, as
 *    the constructor used to: `const parse = schema.parse; parse(x)` works, and reads the same function
 *    every time;
 *  - while the constructor runs, it hands back one stand-in per method, shared by every schema, whose
 *    `bind` makes nothing, and the setter drops what the constructor assigns; so building a schema
 *    makes none of these functions, even for a moment, and a schema never asked for a method holds none. The constructor assigns `~standard` last,
 *    after the binds, which is how "while the constructor runs" is told: a schema with no own
 *    `~standard` yet is still being built;
 *  - assigned outside the constructor, it is kept on that schema alone.
 *
 * A class outside zod that overrides one of these methods is not touched: its own method shadows the
 * accessor, and the constructor binds it as before.
 *
 * ## When it stays out
 *
 * It is installed once per copy of zod (a mark on its prototype), and only for a zod that binds in its
 * constructor and assigns `~standard` after (zod 3.24 and later). It then checks itself on a schema; if
 * that schema does not answer as before, it is taken back out. A zod it does not recognise is left as
 * it is, and costs what it always cost.
 */
import { z, ZodType } from 'zod';
const LAZY = [
    'parse',
    'safeParse',
    'parseAsync',
    'safeParseAsync',
    'spa',
    'refine',
    'refinement',
    'superRefine',
    'optional',
    'nullable',
    'nullish',
    'array',
    'promise',
    'or',
    'and',
    'transform',
    'brand',
    'default',
    'catch',
    'describe',
    'pipe',
    'readonly',
    'isNullable',
    'isOptional',
];
const MARK = Symbol.for('kehikot-module-protocol.lazy-bound');
/** What the constructor's `bind` gets while a schema is built: nothing is made, and the setter drops it. */
const BUILDING = Symbol('a schema being built');
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const keep = (object, key, value) => Object.defineProperty(object, key, { value, writable: true, configurable: true, enumerable: true });
/** Whether this zod binds in its constructor, as zod 3.24–3.25 do: a schema made now holds its own `parse` and `~standard`. */
function bindsEachSchema() {
    const probe = z.string();
    return own(probe, 'parse') && own(probe, 'safeParse') && own(probe, '~standard');
}
/** Whether a schema built now answers as one did before. */
function stillAnswers() {
    try {
        const schema = z.object({ a: z.string().optional() });
        const { parse } = schema;
        const bare = z.string();
        return (!own(bare, 'parse')
            && parse({ a: 'x' }).a === 'x'
            && schema.parse === parse
            && schema.safeParse({ a: 1 }).success === false
            && typeof schema.spa === 'function'
            && z.string().optional().isOptional());
    }
    catch {
        return false;
    }
}
function install() {
    const proto = ZodType.prototype;
    if (own(proto, MARK) || !bindsEachSchema())
        return;
    const before = new Map();
    for (const name of LAZY) {
        /* `spa` is the constructor's alias of `safeParseAsync`; it has no method of its own. */
        const method = (name === 'spa' ? proto.safeParseAsync : proto[name]);
        if (typeof method !== 'function')
            continue;
        before.set(name, Object.getOwnPropertyDescriptor(proto, name));
        /* What the constructor reads while it binds: the method, whose `bind` makes nothing and says so. One for every schema. */
        const building = Object.defineProperty(function (...args) {
            return method.apply(this, args);
        }, 'bind', { value: () => BUILDING });
        Object.defineProperty(proto, name, {
            configurable: true,
            get() {
                /* Read off a prototype: the method itself. */
                if (own(this, 'constructor'))
                    return method;
                /* Read by the constructor, before the schema is whole. */
                if (!own(this, '~standard'))
                    return building;
                const bound = method.bind(this);
                keep(this, name, bound);
                return bound;
            },
            set(value) {
                /* The constructor's own bind (or its `spa` alias), which nothing will read: dropped. Anything else is kept. */
                if (!own(this, '~standard'))
                    return;
                keep(this, name, value);
            },
        });
    }
    keep(proto, MARK, true);
    if (stillAnswers())
        return;
    for (const [name, descriptor] of before) {
        if (descriptor)
            Object.defineProperty(proto, name, descriptor);
        else
            delete proto[name];
    }
    delete proto[MARK];
}
install();
export { z };
