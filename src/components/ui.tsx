"use client";
import { useMessages, useTranslations } from "next-intl";
import { createContext, startTransition, useActionState, useCallback, useContext, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useRouter } from "@/i18n/routing";
import type { ActionResult } from "@/lib/constants";
import type { Messages } from "@/i18n/messages";

type ErrKey = keyof Messages["errors"];
export function useError() {
  // Back-office messages are only sent to the browser inside /admin.
  const t = useTranslations("errors"), staff = (useMessages() as Partial<Messages>).adminErrors as Record<string, string> | undefined;
  return useCallback((c: string) => (staff?.[c] && c !== "invalid" ? staff[c] : t.has(c as ErrKey) ? t(c as ErrKey) : t("generic")), [t, staff]);
}

/* ------------------------------------------------------------- toasts */
const ToastCtx = createContext<(m: ReactNode, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function Toaster({ children }: { children: ReactNode }) {
  const [list, set] = useState<{ id: number; m: ReactNode; bad?: boolean }[]>([]), n = useRef(0);
  const push = useCallback((m: ReactNode, bad?: boolean) => { const id = ++n.current; set((l) => [...l.slice(-2), { id, m, bad }]); setTimeout(() => set((l) => l.filter((x) => x.id !== id)), 5000); }, []);
  return <ToastCtx value={push}>{children}<div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex flex-col items-center gap-2">{list.map((x) => <div key={x.id} className={`rise pointer-events-auto flex items-center gap-4 px-5 py-3.5 shadow-xl shadow-black/20 ${x.bad ? "bg-bad text-bg" : "bg-ink text-bg"}`}>{x.m}</div>)}</div></ToastCtx>;
}
/* -------------------------------------------------------------- forms */
type State = ActionResult<{ redirect?: string }> | null;
const FormCtx = createContext<State>(null);
/** Form bound to a server action. Keeps what the customer typed when the server rejects it. */
export function Form({ action, children, submit, pending: pendingLabel, done, resetOnDone, className = "space-y-5", button = "btn w-full", after, onDone, disabled }: {
  action: (s: unknown, f: FormData) => Promise<ActionResult<{ redirect: string }> | ActionResult>; children?: ReactNode; submit: ReactNode; pending?: ReactNode; done?: ReactNode; resetOnDone?: boolean; className?: string; button?: string; after?: ReactNode; onDone?: () => void; disabled?: boolean;
}) {
  const [state, run, busy] = useActionState(action as (s: State, f: FormData) => Promise<State>, null), ref = useRef<HTMLFormElement>(null), router = useRouter(), err = useError(), cb = useRef(onDone);
  cb.current = onDone;
  useEffect(() => {
    if (!state) return;
    if (state.ok) { if (state.redirect) { if (state.redirect.startsWith("/")) router.push(state.redirect); else location.assign(state.redirect); } else { if (resetOnDone) ref.current?.reset(); cb.current?.(); } }
    else ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state, router, resetOnDone]);
  const going = busy || (state?.ok && !!state.redirect);
  return (
    <FormCtx value={state}>
      <form ref={ref} noValidate className={className} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); startTransition(() => run(f)); }}>
        {children}
        {state && !state.ok && <p role="alert" className="text-bad">{err(state.error)}</p>}
        {state?.ok && !state.redirect && done && <p role="status" className="text-ok">{done}</p>}
        <button className={button} disabled={going || disabled}>{going && pendingLabel ? pendingLabel : submit}</button>
        {after}
      </form>
    </FormCtx>
  );
}
export function Field({ label, name, hint, optional, area, ...p }: { label: string; name: string; hint?: string; optional?: string; area?: boolean } & ComponentProps<"input">) {
  const s = useContext(FormCtx), id = useId(), err = useError(), code = s && !s.ok ? s.fields?.[name] : undefined, d = code || hint ? `${id}-d` : undefined;
  const a = { id, name, "aria-invalid": code ? true : undefined, "aria-describedby": d, className: "field" };
  return <div><label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}{optional && <span className="font-normal text-muted"> ({optional})</span>}</label>{area ? <textarea rows={4} {...(p as ComponentProps<"textarea">)} {...a} /> : <input {...p} {...a} />}{d && <p id={d} className={`mt-1.5 text-sm ${code ? "text-bad" : "text-muted"}`}>{code ? err(code) : hint}</p>}</div>;
}
export function Check({ label, ...p }: { label: ReactNode } & ComponentProps<"input">) { return <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 shrink-0 accent-[var(--wine)]" {...p} />{label}</label>; }
