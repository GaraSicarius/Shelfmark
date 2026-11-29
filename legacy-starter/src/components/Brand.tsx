import { Layers } from "lucide-react";

export default function Brand() {
  return (
    <a className="brand" href="#/login" aria-label="Hackathon home">
      <span className="brand-mark">
        <Layers size={21} strokeWidth={1.8} />
      </span>
      hackathon<span className="brand-dot">.</span>
    </a>
  );
}
