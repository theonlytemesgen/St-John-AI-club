import type { Metadata } from "next";
import PublicPage from "../site-page";

export const metadata: Metadata = {
  title: "Events & Activities | St. John AI Club",
  description: "See upcoming events, past activities, workshops and conferences involving the St. John AI Club.",
  openGraph: {
    title: "Events & Activities | St. John AI Club",
    description: "See upcoming events, past activities, workshops and conferences involving the St. John AI Club.",
    url: "https://ai.stjohn.edu.et/events",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Page({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  return <PublicPage pageKey="events" searchParams={searchParams} />;
}
