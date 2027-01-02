import { describe, expect, it } from "vitest";
import { blockReason, classifyPlacement, detectSpecies, verifiedFeatures } from "@/lib/classify";

const cat = (t: string) => { const p = classifyPlacement(t); return p ? `${p.category}/${p.subcategory}` : null; };

describe("classifyPlacement", () => {
  it.each([
    ["Smart GPS Pet Tracker Collar Waterproof for Dogs & Cats", "travel/collars"],
    ["Reusable Washable Dog Pee Pad Waterproof Puppy Training Mat", "accessories/hygiene"],
    ["Ceramic Automatic Pet Water Dispenser Fountain for Dogs Cats", "food/water"],
    ["Pet Automatic Feeder 4L Smart APP Remote WiFi", "food/bowls"],
    ["Dog Puzzle Toy Treat Dispenser Slow Feeder", "toys/interactive"],
    ["Indestructible Dog Chew Toys for Aggressive Chewers", "toys/chew"],
    ["Pet Hair Dryer Blower for Dog Grooming", "grooming/drying"],
    ["Steam Brush for Cats and Dogs Massage Comb", "grooming/brushes"],
    ["Orthopedic Dog Bed Memory Foam Sofa", "beds/beds"],
    ["Plastic Dog House Outdoor Kennel", "homes/outdoor"],
    ["Collapsible Dog Crate Portable", "homes/cages"],
    ["Waterproof Dog Car Seat Cover Hammock", "travel/seat-covers"],
    ["Retractable Dog Car Harness Set with Pet Folding Bowl", "travel/walking"],
    ["Dog Stairs for Small Dogs for Bed Couch", "accessories/stairs"],
  ])("%s -> %s", (title, expected) => expect(cat(title)).toBe(expected));
  it("returns null instead of a fallback bucket", () => expect(cat("Valentine gift pattern for dog")).toBeNull());
});

describe("blockReason", () => {
  it("blocks kids, vet/industrial, craft and not-pet items", () => {
    for (const t of ["Educational Pet Pretend Play Toys for Children 3 to 6 Years", "Veterinary ICU Incubator Cage for Dog", "Alloy Webbing Dee Rings for Dog Collar", "Summer Bowl Hats for Women's"]) expect(blockReason(t, "", 50).blocked).toBe(true);
  });
  it("applies the price ceiling unless commercial is included", () => {
    expect(blockReason("Dog Crate Heavy Duty", "", 5000).reason).toBe("price_outlier");
    expect(blockReason("Dog Crate Heavy Duty", "", 5000, { includeCommercial: true }).blocked).toBe(false);
  });
  it("keeps normal pet gear", () => expect(blockReason("Dog Leash Nylon", "", 40).blocked).toBe(false));
});

describe("detectSpecies", () => {
  it("uses explicit evidence only and keeps existing otherwise", () => {
    expect(detectSpecies("Cat Water Fountain", "", ["dogs"])).toEqual(["cats"]);
    expect(detectSpecies("Pet Dog Cat Bowl", "", ["dogs"])).toEqual(["dogs", "cats"]);
    expect(detectSpecies("Pet Bath Gloves", "", ["dogs"])).toEqual(["dogs"]);
  });
  it("never tags heavy large-dog gear as small pets", () => {
    expect(detectSpecies("Heavy Duty Large Dog Crate for Dogs and Rabbits", "", [])).toEqual(["dogs"]);
  });
  it("adds rodents only when explicit", () => expect(detectSpecies("Hamster Cage Small Animal", "", [])).toEqual(["rodents"]));
});

describe("verifiedFeatures", () => {
  it("requires text evidence", () => {
    expect(verifiedFeatures("GPS Dog Tracker 4G Waterproof IP67")).toEqual(expect.arrayContaining(["gps", "4g", "waterproof"]));
    expect(verifiedFeatures("Dog Collar Nylon")).toEqual([]);
    expect(verifiedFeatures("Dog bed with תאורה")).not.toContain("led");
    expect(verifiedFeatures("Nail grinder USB charging")).toEqual(expect.arrayContaining(["usb", "rechargeable"]));
  });
});
