import type { ReactNode } from 'react';
import { useSessionStore } from '@/store/session-store';
import poses from '@/assets/companion.png';

const positions = { curious: 'left top', resting: 'right top', studying: 'left bottom', happy: 'right bottom' };

export function Companion({ pose = 'curious', children }: {
  pose?: keyof typeof positions; children: ReactNode;
}) {
  return <div className="flex items-center gap-4">
    <span role="img" aria-label="Tuckfern" className="w-32 shrink-0 sm:w-40"
      style={{ aspectRatio: '1.95', backgroundImage: 'url(' + poses + ')', backgroundSize: '200% 200%', backgroundPosition: positions[pose] }} />
    <div className="text-sm leading-relaxed text-slate-200">{children}</div>
  </div>;
}

export function ValuesToggle() {
  const hide = useSessionStore(s => s.hideValues);
  return <button className="mh-choice" type="button" aria-pressed={hide}
    onClick={() => useSessionStore.setState({ hideValues: !hide })}>
    {hide ? 'Show live numbers' : 'Hide live numbers'}
  </button>;
}
