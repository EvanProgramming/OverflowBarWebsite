import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { GlassButton } from '../components/liquid-glass/glass-button';
import { GlassTabs } from '../components/liquid-glass/glass-tabs';
import {
  GlassAccordion, GlassAccordionItem, GlassAccordionTrigger, GlassAccordionContent, GlassAccordionList,
  GlassAccordionPrevious, GlassAccordionNext, GlassAccordionClose
} from '../components/liquid-glass/glass-accordion';
import { messages, type Copy, type Language } from './copy';

function Download({ href, copy }: { href: string; copy: Copy }) {
  const [Action, setAction] = useState<typeof import('./download-action').default>();
  useEffect(() => {
    import('./download-action').then(({ default: Component }) => setAction(() => Component), () => {
      // The direct link is usable if the animation bundle fails to load.
    });
  }, []);

  if (Action) return <Action href={href} copy={copy} />;
  return <a className="download-button" href={href} download>
    {copy.download}<svg className="icon" aria-hidden="true"><use href="#i-download" /></svg>
  </a>;
}

function NavDownload({ href, copy }: { href: string; copy: Copy }) {
  const target = 'download-' + useId();

  return <>
    <iframe name={target} title={copy.download} hidden />
    <GlassButton asChild material="tinted" size="lg" pull={false} className="nav-download-button"
      icon={<svg className="icon" aria-hidden="true"><use href="#i-download" /></svg>}>
      <a href={href} target={target} download>{copy.download}</a>
    </GlassButton>
  </>;
}

type Frame = Copy['states'][number]['value'];
type Playback = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error';
const recording = '/assets/reveal.mp4';

function ProductPreview({ copy }: { copy: Copy }) {
  const [ready, setReady] = useState(false);
  const [frame, setFrame] = useState<Frame>('open');
  const [playback, setPlayback] = useState<Playback>('idle');
  const [showVideo, setShowVideo] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const attempt = useRef(0);
  const current = copy.states.find(state => state.value === frame)!;

  useEffect(() => {
    setReady(true);
    const pauseInBackground = () => {
      if (document.hidden) videoRef.current?.pause();
    };
    document.addEventListener('visibilitychange', pauseInBackground);
    const viewport = videoRef.current?.parentElement;
    const visibility = viewport && 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) videoRef.current?.pause();
        }, { threshold: 0.1 }) : null;
    if (visibility && viewport) visibility.observe(viewport);
    return () => {
      visibility?.disconnect();
      document.removeEventListener('visibilitychange', pauseInBackground);
    };
  }, []);

  function stop(next: Playback) {
    const video = videoRef.current!;
    attempt.current += 1;
    video.pause();
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    setPlayback(next);
    setShowVideo(false);
  }

  function select(next: Frame) {
    if (next === frame) return;
    stop('idle');
    setFrame(next);
  }

  async function togglePlayback() {
    const video = videoRef.current!;
    if (playback === 'playing') {
      video.pause();
      return;
    }
    const id = ++attempt.current;
    setFrame('open');
    setPlayback('loading');
    if (!video.hasAttribute('src')) video.src = recording;
    try {
      await video.play();
    } catch {
      if (id === attempt.current) stop('error');
    }
  }

  const label = {
    idle: copy.play, loading: copy.play, playing: copy.pause,
    paused: copy.resume, ended: copy.replay, error: copy.play
  }[playback];

  return (
    <div className="preview-card">
      <figure aria-labelledby="preview-title">
        <div className="preview-top">
          <h2 id="preview-title">{copy.preview}</h2>
        </div>
        <div className={`preview-media${frame === 'menu' ? ' preview-media-menu' : ''}`}>
          <img src={`/assets/${current.image}`} alt={current.alt} width={1440} height={640}
            loading="lazy" hidden={showVideo} />
          <video ref={videoRef} preload="none" muted playsInline width={1440} height={640}
            hidden={!showVideo} aria-label={copy.video}
            onPlaying={() => {
              if (videoRef.current?.hasAttribute('src')) {
                setShowVideo(true);
                setPlayback('playing');
              }
            }}
            onPause={() => {
              const video = videoRef.current;
              if (video?.hasAttribute('src') && !video.ended) setPlayback('paused');
            }}
            onEnded={() => stop('ended')}
            onError={() => {
              if (videoRef.current?.hasAttribute('src')) stop('error');
            }} />
        </div>
        <figcaption className="preview-caption" aria-live="polite">
          {playback === 'error' ? copy.unavailable : current.caption}
        </figcaption>
        <div className="preview-controls" hidden={!ready}>
          {ready && <>
            <GlassTabs options={copy.states.map(({ value, label }) => ({ value, label }))}
              value={frame} onValueChange={select} aria-label={copy.preview} size="lg" />
            <GlassButton className="play-button" size="lg" aria-label={label} disabled={playback === 'loading'} onClick={togglePlayback}>
              <span aria-hidden="true" className={playback === 'playing' ? 'pause-mark' : 'play-mark'} />
              {label}
            </GlassButton>
          </>}
        </div>
      </figure>
    </div>
  );
}

type Feature = Copy['features'][number];
type MediaFile = { file: string; width: number; height: number };

const featureMedia = {
  choose: {
    video: { file: 'selection.mp4', width: 1120, height: 788 },
    photos: [
      { file: 'selection.webp', width: 1120, height: 788 },
      { file: 'feature-media/selected-icons.webp', width: 1100, height: 796 }
    ]
  },
  reveal: {
    video: { file: 'feature-media/reveal-demo.mp4', width: 820, height: 204 },
    photos: [
      { file: 'feature-media/row-open.webp', width: 820, height: 204 },
      { file: 'feature-media/row-closed.webp', width: 820, height: 204 }
    ]
  },
  menus: {
    video: { file: 'feature-media/original-menu-demo.mp4', width: 740, height: 560 },
    photos: [
      { file: 'feature-media/native-menu.webp', width: 740, height: 560 },
      { file: 'feature-media/choose-app.webp', width: 740, height: 206 },
      { file: 'original-menu.webp', width: 1280, height: 454 }
    ]
  }
};

function FeaturePhoto({ photo, alt }: { photo: MediaFile; alt: string }) {
  return <img src={`/assets/${photo.file}`} alt={alt} width={photo.width} height={photo.height} loading="lazy" />;
}

function FeatureGallery({ feature, copy, active }: { feature: Feature; copy: Copy; active: boolean }) {
  const [frame, setFrame] = useState('0');
  const [watching, setWatching] = useState(false);
  const [failed, setFailed] = useState(false);
  const { photos, video } = featureMedia[feature.key];
  const options = feature.screenshots.map(({ label }, index) => ({ value: String(index), label }));
  const index = Number(frame);
  const label = copy.featureMedia;
  useEffect(() => {
    if (!active) setWatching(false);
  }, [active]);

  function select(value: string) {
    setFrame(value);
    setWatching(false);
    setFailed(false);
  }

  return <div className="feature-gallery">
    <figure className={`feature-image feature-image--${feature.key}`}>
      {active && watching ? (
        <video src={`/assets/${video.file}`} width={video.width} height={video.height}
          aria-label={`${label.play} — ${feature.title}`}
          autoPlay controls muted playsInline preload="none"
          onError={() => { setWatching(false); setFailed(true); }} />
      ) : (
        <FeaturePhoto photo={photos[index]} alt={feature.screenshots[index].alt} />
      )}
    </figure>
    <div className="feature-media-controls">
      <GlassTabs options={options} value={frame} onValueChange={select}
        aria-label={label.screenshots} size="lg" />
      <GlassButton className="feature-watch" size="lg" onClick={() => {
        setFailed(false);
        setWatching(!watching);
      }}>
        {!watching && <span aria-hidden="true" className="play-mark" />}
        {watching ? label.back : label.play}
      </GlassButton>
    </div>
    {failed && <p className="feature-media-status" role="status">{copy.unavailable}</p>}
  </div>;
}

function FeatureTour({ copy }: { copy: Copy }) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(['choose']);
  useEffect(() => setReady(true), []);

  return <div className="feature-stage">
    {ready ? (
      <GlassAccordion variant="pills" className="feature-accordion" tint={0.94} value={open} onValueChange={setOpen}>
        <div className="feature-controls">
          <GlassAccordionPrevious aria-label={copy.featureControls.previous} />
          <GlassAccordionNext aria-label={copy.featureControls.next} />
          <GlassAccordionClose aria-label={copy.featureControls.close} />
        </div>
        <GlassAccordionList>
          {copy.features.map(feature => (
            <GlassAccordionItem key={feature.key} value={feature.key}>
              <GlassAccordionTrigger>{feature.title}</GlassAccordionTrigger>
              <GlassAccordionContent className="feature-card">
                <div className="feature-copy">
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
                <FeatureGallery feature={feature} copy={copy} active={open.includes(feature.key)} />
              </GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordionList>
      </GlassAccordion>
    ) : (
      <div className="feature-static">
        {copy.features.map(feature => {
          const { photos, video } = featureMedia[feature.key];
          return <article key={feature.key}>
            <div className="feature-copy">
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
            {feature.screenshots.map(({ label, alt }, index) => (
              <figure key={label}>
                <FeaturePhoto photo={photos[index]} alt={alt} />
                <figcaption>{label}</figcaption>
              </figure>
            ))}
            <a href={`/assets/${video.file}`}>{copy.featureMedia.play}</a>
          </article>;
        })}
      </div>
    )}
  </div>;
}

function FrequentlyAsked({ copy }: { copy: Copy }) {
  const [ready, setReady] = useState(false);
  const fallback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!fallback.current?.contains(document.activeElement) && !fallback.current?.querySelector('details[open]')) {
      setReady(true);
    }
  }, []);

  return ready ? (
    <GlassAccordion variant="tiles" className="faq-glass" tint={0.96}>
      {copy.faq.map(({ key, question, answer }) => (
        <GlassAccordionItem key={key} value={key}>
          <GlassAccordionTrigger>{question}</GlassAccordionTrigger>
          <GlassAccordionContent><p>{answer}</p></GlassAccordionContent>
        </GlassAccordionItem>
      ))}
    </GlassAccordion>
  ) : (
    <div className="faq-static" ref={fallback}>
      {copy.faq.map(({ key, question, answer }) => (
        <details key={key}><summary>{question}</summary><p>{answer}</p></details>
      ))}
    </div>
  );
}

function CopyCommands({ language }: { language: Language }) {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const chinese = language === 'zh-CN';

  useEffect(() => {
    setReady(true);
    return () => clearTimeout(timer.current);
  }, []);

  async function copyCommands(event: MouseEvent<HTMLButtonElement>) {
    const code = event.currentTarget.closest('.code-block')?.querySelector('code');
    if (!code) return;

    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      setStatus(chinese ? '两条命令已复制。' : 'Both commands copied.');
      timer.current = setTimeout(() => setStatus(''), 3000);
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(code);
      selection?.removeAllRanges();
      selection?.addRange(range);
      setStatus(chinese ? '命令已选中，请使用键盘复制。' : 'Commands selected. Copy with your keyboard.');
    }
  }

  return <div hidden={!ready} className="code-actions">
    <GlassButton material="tinted" size="lg" pull={false} className="copy-button" onClick={copyCommands}>
      {chinese ? '复制命令' : 'Copy commands'}
    </GlassButton>
    <span role="status">{status}</span>
  </div>;
}

export function island(name: string, language: Language, href?: string) {
  const copy = messages[language];
  switch (name) {
    case 'navstar':
      if (!href) throw new Error('The GitHub star link requires the repository URL');
      return <GlassButton asChild material="tinted" pull={false} className="nav-star-button"
        iconPosition="start" icon={<svg className="github-mark" aria-hidden="true"><use href="#i-github" /></svg>}>
        <a href={href} aria-label={copy.starOnGitHub}>
          <span className="nav-star-label">{copy.starOnGitHub}</span>
          <span className="nav-star-compact">{copy.starCompact}</span>
        </a>
      </GlassButton>;
    case 'navdownload':
    case 'download':
      if (!href) throw new Error('The download action requires a direct asset URL');
      return name === 'navdownload' ? <NavDownload href={href} copy={copy} /> : <Download href={href} copy={copy} />;
    case 'preview':
      return <ProductPreview copy={copy} />;
    case 'features':
      return <FeatureTour copy={copy} />;
    case 'faq':
      return <FrequentlyAsked copy={copy} />;
    case 'copy':
      return <CopyCommands language={language} />;
    default:
      throw new Error(`Unknown glass section: ${name}`);
  }
}
