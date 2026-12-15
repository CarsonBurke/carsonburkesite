import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import {
  Navigate,
  RouterProvider,
  createBrowserRouter,
  type RouteObject,
} from "react-router";
import { App } from "./App.tsx";
import { loadPost } from "./content/posts.ts";
import "./index.css";
import { ErrorPage } from "./routes/ErrorPage.tsx";
import { Home } from "./routes/Home.tsx";
import { NotFound } from "./routes/NotFound.tsx";

async function bootstrap() {
  const root = document.getElementById("root");
  if (!root) throw new Error("#root is missing from index.html");

  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const pathname = window.location.pathname.startsWith(base)
    ? window.location.pathname.slice(base.length) || "/"
    : window.location.pathname;

  const hasPrerendered = root.hasChildNodes();

  let postRoute: RouteObject = {
    path: "writing/:slug",
    lazy: async () => ({ Component: (await import("./routes/Post.tsx")).Post }),
  };
  let hardwareRoute: RouteObject = {
    path: "setup/hardware",
    lazy: async () => ({ Component: (await import("./routes/Hardware.tsx")).Hardware }),
  };
  let softwareRoute: RouteObject = {
    path: "setup/software",
    lazy: async () => ({ Component: (await import("./routes/Software.tsx")).Software }),
  };

  if (hasPrerendered) {
    const postMatch = /^\/writing\/([^/]+)\/?$/.exec(pathname);
    if (postMatch?.[1]) {
      const [{ Post }] = await Promise.all([
        import("./routes/Post.tsx"),
        loadPost(postMatch[1]),
      ]);
      postRoute = { path: "writing/:slug", Component: Post };
    } else if (/^\/setup\/hardware\/?$/.test(pathname)) {
      const { Hardware } = await import("./routes/Hardware.tsx");
      hardwareRoute = { path: "setup/hardware", Component: Hardware };
    } else if (/^\/setup\/software\/?$/.test(pathname)) {
      const { Software } = await import("./routes/Software.tsx");
      softwareRoute = { path: "setup/software", Component: Software };
    }
  }

  const router = createBrowserRouter(
    [
      {
        element: <App />,
        errorElement: <ErrorPage />,
        hydrateFallbackElement: <div className="min-h-screen" />,
        children: [
          { index: true, element: <Home /> },
          postRoute,
          hardwareRoute,
          softwareRoute,
          { path: "setup", element: <Navigate to="/setup/hardware" replace /> },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
    { basename: base },
  );

  const tree = (
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>
  );

  if (hasPrerendered) hydrateRoot(root, tree);
  else createRoot(root).render(tree);
}

void bootstrap();
