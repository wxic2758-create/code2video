'use client';
import {useState, useRef, useEffect} from 'react';
import type {UiStrings} from '@/lib/ui-strings';
import {encodeClip, prepareFrames} from '@/lib/clip-encoder';

export function ClipEditor({t}: {t: UiStrings}) {
  const [source, setSource] = useState('');
  const [rendered, remember] = useState('');
  const [percent, progress] = useState<number | null>(null);
  const [error, fail] = useState(false);
  const [missing, warn] = useState(false);
  const [clip, save] = useState<Awaited<ReturnType<typeof encodeClip>> | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const frame = useRef<HTMLCanvasElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const busy = useRef(false);
  const working = percent !== null;
  const ready = Boolean(source.trim());
  const previous = clip && rendered !== source;
  const stage = percent === 99 ? t.checking : t.working;
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);
  useEffect(() => {
    if (frame.current && !busy.current && !clip && ready) {
      const {draw, duration} = prepareFrames(frame.current, source);
      draw(duration);
    }
  }, [source, ready, working, clip]);

  async function create() {
    if (busy.current) return;
    if (!ready || !frame.current) { warn(true); field.current?.focus(); return; }
    player.current?.pause();
    busy.current = true;
    progress(0);
    fail(false);
    try {
      const next = await encodeClip(source, progress, frame.current);
      save(next);
      remember(source);
    } catch { fail(true); }
    finally { busy.current = false; progress(null); }
  }
  function edit(value: string) { setSource(value); fail(false); warn(false); }
  return <section id="tool" className="tool" data-tool-id="make-clip" data-capability="make-clip" data-operation="tool-spec"
    data-state={working ? 'working' : error ? 'error' : clip && !previous ? 'result' : 'idle'} data-error={error ? 'encoding_failed' : undefined}>
    <div className={clip || ready ? 'frames split' : 'frames'}>
      <div>
        <label htmlFor="source">{t.source}</label>
        <textarea id="source" data-tool-input="source" ref={field} rows={8} value={source} spellCheck={false} autoCapitalize="off" autoCorrect="off"
          placeholder={t.placeholder} aria-invalid={missing} readOnly={working} onChange={e => edit(e.target.value)} />
        {missing && <p role="alert">{t.missing}</p>}
      </div>
      {(clip || ready) && <div>
        <strong>{working ? stage : previous ? t.previous : clip ? t.result : t.preview}</strong>
        <canvas ref={frame} role="img" aria-label={working ? stage : t.preview} hidden={!!clip && !working} />
        {clip && !working && <video ref={player} controls playsInline preload="auto" src={clip.url} aria-label={previous ? t.previous : t.result} />}
      </div>}
    </div>
    <div className="clip-actions">
      <button type="button" data-jtbd-action data-tool-primary aria-disabled={!ready || working} aria-busy={working} onClick={create}>
        {working ? `${stage} ${percent}%` : ready ? t.create : t.empty}
      </button>
      {clip && <div data-tool-output data-state="result"><a download={`code2video.${clip.format}`} href={clip.url}>
        {previous ? t.previousDownload : t.download} ({clip.format.toUpperCase()})
      </a></div>}
    </div>
    {working && <progress value={percent} max={100} aria-label={stage} />}
    {error && <p role="alert">{t.failed}</p>}
    {previous && !working && <button type="button" className="restore" onClick={() => edit(rendered)}>{t.restore}</button>}
    <div className="clip-note">
      <small>{t.local}</small>
      {!source && <button className="restore" type="button" data-shipsite-example onClick={() => {edit(t.exampleCode); field.current?.focus();}}>{t.tryExample}</button>}
      {source === t.exampleCode && <a data-shipsite-example-credit href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map" target="_blank" rel="noopener noreferrer">{t.exampleCredit}</a>}
    </div>
  </section>;
}
