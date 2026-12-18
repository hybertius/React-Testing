import type { ReactNode } from "react";
import Header from "./Header.tsx";
import Footer from "./Footer.tsx";

export default function Layout({ favoriteCount, children }: { favoriteCount: number; children: ReactNode }) {
  return (
    <div className="layout">
      <Header favoriteCount={favoriteCount} />
      <main id="start">{children}</main>
      <Footer />
    </div>
  );
}
