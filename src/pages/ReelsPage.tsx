import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  Gauge,
  Pause,
  Plus,
  RefreshCw,
  SkipForward,
} from 'lucide-react';
import mishkahArchwayImg from '../assets/images/mishkah_archway_frame_1798233262390.webp';
import mishkahBannerImg from '../assets/images/mishkah_banner_wide_1798233264093.webp';
import type { ReelCategory, ReelComment, ReelItem } from '../types';
import { SURAHS_META, getSurahMeta, getSurahVerses } from '../data/quranData';
import {
  MISHKAH_APP_DISPLAY_NAME,
  REEL_CATEGORY_META,
  addReelComment,
  deleteReel,
  deleteReelComment,
  fetchUserLikedCommentIds,
  fetchUserReelInteractionFlags,
  getReelCategoryLabel,
  recordReelShare,
  subscribeToReelComments,
  subscribeToReels,
  toggleCommentLike,
  toggleReelLike,
  toggleReelSave,
} from '../services/communityContent';
import { getCachedLikedReelIds } from '../utils/deviceId';
import { getThemeAppIcon } from '../utils/dynamicAppIcon';
import { toArabicDigits } from '../utils/arabicNumbers';
import { shareUniversalItem } from '../utils/universalShare';
import { triggerHaptic } from '../platform';
import { ReelUploadSheet } from '../components/ReelUploadSheet';
import { Button, Sheet } from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';
import {
  ArabesqueCorner,
  CURATED_REFLECTION_NOTES,
  REFLECTION_MOODS,
  ReelCommentsSheet,
  RubElHizbCrest,
  SANCTUARY_REFLECTIONS,
  SingleReelCard,
  type CommentReplyTarget,
  type SanctuaryReflection,
} from '../features/reels';

type FeedFilter = 'all' | ReelCategory | 'saved';
type SortMode = 'newest' | 'views' | 'likes';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;
const AUTO_ADVANCE_KEY = 'fareed_mishkah_auto_advance_v1';
const SPEED_KEY = 'fareed_mishkah_speed_v1';


export const ReelsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const deepLinkId = searchParams.get('id');

  const user = useUserDataStore((s) => s.user);
  const settings = useUserDataStore((s) => s.settings);
  const showToast = useUiStore((s) => s.showToast);
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);

  const canManage = user?.role === 'owner' || user?.role === 'reader';

  const [allReels, setAllReels] = useState<ReelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [muted, setMuted] = useState(false);
  const [coverMode, setCoverMode] = useState<'auto' | 'cover' | 'contain'>('auto');
  const [khushooMode, setKhushooMode] = useState(false);
  const [reflectionIdx, setReflectionIdx] = useState(() =>
    Math.floor(Math.random() * SANCTUARY_REFLECTIONS.length)
  );
  const [dynamicReflection, setDynamicReflection] = useState<SanctuaryReflection | null>(null);
  const [loadingReflection, setLoadingReflection] = useState(false);
  const seenReflectionsRef = useRef<Set<string>>(new Set());

  const handleNextReflection = useCallback(async () => {
    // First cycle cleanly through curated gems without repeating
    const nextIdx = (reflectionIdx + 1) % SANCTUARY_REFLECTIONS.length;
    const curatedCount = seenReflectionsRef.current.size;

    // After browsing a few gems (or alternating), pull real verified ayahs across all 114 surahs!
    if (curatedCount >= 3 && Math.random() < 0.72) {
      setLoadingReflection(true);
      try {
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const randSurah = 1 + Math.floor(Math.random() * SURAHS_META.length);
          const verses = await getSurahVerses(randSurah);
          const concise = verses.filter(
            (v) => v.words.length >= 4 && v.words.length <= 24
          );
          if (concise.length === 0) continue;
          const pick = concise[Math.floor(Math.random() * concise.length)];
          const key = `${randSurah}:${pick.id}`;
          if (seenReflectionsRef.current.has(key)) continue;
          seenReflectionsRef.current.add(key);
          const meta = getSurahMeta(randSurah);
          setDynamicReflection({
            surahNumber: randSurah,
            ayahNumber: pick.id,
            surahName: meta.name,
            ayahText: pick.text,
            note: CURATED_REFLECTION_NOTES[
              Math.floor(Math.random() * CURATED_REFLECTION_NOTES.length)
            ],
          });
          setLoadingReflection(false);
          return;
        }
      } catch (err) {
        console.warn('[ReelsPage] dynamic reflection fetch failed:', err);
      } finally {
        setLoadingReflection(false);
      }
    }

    const gem = SANCTUARY_REFLECTIONS[nextIdx];
    seenReflectionsRef.current.add(`${gem.surahNumber}:${gem.ayahNumber}`);
    setDynamicReflection(null);
    setReflectionIdx(nextIdx);
  }, [reflectionIdx]);

  const [autoAdvance, setAutoAdvance] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(AUTO_ADVANCE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(SPEED_KEY));
      return SPEED_OPTIONS.includes(saved as (typeof SPEED_OPTIONS)[number]) ? saved : 1;
    } catch {
      return 1;
    }
  });

  const [activeId, setActiveId] = useState<string>('');
  const [likedIds, setLikedIds] = useState<Set<string>>(() => getCachedLikedReelIds());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingReel, setEditingReel] = useState<ReelItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReelItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Comments Sheet
  const [commentsReel, setCommentsReel] = useState<ReelItem | null>(null);
  const [comments, setComments] = useState<ReelComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [likedCommentIds, setLikedCommentIds] = useState<Set<string>>(new Set());
  const [replyTarget, setReplyTarget] = useState<CommentReplyTarget | null>(null);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const jumpedRef = useRef(false);
  const handlesRef = useRef<Map<string, { togglePlay: () => void }>>(new Map());

  const registerHandle = useCallback((id: string, api: { togglePlay: () => void } | null) => {
    if (api) handlesRef.current.set(id, api);
    else handlesRef.current.delete(id);
  }, []);

  useEffect(() => {
    return subscribeToReels((list) => {
      setAllReels(list);
      setLoading(false);
    });
  }, []);

  const reelIdsKey = useMemo(() => allReels.map((r) => r.id).join(','), [allReels]);

  useEffect(() => {
    if (!reelIdsKey) {
      setSavedIds(new Set());
      return;
    }
    let active = true;
    const ids = reelIdsKey.split(',');
    fetchUserReelInteractionFlags(ids, user?.uid || null)
      .then(({ likedIds: l, savedIds: s }) => {
        if (!active) return;
        setLikedIds(l);
        setSavedIds(s);
      })
      .catch((err) => {
        console.warn('[ReelsPage] failed to fetch interaction flags:', err);
      });
    return () => {
      active = false;
    };
  }, [user?.uid, reelIdsKey]);

  const visibleReels = useMemo(() => {
    const allowed = allReels.filter((r) => canManage || r.status === 'published');
    const filtered =
      filter === 'all'
        ? allowed
        : filter === 'saved'
          ? allowed.filter((r) => savedIds.has(r.id))
          : allowed.filter((r) => r.category === filter);

    const copy = [...filtered];
    if (sortMode === 'views') {
      copy.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
    } else if (sortMode === 'likes') {
      copy.sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0));
    } else {
      copy.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
    return copy;
  }, [allReels, canManage, filter, savedIds, sortMode]);

  const activeIndex = useMemo(
    () => visibleReels.findIndex((r) => r.id === activeId),
    [visibleReels, activeId]
  );

  const activeReel = useMemo(
    () => (activeIndex >= 0 ? visibleReels[activeIndex] : visibleReels[0] || null),
    [visibleReels, activeIndex]
  );

  // Jump to shared /reels?id=... link
  useEffect(() => {
    if (jumpedRef.current || !deepLinkId || !feedRef.current || visibleReels.length === 0) return;
    const nodes = feedRef.current.querySelectorAll<HTMLElement>('[data-reel-id]');
    const el = Array.from(nodes).find((node) => node.dataset.reelId === deepLinkId);
    if (el) {
      jumpedRef.current = true;
      setActiveId(deepLinkId);
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }, [deepLinkId, visibleReels]);

  // Track active reel via IntersectionObserver
  useEffect(() => {
    const root = feedRef.current;
    if (!root || visibleReels.length === 0) return;
    setActiveId((prev) =>
      prev && visibleReels.some((r) => r.id === prev) ? prev : visibleReels[0].id
    );

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const id = (entry.target as HTMLElement).dataset.reelId;
            if (id) setActiveId(id);
          }
        }
      },
      { root, threshold: [0.6] }
    );

    const children = root.querySelectorAll('[data-reel-id]');
    children.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [visibleReels]);

  // Live comments subscription
  useEffect(() => {
    if (!commentsReel) {
      setComments([]);
      setLikedCommentIds(new Set());
      setReplyTarget(null);
      return;
    }
    return subscribeToReelComments(commentsReel.id, setComments);
  }, [commentsReel]);

  const commentIdsKey = useMemo(() => comments.map((c) => c.id).join(','), [comments]);

  useEffect(() => {
    if (!commentsReel || !user?.uid || !commentIdsKey) {
      setLikedCommentIds(new Set());
      return;
    }
    let active = true;
    fetchUserLikedCommentIds(commentsReel.id, commentIdsKey.split(','), user.uid)
      .then((ids) => {
        if (active) setLikedCommentIds(ids);
      })
      .catch((err) => {
        console.warn('[ReelsPage] failed to fetch liked comment ids:', err);
      });
    return () => {
      active = false;
    };
  }, [commentsReel, user?.uid, commentIdsKey]);

  const scrollToReelByOffset = useCallback(
    (delta: number) => {
      if (!feedRef.current || visibleReels.length === 0) return;
      const curIdx = activeIndex >= 0 ? activeIndex : 0;
      const nextIdx = Math.max(0, Math.min(visibleReels.length - 1, curIdx + delta));
      if (nextIdx === curIdx && delta !== 0) return;
      const target = visibleReels[nextIdx];
      const nodes = feedRef.current.querySelectorAll<HTMLElement>('[data-reel-id]');
      const el = Array.from(nodes).find((node) => node.dataset.reelId === target.id);
      if (el) {
        setActiveId(target.id);
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [visibleReels, activeIndex]
  );

  const requireAuth = useCallback(() => {
    if (!user) {
      showToast('سجّل الدخول للتفاعل وحفظ المقاطع المفضلة.', 'info');
      setAuthSheetOpen(true);
      return false;
    }
    return true;
  }, [user, showToast, setAuthSheetOpen]);

  const handleToggleLike = useCallback(
    async (reel: ReelItem) => {
      triggerHaptic('light', settings.hapticsEnabled);
      const wasLiked = likedIds.has(reel.id);
      const delta = wasLiked ? -1 : 1;
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.delete(reel.id);
        else next.add(reel.id);
        return next;
      });
      setAllReels((prev) =>
        prev.map((item) =>
          item.id === reel.id
            ? { ...item, likeCount: Math.max(0, (item.likeCount || 0) + delta) }
            : item
        )
      );
      try {
        await toggleReelLike(reel.id);
      } catch (err) {
        console.warn('[ReelsPage] toggleReelLike failed:', err);
        setLikedIds((prev) => {
          const next = new Set(prev);
          if (wasLiked) next.add(reel.id);
          else next.delete(reel.id);
          return next;
        });
        setAllReels((prev) =>
          prev.map((item) =>
            item.id === reel.id
              ? { ...item, likeCount: Math.max(0, (item.likeCount || 0) - delta) }
              : item
          )
        );
        showToast(
          typeof navigator !== 'undefined' && navigator.onLine === false
            ? 'أنت غير متصل بالإنترنت — تعذر حفظ الإعجاب.'
            : 'تعذر تسجيل الإعجاب حاليًا.',
          'warning'
        );
      }
    },
    [likedIds, settings.hapticsEnabled, showToast]
  );

  const handleToggleSave = useCallback(
    async (reel: ReelItem) => {
      if (!requireAuth() || !user) return;
      triggerHaptic('light', settings.hapticsEnabled);
      const wasSaved = savedIds.has(reel.id);
      const delta = wasSaved ? -1 : 1;
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(reel.id);
        else next.add(reel.id);
        return next;
      });
      setAllReels((prev) =>
        prev.map((item) =>
          item.id === reel.id
            ? { ...item, saveCount: Math.max(0, (item.saveCount || 0) + delta) }
            : item
        )
      );
      try {
        const nowSaved = await toggleReelSave(reel.id, user.uid);
        showToast(nowSaved ? 'حُفظ المقطع في محفوظاتك.' : 'أُزيل من المحفوظات.', 'success');
      } catch (err) {
        console.warn('[ReelsPage] toggleReelSave failed:', err);
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(reel.id);
          else next.delete(reel.id);
          return next;
        });
        setAllReels((prev) =>
          prev.map((item) =>
            item.id === reel.id
              ? { ...item, saveCount: Math.max(0, (item.saveCount || 0) - delta) }
              : item
          )
        );
        showToast('تعذر تحديث الحفظ.', 'warning');
      }
    },
    [requireAuth, user, savedIds, settings.hapticsEnabled, showToast]
  );

  const handleShare = useCallback(
    async (reel: ReelItem) => {
      const res = await shareUniversalItem({
        type: 'reel',
        id: reel.id,
        title: reel.title,
        author: MISHKAH_APP_DISPLAY_NAME,
      });
      if (res === 'shared' || res === 'copied') {
        if (res === 'copied') {
          showToast('تم نسخ رابط المقطع للمشاركة.', 'success');
        }
        void recordReelShare(reel.id)
          .then((counted) => {
            if (counted) {
              setAllReels((prev) =>
                prev.map((item) =>
                  item.id === reel.id
                    ? { ...item, shareCount: (item.shareCount || 0) + 1 }
                    : item
                )
              );
            }
          })
          .catch((err) => {
            console.warn('[ReelsPage] recordReelShare failed:', err);
          });
      } else if (res === 'failed') {
        showToast('تعذّرت مشاركة المقطع حاليًا.', 'warning');
      }
    },
    [showToast]
  );

  const handleCopyCaption = useCallback(
    async (reel: ReelItem) => {
      const content = [reel.title, reel.caption, `— ${MISHKAH_APP_DISPLAY_NAME} (مِشكاة)`]
        .filter(Boolean)
        .join('\n\n');
      try {
        await navigator.clipboard.writeText(content);
        showToast('تم نسخ نص المقطع.', 'success');
      } catch {
        showToast('تعذر نسخ النص حاليًا.', 'warning');
      }
    },
    [showToast]
  );

  const handleToggleAutoAdvance = useCallback(() => {
    const next = !autoAdvance;
    setAutoAdvance(next);
    try {
      window.localStorage.setItem(AUTO_ADVANCE_KEY, next ? '1' : '0');
    } catch (err) {
      console.warn('[ReelsPage] failed to persist autoAdvance:', err);
    }
    showToast(
      next ? 'سيتم الانتقال تلقائيًا للمقطع التالي عند النهاية.' : 'تم تفعيل تكرار المقطع الحالي.',
      'info'
    );
  }, [autoAdvance, showToast]);

  const handleCycleSpeed = useCallback(() => {
    const idx = SPEED_OPTIONS.indexOf(playbackSpeed as (typeof SPEED_OPTIONS)[number]);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackSpeed(next);
    try {
      window.localStorage.setItem(SPEED_KEY, String(next));
    } catch (err) {
      console.warn('[ReelsPage] failed to persist playbackSpeed:', err);
    }
    showToast(`سرعة العرض: ${toArabicDigits(next, settings.digitsMode)}×`, 'info');
  }, [playbackSpeed, settings.digitsMode, showToast]);

  const handleCycleCover = useCallback(() => {
    setCoverMode((prev) => (prev === 'auto' ? 'cover' : prev === 'cover' ? 'contain' : 'auto'));
  }, []);

  // Keyboard shortcuts for desktop/tablet
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || uploadOpen || commentsReel || deleteTarget) {
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToReelByOffset(1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToReelByOffset(-1);
      } else if (e.key === ' ' && activeReel) {
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        handlesRef.current.get(activeReel.id)?.togglePlay();
      } else if (e.key === 'm' || e.key === 'M' || e.key === 'م') {
        setMuted((m) => !m);
      } else if ((e.key === 'l' || e.key === 'L') && activeReel) {
        void handleToggleLike(activeReel);
      } else if ((e.key === 's' || e.key === 'S') && activeReel) {
        void handleToggleSave(activeReel);
      } else if ((e.key === 'c' || e.key === 'C') && activeReel) {
        setCommentsReel(activeReel);
      } else if (e.key === 'h' || e.key === 'H') {
        setKhushooMode((k) => !k);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    uploadOpen,
    commentsReel,
    deleteTarget,
    activeReel,
    scrollToReelByOffset,
    handleToggleLike,
    handleToggleSave,
  ]);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentsReel || !requireAuth() || !user) return;
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      await addReelComment(commentsReel.id, commentText, user, replyTarget);
      setCommentText('');
      setReplyTarget(null);
      showToast(replyTarget ? 'تم نشر ردك.' : 'تم نشر تعليقك.', 'success');
    } catch (err) {
      console.warn('[ReelsPage] addReelComment failed:', err);
      showToast('تعذر نشر التعليق حاليًا.', 'danger');
    } finally {
      setPostingComment(false);
    }
  };

  const handleToggleCommentLike = useCallback(
    async (reelId: string, comment: ReelComment) => {
      if (!requireAuth() || !user) return;
      triggerHaptic('light', settings.hapticsEnabled);
      const wasLiked = likedCommentIds.has(comment.id);
      const delta = wasLiked ? -1 : 1;
      setLikedCommentIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.delete(comment.id);
        else next.add(comment.id);
        return next;
      });
      setComments((prev) =>
        prev.map((item) =>
          item.id === comment.id
            ? { ...item, likeCount: Math.max(0, (item.likeCount || 0) + delta) }
            : item
        )
      );
      try {
        await toggleCommentLike(reelId, comment.id, user.uid);
      } catch (err) {
        console.warn('[ReelsPage] toggleCommentLike failed:', err);
        setLikedCommentIds((prev) => {
          const next = new Set(prev);
          if (wasLiked) next.add(comment.id);
          else next.delete(comment.id);
          return next;
        });
        setComments((prev) =>
          prev.map((item) =>
            item.id === comment.id
              ? { ...item, likeCount: Math.max(0, (item.likeCount || 0) - delta) }
              : item
          )
        );
        showToast('تعذر تسجيل التفاعل حاليًا.', 'warning');
      }
    },
    [requireAuth, user, likedCommentIds, settings.hapticsEnabled, showToast]
  );

  const handleSelectReplyTarget = useCallback(
    (target: CommentReplyTarget | null) => {
      if (target && !requireAuth()) return;
      setReplyTarget(target);
    },
    [requireAuth]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !user) return;
    setDeleting(true);
    try {
      await deleteReel(deleteTarget, user.uid);
      showToast('تم حذف المقطع بنجاح.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      console.warn('[ReelsPage] deleteReel failed:', err);
      showToast('تعذر حذف المقطع.', 'danger');
    } finally {
      setDeleting(false);
    }
  };

  const filters: Array<{ id: FeedFilter; label: string }> = [
    { id: 'all', label: 'الكل' },
    ...REEL_CATEGORY_META.map((c) => ({ id: c.id, label: c.label })),
    { id: 'saved', label: 'محفوظاتي' },
  ];

  const activeSurahMeta = activeReel?.surahNumber ? getSurahMeta(activeReel.surahNumber) : null;
  const reflection =
    dynamicReflection || SANCTUARY_REFLECTIONS[reflectionIdx % SANCTUARY_REFLECTIONS.length];

  return (
    <div className="fixed inset-0 lg:start-[var(--rail-width)] transition-[inset-inline-start] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] z-10 flex flex-col bg-[var(--canvas)] pb-[calc(var(--bottom-chrome)+var(--safe-bottom))] lg:pb-0">
      {/* Top Floating Bar (auto-hides during distraction-free Khushoo mode) */}
      <header
        className={`mishkah-header absolute top-0 inset-x-0 z-20 pt-[max(0.5rem,var(--safe-top))] sm:pt-[max(0.75rem,var(--safe-top))] px-2.5 sm:px-3.5 pb-2 sm:pb-3 space-y-1.5 sm:space-y-2 pointer-events-none bg-gradient-to-b from-[var(--canvas)]/92 via-[var(--canvas)]/68 to-transparent transition-opacity duration-200 ${
          khushooMode ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="flex items-center justify-between gap-2 pointer-events-auto min-w-0">
          <div className="flex items-center gap-2 sm:gap-2.5 text-white min-w-0">
            <span className="w-8 h-8 min-[360px]:w-10 min-[360px]:h-10 rounded-md bg-gradient-to-br from-[var(--primary)]/92 to-[var(--primary-deep)]/95 border border-[var(--light)]/60 shadow-[0_6px_18px_rgba(0,0,0,0.45),inset_0_1px_0_color-mix(in_srgb,var(--light)_28%,transparent)] flex items-center justify-center shrink-0 text-[var(--light-ink)]">
              <RubElHizbCrest className="w-5 h-5 min-[360px]:w-6 min-[360px]:h-6" />
            </span>
            <div className="min-w-0">
              <h1 className="font-amiri text-xl min-[360px]:text-[23px] font-semibold leading-none text-[var(--light-ink)] truncate drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
                مِشكاة
              </h1>
              <p className="mishkah-header-sub hidden min-[360px]:block text-xs text-white/80 leading-tight mt-0.5 truncate">
                رواق التلاوات المرئية والتأملات
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {visibleReels.length > 0 && (
              <div className="mishkah-sort-bar hidden sm:flex items-center gap-1 rounded-md bg-[var(--canvas)]/75 backdrop-blur-md border border-[var(--light)]/30 p-1">
                {([
                  { id: 'newest', label: 'الأحدث' },
                  { id: 'views', label: 'الأكثر مشاهدة' },
                  { id: 'likes', label: 'الأكثر إعجابًا' },
                ] as const).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortMode(s.id)}
                    className={`min-h-[30px] px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      sortMode === s.id
                        ? 'bg-gradient-to-l from-[var(--primary)] to-[var(--primary-deep)] text-[var(--light-ink)] border border-[var(--light)]/40 shadow-[0_2px_8px_rgba(0,0,0,0.35)]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}

            {canManage && (
              <button
                type="button"
                aria-label="نشر مقطع جديد"
                onClick={() => {
                  setEditingReel(null);
                  setUploadOpen(true);
                }}
                className="btn-3d-gold min-h-[36px] min-[360px]:min-h-[40px] px-2.5 min-[340px]:px-3.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="hidden min-[340px]:inline">نشر مقطع</span>
              </button>
            )}
          </div>
        </div>

        {/* Underline gilded category filter ribbon */}
        <div className="mishkah-category-bar flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar pointer-events-auto border-b border-[var(--light)]/22 pb-0.5">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`relative shrink-0 min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[var(--light-ink)] border-[var(--light)] drop-shadow-[0_0_10px_color-mix(in_srgb,var(--light)_45%,transparent)]'
                    : 'text-white/75 border-transparent hover:text-white'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content: Loading | Museum Panoramic Sanctuary Empty State | Feed + Desktop Theater Companion */}
      {loading ? (
        <div className="relative flex-1 flex items-center justify-center p-6 overflow-hidden">
          <img
            src={mishkahArchwayImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-45 animate-mishkah-sway"
          />
          <div className="pointer-events-none absolute inset-0 bg-[var(--video-frame-deep)]/72" />
          <div className="relative flex flex-col items-center gap-4 text-center text-white">
            <div className="relative w-20 h-20 rounded-full mishkah-action-jewel-emerald flex items-center justify-center animate-mishkah-ring">
              <RubElHizbCrest className="w-9 h-9 text-[var(--light-ink)]" />
            </div>
            <p className="font-amiri text-2xl text-[var(--light-ink)] drop-shadow">تُضاء مِشكاة…</p>
          </div>
        </div>
      ) : visibleReels.length === 0 ? (
        <div className="relative flex-1 flex items-center justify-center p-4 sm:p-6 pt-28 pb-6 overflow-y-auto no-scrollbar">
          {/* Panoramic twilight sanctuary colonnade reflected in calm dark water */}
          <img
            src={mishkahBannerImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none hidden sm:block absolute inset-0 w-full h-full object-cover opacity-70 animate-mishkah-sway"
          />
          <img
            src={mishkahArchwayImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none sm:hidden absolute inset-0 w-full h-full object-cover opacity-75 animate-mishkah-sway"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--canvas)]/94 via-[var(--video-frame-deep)]/58 to-[var(--video-frame-deep)]/82"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/3 h-64 blur-3xl animate-mishkah-candle"
            style={{ background: 'radial-gradient(circle, var(--light) 0%, transparent 65%)' }}
          />

          <div className="relative max-w-lg w-full rounded-lg mishkah-frame-arch p-5 sm:p-7 text-center text-white space-y-5 overflow-hidden">
            {/* Corner Arabesque Ornaments */}
            <ArabesqueCorner className="absolute top-2.5 start-2.5 text-[var(--light)]" />
            <ArabesqueCorner className="absolute top-2.5 end-2.5 text-[var(--light)] -scale-x-100" />
            <ArabesqueCorner className="absolute bottom-2.5 start-2.5 text-[var(--light)] -scale-y-100" />
            <ArabesqueCorner className="absolute bottom-2.5 end-2.5 text-[var(--light)] -scale-100" />

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-center gap-2 text-[var(--light-ink)]/90">
                <span className="h-px w-8 bg-gradient-to-l from-[var(--light)]/70 to-transparent" aria-hidden="true" />
                <RubElHizbCrest className="w-5 h-5" />
                <span className="text-xs font-semibold">
                  {filter === 'saved' ? 'محفوظات مِشكاة' : 'تأمل اليوم · مِشكاة'}
                </span>
                <RubElHizbCrest className="w-5 h-5" />
                <span className="h-px w-8 bg-gradient-to-r from-[var(--light)]/70 to-transparent" aria-hidden="true" />
              </div>
              <h2 className="font-amiri text-2xl sm:text-3xl font-semibold text-[var(--ink)] text-balance">
                {filter === 'saved'
                  ? 'لا توجد مقاطع محفوظة بعد'
                  : 'مِشكاة بانتظار أول إشراقة'}
              </h2>
            </div>

            {filter !== 'saved' ? (
              <div className="space-y-4">
                {/* Curated Mood Ribbon */}
                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  {REFLECTION_MOODS.map((mood) => {
                    const activeMood = !dynamicReflection && reflectionIdx % SANCTUARY_REFLECTIONS.length === mood.index;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => {
                          setDynamicReflection(null);
                          setReflectionIdx(mood.index);
                        }}
                        className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          activeMood
                            ? 'bg-gradient-to-l from-[var(--light)] to-[var(--light-ink)] text-[var(--on-primary)] border-[var(--light)]'
                            : 'bg-white/[0.06] text-[var(--light-ink)]/88 border-[var(--light)]/25 hover:border-[var(--light)]/55 hover:bg-white/[0.1]'
                        }`}
                      >
                        {mood.label}
                      </button>
                    );
                  })}
                </div>

                {/* Double-hairline Illuminated Ayah Arch */}
                <div className="rounded-md border border-[var(--light)]/32 bg-black/30 p-5 space-y-3 shadow-inner">
                  <p className="font-quran text-xl sm:text-2xl leading-loose text-[var(--light-ink)] text-balance drop-shadow">
                    ﴿ {reflection.ayahText} ﴾
                  </p>
                  <div className="flex items-center justify-center gap-2 text-xs text-white/75">
                    <span>سورة {reflection.surahName}</span>
                    <span className="w-1.5 h-1.5 rotate-45 bg-[var(--light)]/70" aria-hidden="true" />
                    <span className="tabular-nums">
                      آية {toArabicDigits(reflection.ayahNumber, settings.digitsMode)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-white/84 leading-relaxed">{reflection.note}</p>
                  <button
                    type="button"
                    disabled={loadingReflection}
                    onClick={() => void handleNextReflection()}
                    className="text-xs font-semibold text-[var(--light-ink)] hover:text-[var(--primary)] cursor-pointer inline-flex items-center gap-1.5 pt-1 disabled:opacity-60 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingReflection ? 'animate-spin' : ''}`} />
                    <span>آية أخرى للتأمل</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-white/82 leading-relaxed">
                اضغط على أيقونة الحفظ في أي مقطع من مِشكاة للعودة إليه في أي وقت.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              {canManage && filter !== 'saved' ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingReel(null);
                    setUploadOpen(true);
                  }}
                  className="btn-3d-gold min-h-[46px] flex-1 px-5 rounded-md text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>نشر أول مقطع في مِشكاة</span>
                </button>
              ) : filter === 'saved' ? (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="btn-3d-gold min-h-[46px] flex-1 px-5 rounded-md text-sm font-semibold flex items-center justify-center cursor-pointer"
                >
                  عرض جميع المقاطع
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/read/${reflection.surahNumber}?ayah=${reflection.ayahNumber}`)
                    }
                    className="btn-3d-gold min-h-[46px] flex-1 px-4 rounded-md text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>قراءة سورة {reflection.surahName}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/quran')}
                    className="min-h-[46px] sm:w-auto px-5 rounded-md border border-[var(--light)]/35 bg-[var(--surface-2)]/70 text-[var(--light-ink)] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[var(--primary)]/70 transition-colors cursor-pointer"
                  >
                    <span>تصفّح المصحف</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative flex-1 flex min-h-0">
          {/* Scroll-Snap Vertical Feed */}
          <div
            ref={feedRef}
            className="mishkah-feed flex-1 h-full overflow-y-auto snap-y snap-mandatory no-scrollbar"
          >
            {visibleReels.map((reel, idx) => (
              <SingleReelCard
                key={reel.id}
                reel={reel}
                index={idx}
                total={visibleReels.length}
                isActive={activeId === reel.id}
                muted={muted}
                coverMode={coverMode}
                playbackSpeed={playbackSpeed}
                autoAdvance={autoAdvance}
                khushooMode={khushooMode}
                liked={likedIds.has(reel.id)}
                saved={savedIds.has(reel.id)}
                canManage={canManage}
                digitsMode={settings.digitsMode}
                reciterAvatar={getThemeAppIcon(settings.theme, true)}
                onToggleMute={() => setMuted((m) => !m)}
                onCycleCover={handleCycleCover}
                onCycleSpeed={handleCycleSpeed}
                onToggleAutoAdvance={handleToggleAutoAdvance}
                onToggleKhushoo={() => setKhushooMode((k) => !k)}
                onToggleLike={handleToggleLike}
                onToggleSave={handleToggleSave}
                onOpenComments={setCommentsReel}
                onShare={handleShare}
                onEdit={(r) => {
                  setEditingReel(r);
                  setUploadOpen(true);
                }}
                onDelete={setDeleteTarget}
                onOpenSurah={(surahNum) => navigate(`/read/${surahNum}`)}
                onEndedAdvance={() => {
                  if (idx < visibleReels.length - 1) {
                    scrollToReelByOffset(1);
                  } else {
                    scrollToReelByOffset(-idx);
                  }
                }}
                onRegisterHandle={registerHandle}
              />
            ))}
          </div>

          {/* Desktop Quick Up/Down Navigation Rail */}
          {visibleReels.length > 1 && !khushooMode && (
            <div className="mishkah-desktop-rail hidden lg:flex flex-col items-center justify-center gap-3 px-4 z-20 shrink-0">
              <button
                type="button"
                onClick={() => scrollToReelByOffset(-1)}
                disabled={activeIndex <= 0}
                aria-label="المقطع السابق"
                className="w-11 h-11 rounded-lg bg-black/50 border border-white/20 text-white flex items-center justify-center hover:bg-[var(--primary)] hover:border-[var(--light)]/45 transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <span className="text-xs font-semibold text-white/80 tabular-nums">
                {toArabicDigits((activeIndex >= 0 ? activeIndex : 0) + 1, settings.digitsMode)} /{' '}
                {toArabicDigits(visibleReels.length, settings.digitsMode)}
              </span>
              <button
                type="button"
                onClick={() => scrollToReelByOffset(1)}
                disabled={activeIndex >= visibleReels.length - 1}
                aria-label="المقطع التالي"
                className="w-11 h-11 rounded-lg bg-black/50 border border-white/20 text-white flex items-center justify-center hover:bg-[var(--primary)] hover:border-[var(--light)]/45 transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Desktop Companion Details & Controls Panel */}
          {activeReel && !khushooMode && (
            <aside className="mishkah-companion-aside hidden xl:flex flex-col w-80 shrink-0 border-s border-[var(--light)]/20 bg-[var(--surface)]/94 backdrop-blur-md pt-28 pb-6 px-5 text-white justify-between gap-4 overflow-y-auto no-scrollbar">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-md border border-[var(--light)]/50 bg-[var(--primary)]/60 flex items-center justify-center shrink-0 text-[var(--light-ink)]">
                    <RubElHizbCrest className="w-6 h-6" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{MISHKAH_APP_DISPLAY_NAME}</div>
                    <div className="text-xs text-white/70 flex flex-wrap items-center gap-1.5">
                      <span>{getReelCategoryLabel(activeReel.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {toArabicDigits(Math.max(0, activeReel.viewCount), settings.digitsMode)} مشاهدة
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {toArabicDigits(Math.max(0, activeReel.shareCount || 0), settings.digitsMode)} مشاركة
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[var(--light-ink)]/60" aria-hidden="true">
                  <span className="flex-1 h-px bg-gradient-to-l from-current to-transparent" />
                  <span className="w-1.5 h-1.5 rotate-45 bg-current" />
                  <span className="flex-1 h-px bg-gradient-to-r from-current to-transparent" />
                </div>

                <div className="space-y-2">
                  <h2 className="font-amiri text-2xl font-semibold text-[var(--light-ink)] leading-snug text-balance">
                    {activeReel.title}
                  </h2>
                  {activeReel.caption && (
                    <p className="text-sm text-white/85 leading-relaxed whitespace-pre-line">
                      {activeReel.caption}
                    </p>
                  )}
                </div>

                {activeSurahMeta && (
                  <button
                    type="button"
                    onClick={() => navigate(`/read/${activeSurahMeta.number}`)}
                    className="w-full min-h-[48px] px-4 rounded-md mishkah-action-jewel-emerald text-xs font-semibold flex items-center justify-between gap-2 hover:brightness-110 transition-all cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[var(--light-ink)]" />
                      <span>
                        افتح سورة {activeSurahMeta.name}
                        {activeReel.ayahRange ? ` (${activeReel.ayahRange})` : ''}
                      </span>
                    </span>
                    <span className="text-[var(--light-ink)]">←</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handlesRef.current.get(activeReel.id)?.togglePlay()}
                    className="min-h-[42px] px-3 rounded-lg bg-white/10 border border-white/15 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>تشغيل / إيقاف</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyCaption(activeReel)}
                    className="min-h-[42px] px-3 rounded-lg bg-white/10 border border-white/15 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ النص</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3 border-t border-white/10 pt-4 text-xs text-white/70">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-[var(--light-ink)]" />
                    سرعة العرض
                  </span>
                  <button
                    type="button"
                    onClick={handleCycleSpeed}
                    className="text-[var(--light-ink)] font-semibold tabular-nums cursor-pointer hover:underline"
                  >
                    {toArabicDigits(playbackSpeed, settings.digitsMode)}×
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <SkipForward className="w-3.5 h-3.5 text-[var(--light-ink)]" />
                    الانتقال التلقائي
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleAutoAdvance}
                    className="text-[var(--light-ink)] font-semibold cursor-pointer hover:underline"
                  >
                    {autoAdvance ? 'مفعّل' : 'متوقف'}
                  </button>
                </div>
                <p className="text-xs text-white/55 leading-relaxed pt-1">
                  اختصارات لوحة المفاتيح: الأسهم للتنقّل · المسافة للإيقاف · M للصوت · L للإعجاب · S للحفظ · C للتعليقات
                </p>
              </div>
            </aside>
          )}
        </div>
      )}

      <ReelCommentsSheet
        commentsReel={
          commentsReel ? allReels.find((r) => r.id === commentsReel.id) || commentsReel : null
        }
        comments={comments}
        commentText={commentText}
        postingComment={postingComment}
        user={user}
        canManage={canManage}
        digitsMode={settings.digitsMode}
        likedCommentIds={likedCommentIds}
        replyTarget={replyTarget}
        onClose={() => {
          setCommentsReel(null);
          setReplyTarget(null);
        }}
        onChangeCommentText={setCommentText}
        onPostComment={handlePostComment}
        onDeleteComment={(reelId, commentId) => {
          void deleteReelComment(reelId, commentId).catch((err) => {
            console.warn('[ReelsPage] deleteReelComment failed:', err);
            showToast('تعذر حذف التعليق حاليًا.', 'danger');
          });
        }}
        onToggleLikeComment={(reelId, comment) => {
          void handleToggleCommentLike(reelId, comment);
        }}
        onSelectReplyTarget={handleSelectReplyTarget}
      />

      {/* Upload / Metadata-Only Edit Sheet */}
      {canManage && (
        <ReelUploadSheet
          open={uploadOpen}
          onClose={() => {
            setUploadOpen(false);
            setEditingReel(null);
          }}
          editingReel={editingReel}
        />
      )}

      {/* Delete Confirmation Sheet */}
      <Sheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="تأكيد حذف المقطع"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              إلغاء
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
              حذف نهائي
            </Button>
          </div>
        }
      >
        <p className="text-sm text-[var(--ink)] leading-relaxed">
          هل أنت متأكد من حذف مقطع <strong>{deleteTarget?.title}</strong> من مِشكاة؟
        </p>
      </Sheet>
    </div>
  );
};
