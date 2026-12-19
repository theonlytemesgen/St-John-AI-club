import type { Metadata } from "next";
import PublicPage from "../site-page";

export const metadata: Metadata = {
  title: "Learning Resources | St. John AI Club",
  description: "Explore learning materials, courses, books, tutorials and research resources curated by the St. John AI Club.",
  openGraph: {
    title: "Learning Resources | St. John AI Club",
    description: "Explore learning materials, courses, books, tutorials and research resources curated by the St. John AI Club.",
    url: "https://ai.stjohn.edu.et/resources",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Page({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  return <PublicPage pageKey="resources" searchParams={searchParams} />;
}
