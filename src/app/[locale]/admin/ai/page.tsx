import { desc, gte, sql } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { saveAi } from "@/actions/admin";
import { Select } from "@/components/admin";
import { Head, Section, Table } from "@/components/admin-ui";
import { Check, Field, Form } from "@/components/ui";
import { db, schema } from "@/db/client";
import { requireStaffPage } from "@/server/auth";
import { getSetting } from "@/server/settings";
const names = { "claude-opus-5-6": "Claude Opus 5.6", "claude-sonnet-5-6": "Claude Sonnet 5.6", "claude-haiku-5-5": "Claude Haiku 5.5" };
export default async function Ai() {
  await requireStaffPage("ai");
  const u = schema.aiUsage, [t, fmt, s, use] = await Promise.all([getTranslations("admin"), getFormatter(), getSetting("ai"), db.select({ day: u.day, engine: u.engine, n: sql<number>`count(*)::int`, i: sql<number>`sum(input_tokens)::int`, o: sql<number>`sum(output_tokens)::int`, f: sql<number>`(count(*) filter (where failed))::int`, ms: sql<number>`avg(latency_ms)::int` }).from(u).where(gte(u.day, new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10))).groupBy(u.day, u.engine).orderBy(desc(u.day), u.engine)]);
  return (
    <>
      <Head title={t("ai")} />
      <p className="mb-8 border border-gold p-4">{process.env.ANTHROPIC_API_KEY ? t("keyOk") : t("keyMissing")}</p>
      <Form action={saveAi} submit={t("save")} done={t("saved")} button="btn" className="space-y-6"><Check name="enabled" defaultChecked={s.enabled} label={t("aiEnabled")} /><div className="grid gap-4 md:grid-cols-3"><Select name="provider" label={t("provider")} defaultValue={s.provider} options={[{ v: "anthropic", l: t("providerClaude") }, { v: "builtin", l: t("providerBuiltin") }]} /><Select name="model" label={t("model")} defaultValue={s.model} options={Object.entries(names).map(([v, l]) => ({ v, l }))} /><Select name="effort" label={t("effort")} defaultValue={s.effort} options={(["low", "medium", "high"] as const).map((v) => ({ v, l: t(v) }))} /></div><Field area name="instructions" label={t("instructions")} hint={t("instructionsHint")} defaultValue={s.instructions} /><div className="grid gap-4 md:grid-cols-2"><Field name="perVisitorHour" inputMode="numeric" label={t("perHour")} defaultValue={s.perVisitorHour} /><Field name="dailyTokens" inputMode="numeric" label={t("dailyTokens")} defaultValue={s.dailyTokens} /></div><Check name="preferInStock" defaultChecked={s.preferInStock} label={t("preferInStock")} /></Form>
      <div className="mt-14"><Section title={t("usage")}><Table empty={!use.length && t("noData")} head={[t("day"), t("engine"), t("replies"), t("tokensIn"), t("tokensOut"), t("failures"), t("latency")]}>{use.map((r) => <tr key={r.day + r.engine}><td className="whitespace-nowrap">{r.day}</td><td>{r.engine}</td><td>{r.n}</td><td>{fmt.number(r.i)}</td><td>{fmt.number(r.o)}</td><td>{r.f}</td><td>{fmt.number(r.ms / 1000, { maximumFractionDigits: 1 })} s</td></tr>)}</Table></Section></div>
    </>
  );
}
