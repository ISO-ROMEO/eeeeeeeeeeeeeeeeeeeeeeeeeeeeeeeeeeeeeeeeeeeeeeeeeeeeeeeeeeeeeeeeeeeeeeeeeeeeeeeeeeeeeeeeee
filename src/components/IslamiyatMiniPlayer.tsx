import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ChevronDown, ChevronUp, ExternalLink, Maximize2, X } from 'lucide-react';
import { useUiStore } from '../stores';

interface IslamiyatMiniPlayerProps {
  isMediaHubRoute: boolean;
}

export const IslamiyatMiniPlayer: React.FC<IslamiyatMiniPlayerProps> = ({
  isMediaHubRoute,
}) => {
  const miniVideo = useUiStore((s) => s.miniVideo);
  const clearMiniVideo = useUiStore((s) => s.clearMiniVideo);
  const requestExpandMiniVideo = useUiStore((s) => s.requestExpandMiniVideo);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  if (!miniVideo || !/^[A-Za-z0-9_-]{11}$/.test(miniVideo.videoId)) {
    return null;
  }

  const handleExpand = () => {
    requestExpandMiniVideo();
    if (!pathname.startsWith('/islamiyat')) {
      navigate('/islamiyat');
    }
  };

  const bottomClass = isMediaHubRoute
    ? 'bottom-[max(0.75rem,var(--nav-pad-bottom))] lg:bottom-4'
    : 'bottom-[calc(var(--bottom-chrome)+var(--miniplayer-height)+var(--nav-pad-bottom)+0.75rem)] lg:bottom-[calc(var(--miniplayer-height)+1rem)]';

  return (
    <aside
      dir="rtl"
      role="region"
      aria-label="النافذة الصغيرة لفيديو إسلاميات"
      className={`fixed z-50 end-3 ${bottomClass} w-[min(320px,calc(100vw-1.5rem))] sm:w-[340px] rounded-2xl overflow-hidden bg-[var(--surface)] border border-[color-mix(in_srgb,var(--gold)_42%,transparent)] shadow-[var(--shadow-lg)] transition-[bottom] duration-200`}
    >
      <span
        aria-hidden="true"
        className="block h-[2px] w-full bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent"
      />
      {/* Keep iframe mounted while collapsed via height 0 so playback continues seamlessly */}
      <div
        className={`relative w-full bg-[var(--primary-deep)] transition-[height,opacity] duration-200 ${
          collapsed ? 'h-0 opacity-0 pointer-events-none' : 'aspect-video opacity-100'
        }`}
      >
        <iframe
          key={miniVideo.videoId}
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(
            miniVideo.videoId
          )}?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&autoplay=1`}
          title={miniVideo.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0"
        />
      </div>

      <div className="px-3 py-2 flex items-center gap-2 bg-[var(--surface)] border-t border-[var(--line)]">
        <button
          type="button"
          onClick={handleExpand}
          className="min-w-0 flex-1 text-start cursor-pointer group"
          title="تكبير الفيديو في صفحة إسلاميات"
        >
          <p className="text-xs font-semibold text-[var(--ink)] truncate group-hover:text-[var(--primary)] transition-colors">
            {miniVideo.title}
          </p>
          <p className="text-xs text-[var(--ink-2)] truncate">
            {miniVideo.author}
          </p>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'إظهار شاشة الفيديو' : 'إخفاء الفيديو والاستماع فقط'}
            title={collapsed ? 'إظهار الفيديو' : 'استماع فقط'}
            className="w-8 h-8 rounded-full bg-[var(--surface-2)] text-[var(--ink)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer transition-colors"
          >
            {collapsed ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleExpand}
            aria-label="توسيع الفيديو"
            title="توسيع الفيديو"
            className="w-8 h-8 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] hover:opacity-85 flex items-center justify-center cursor-pointer transition-opacity"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          {miniVideo.watchUrl.startsWith('https://') && (
            <a
              href={miniVideo.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="فتح على يوتيوب"
              title="فتح على يوتيوب"
              className="w-8 h-8 rounded-full bg-[var(--surface-2)] text-[var(--ink-2)] hover:text-[var(--ink)] flex items-center justify-center transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            type="button"
            onClick={() => {
              setCollapsed(false);
              clearMiniVideo();
            }}
            aria-label="إغلاق النافذة الصغيرة"
            title="إغلاق"
            className="w-8 h-8 rounded-full bg-[var(--surface-2)] text-[var(--ink-2)] hover:text-[var(--danger)] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
