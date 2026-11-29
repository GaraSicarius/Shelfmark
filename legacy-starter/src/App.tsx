import { useEffect, useState } from "react";
import { readPage } from "./navigation";
import LoginPage from "./pages/LoginPage";
import WorkspacePage from "./pages/WorkspacePage";
import { navigation } from "./workspace-navigation";

export default function App() {
  const [page, setPage] = useState(() => readPage(window.location.hash));
  useEffect(() => {
    const updatePage = () => setPage(readPage(window.location.hash));
    window.addEventListener("hashchange", updatePage);
    return () => window.removeEventListener("hashchange", updatePage);
  }, []);
  useEffect(() => {
    document.title = `${page === "login" ? "Sign in" : navigation.find((item) => item.page === page)?.label} — Hackathon`;
    document.getElementById("main-content")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [page]);
  return page === "login" ? <LoginPage /> : <WorkspacePage page={page} />;
}
