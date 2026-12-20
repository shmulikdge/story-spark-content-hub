import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isPlayable, resolveVideo } from "@/lib/video";
import { VideoPlayer } from "@/components/site/VideoPlayer";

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
  it("embeds with a safe referrer policy and an automatic attribution bar", () => {
    const html = renderToStaticMarkup(<VideoPlayer url="https://youtu.be/dQw4w9WgXcQ" title="t" creatorName="Some Channel" lang="en" />);
    expect(html.toLowerCase()).toContain('referrerpolicy="strict-origin-when-cross-origin"');
    expect(html).toContain("Creator: Some Channel");
    expect(html).toContain('href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain("Watch on YouTube");
  });
  it("derives the source link from youtubeId and prefers an explicit sourceUrl", () => {
    expect(renderToStaticMarkup(<VideoPlayer youtubeId="dQw4w9WgXcQ" title="t" />)).toContain("watch?v=dQw4w9WgXcQ");
    const custom = renderToStaticMarkup(<VideoPlayer youtubeId="dQw4w9WgXcQ" title="t" sourceUrl="https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s" />);
    expect(custom).toContain("t=30s");
  });
  it("fallback links straight to sourceUrl when the embed is unavailable", () => {
    const html = renderToStaticMarkup(<VideoPlayer url="" title="t" sourceUrl="https://www.youtube.com/watch?v=dQw4w9WgXcQ" />);
    expect(html).toContain("video-fallback");
    expect(html).toContain('href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"');
    expect(html).not.toContain("video-attribution");
  });
  it("placeholder YouTube ids are not playable and never offered as an external link", () => {
    expect(resolveVideo("https://www.youtube.com/embed/g7h3k2m9")).toEqual({ kind: "none" });
    expect(isPlayable("https://www.youtube.com/embed/g7h3k2m9")).toBe(false);
    expect(isPlayable("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
    expect(isPlayable("")).toBe(false);
  });
});
