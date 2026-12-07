import type { Metadata } from "next";
import { Suspense } from "react";
import { Quotations } from "@/components/pages";

export const metadata: Metadata = { title: "Quotations & Estimates", description: "Quotations, estimates and proposals that turn into invoices." };
export default function Page() { return <Suspense><Quotations /></Suspense>; }
