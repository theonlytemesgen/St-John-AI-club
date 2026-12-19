import type { MetadataRoute } from "next";

const siteUrl = "https://ai.stjohn.edu.et";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/about", "/projects", "/research", "/events", "/team", "/news", "/resources", "/achievements", "/contact", "/join"],
      disallow: ["/admin/", "/api/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
