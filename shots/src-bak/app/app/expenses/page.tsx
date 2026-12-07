import type { Metadata } from "next";
import { Suspense } from "react";
import { Expenses } from "@/components/pages";

export const metadata: Metadata = { title: "Expenses", description: "Track spending by category, with bills attached and input GST counted." };
export default function Page() { return <Suspense><Expenses /></Suspense>; }
