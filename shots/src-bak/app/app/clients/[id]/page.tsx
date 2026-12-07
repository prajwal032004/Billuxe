import type { Metadata } from "next";
import { Suspense } from "react";
import { ClientPage } from "@/components/pages";

export const metadata: Metadata = { title: "Client" };
export default function Page() { return <Suspense><ClientPage /></Suspense>; }
