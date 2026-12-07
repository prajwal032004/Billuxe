import type { Metadata } from "next";
import { Suspense } from "react";
import { Payments } from "@/components/pages";

export const metadata: Metadata = { title: "Payments", description: "Record part or full payments, issue receipts and chase balances." };
export default function Page() { return <Suspense><Payments /></Suspense>; }
