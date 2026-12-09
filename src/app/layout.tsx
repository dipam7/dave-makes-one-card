import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dave Makes One Card",
  description:
    "Dave wants to make one holiday card. The side quests are the workflow.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="bg-stone-100 text-stone-900 antialiased">{children}</body>
    </html>
  );
}
