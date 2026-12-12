/** Shared by the editor's last-frame proof and the encoder. Text only. */
export function prepareFrames(canvas: HTMLCanvasElement, source: string) {
  canvas.width = 1280;
  canvas.height = 720;
  const g = canvas.getContext('2d');
  if (!g) throw Error('canvas');
  const rows = source.replace(/\r\n?/g, '\n').trimEnd().replace(/\t/g, '    ').split('\n').flatMap(line => {
    const chars = Array.from(line);
    const indent = ' '.repeat(Math.min(16, line.length - line.trimStart().length + 2));
    const out = [chars.slice(0, 58).join('')];
    for (let i = 58; i < chars.length; i += 58 - indent.length) {
      out.push(indent + chars.slice(i, i + 58 - indent.length).join(''));
    }
    return out;
  });
  const duration = Math.min(30000, Math.max(2600, rows.length * 380 + 1250));
  function draw(time: number) {
    if (!g) return;
    const end = Math.min(rows.length, 1 + Math.floor(time / (duration - 1100) * rows.length));
    const start = Math.max(0, end - 14);
    g.fillStyle = '#102e24';
    g.fillRect(0, 0, 1280, 720);
    g.font = '32px monospace';
    for (let i = start; i < end; i++) {
      const y = 68 + 44 * (i - start);
      if (i === end - 1) {
        g.fillStyle = '#284d41';
        g.fillRect(0, y - 32, 1280, 44);
        g.fillStyle = '#f9dc83';
        g.fillRect(0, y - 32, 9, 44);
      } else g.fillStyle = '#dbe8df';
      g.fillText(rows[i], 56, y, 1168);
    }
  }
  return {duration, draw};
}

// MediaRecorder writes a stream, often with no duration or seek index.
// Repackage the original packets into a standalone, seekable movie.
async function finalizeMovie(recording: Blob, mp4: boolean) {
  const {Input, Output, MP4, WEBM, BlobSource, BufferTarget, Mp4OutputFormat, WebMOutputFormat, Conversion} = await import('mediabunny');
  const input = new Input({formats: [MP4, WEBM], source: new BlobSource(recording)});
  try {
    const target = new BufferTarget();
    const output = new Output({target, format: mp4 ? new Mp4OutputFormat({fastStart:'in-memory'}) : new WebMOutputFormat()});
    const conversion = await Conversion.init({input, output});
    if (!conversion.isValid) throw Error('movie');
    await conversion.execute();
    if (!target.buffer?.byteLength) throw Error('empty');
    return new Blob([target.buffer], {type: mp4 ? 'video/mp4' : 'video/webm'});
  } finally { input.dispose(); }
}

export async function encodeClip(source: string, progress: (n: number) => void, canvas: HTMLCanvasElement) {
  const {duration, draw} = prepareFrames(canvas, source);
  draw(0);
  const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
  if (!type) throw Error('codec');
  const stream = canvas.captureStream(30);
  try {
    const rec = new MediaRecorder(stream, {mimeType: type, videoBitsPerSecond: 3500000});
    const parts: Blob[] = [];
    rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    const recording = await new Promise<Blob>((resolve, reject) => {
      let timer: ReturnType<typeof setInterval>;
      rec.onerror = () => { clearInterval(timer); reject(Error('encode')); };
      rec.onstop = () => resolve(new Blob(parts, {type: rec.mimeType}));
      rec.start();
      const begin = performance.now();
      timer = setInterval(() => {
        const t = performance.now() - begin;
        draw(t);
        progress(Math.min(99, Math.floor(t / duration * 100)));
        if (t >= duration) { clearInterval(timer); rec.stop(); }
      }, 1000 / 30);
    });
    const blob = await finalizeMovie(recording, type.includes('mp4'));
    const url = URL.createObjectURL(blob);
    const probe = document.createElement('video');
    try {
      await new Promise<void>((ok, no) => {
        const timer = setTimeout(() => no(Error('decode timeout')), 8000);
        probe.onloadeddata = () => {
          clearTimeout(timer);
          if (probe.videoWidth === canvas.width && probe.videoHeight === canvas.height) ok();
          else no(Error('dimensions'));
        };
        probe.onerror = () => { clearTimeout(timer); no(Error('decode')); };
        probe.muted = true;
        probe.preload = 'auto';
        probe.src = url;
      });
      return {url, format: type.includes('mp4') ? 'mp4' : 'webm', duration};
    } catch (e) { URL.revokeObjectURL(url); throw e; }
    finally { probe.removeAttribute('src'); probe.load(); }
  } finally { stream.getTracks().forEach(track => track.stop()); }
}
