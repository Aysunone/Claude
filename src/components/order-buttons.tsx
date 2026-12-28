"use client";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { cancelOrderAction, retryPaymentAction } from "@/actions/shop";
import { useError, useToast } from "./ui";
export function PayAgain({ id, k }: { id: string; k: string }) { const t = useTranslations("order"), err = useError(), toast = useToast(), [busy, go] = useTransition(); return <button className="btn" disabled={busy} onClick={() => go(async () => { const r = await retryPaymentAction(id, k); if (r.ok) location.assign(r.redirect); else toast(err(r.error), true); })}>{t("pay")}</button>; }
export function CancelOrder({ id }: { id: string }) { const t = useTranslations("order"), err = useError(), toast = useToast(), [busy, go] = useTransition(); return <button className="btn-line" disabled={busy} onClick={() => confirm(t("cancelSure")) && go(async () => { const r = await cancelOrderAction(id); if (!r.ok) toast(err(r.error), true); })}>{t("cancel")}</button>; }
