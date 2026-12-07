import type { Metadata } from "next";
import { NewDocRoute } from "@/components/workspace";

export const metadata: Metadata = { title: "New quotation" };
export default function Page() { return <NewDocRoute fallback="quotation" allowed={["quotation", "estimate", "proposal"]} />; }
