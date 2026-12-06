import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    name: "DAAS CARS Studio",
    short_name: "DAAS Admin",
    description: "لوحة تحكم إدارة السيارات والعروض - DAAS CARS",
    start_url: "/studio",
    display: "standalone",
    background_color: "#101112",
    theme_color: "#101112",
    icons: [
      {
        src: "/LOGO1.jpg",
        sizes: "192x192",
        type: "image/jpeg",
      },
      {
        src: "/LOGO1.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  });
}