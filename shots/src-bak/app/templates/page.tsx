import type { Metadata } from "next";
import { PublicGallery } from "@/components/landing";

export const metadata: Metadata = { title: "Invoice templates", description: "Browse sixty invoice and business document templates: minimalist, corporate, luxury, creative, GST and more. Every one is fully editable." };
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) { return <PublicGallery initial={(await searchParams).t} />; }
