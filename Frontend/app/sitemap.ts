import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/data/blog";

const SITE_URL = "https://instashare.online";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["", "/blog", "/guides", "/about", "/contact", "/privacy", "/terms"];
  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: route === "" || route === "/blog" ? "daily" : "monthly",
    priority: route === "" ? 1 : route === "/blog" || route === "/guides" ? 0.85 : 0.6,
  }));

  const postEntries: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: post.date,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  return [...staticEntries, ...postEntries];
}
