import type { Metadata } from "next";
import { Suspense } from "react";
import { Templates } from "@/components/studio";

export const metadata: Metadata = { title: "Template Studio", description: "Sixty document designs and a visual editor to make them yours." };
export default function Page() { return <Suspense><Templates /></Suspense>; }
