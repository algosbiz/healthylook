import { draftMode } from "next/headers";

/**
 * The element scripts/defer-next-scripts.mjs looks for before it defers a
 * page's JavaScript bundle and holds its lazy pictures. A page without it is
 * served exactly as Next renders it.
 *
 * Rendered by the root layout inside <PublicChrome>, so /admin and /studio
 * never carry it in their HTML. (Their RSC payload still mentions it, as
 * JSON, which the patch deliberately does not match.) Left out in draft
 * mode too: Studio's Presentation preview needs VisualEditing running from
 * the start, not after the editor's first mouse move.
 *
 * Like SanityRuntime, asking for draftMode() here does not make the layout
 * dynamic: during prerender it simply answers "off".
 */
export default async function DeferMarker() {
  let draft = false;
  try {
    draft = (await draftMode()).isEnabled;
  } catch {
    // Outside a request (build-time prerender): not draft mode.
  }
  if (draft) return null;
  return <i hidden data-ld-defer="" />;
}
