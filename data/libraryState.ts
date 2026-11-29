import type { Answer, Citation } from "./api";

export type Mode = "find" | "ask";

export interface Filters {
  view: "all" | "failed";
  collectionId: string | null;
  tags: string[];
  from: string;
  to: string;
}

export const EMPTY_FILTERS: Filters = {
  view: "all",
  collectionId: null,
  tags: [],
  from: "",
  to: "",
};

export interface Exchange {
  id: string;
  question: string;
  answer?: Answer;
  unavailable?: { message: string; citations: Citation[] };
  failed?: { message: string };
}
