import type { Metadata } from "next";
import PublicPage from "../site-page";

export const metadata: Metadata = {
  title: "News & Announcements | St. John AI Club",
  description: "Read verified announcements, research updates and community news from the St. John AI Club.",
  openGraph: {
    title: "News & Announcements | St. John AI Club",
    description: "Read verified announcements, research updates and community news from the St. John AI Club.",
    url: "https://ai.stjohn.edu.et/news",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Page({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  return <PublicPage pageKey="news" searchParams={searchParams} />;
}
