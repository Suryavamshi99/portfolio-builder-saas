import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { AuthProvider } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { BuildReadyPopup } from "@/components/notify/BuildReadyPopup";


import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="relative flex min-h-[65vh] items-center justify-center px-4 overflow-hidden">
      <div className="max-w-md text-center space-y-3">
        <h1 className="text-8xl font-semibold tracking-tighter text-foreground">404</h1>
        <h2 className="text-xl font-bold text-foreground">Page not found</h2>
        <p className="text-sm text-muted-foreground">The page you were looking for doesn't exist.</p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background hover:bg-foreground/85 active:scale-[0.98]"
          >
            Go to home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error }: { error: unknown }) {
  console.error(error);
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center space-y-3">
        <h1 className="text-xl font-bold text-destructive">An unexpected error occurred</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background hover:bg-foreground/85 active:scale-[0.98]"
          >
            Return to safety
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Public address of the site, for absolute URLs in social-share tags (the head also renders in the browser, where server env is unavailable). */
const SITE_URL = "https://www.shipfolio.xyz";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Shipfolio — Turn Your Resume into a Live Portfolio" },
      {
        name: "description",
        content:
          "Turn your resume into a live, interactive portfolio in seconds. Instant hosting, custom domains, or export anywhere.",
      },
      { name: "theme-color", content: "#14110E" },
      // Social share card (Slack, X, LinkedIn, WhatsApp): the image must be an absolute URL.
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Shipfolio" },
      { property: "og:title", content: "Shipfolio: your resume, live as a portfolio in 30 seconds" },
      {
        property: "og:description",
        content: "Turn your resume into a live, interactive portfolio in seconds.",
      },
      { property: "og:image", content: `${SITE_URL}/og-image.png` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "google-site-verification",
        content: "PJ7qjZEBFN6-bwK6cTZlaHXJYDkB048jZ6xQAD27gow",
      },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=DM+Sans:opsz,wght@9..40,400..700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
    ],
    // Microsoft Clarity (session replay + heatmaps). Production builds only, so dev sessions don't pollute the data.
    scripts: import.meta.env.PROD
      ? [
          {
            children: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","z2laorc0r7");`,
          },
        ]
      : [],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // Light-only since the 2026-11 revamp (the .dark tokens remain but are unused).
    <html lang="en" style={{ colorScheme: "light" }} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-accent/20 selection:text-accent">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // The page transition grows out of wherever the pointer last went down.
  useEffect(() => {
    const mark = (e: PointerEvent) => {
      const root = document.documentElement;
      root.style.setProperty("--x", `${e.clientX}px`);
      root.style.setProperty("--y", `${e.clientY}px`);
    };
    document.addEventListener("pointerdown", mark, { passive: true });
    return () => document.removeEventListener("pointerdown", mark);
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
            <Outlet />
          </main>
        </div>
        <BuildReadyPopup />
      </AuthProvider>
    </QueryClientProvider>
  );
}
