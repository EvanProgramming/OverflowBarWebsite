import { useId } from 'react';
import { GlassActionButton } from '../components/liquid-glass/glass-action-button';
import type { Copy } from './copy';

export default function DownloadAction({ href, copy }: { href: string; copy: Copy }) {
  const target = 'download-' + useId();

  function startDownload() {
    const link = document.createElement('a');
    link.href = href;
    link.target = target;
    document.body.append(link);
    link.click();
    link.remove();
  }

  // A failed download request stays in the hidden frame and leaves the page open.
  return <>
    <iframe name={target} title={copy.download} hidden />
    <GlassActionButton material="tinted" size="lg" className="download-button"
      onAction={startDownload}
      icon={<svg className="icon" aria-hidden="true"><use href="#i-download" /></svg>}
      pendingLabel={copy.downloadPending} successLabel={copy.downloadStarted}
      resetAfter={4000}
      sweep={{ from: 'center', colors: ['#1548bd', '#3778ed', '#84baff', '#e3f2ff'], tune: { gather: 620 } }}>
      {copy.download}
    </GlassActionButton>
  </>;
}
