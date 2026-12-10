import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={title:"AI Club | Exploring Intelligence. Engineering Tomorrow.",description:"A student-led community exploring artificial intelligence, scientific research, and innovative technologies."};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
