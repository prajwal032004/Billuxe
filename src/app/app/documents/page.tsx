import type { Metadata } from "next";
import { Suspense } from "react";
import { Documents } from "@/components/pages";

export const metadata: Metadata = { title: "Document Library", description: "Every invoice, quote, receipt, order and credit note in one library." };
export default function Page() { return <Suspense><Documents /></Suspense>; }
