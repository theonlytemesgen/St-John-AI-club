import type { Metadata } from "next";
import "./globals.css";
import "./chatbot.css";
import "./nav-polish.css";
import { ClubChatbot } from "./chatbot";

export const metadata: Metadata = {
  title: "St. John AI Club | Learn, Explore, Create",
  description:
    "A student community at St. John Baptist De La Salle Catholic School, learning, researching, and building together.",
  metadataBase: new URL("https://ai.stjohn.edu.et"),
  openGraph: {
    title: "St. John AI Club | Learn, Explore, Create",
    description: "A student community at St. John Baptist De La Salle Catholic School, learning, researching, and building together.",
    url: "https://ai.stjohn.edu.et",
    siteName: "St. John AI Club",
    locale: "en_US",
    type: "website",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <ClubChatbot />
      </body>
    </html>
  );
}
