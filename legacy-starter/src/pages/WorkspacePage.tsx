import { ArrowRight, Asterisk, ChevronDown, ChevronRight, LogOut, Sparkles } from "lucide-react";
import Brand from "../components/Brand";
import Skeleton from "../components/Skeleton";
import Placeholder from "../components/Placeholder";
import type { Page } from "../navigation";
import { navigation } from "../workspace-navigation";

export default function WorkspacePage({ page }: { page: Exclude<Page, "login"> }) {
  const current = navigation.find((item) => item.page === page)!;
  const isDashboard = page === "dashboard";
  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Brand />
          <a
            className="mobile-signout icon-button"
            href="#/login"
            aria-label="Sign out"
          >
            <LogOut size={19} />
          </a>
        </div>
        <div className="workspace-name">
          <span className="workspace-avatar">H</span>
          <div>
            <strong>My workspace</strong>
            <span>Hackathon starter</span>
          </div>
          <ChevronDown size={14} />
        </div>
        <span className="nav-heading">WORKSPACE</span>
        <nav aria-label="Main navigation">
          {navigation.map(({ page: destination, label, icon: Icon }) => (
            <a
              key={destination}
              href={`#/${destination}`}
              className={`nav-link ${destination === page ? "active" : ""}`}
              aria-current={destination === page ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={1.7} />
              <span>{label}</span>
              {destination === page && <span className="nav-active-dot" />}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="starter-note">
            <span>
              <Sparkles size={16} /> Yours to build
            </span>
            <p>
              The structure is here.
              <br />
              The next idea is yours.
            </p>
            <Asterisk
              className="note-decoration"
              size={54}
              aria-hidden="true"
            />
          </div>
          <a className="logout-link" href="#/login">
            <LogOut size={17} /> Sign out
          </a>
          <div className="user-profile">
            <span className="avatar">D</span>
            <div>
              <strong>Demo workspace</strong>
              <span>Local preview</span>
            </div>
            <span className="online-dot" aria-label="Demo mode" />
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{current.label}</strong>
          </div>
          <div className="topbar-end">
            <span className="preview-badge">
              <span className="tiny-dot" /> Preview mode
            </span>
            <span className="avatar avatar-small" aria-label="Demo user">
              D
            </span>
          </div>
        </header>
        <main className="page-content" id="main-content" tabIndex={-1}>
          <div className="page-heading">
            <div>
              <h1>{current.label}</h1>
              <p>
                {isDashboard
                  ? "A little structure for your next big idea."
                  : "A blank page for what comes next."}
              </p>
            </div>
            {isDashboard && (
              <a className="button button-primary" href="#/feature-1">
                Explore workspace <ArrowRight size={16} />
              </a>
            )}
          </div>
          {isDashboard ? (
            <>
              <div className="section-heading">
                <h2>At a glance</h2>
                <span>Waiting for your ideas</span>
              </div>
              <div className="summary-grid">
                {[0, 1, 2].map((i) => (
                  <div
                    className="summary-card"
                    role="img"
                    aria-label={`Summary ${i + 1} skeleton placeholder`}
                    key={i}
                  >
                    <div>
                      <Skeleton className="line summary-title" />
                      <Skeleton className="square" />
                    </div>
                    <Skeleton className="summary-number" />
                    <div>
                      <Skeleton className="line summary-detail" />
                      <Skeleton className="mini-pill" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="section-heading activity-heading">
                <h2>A space to make things happen</h2>
                <span className="skeleton-legend">
                  <span /> Skeleton preview
                </span>
              </div>
              <div className="dashboard-grid">
                <Placeholder type="chart" />
                <Placeholder />
              </div>
              <div className="canvas-note">
                <span className="canvas-icon">
                  <Sparkles size={18} />
                </span>
                <div>
                  <strong>Consider this your starting line.</strong>
                  <p>
                    Your dashboard is ready for real content whenever you are.
                  </p>
                </div>
                <span className="canvas-line" aria-hidden="true" />
              </div>
            </>
          ) : (
            <section
              className="feature-placeholder"
              aria-label={`${current.label} blank placeholder`}
            >
              <div className="blank-feature-top" aria-hidden="true">
                <Skeleton className="square" />
                <div>
                  <Skeleton className="line" />
                  <Skeleton className="line short" />
                </div>
              </div>
              <div className="blank-feature-body" aria-hidden="true">
                <Skeleton className="line" />
                <Skeleton className="line" />
                <Skeleton className="line" />
              </div>
              <span className="blank-label">Reserved for your next idea</span>
            </section>
          )}
          <footer className="workspace-footer">
            <span>HACKATHON STARTER</span>
            <span>
              <span className="tiny-dot" /> Placeholder content · No data
              connected
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
