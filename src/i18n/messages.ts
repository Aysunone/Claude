import { LOCALES, type Locale } from "@/lib/constants";
import { admin } from "./admin";
import { store } from "./store";
type Shape<M> = { [N in keyof M]: { [K in keyof M[N]]: string } };
const pick = <M extends Record<string, Record<string, readonly [string, string, string]>>>(m: M, l: Locale) => {
  const i = LOCALES.indexOf(l);
  return Object.fromEntries(Object.entries(m).map(([n, e]) => [n, Object.fromEntries(Object.entries(e).map(([k, v]) => [k, v[i]]))])) as Shape<M>;
};
export const storeMessages = (l: Locale) => pick(store, l);
export const allMessages = (l: Locale) => ({ ...pick(store, l), ...pick(admin, l) });
export type Messages = ReturnType<typeof allMessages>;
