import { describe, expect, test } from "vitest";
import { decodeImageUrl, resolveImage } from "../../src/rules/images.js";

describe("decodeImageUrl", () => {
  test("round-trips a base64url-encoded original image URL", () => {
    const original = "https://media.jordanshop.de/original/450161-8FXC-prod.JPG";
    const encoded = Buffer.from(original).toString("base64url");
    expect(decodeImageUrl(`/_ipx/w_800/${encoded}`)).toBe(original);
  });

  test("returns null for garbage input that does not decode to a URL", () => {
    expect(decodeImageUrl("/path/not-base64-!!!")).toBeNull();
  });

  test("strips a file extension and query string before decoding (real jordanshop.de CDN format)", () => {
    const original = "https://media.jordanshop.de/original/1219177-8FXC-prod.JPG";
    const encoded = Buffer.from(original).toString("base64url");
    const rawSrc = `https://images.intellishop.cloud/6885739ce4e55cb2/rM7lQ229KxRYmEEoZTByqE-XYCmbmXuD4FsAnn818pQ/rs:fit:770:700:true:true/bg:ffffff/${encoded}.webp?v=1765010997`;
    expect(decodeImageUrl(rawSrc)).toBe(original);
  });
});

describe("resolveImage", () => {
  test("marks a missing src as missing", () => {
    expect(resolveImage(null)).toEqual({ imageUrl: null, imageStatus: "missing" });
  });

  test("marks jordanshop's default-image placeholder as placeholder", () => {
    const raw = "https://media.jordanshop.de/default-image/gallery_preview.jpg";
    expect(resolveImage(raw)).toEqual({ imageUrl: null, imageStatus: "placeholder" });
  });

  test("resolves a valid encoded src to ok with the decoded URL", () => {
    const original = "https://media.jordanshop.de/original/450161-8FXC-prod.JPG";
    const encoded = Buffer.from(original).toString("base64url");
    expect(resolveImage(`/_ipx/w_800/${encoded}`)).toEqual({
      imageUrl: original,
      imageStatus: "ok",
    });
  });
});
