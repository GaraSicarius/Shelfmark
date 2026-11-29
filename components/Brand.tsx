import { BookOpen } from "lucide-react";
import Link from "next/link";

export default function Brand() {
  return (
    <Link className="brand" href="/">
      <BookOpen aria-hidden="true" size={19} />
      Shelfmark
    </Link>
  );
}
