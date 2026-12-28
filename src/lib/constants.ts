/** The shop's name as visitors see it. */
export const SHOP_NAME = "Fransua Patrik";
export const LOCALES = ["az", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const FAMILIES = ["dark", "fresh", "floral", "woody", "oriental", "gourmand"] as const;
export type Family = (typeof FAMILIES)[number];
/** Illustrative photo shown for each scent family. */
export const FAMILY_ART: Record<Family, string> = { dark: "/art/col-oud-amber.jpg", fresh: "/art/col-floral-atelier.jpg", floral: "/art/bottle-rose-velvet.jpg", woody: "/art/bottle-champagne.jpg", oriental: "/art/bottle-amber-elixir.jpg", gourmand: "/art/editorial-atelier.jpg" };
export const ACCORDS = ["fresh", "sweet", "spicy", "woody", "floral", "oriental"] as const;
export const GENDERS = ["men", "women", "unisex"] as const;
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export const DAYPARTS = ["day", "night"] as const;
export const OCCASIONS = ["daily", "office", "evening", "date", "gift", "special"] as const;
export const CONCENTRATIONS = ["edc", "edt", "edp", "parfum", "extrait"] as const;
export const SORTS = ["popular", "newest", "price_asc", "price_desc", "rating"] as const;
export const ORDER_STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const PAYMENT_STATUSES = ["unpaid", "pending", "paid", "failed", "refunded"] as const;
export const ROLES = ["customer", "order_manager", "product_manager", "admin", "super_admin"] as const;
export type Role = (typeof ROLES)[number];
/** Brands the shop must never list, checked on every brand save. */
export const BLOCKED_BRANDS = ["chanel"];

export const PERMISSIONS = {
  overview: ["order_manager", "product_manager", "admin", "super_admin"],
  catalog: ["product_manager", "admin", "super_admin"],
  orders: ["order_manager", "admin", "super_admin"],
  refunds: ["admin", "super_admin"],
  customers: ["order_manager", "admin", "super_admin"],
  customers_edit: ["admin", "super_admin"],
  messages: ["order_manager", "admin", "super_admin"],
  site: ["admin", "super_admin"],
  ai: ["admin", "super_admin"],
  audit: ["admin", "super_admin"],
  roles: ["super_admin"],
} satisfies Record<string, Role[]>;
export type Permission = keyof typeof PERMISSIONS;
export const can = (role: Role, p: Permission) => (PERMISSIONS[p] as Role[]).includes(role);

/** Allowed forward moves. Cancelling and refunding have their own code paths. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed"], confirmed: ["packed"], packed: ["shipped"], shipped: ["delivered"], delivered: [], cancelled: [], refunded: [],
};
export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; fields?: Record<string, string> };
