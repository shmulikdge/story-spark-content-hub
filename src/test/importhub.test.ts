import { describe, expect, it } from "vitest";
import { delimitedToTable, jsonToTable, xmlToTable, detectDelimiter } from "@/lib/fileTable";
import { applyMapping, detectCurrency, guessMapping, guessStoreFromFilename } from "@/lib/catalogIo";
import { parseAmazon, signPaapi } from "../../supabase/functions/_shared/adapters/amazon";
import { pageTools, siteTools } from "@/lib/webmasterLinks";

describe("file formats", () => {
  it("TSV (eBay EPN style) is detected and mapped", () => {
    const tsv = "ITEM_ID\tTITLE\tCURRENT_PRICE\tIMAGE_URL\tITEM_URL\n123\tמיטה לכלב גדולה\t$25.99\thttps://i.ebayimg.com/a.jpg\thttps://rover.ebay.com/x?campid=1\n";
    expect(detectDelimiter(tsv)).toBe("\t");
    const t = delimitedToTable(tsv);
    const m = guessMapping(t[0]!);
    expect([m.title, m.price, m.image_url, m.affiliate_url, m.external_product_id]).toEqual([1, 2, 3, 4, 0]);
    expect(detectCurrency(t, m.price)).toBe("USD");
    const rows = applyMapping(t, m, { store: "ebay", currency: "USD" });
    expect(rows[0]!.price).toBe("");
    expect(rows[0]!.price_source).toBe("check_on_store");
  });
  it("semicolon CSV", () => {
    expect(delimitedToTable("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("JSON nested (Temu/Amazon style) flattens", () => {
    const t = jsonToTable(JSON.stringify({ products: [{ goods_id: 7, goods_name: "Pet bowl", goods_url: "https://temu.com/x", price: { value: "4.5", currency: "USD" } }] }));
    expect(t[0]).toContain("price.value");
    const m = guessMapping(t[0]!);
    expect(m.title).toBe(t[0]!.indexOf("goods_name"));
    expect(m.price).toBe(t[0]!.indexOf("price.value"));
  });
  it("XML Google Shopping feed with CDATA and g: prefix", () => {
    const xml = `<rss><channel><item><g:id>9</g:id><title><![CDATA[Cat tree & toy]]></title><link>https://s.com/p</link><g:image_link>https://s.com/i.jpg</g:image_link><g:price>12.50 ILS</g:price></item><item><g:id>10</g:id><title>Scratcher</title><link>https://s.com/q</link></item></channel></rss>`;
    const t = xmlToTable(xml);
    expect(t.length).toBe(3);
    expect(t[1]![t[0]!.indexOf("title")]).toBe("Cat tree & toy");
    expect(detectCurrency(t, guessMapping(t[0]!).price)).toBe("ILS");
  });
  it("store from filename", () => {
    expect(guessStoreFromFilename("Temu-export.xlsx", ["aliexpress", "temu"])).toBe("temu");
    expect(guessStoreFromFilename("x.csv", ["temu"])).toBeUndefined();
  });
});

describe("amazon adapter", () => {
  it("parses items and requires partner tag in url", () => {
    const json = { SearchResult: { Items: [
      { ASIN: "B01", DetailPageURL: "https://www.amazon.com/dp/B01?tag=mytag-20", Images: { Primary: { Large: { URL: "https://m.media-amazon.com/a.jpg" } } }, ItemInfo: { Title: { DisplayValue: "Dog harness" }, ExternalIds: { EANs: { DisplayValues: ["123"] } } }, Offers: { Listings: [{ Price: { Amount: 19.9, Currency: "USD" }, SavingBasis: { Amount: 25 } }] } },
      { ASIN: "B02", DetailPageURL: "https://www.amazon.com/dp/B02", ItemInfo: { Title: { DisplayValue: "No tag" } } },
    ] } };
    const r = parseAmazon(json, "mytag-20");
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ store: "amazon", external_product_id: "B01", price: 19.9, currency: "USD", original_price: 25, ean_upc_sku: "123" });
  });
  it("signs with SigV4 deterministic shape", async () => {
    const h = await signPaapi("{}", "AKIDEXAMPLE", "secret", new Date("2026-01-02T03:04:05Z"));
    expect(h["x-amz-date"]).toBe("20260102T030405Z");
    expect(h.Authorization).toMatch(/^AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE\/20260102\/us-east-1\/ProductAdvertisingAPI\/aws4_request, SignedHeaders=content-encoding;content-type;host;x-amz-date;x-amz-target, Signature=[0-9a-f]{64}$/);
    expect((await signPaapi("{}", "AKIDEXAMPLE", "secret", new Date("2026-01-02T03:04:05Z"))).Authorization).toBe(h.Authorization);
  });
});

describe("webmaster links", () => {
  it("builds deep links with encoded url", () => {
    const l = pageTools("/articles/a1");
    expect(l.find((x) => x.id === "inspect")!.href).toContain("resource_id=https%3A%2F%2Fwww.ourpetpath.com%2F&id=https%3A%2F%2Fwww.ourpetpath.com%2Farticles%2Fa1");
    expect(l.find((x) => x.id === "rich")!.href).toContain("url=https%3A%2F%2Fwww.ourpetpath.com%2Farticles%2Fa1");
    expect(siteTools().flatMap((g) => g.links).every((x) => x.href.startsWith("https://"))).toBe(true);
  });
});
