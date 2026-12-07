import type { Metadata } from "next";
import { Suspense } from "react";
import { Reports } from "@/components/pages";

export const metadata: Metadata = { title: "Reports & Analytics", description: "Profit and loss, GST summaries, receivables and sales, ready to export." };
export default function Page() { return <Suspense><Reports /></Suspense>; }
