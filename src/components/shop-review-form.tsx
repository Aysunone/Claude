"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { shopReviewAction } from "@/actions/shop";
import { Star } from "./icons";
import { Field, Form } from "./ui";
/** Open to everyone. Nothing is published until staff approve it at /admin/reviews. */
export function ShopReviewForm() {
  const t = useTranslations("home"), c = useTranslations("checkout"), [rating, setRating] = useState(0);
  return (
    <Form action={shopReviewAction} submit={t("reviewSend")} done={t("reviewDone")} resetOnDone onDone={() => setRating(0)} button="btn" className="space-y-5 border border-line bg-surface p-6 md:p-8">
      <fieldset><legend className="mb-1.5 text-sm font-medium">{t("reviewRating")}</legend><div className="flex text-gold">{[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className="grid size-11 cursor-pointer place-items-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold"><input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n}/5`} /><Star on={n <= rating} width={28} height={28} /></label>))}</div></fieldset>
      <div className="grid gap-5 sm:grid-cols-2"><Field name="name" label={t("reviewName")} autoComplete="given-name" maxLength={60} /><Field name="perfume" label={t("reviewPerfume")} optional={c("optional")} maxLength={120} /></div>
      <Field area name="body" label={t("reviewText")} maxLength={1000} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <p className="text-sm text-muted">{t("reviewNote")}</p>
    </Form>
  );
}
