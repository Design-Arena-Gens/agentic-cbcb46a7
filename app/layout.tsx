export const metadata = {
  title: "Task Matrix + AI Blueprint",
  description: "Eisenhower Matrix and AI Model Blueprint Organizer"
};

import "./globals.css";
import React from "react";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <header className="app-header">
            <h1>Task Matrix + AI Blueprint</h1>
          </header>
          <main className="app-main">{children}</main>
          <footer className="app-footer">Built for focus and clarity</footer>
        </div>
      </body>
    </html>
  );
}
