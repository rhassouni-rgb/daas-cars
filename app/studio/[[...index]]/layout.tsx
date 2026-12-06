import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DAAS CARS Studio",
  manifest: "/studio/manifest.webmanifest",
};

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}