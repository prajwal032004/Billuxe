import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "Billcraft", short_name: "Billcraft", description: "Invoice and business document studio", start_url: "/app/dashboard", display: "standalone", background_color: "#08080a", theme_color: "#08080a", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
