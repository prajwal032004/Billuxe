import type { Metadata } from "next";
import { NewDocRoute } from "@/components/workspace";

export const metadata: Metadata = { title: "New invoice" };
export default function Page() { return <NewDocRoute fallback="invoice" allowed={["invoice"]} />; }
