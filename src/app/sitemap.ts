import type { MetadataRoute } from "next";

const siteUrl = "https://ai.stjohn.edu.et";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/about",
    "/projects",
    "/research",
    "/events",
    "/team",
    "/news",
    "/resources",
    "/achievements",
    "/join",
    "/contact",
    "/submit-work",
    "/privacy",
    "/terms",
  ];

  return routes.map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : ["/projects", "/research", "/events"].includes(route) ? 0.8 : 0.6,
  }));
}
