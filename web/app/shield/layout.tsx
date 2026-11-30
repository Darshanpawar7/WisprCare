// Every elder screen under /shield sits on the same stage as home: in a phone on a laptop, full screen on a phone.
import type { ReactNode } from "react";
import { Stage } from "@/components/shield/stage";

export default function ShieldLayout({ children }: { children: ReactNode }) {
  return <Stage>{children}</Stage>;
}
