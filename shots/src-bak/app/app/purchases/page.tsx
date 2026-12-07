import type { Metadata } from "next";
import { Suspense } from "react";
import { Purchases } from "@/components/pages";

export const metadata: Metadata = { title: "Purchase Orders", description: "Purchase orders and vendors, from order to expense." };
export default function Page() { return <Suspense><Purchases /></Suspense>; }
