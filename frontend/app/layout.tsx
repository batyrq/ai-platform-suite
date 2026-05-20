import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "AI Platform Suite",
  description: "8 AI tools in one unified platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-gray-100 flex min-h-screen">
        <Sidebar />
        <main className="flex-1 ml-64 p-8 overflow-auto min-h-screen">{children}</main>
      </body>
    </html>
  );
}
