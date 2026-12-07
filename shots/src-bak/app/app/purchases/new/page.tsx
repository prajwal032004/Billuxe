import type { Metadata } from "next";
import { NewDocRoute } from "@/components/workspace";

export const metadata: Metadata = { title: "New purchase order" };
export default function Page() { return <NewDocRoute fallback="purchase_order" allowed={["purchase_order"]} />; }
