import type { Metadata } from "next";
import { Suspense } from "react";
import { StudioRoute } from "@/components/studio";

export const metadata: Metadata = { title: "Design a template" };
export default function Page() { return <Suspense><StudioRoute /></Suspense>; }
