import { describe, expect, it } from "vitest";
import { uraiDaftar } from "@/lib/daftarSaya";
import { bacaFilter, parameterTmdb } from "@/lib/jelajah";
import { belumRilis } from "@/lib/tanggal";
import { keKetersediaan } from "@/lib/tmdb/normalize";
import { tentukanTombol } from "@/lib/tombol";

const layanan = { provider_id: 1, provider_name: "L", logo_path: null };

describe("tombol utama", () => {
  const penuh = { hrefTonton: "/tonton/film/1", ketersediaan: keKetersediaan({ flatrate: [layanan] }), trailerYoutube: "abc" };

  it("mengikuti urutan tonton, layanan, trailer, tidak ada", () => {
    const kosong = keKetersediaan(undefined);
    expect(tentukanTombol(penuh).jenis).toBe("tonton");
    expect(tentukanTombol({ ...penuh, hrefTonton: null }).jenis).toBe("layanan");
    expect(tentukanTombol({ ...penuh, hrefTonton: null, ketersediaan: kosong }).jenis).toBe("trailer");
    expect(tentukanTombol({ hrefTonton: null, ketersediaan: kosong, trailerYoutube: null }).jenis).toBe("tidak-ada");
  });

  it("menghitung layanan gratis beriklan sebagai tersedia, tanpa duplikat", () => {
    const k = keKetersediaan({ free: [layanan], ads: [layanan] });
    expect(k.gratis).toHaveLength(1);
    expect(tentukanTombol({ ...penuh, hrefTonton: null, ketersediaan: k }).jenis).toBe("layanan");
  });
});

describe("filter jelajah", () => {
  it("mengabaikan nilai URL yang tidak sah", () => {
    expect(bacaFilter({ urut: "x", genre: "1,2", tahun: "abc", negara: "ZZ", halaman: "0" })).toEqual({
      jenis: "film",
      urut: "populer",
      halaman: 1,
    });
  });

  it("memberi batas suara pada rating tertinggi", () => {
    expect(parameterTmdb(bacaFilter({ urut: "rating" }))).toMatchObject({ sort_by: "vote_average.desc", "vote_count.gte": 200 });
  });

  it("memakai nama parameter serial", () => {
    const p = parameterTmdb(bacaFilter({ jenis: "serial", urut: "terbaru", tahun: "2025" }), new Date("2026-05-01T00:00:00Z"));
    expect(p).toMatchObject({ sort_by: "first_air_date.desc", "first_air_date.lte": "2026-05-01", first_air_date_year: "2025" });
  });
});

describe("tanggal dan My List", () => {
  it("menghitung belum rilis menurut waktu Indonesia", () => {
    // 31 Des 20.00 UTC sudah 1 Januari di Jakarta.
    const sekarang = new Date("2026-12-31T20:00:00Z");
    expect(belumRilis("2027-01-01", sekarang)).toBe(false);
    expect(belumRilis("2027-01-02", sekarang)).toBe(true);
  });

  it("tahan terhadap isi localStorage yang rusak", () => {
    expect(uraiDaftar("{rusak")).toEqual([]);
    expect(uraiDaftar('{"a":1}')).toEqual([]);
    expect(uraiDaftar('[null,{"id":1,"jenis":"film","judul":"A"},{"id":"2"}]')).toHaveLength(1);
  });
});
