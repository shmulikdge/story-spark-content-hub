import { describe, expect, it } from "vitest";
import { inferAttributes } from "@/lib/attributes";
import { filterProducts, parseShopSearch } from "@/lib/catalog";
import type { Product } from "@/types/product";

const product = (id: string, colors: string[], shapes: string[], materials: string[]): Product => ({
  id,
  aliexpressProductId: null,
  title: id,
  description: "",
  price: 100,
  originalPrice: null,
  imageUrl: "",
  affiliateLink: "https://www.aliexpress.com/",
  rating: null,
  category: "beds",
  subcategory: "beds",
  petTypes: ["dogs"],
  colors,
  originalTitle: null,
  source: "aliexpress",
  sourceLabel: null,
  createdAt: "",
  isActive: true,
  colorVariants: [],
  shapes,
  materials,
});

describe("סינון מאפייני מוצר", () => {
  it("מסנן מיטות לפי הצבע שנבחר", () => {
    const rows = [product("blue", ["blue"], [], []), product("gray", ["gray"], [], [])];
    expect(filterProducts(rows, { color: "blue" }).map((p) => p.id)).toEqual(["blue"]);
  });

  it("מסנן לפי צורה וחומר יחד", () => {
    const rows = [
      product("round-plush", [], ["round"], ["plush"]),
      product("round-fabric", [], ["round"], ["fabric"]),
      product("square-plush", [], ["square"], ["plush"]),
    ];
    expect(filterProducts(rows, { shape: "round", material: "plush" }).map((p) => p.id)).toEqual(["round-plush"]);
  });

  it("מאשר רק צורה וחומר מוגדרים ומנקה ערכים לא תקינים מהקישור", () => {
    expect(parseShopSearch({ shape: "round", material: "fabric" })).toMatchObject({ shape: "round", material: "fabric" });
    expect(parseShopSearch({ shape: "invented", material: "invented" })).toMatchObject({ shape: undefined, material: undefined });
  });

  it("מזהה צורה וחומר רק כשהם מופיעים במפורש בטקסט", () => {
    expect(inferAttributes("Round faux leather dog bed with memory foam")).toEqual({ shapes: ["round"], materials: ["leather", "foam"] });
    expect(inferAttributes("Comfortable dog bed")).toEqual({ shapes: [], materials: [] });
  });
});
