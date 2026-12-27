export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Hanya berkas keluaran HLS dan subtitle yang boleh diminta penonton. */
export const JALUR_MEDIA = /^(master\.m3u8|\d{3,4}p\/(index\.m3u8|seg_\d{5}\.ts)|sub\/[a-z]{2,3}\.vtt)$/;
