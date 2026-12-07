import type { Metadata } from "next";
import { Suspense } from "react";
import { Projects } from "@/components/pages";

export const metadata: Metadata = { title: "Projects", description: "Milestones, budgets and real profit for every job." };
export default function Page() { return <Suspense><Projects /></Suspense>; }
