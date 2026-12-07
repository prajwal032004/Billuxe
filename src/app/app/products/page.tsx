import type { Metadata } from "next";
import { Suspense } from "react";
import { Products } from "@/components/pages";

export const metadata: Metadata = { title: "Products & Services", description: "A price list with HSN codes and GST rates that fills in as you type." };
export default function Page() { return <Suspense><Products /></Suspense>; }
