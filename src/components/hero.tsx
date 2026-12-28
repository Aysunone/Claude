import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { FreeDelivery } from "./free-delivery";
import { HeroBottle } from "./hero-bottle";
import { Arrow } from "./icons";
export async function Hero() {
  const t = await getTranslations("home");
  return (
    <section className="relative isolate flex min-h-[clamp(35rem,80svh,48.750rem)] items-center overflow-hidden bg-alt max-lg:items-start">
      {/* A box with the photo's own proportions that covers the section, so the turning bottle can sit at fixed photo coordinates. */}
      <div className="absolute inset-0 -z-10 overflow-hidden [container-type:size]"><div className="absolute aspect-[16/9] w-[max(100cqw,177.778cqh)] [left:calc((100cqw-max(100cqw,177.778cqh))*.72)] [top:calc((100cqh-max(100cqh,56.25cqw))*.5)]">
        <Image src="/art/hero-editorial.jpg" alt="" fill priority quality={85} sizes="max(100vw, 143svh)" className="object-cover" />
        <HeroBottle />
      </div></div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--bg)_90%,transparent),color-mix(in_srgb,var(--bg)_76%,transparent)_55%,color-mix(in_srgb,var(--bg)_35%,transparent))] lg:bg-[linear-gradient(90deg,color-mix(in_srgb,var(--bg)_92%,transparent),color-mix(in_srgb,var(--bg)_74%,transparent)_40%,color-mix(in_srgb,var(--bg)_14%,transparent)_72%,transparent)]" />
      <div className="wrap py-14 lg:py-16"><div className="rise max-w-[36rem]">
        <p className="eyebrow">{t("heroEyebrow")}</p>
        <h1 className="mt-5 text-[clamp(2.85rem,5.8vw,5.1rem)] leading-[1.02] tracking-[-.015em]">{t.rich("heroTitle", { em: (c) => <em className="text-wine">{c}</em> })}</h1>
        <p className="mt-6 max-w-[29rem] text-[clamp(.9375rem,1.3vw,1rem)] leading-[1.75] text-soft">{t("heroCopy")}</p>
        <div className="mt-9 flex flex-col items-start gap-5 sm:flex-row sm:items-center"><Link eager href="/perfumes" className="btn">{t("heroCta")}<Arrow /></Link><Link href="/perfumes?occasion=gift" className="more">{t("heroGift")}</Link></div>
        <FreeDelivery className="mt-8" />
        <p className="mt-7 text-[.6875rem] uppercase tracking-[.14em] text-muted">{t("heroFoot")}</p>
      </div></div>
    </section>
  );
}
