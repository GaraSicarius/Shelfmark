import Skeleton from "./Skeleton";

export default function Placeholder({ type = "list" }: { type?: "chart" | "list" }) {
  return (
    <div
      className={`placeholder placeholder-${type}`}
      role="img"
      aria-label={`${type === "chart" ? "Chart" : "List"} skeleton placeholder; no data connected`}
    >
      <div className="placeholder-heading">
        <Skeleton className="line heading-line" />
        <Skeleton className="pill" />
      </div>
      <Skeleton className="line sub-line" />
      {type === "chart" ? (
        <div className="chart-grid">
          <div className="bars">
            {[38, 62, 45, 80, 58, 94, 76, 100, 85].map((height, i) => (
              <span
                className="chart-bar skeleton"
                style={{ height: `${height}%` }}
                key={i}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="placeholder-rows">
          {[0, 1, 2, 3].map((i) => (
            <div className="placeholder-row" key={i}>
              <Skeleton className="square" />
              <div className="row-lines">
                <Skeleton className="line" />
                <Skeleton className="line short" />
              </div>
              <Skeleton className="pill" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
