import type { Metadata } from "next";
import { Suspense } from "react";
import { Settings } from "@/components/settings";

export const metadata: Metadata = { title: "Settings", description: "Business profile, GST, branding, fonts, numbering and backups." };
export default function Page() { return <Suspense><Settings /></Suspense>; }
