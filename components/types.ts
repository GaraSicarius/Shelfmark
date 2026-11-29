import type { Citation } from "@/data/api";

export type PanelState =
  | { kind: "source"; citation: Citation }
  | { kind: "detail"; bookmarkId: string; focusPassageId?: string }
  | null;
