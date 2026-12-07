import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard } from "@/components/pages";

export const metadata: Metadata = { title: "Dashboard", description: "Revenue, expenses, profit and what you are owed, at a glance." };
export default function Page() { return <Suspense><Dashboard /></Suspense>; }
