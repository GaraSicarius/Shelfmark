import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import Brand from "@/components/Brand";

export default function NotFoundPage() {
  return (
    <div className="site-frame missing-frame">
      <header className="app-header">
        <Brand />
        <Link href="/" className="btn primary">Open library</Link>
      </header>
      <main className="missing-content">
        <div className="missing-art" aria-hidden="true">
          <span className="missing-number">404</span>
          <div className="missing-shelf">
            <i /><i /><i /><i /><i />
          </div>
        </div>
        <h1>Page not found</h1>
        <p>Check the address or return to your Shelfmark library.</p>
        <Link href="/" className="btn missing-home">
          <ArrowLeft aria-hidden="true" size={17} />
          Go to homepage
        </Link>
      </main>
    </div>
  );
}
