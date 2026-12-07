import type { Metadata } from "next";
import { Suspense } from "react";
import { Calendar } from "@/components/pages";

export const metadata: Metadata = { title: "Business Calendar", description: "Due dates, quote expiries, milestones, renewals and reminders." };
export default function Page() { return <Suspense><Calendar /></Suspense>; }
