import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={title:"St. John AI Club | Learn, Explore, Create",description:"A student community at St. John Baptist De La Salle Catholic School, learning, researching, and building together."};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
