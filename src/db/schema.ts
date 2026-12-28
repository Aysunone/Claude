import { sql } from "drizzle-orm";
import {
  bigint, bigserial, boolean, check, date, index, integer, jsonb, pgEnum, pgTable, primaryKey,
  smallint, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";

/** Text held in all three storefront languages. */
export type I18n = { az: string; ru: string; en: string };

const id = () => uuid("id").primaryKey().defaultRandom();
const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const ts = (n: string) => timestamp(n, { withTimezone: true });
const i18n = (n: string) => jsonb(n).$type<I18n>();
/** Money is always an integer number of qəpik. */
const money = (n: string) => integer(n);

export const roleEnum = pgEnum("role", ["customer", "order_manager", "product_manager", "admin", "super_admin"]);
export const genderEnum = pgEnum("gender", ["men", "women", "unisex"]);
export const familyEnum = pgEnum("family", ["dark", "fresh", "floral", "woody", "oriental", "gourmand"]);
export const concentrationEnum = pgEnum("concentration", ["edc", "edt", "edp", "parfum", "extrait"]);
export const orderStatusEnum = pgEnum("order_status", ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "refunded"]);
export const paymentStatusEnum = pgEnum("payment_status", ["unpaid", "pending", "paid", "failed", "refunded"]);
export const bonusTypeEnum = pgEnum("bonus_type", ["earn", "redeem", "reverse_earn", "restore_redeem", "expire", "adjust"]);
export const reviewStatusEnum = pgEnum("review_status", ["pending", "approved", "rejected"]);

/* ------------------------------------------------------------------ people */
export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull().default(""),
  phone: text("phone").notNull().default(""),
  role: roleEnum("role").notNull().default("customer"),
  blocked: boolean("blocked").notNull().default(false),
  locale: text("locale").notNull().default("az"),
  notifyOrders: boolean("notify_orders").notNull().default(true),
  notifyOffers: boolean("notify_offers").notNull().default(false),
  createdAt: created(),
}, (t) => [uniqueIndex("users_email_uq").on(sql`lower(${t.email})`), index("users_created_ix").on(t.createdAt)]);

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(),
  createdAt: created(),
}, (t) => [index("sessions_user_ix").on(t.userId)]);

export const passwordResets = pgTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(),
  usedAt: ts("used_at"),
  createdAt: created(),
});

export const addresses = pgTable("addresses", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  city: text("city").notNull(),
  line: text("line").notNull(),
  note: text("note").notNull().default(""),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: created(),
}, (t) => [index("addresses_user_ix").on(t.userId)]);

/* --------------------------------------------------------------- catalogue */
export const brands = pgTable("brands", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  aliases: text("aliases").notNull().default(""),
  country: i18n("country").notNull(),
  description: i18n("description").notNull(),
  imageUrl: text("image_url"),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: created(),
});

export const notes = pgTable("notes", {
  slug: text("slug").primaryKey(),
  name: i18n("name").notNull(),
  /** Colour used for the note's swatch in the pyramid. */
  color: text("color").notNull(),
});

export const products = pgTable("products", {
  id: id(),
  slug: text("slug").notNull().unique(),
  brandId: uuid("brand_id").notNull().references(() => brands.id, { onDelete: "restrict" }),
  name: text("name").notNull(),
  /** Other spellings customers type, for example a Cyrillic transcription. */
  aliases: text("aliases").notNull().default(""),
  description: i18n("description").notNull(),
  gender: genderEnum("gender").notNull(),
  family: familyEnum("family").notNull(),
  accords: text("accords").array().notNull().default(sql`'{}'`),
  concentration: concentrationEnum("concentration").notNull(),
  longevity: smallint("longevity").notNull(),
  projection: smallint("projection").notNull(),
  seasons: text("seasons").array().notNull().default(sql`'{}'`),
  dayparts: text("dayparts").array().notNull().default(sql`'{}'`),
  occasions: text("occasions").array().notNull().default(sql`'{}'`),
  topNotes: text("top_notes").array().notNull().default(sql`'{}'`),
  heartNotes: text("heart_notes").array().notNull().default(sql`'{}'`),
  baseNotes: text("base_notes").array().notNull().default(sql`'{}'`),
  isDemo: boolean("is_demo").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  soldCount: integer("sold_count").notNull().default(0),
  ratingSum: integer("rating_sum").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0),
  /** Normalised, transliterated text. Written by the application on every save. */
  searchText: text("search_text").notNull().default(""),
  createdAt: created(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [
  index("products_brand_ix").on(t.brandId), index("products_family_ix").on(t.family), index("products_gender_ix").on(t.gender),
  index("products_created_ix").on(t.createdAt), index("products_search_ix").using("gin", sql`${t.searchText} gin_trgm_ops`),
  check("products_longevity_ck", sql`${t.longevity} between 1 and 5`), check("products_projection_ck", sql`${t.projection} between 1 and 5`),
]);

export const variants = pgTable("variants", {
  id: id(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  sku: text("sku").notNull().unique(),
  sizeMl: integer("size_ml").notNull(),
  price: money("price").notNull(),
  /** Price before discount. Null when the size is not discounted. */
  compareAt: money("compare_at"),
  stock: integer("stock").notNull().default(0),
}, (t) => [
  uniqueIndex("variants_product_size_uq").on(t.productId, t.sizeMl), index("variants_price_ix").on(t.price),
  check("variants_stock_ck", sql`${t.stock} >= 0`), check("variants_price_ck", sql`${t.price} > 0`),
  check("variants_compare_ck", sql`${t.compareAt} is null or ${t.compareAt} > ${t.price}`),
]);

export const productImages = pgTable("product_images", {
  id: id(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  position: integer("position").notNull().default(0),
}, (t) => [index("product_images_ix").on(t.productId, t.position)]);

export const collections = pgTable("collections", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: i18n("title").notNull(),
  description: i18n("description").notNull(),
  imageUrl: text("image_url"),
  position: integer("position").notNull().default(0),
  active: boolean("active").notNull().default(true),
});
export const collectionProducts = pgTable("collection_products", {
  collectionId: uuid("collection_id").notNull().references(() => collections.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.collectionId, t.productId] })]);

/* ------------------------------------------------- cart and wishlist */
/** One per visitor. Guests are identified by a hashed cookie, customers by user id. */
export const carts = pgTable("carts", {
  id: id(),
  tokenHash: text("token_hash").unique(),
  userId: uuid("user_id").unique().references(() => users.id, { onDelete: "cascade" }),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});
export const cartItems = pgTable("cart_items", {
  cartId: uuid("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").notNull().references(() => variants.id, { onDelete: "cascade" }),
  qty: integer("qty").notNull(),
  createdAt: created(),
}, (t) => [primaryKey({ columns: [t.cartId, t.variantId] }), check("cart_qty_ck", sql`${t.qty} between 1 and 10`)]);
export const wishlistItems = pgTable("wishlist_items", {
  cartId: uuid("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  createdAt: created(),
}, (t) => [primaryKey({ columns: [t.cartId, t.productId] })]);

/* ------------------------------------------------------------------ orders */
export const orders = pgTable("orders", {
  id: id(),
  seq: bigserial("seq", { mode: "number" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  /** Lets a guest open their own order. Only the hash is stored. */
  accessHash: text("access_hash").notNull(),
  /** Generated once per checkout page so a double submit cannot create two orders. */
  idempotencyKey: text("idempotency_key").notNull().unique(),
  status: orderStatusEnum("status").notNull().default("pending"),
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
  paymentMethod: text("payment_method").notNull(),
  deliveryMethod: text("delivery_method").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull().default(""),
  address: text("address").notNull().default(""),
  note: text("note").notNull().default(""),
  subtotal: money("subtotal").notNull(),
  discount: money("discount").notNull().default(0),
  bonusUsed: money("bonus_used").notNull().default(0),
  deliveryFee: money("delivery_fee").notNull().default(0),
  total: money("total").notNull(),
  /** Bonus this order will earn, frozen at the rate in force when it was placed. */
  bonusEarn: money("bonus_earn").notNull().default(0),
  locale: text("locale").notNull().default("az"),
  createdAt: created(),
}, (t) => [
  index("orders_user_ix").on(t.userId, t.createdAt), index("orders_status_ix").on(t.status), index("orders_created_ix").on(t.createdAt),
  check("orders_total_ck", sql`${t.total} >= 0`),
]);

export const orderItems = pgTable("order_items", {
  id: id(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  variantId: uuid("variant_id").references(() => variants.id, { onDelete: "set null" }),
  brand: text("brand").notNull(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  imageUrl: text("image_url"),
  sizeMl: integer("size_ml").notNull(),
  unitPrice: money("unit_price").notNull(),
  compareAt: money("compare_at"),
  qty: integer("qty").notNull(),
}, (t) => [index("order_items_order_ix").on(t.orderId), index("order_items_product_ix").on(t.productId)]);

export const orderEvents = pgTable("order_events", {
  id: id(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  note: text("note").notNull().default(""),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: created(),
}, (t) => [index("order_events_ix").on(t.orderId, t.createdAt)]);

export const payments = pgTable("payments", {
  id: id(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  providerRef: text("provider_ref"),
  amount: money("amount").notNull(),
  status: paymentStatusEnum("status").notNull(),
  raw: jsonb("raw"),
  createdAt: created(),
}, (t) => [index("payments_order_ix").on(t.orderId), uniqueIndex("payments_ref_uq").on(t.provider, t.providerRef)]);

export const refunds = pgTable("refunds", {
  id: id(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  amount: money("amount").notNull(),
  reason: text("reason").notNull(),
  reference: text("reference").notNull(),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: created(),
});

/* ----------------------------------------------------------------- loyalty */
/** Append-only ledger. The balance is the sum of `amount`. */
export const bonusTransactions = pgTable("bonus_transactions", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  type: bonusTypeEnum("type").notNull(),
  amount: money("amount").notNull(),
  /** For credits: how much is still unspent. Spending uses the credit that expires first. */
  remaining: money("remaining").notNull().default(0),
  expiresAt: ts("expires_at"),
  /** Makes each movement happen at most once, for example "earn:<orderId>". */
  idempotencyKey: text("idempotency_key").notNull().unique(),
  note: text("note").notNull().default(""),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: created(),
}, (t) => [index("bonus_user_ix").on(t.userId, t.createdAt), check("bonus_remaining_ck", sql`${t.remaining} >= 0`)]);

/* --------------------------------------------------------- content and ops */
export const reviews = pgTable("reviews", {
  id: id(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: smallint("rating").notNull(),
  body: text("body").notNull(),
  status: reviewStatusEnum("status").notNull().default("pending"),
  createdAt: created(),
}, (t) => [uniqueIndex("reviews_once_uq").on(t.productId, t.userId), index("reviews_status_ix").on(t.status), check("reviews_rating_ck", sql`${t.rating} between 1 and 5`)]);

/** Reviews of the shop, written by anyone and shown only after staff approve them. */
export const shopReviews = pgTable("shop_reviews", {
  id: id(),
  name: text("name").notNull(),
  perfume: text("perfume").notNull().default(""),
  rating: smallint("rating").notNull(),
  body: text("body").notNull(),
  status: reviewStatusEnum("status").notNull().default("pending"),
  createdAt: created(),
}, (t) => [index("shop_reviews_status_ix").on(t.status), check("shop_reviews_rating_ck", sql`${t.rating} between 1 and 5`)]);

export const banners = pgTable("banners", {
  id: id(),
  placement: text("placement").notNull(),
  title: i18n("title").notNull(),
  body: i18n("body").notNull(),
  cta: i18n("cta").notNull(),
  href: text("href").notNull(),
  imageUrl: text("image_url"),
  position: integer("position").notNull().default(0),
  active: boolean("active").notNull().default(true),
});
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});
export const newsletter = pgTable("newsletter_subscribers", { email: text("email").primaryKey(), locale: text("locale").notNull(), createdAt: created() });
export const contactMessages = pgTable("contact_messages", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  body: text("body").notNull(),
  handled: boolean("handled").notNull().default(false),
  createdAt: created(),
});
export const auditLogs = pgTable("audit_logs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  data: jsonb("data"),
  createdAt: created(),
}, (t) => [index("audit_created_ix").on(t.createdAt)]);
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: bigint("window_start", { mode: "number" }).notNull(),
  count: integer("count").notNull(),
});

/* ---------------------------------------------------------------------- AI */
export const aiConversations = pgTable("ai_conversations", {
  id: id(),
  cartId: uuid("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
  locale: text("locale").notNull(),
  createdAt: created(),
}, (t) => [index("ai_conv_cart_ix").on(t.cartId, t.createdAt)]);
export const aiMessages = pgTable("ai_messages", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  conversationId: uuid("conversation_id").notNull().references(() => aiConversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  /** Search filters and product slugs shown with this reply. */
  results: jsonb("results"),
  engine: text("engine").notNull().default(""),
  createdAt: created(),
}, (t) => [index("ai_msg_conv_ix").on(t.conversationId, t.id)]);
export const aiUsage = pgTable("ai_usage", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  day: date("day").notNull().defaultNow(),
  engine: text("engine").notNull(),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  failed: boolean("failed").notNull().default(false),
  latencyMs: integer("latency_ms").notNull().default(0),
}, (t) => [index("ai_usage_day_ix").on(t.day)]);
