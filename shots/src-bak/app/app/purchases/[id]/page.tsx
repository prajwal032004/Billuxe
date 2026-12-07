import type { Metadata } from "next";
import { DocRoute } from "@/components/workspace";

export const metadata: Metadata = { title: "Purchase order" };
export default function Page() { return <DocRoute />; }
