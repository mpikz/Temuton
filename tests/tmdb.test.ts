import { afterEach, describe, expect, it, vi } from "vitest";
import { GalatTmdb, tmdb } from "@/lib/tmdb/client";
import { keDetail, pilihTrailer } from "@/lib/tmdb/normalize";
import { ambilKDrama } from "@/lib/tmdb/queries";

const jawab = (isi: unknown, status = 200) => new Response(JSON.stringify(isi), { status });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("klien TMDB", () => {
  it("melapor bila kunci belum diisi", async () => {
    vi.stubEnv("TMDB_READ_ACCESS_TOKEN", "");
    vi.stubEnv("TMDB_API_KEY", "");
    await expect(tmdb("/movie/popular")).rejects.toMatchObject({ jenis: "belum-dikonfigurasi" });
  });

  it("memakai id-ID, wilayah ID, dan token di header", async () => {
    vi.stubEnv("TMDB_READ_ACCESS_TOKEN", "token-uji");
    const fetchPalsu = vi.fn().mockResolvedValue(jawab({}));
    vi.stubGlobal("fetch", fetchPalsu);
    await tmdb("/movie/popular");
    const [url, init] = fetchPalsu.mock.calls[0];
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ language: "id-ID", region: "ID", watch_region: "ID" });
    expect(init.headers).toEqual({ Authorization: "Bearer token-uji" });
    expect(url.href).not.toContain("token-uji");
  });

  it("tidak membocorkan api_key di pesan galat", async () => {
    vi.stubEnv("TMDB_READ_ACCESS_TOKEN", "");
    vi.stubEnv("TMDB_API_KEY", "kunci-rahasia");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("?api_key=kunci-rahasia")));
    const galat = await tmdb("/movie/popular").catch((e: GalatTmdb) => e);
    expect((galat as GalatTmdb).message).not.toContain("kunci-rahasia");
  });
});

describe("cadangan bahasa Inggris", () => {
  it("mengisi judul beraksara asli dan sinopsis kosong", async () => {
    vi.stubEnv("TMDB_READ_ACCESS_TOKEN", "token-uji");
    const dasar = { id: 1, original_name: "오징어 게임", original_language: "ko", backdrop_path: "/a.jpg" };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: URL) =>
        jawab({
          results: [
            url.searchParams.get("language") === "en-US"
              ? { ...dasar, name: "Squid Game", overview: "English" }
              : { ...dasar, name: "오징어 게임", overview: "" },
          ],
        }),
      ),
    );
    const [hasil] = await ambilKDrama();
    expect(hasil).toMatchObject({ judul: "Squid Game", sinopsis: "English", jenis: "serial" });
  });
});

describe("normalisasi", () => {
  it("memilih trailer resmi di atas teaser", () => {
    expect(
      pilihTrailer([
        { key: "teaser", site: "YouTube", type: "Teaser", official: true },
        { key: "resmi", site: "YouTube", type: "Trailer", official: true },
        { key: "vimeo", site: "Vimeo", type: "Trailer", official: true },
      ]),
    ).toBe("resmi");
    expect(pilihTrailer([])).toBeNull();
  });

  it("mengutamakan tanggal rilis dan klasifikasi usia Indonesia", () => {
    const detail = keDetail(
      {
        id: 1,
        title: "Uji",
        release_date: "2027-01-01",
        release_dates: {
          results: [
            {
              iso_3166_1: "ID",
              release_dates: [{ certification: "17+", release_date: "2027-02-10T00:00:00.000Z", type: 3 }],
            },
          ],
        },
      },
      "film",
    );
    expect(detail).toMatchObject({ tanggalRilis: "2027-02-10", usia: "17+" });
  });
});
