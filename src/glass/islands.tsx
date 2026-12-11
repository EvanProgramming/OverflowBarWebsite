import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { GlassButton } from '../components/liquid-glass/glass-button';
import { GlassCard } from '../components/liquid-glass/glass-card';
import { GlassTabs } from '../components/liquid-glass/glass-tabs';
import {
  GlassAccordion, GlassAccordionItem, GlassAccordionTrigger, GlassAccordionContent, GlassAccordionList,
  GlassAccordionPrevious, GlassAccordionNext, GlassAccordionClose
} from '../components/liquid-glass/glass-accordion';
import { messages, type Copy, type Language } from './copy';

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
    <GlassCard className="preview-card" tint={0.55} blur={8}>
      <figure className="preview-figure" aria-labelledby="preview-title">
        <div className="preview-top">
          <h2 id="preview-title">{copy.preview}</h2>
        </div>
        <div className={`preview-media${frame === 'menu' ? ' preview-media-menu' : ''}`}>
          <img src={`/assets/${current.image}`} alt={current.alt} width={1440} height={640}
            fetchPriority={frame === 'open' ? 'high' : 'auto'} hidden={showVideo} />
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
    </GlassCard>
  );
}

type Feature = Copy['features'][number];
const featureImages = {
  choose: { file: 'selection.webp', width: 1120, height: 788 },
  reveal: { file: 'row-open.webp', width: 1440, height: 640 },
  menus: { file: 'original-menu.webp', width: 1280, height: 454 }
};

function FeatureStory({ feature }: { feature: Feature }) {
  const { file, width, height } = featureImages[feature.key];
  return <>
    <div className="feature-copy">
      <h3>{feature.title}</h3>
      <p>{feature.description}</p>
    </div>
    <figure className={`feature-image feature-image--${feature.key}`}>
      <img src={`/assets/${file}`} alt={feature.alt} width={width} height={height} loading="lazy" />
    </figure>
  </>;
}

function FeatureTour({ copy }: { copy: Copy }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return <div className="feature-stage">
    {ready ? (
      <GlassAccordion variant="pills" className="feature-accordion" tint={0.72} defaultValue={['choose']}>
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
                <FeatureStory feature={feature} />
              </GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordionList>
      </GlassAccordion>
    ) : (
      <div className="feature-static">
        {copy.features.map(feature => (
          <article key={feature.key}><FeatureStory feature={feature} /></article>
        ))}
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
    <GlassAccordion variant="tiles" className="faq-glass">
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
  const [copied, setCopied] = useState(false);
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
      setCopied(true);
      setStatus(chinese ? '两条命令已复制。' : 'Both commands copied.');
      timer.current = setTimeout(() => {
        setCopied(false);
        setStatus('');
      }, 3000);
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(code);
      selection?.removeAllRanges();
      selection?.addRange(range);
      setCopied(false);
      setStatus(chinese ? '命令已选中，请使用键盘复制。' : 'Commands selected. Copy with your keyboard.');
    }
  }

  return <div hidden={!ready} className="code-actions">
    <GlassButton size="lg" className="copy-button" onClick={copyCommands}>
      {copied ? (chinese ? '已复制' : 'Copied') : (chinese ? '复制命令' : 'Copy commands')}
    </GlassButton>
    <span role="status">{status}</span>
  </div>;
}

export function island(name: string, language: Language, href?: string) {
  const copy = messages[language];
  switch (name) {
    case 'download':
      return <GlassButton asChild material="tinted" size="lg" className="download-button">
        <a href={href}>{copy.download}<span aria-hidden="true">↓</span></a>
      </GlassButton>;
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
