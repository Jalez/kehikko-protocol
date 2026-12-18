import { FakeAnswers } from './kehikot-answers.js';
export declare class FakeDoors extends FakeAnswers {
    private server;
    private origin;
    /** The routes a module's server reads, GET: a token's place, a project by name or folder, a pass this host minted. */
    private hostRoute;
    private route;
    /** Listen on 127.0.0.1, on any free port; answers its origin. Once: a second call answers the same. */
    listen(): Promise<string>;
    /** The environment that makes a module's server ask this host and no other (`KEHIKOT_HOST`, `KEHIKOT_ORIGINS`, `KEHIKOT_ORIGIN`). */
    env(): Promise<Record<string, string>>;
    /** Put `env()` in this process's environment; answers what puts back what was there. */
    install(): Promise<() => void>;
    close(): Promise<void>;
}
