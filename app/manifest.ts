import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DAAS CARS - معرض السيارات الفاخرة",
    short_name: "DAAS CARS",
    description: "منصة بيع وحجز السيارات في الجزائر - عروض حصرية وتحديثات يومية",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    orientation: "portrait",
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
  };
}