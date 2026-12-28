import "server-only";
/** Route handlers do not get the built-in CSRF check that server actions have, so state-changing ones call this. */
export function sameOrigin(req: Request) { const o = req.headers.get("origin"), h = req.headers.get("x-forwarded-host") ?? req.headers.get("host"); try { return !!o && new URL(o).host === h; } catch { return false; } }
