import { describe, expect, it } from "vitest";
import { buatToken, cekToken, LAMA_TAUTAN } from "@/lib/media/tanda";
import { wilayahDiizinkan } from "@/lib/media/wilayah";
import { JALUR_MEDIA } from "@/lib/video/jalur";

const rahasia = "r".repeat(32);
const id = "11111111-1111-1111-1111-111111111111";

describe("URL video bertanda tangan", () => {
  const t0 = Date.parse("2027-01-01T00:00:00Z");
  const token = buatToken(id, rahasia, t0);

  it("sah hanya untuk video, rahasia, dan waktu yang benar", () => {
    expect(cekToken(token, id, rahasia, t0)).toBe(true);
    expect(cekToken(token, id.replace("1", "2"), rahasia, t0)).toBe(false);
    expect(cekToken(token, id, "x".repeat(32), t0)).toBe(false);
    expect(cekToken(token, id, rahasia, t0 + (LAMA_TAUTAN + 1) * 1000)).toBe(false);
  });

  it("menolak masa berlaku yang diubah", () => {
    const [waktu, cap] = token.split(".");
    expect(cekToken(`${Number(waktu) + 999}.${cap}`, id, rahasia, t0)).toBe(false);
    expect(cekToken("sampah", id, rahasia, t0)).toBe(false);
  });
});

describe("berkas media", () => {
  it("hanya mengizinkan keluaran HLS dan subtitle", () => {
    for (const ok of ["master.m3u8", "360p/index.m3u8", "720p/seg_00001.ts", "sub/id.vtt"]) expect(JALUR_MEDIA.test(ok)).toBe(true);
    for (const buruk of ["sumber", "../x/master.m3u8", "360p/../../sumber", "sub/id.vtt/..", "hls/master.m3u8"]) {
      expect(JALUR_MEDIA.test(buruk)).toBe(false);
    }
  });

  it("membatasi wilayah bila negara penonton diketahui", () => {
    const dari = (negara: string) => new Headers({ "cf-ipcountry": negara });
    expect(wilayahDiizinkan(dari("ID"), ["ID"])).toBe(true);
    expect(wilayahDiizinkan(dari("SG"), ["ID"])).toBe(false);
    expect(wilayahDiizinkan(dari("SG"), ["DUNIA"])).toBe(true);
  });
});
