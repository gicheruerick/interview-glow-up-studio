/** Wraps raw 16-bit mono PCM in a WAV header so browsers can play it. */
export function pcmToWav(pcm: Uint8Array, sampleRate: number): Uint8Array {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, pcm.byteLength, true);
  const out = new Uint8Array(44 + pcm.byteLength);
  out.set(new Uint8Array(header), 0);
  out.set(pcm, 44);
  return out;
}

/** Raw PCM arrives as audio/L16 or audio/pcm; everything else is already a playable file. */
export function rawPcmSampleRate(contentType: string): number | null {
  const type = contentType.toLowerCase();
  if (!type.startsWith("audio/l16") && !type.startsWith("audio/pcm")) return null;
  const rate = Number(/rate=(\d+)/.exec(type)?.[1]);
  return Number.isFinite(rate) && rate > 0 ? rate : 24000;
}
