import type { Metadata } from "next";
import PublicPage from "../site-page";

export const metadata: Metadata = {
  title: "About | St. John AI Club",
  description: "Learn about the St. John AI Club's mission, vision, values and focus areas at St. John Baptist De La Salle Catholic School.",
  openGraph: {
    title: "About | St. John AI Club",
    description: "Learn about the St. John AI Club's mission, vision, values and focus areas at St. John Baptist De La Salle Catholic School.",
    url: "https://ai.stjohn.edu.et/about",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Page({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  return <PublicPage pageKey="about" searchParams={searchParams} />;
}
