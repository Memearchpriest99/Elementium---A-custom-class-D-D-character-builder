export function cleanEnv(): NodeJS.ProcessEnv;
export function mergeTicket(
  branch: string,
  opts?: { cwd?: string; check?: string; log?: (...a: unknown[]) => void },
): { ok: boolean; reason?: string };
