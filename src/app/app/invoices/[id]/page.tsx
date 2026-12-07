import type { Metadata } from "next";
import { DocRoute } from "@/components/workspace";

export const metadata: Metadata = { title: "Invoice" };
export default function Page() { return <DocRoute />; }
