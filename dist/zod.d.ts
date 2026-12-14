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
import { z } from 'zod';
export { z };
