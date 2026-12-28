import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots { const p = ["/admin", "/account", "/cart", "/checkout", "/order", "/login", "/register", "/reset", "/forgot", "/wishlist"]; return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", ...p, ...p.flatMap((x) => [`/ru${x}`, `/en${x}`])] }, sitemap: `${process.env.SITE_URL}/sitemap.xml` }; }
