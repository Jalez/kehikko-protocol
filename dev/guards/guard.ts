/** One guard of `dev/guards.ts`: what it holds, the deleted test it took over from, and what is wrong now (nothing: it holds). */
export interface Guard {
  name: string
  replaces: string
  check: () => string[] | Promise<string[]>
}
