CREATE TABLE "shop_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"perfume" text DEFAULT '' NOT NULL,
	"rating" smallint NOT NULL,
	"body" text NOT NULL,
	"status" "review_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shop_reviews_rating_ck" CHECK ("shop_reviews"."rating" between 1 and 5)
);
--> statement-breakpoint
CREATE INDEX "shop_reviews_status_ix" ON "shop_reviews" USING btree ("status");