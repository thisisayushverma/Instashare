import type { MetadataRoute } from "next";

const SITE_URL = "https://instashare.online";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/guides", "/about", "/contact", "/privacy", "/terms"];
  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/guides" || route === "/about" ? 0.8 : 0.5,
  }));
}
