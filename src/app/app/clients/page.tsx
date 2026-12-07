import type { Metadata } from "next";
import { Suspense } from "react";
import { Clients } from "@/components/pages";

export const metadata: Metadata = { title: "Clients", description: "Your client list with statements, balances and history." };
export default function Page() { return <Suspense><Clients /></Suspense>; }
