/**
 * Flags accepted by each command: the single source used by every command (assertKnownFlags)
 * and by `pipeline`, which gives each step only the flags that step accepts.
 */
import type { ParsedArgs } from './args.ts';

export const COMMAND_FLAGS = {
  scrape: ['date', 'max-budget', 'source', 'feeds', 'max-pages', 'offline', 'rescope', 'help'],
  classify: ['date', 'max-budget', 'accept-drafts', 'help'],
  'download-documents': ['date', 'max-budget', 'include-pending', 'keys', 'help'],
  analyze: ['date', 'max-budget', 'accept-drafts', 'keys', 'help'],
  export: ['date', 'max-budget', 'help'],
  audit: ['date', 'max-budget', 'links', 'help'],
  // Accepted and ignored like in every command (merge always joins every accepted date).
  merge: ['date', 'max-budget', 'help'],
  daily: ['date', 'max-budget', 'max-dates', 'ai', 'ai-provider', 'trigger', 'help'],
  'blocked-sources': ['date', 'max-budget', 'offline', 'help'],
  'review-capture': ['date', 'file', 'help'],
  'source-check': ['date', 'max-budget', 'help'],
} as const satisfies Record<string, readonly string[]>;

export type CommandName = keyof typeof COMMAND_FLAGS;

export function isCommandName(name: string): name is CommandName {
  return Object.hasOwn(COMMAND_FLAGS, name);
}

/** Flags of a pipeline invocation that no step accepts (a usage error before anything runs). */
export function flagsUnknownToSteps(args: ParsedArgs, steps: readonly CommandName[]): string[] {
  const known = new Set<string>(steps.flatMap((s) => COMMAND_FLAGS[s]));
  return [...args.flags.keys()].filter((k) => !known.has(k));
}

/** The arguments of one pipeline step: the same values, restricted to the flags that step accepts. */
export function argsForStep(args: ParsedArgs, step: CommandName): ParsedArgs {
  const allowed = new Set<string>(COMMAND_FLAGS[step]);
  return { ...args, command: step, flags: new Map([...args.flags].filter(([k]) => allowed.has(k))) };
}
