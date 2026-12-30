import type { ModuleContext } from '../context.js';
/** One module page per iframe. Keep the latest accepted role even while the tile is unmounted. */
type Role = ModuleContext['agentRole'];
export declare function pageRole(): "primary" | "secondary" | "tertiary" | null | undefined;
export declare function observeRole(listener: () => void): () => void;
export declare function setPageRole(connection: symbol, role: Role): void;
export declare function forgetPageRole(connection: symbol): void;
export {};
