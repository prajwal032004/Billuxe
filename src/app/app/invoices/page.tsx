import type { Metadata } from "next";
import { Suspense } from "react";
import { Invoices } from "@/components/pages";

export const metadata: Metadata = { title: "Invoices", description: "Create, send and track GST invoices with live preview and payments." };
export default function Page() { return <Suspense><Invoices /></Suspense>; }
