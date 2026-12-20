import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isPlayable, resolveVideo } from "@/lib/video";
import { VideoPlayer, VideoWatchLink } from "@/components/site/VideoPlayer";

describe("video resolver", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtube"],
    ["https://youtu.be/dQw4w9WgXcQ?t=5", "youtube"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ", "youtube"],
    ["https://vimeo.com/123456789", "vimeo"],
    ["https://cdn.test/a/clip.mp4", "file"],
  ])("%s -> %s", (u, kind) => expect(resolveVideo(u).kind).toBe(kind));
  it("treats empty, malformed, fake-length ids and unsafe schemes as no video", () => {
    expect(resolveVideo("").kind).toBe("none");
    expect(resolveVideo(undefined).kind).toBe("none");
    expect(resolveVideo("https://www.youtube.com/embed/j2j8n5v4").kind).toBe("none");
    expect(resolveVideo("javascript:alert(1)").kind).toBe("none");
    expect(resolveVideo("not a url").kind).toBe("none");
  });
  it("keeps a valid unknown link as an external fallback", () => {
    expect(resolveVideo("https://example.com/watch")).toEqual({ kind: "none", href: "https://example.com/watch" });
  });
  it("renders iframe for youtube and a fallback message otherwise", () => {
    expect(renderToStaticMarkup(<VideoPlayer url="https://youtu.be/dQw4w9WgXcQ" title="t" />)).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
    const f = renderToStaticMarkup(<VideoPlayer url="" title="t" />);
    expect(f).toContain("video-fallback");
    expect(f).toContain("הסרטון אינו זמין");
    expect(f).not.toContain("<iframe");
  });
  it("embeds with a safe referrer policy and offers a Watch on YouTube link", () => {
    const html = renderToStaticMarkup(<VideoPlayer url="https://youtu.be/dQw4w9WgXcQ" title="t" />);
    expect(html.toLowerCase()).toContain('referrerpolicy="strict-origin-when-cross-origin"');
    const link = renderToStaticMarkup(<VideoWatchLink url="https://youtu.be/dQw4w9WgXcQ" lang="en" />);
    expect(link).toContain("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(link).toContain("Watch on YouTube");
    expect(renderToStaticMarkup(<VideoWatchLink url="" />)).toBe("");
  });
  it("placeholder YouTube ids are not playable and never offered as an external link", () => {
    expect(resolveVideo("https://www.youtube.com/embed/g7h3k2m9")).toEqual({ kind: "none" });
    expect(isPlayable("https://www.youtube.com/embed/g7h3k2m9")).toBe(false);
    expect(isPlayable("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
    expect(isPlayable("")).toBe(false);
  });
});
