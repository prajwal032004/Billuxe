import type { MetadataRoute } from "next";

const png = (n: string, size: number, purpose?: "maskable") => ({ src: `/icons/${n}.png`, sizes: `${size}x${size}`, type: "image/png", ...(purpose && { purpose }) });
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app/dashboard", name: "Billuxe, the invoice studio", short_name: "Billuxe", description: "Invoices, quotes, receipts and GST, kept on your device", lang: "en", categories: ["business", "finance", "productivity"],
    start_url: "/app/dashboard", scope: "/", display: "standalone", background_color: "#08080a", theme_color: "#08080a", icons: [png("192", 192), png("512", 512), png("mask", 512, "maskable"), { src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
    shortcuts: [{ name: "New invoice", url: "/app/invoices/new" }, { name: "New quotation", url: "/app/quotations/new" }, { name: "Documents", url: "/app/documents" }],
  };
}
