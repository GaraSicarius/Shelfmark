import { useState } from "react";
import { ArrowDownLeft, ArrowRight, Circle, Eye, EyeOff, Grid2X2, Layers, Sparkles } from "lucide-react";
import Brand from "../components/Brand";
import Skeleton from "../components/Skeleton";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <main className="login-page">
      <section className="login-story" aria-labelledby="story-title">
        <Brand />
        <div className="story-copy">
          <h1 id="story-title">
            Big ideas.
            <br /> A fresh start.
          </h1>
          <p>A little space to build your next big thing.</p>
        </div>
        <div className="workspace-illustration" aria-hidden="true">
          <div className="mock-toolbar">
            <div className="window-dots">
              <i />
              <i />
              <i />
            </div>
            <span>your workspace</span>
            <Grid2X2 size={14} />
          </div>
          <div className="mock-body">
            <div className="mock-sidebar">
              <span className="mock-logo">
                <Layers size={15} />
              </span>
              <Skeleton className="line" />
              <Skeleton className="line" />
              <Skeleton className="line" />
              <Skeleton className="line" />
            </div>
            <div className="mock-content">
              <Skeleton className="line mock-title" />
              <div className="mock-cards">
                {[0, 1, 2].map((i) => (
                  <div key={i}>
                    <Skeleton className="square" />
                    <Skeleton className="line" />
                  </div>
                ))}
              </div>
              <div className="mock-chart">
                <Skeleton />
                <Skeleton />
                <Skeleton />
                <Skeleton />
                <Skeleton />
                <Skeleton />
                <Skeleton />
              </div>
            </div>
          </div>
          <span className="build-note">
            <Sparkles size={15} /> Room for your ideas
          </span>
        </div>
        <div className="story-footer">
          <span>YOUR NEXT CHAPTER STARTS HERE</span>
          <ArrowDownLeft size={22} />
        </div>
      </section>
      <section className="login-form-side" aria-labelledby="login-title">
        <span className="prototype-badge">
          <Circle size={7} fill="currentColor" /> HACKATHON STARTER
        </span>
        <div className="login-form-wrap">
          <span className="form-icon">
            <ArrowRight size={25} />
          </span>
          <h2 id="login-title">Make yourself at home.</h2>
          <p className="form-intro">
            Sign in to your workspace and start building.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              window.location.hash = "/dashboard";
            }}
          >
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
            <div className="password-label">
              <label htmlFor="password">Password</label>
              <span>Demo credentials only</span>
            </div>
            <div className="password-field">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter a demo password"
                autoComplete="off"
                minLength={8}
                required
                aria-describedby="demo-note"
              />
              <button
                className="icon-button"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button className="button button-primary sign-in" type="submit">
              Sign in <ArrowRight size={17} />
            </button>
          </form>
          <div className="divider">
            <span />
            or take a look around
            <span />
          </div>
          <a className="button button-secondary explore" href="#/dashboard">
            Explore the demo <ArrowRight size={17} />
          </a>
          <p className="demo-note" id="demo-note">
            This is a frontend preview. No account needed.
            <br />
            Details are not stored or sent. Use a made-up password.
          </p>
        </div>
        <span className="login-footnote">
          A blank canvas. A world of possibilities.
        </span>
      </section>
    </main>
  );
}
