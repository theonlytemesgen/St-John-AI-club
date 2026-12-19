import type { Metadata } from "next";
import PublicPage from "../site-page";

export const metadata: Metadata = {
  title: "Our Team | St. John AI Club",
  description: "Meet the students and educators contributing to the St. John AI Club.",
  openGraph: {
    title: "Our Team | St. John AI Club",
    description: "Meet the students and educators contributing to the St. John AI Club.",
    url: "https://ai.stjohn.edu.et/team",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Page({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  return <PublicPage pageKey="team" searchParams={searchParams} />;
}
