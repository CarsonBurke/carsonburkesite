import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { Navigate, Route, Routes, StaticRouter } from "react-router";
import ALL_POSTS from "virtual:post-all";
import { App } from "./App.tsx";
import { POSTS, seedCompiledPosts } from "./content/posts.ts";
import { SETUP_PAGES } from "./data/setup-pages.ts";
import { Hardware } from "./routes/Hardware.tsx";
import { Home } from "./routes/Home.tsx";
import { NotFound } from "./routes/NotFound.tsx";
import { Post } from "./routes/Post.tsx";
import { Software } from "./routes/Software.tsx";

seedCompiledPosts(ALL_POSTS);

export const PRERENDER_ROUTES: string[] = [
  "/",
  ...Object.values(SETUP_PAGES).map((p) => p.path),
  ...POSTS.map((post) => `/writing/${post.slug}`),
];

export function renderRoute(url: string): string {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <Routes>
          <Route element={<App />}>
            <Route index element={<Home />} />
            <Route path="writing/:slug" element={<Post />} />
            <Route path="setup/hardware" element={<Hardware />} />
            <Route path="setup/software" element={<Software />} />
            <Route path="setup" element={<Navigate to="/setup/hardware" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </StaticRouter>
    </StrictMode>,
  );
}
