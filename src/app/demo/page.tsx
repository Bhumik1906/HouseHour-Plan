import type { Metadata } from "next";
import { V2InteractiveDemo } from "@/components/v2-interactive-demo";

export const metadata: Metadata = {
  title: "Interactive Demo (Fictional)",
  description:
    "Explore one HouseHour return pass from the owner, guest, and staff perspective using isolated fictional cafés.",
};

export default function DemoPage() {
  return (
    <div className="hh-container py-[48px] sm:py-[64px]">
      <V2InteractiveDemo />
    </div>
  );
}
