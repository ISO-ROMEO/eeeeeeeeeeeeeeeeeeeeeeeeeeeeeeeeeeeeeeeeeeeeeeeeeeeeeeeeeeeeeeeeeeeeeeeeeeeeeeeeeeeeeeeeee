import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Check,
  Download,
  ExternalLink,
  FileText,
  Film,
  Headphones,
  Loader2,
  Search,
  Share2,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  fetchIslamHouseItemDetail,
  fetchIslamHouseList,
  loadIslamicLibrarySnapshot,
  type IslamicLibraryItem,
  type IslamicMediaType,
} from '../services/islamicBooksService';
import { Library3DIcon } from '../components/icons/Library3DIcon';
import {
  cacheBookFileLocally,
  deleteSavedBook,
  formatBytesArabic,
  getCachedBookArrayBuffer,
  listSavedBooks,
  saveBookMeta,
  type SavedIslamicBook,
} from '../services/islamicLibraryStore';
import { InAppPdfReader, type InAppPdfSource } from '../components/InAppPdfReader';
import { triggerHaptic } from '../platform';
import { normalizeArabicForSearch, toArabicDigits } from '../utils/arabicNumbers';
import { sanitizeSafeHttpsUrl, shareUniversalItem } from '../utils/universalShare';
import { Button, Chip, EmptyState, ScreenHeader, Sheet, Surface } from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

type LibraryTab = IslamicMediaType | 'saved';

const TAB_LABELS: Record<LibraryTab, string> = {
  books: 'الكتب الدينية',
  audios: 'الصوتيات',
  articles: 'المقالات',
  videos: 'دروس ومرئيات',
  saved: 'المحفوظات',
};

function getItemKindLabel(type: IslamicLibraryItem['type']): string {
  if (type === 'video') return 'درس مرئي';
  if (type === 'audio') return 'صوتيات';
  if (type === 'article') return 'مقال';
  return 'كتاب';
}

function isPdfFile(extensionOrMime?: string, url?: string): boolean {
  const ext = String(extensionOrMime || '').toLowerCase();
  if (ext.includes('pdf')) return true;
  return Boolean(url && /\.pdf(\?|#|$)/i.test(url));
}

export const BooksPage: React.FC = () => {
  const showToast = useUiStore((s) => s.showToast);
  const settings = useUserDataStore((s) => s.settings);

  const [activeTab, setActiveTab] = useState<LibraryTab>('books');
  const [searchQuery, setSearchQuery] = useState('');

  const [items, setItems] = useState<IslamicLibraryItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [savedBooks, setSavedBooks] = useState<SavedIslamicBook[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<IslamicLibraryItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [offlineBookData, setOfflineBookData] = useState<{ url: string; buffer: ArrayBuffer } | null>(null);
  const [activePdfReader, setActivePdfReader] = useState<InAppPdfSource | null>(null);
  const [openingSavedId, setOpeningSavedId] = useState<string | null>(null);
  const remoteReqIdRef = useRef(0);
  const detailReqIdRef = useRef(0);

  const savedMap = useMemo(() => {
    const m = new Map<string, SavedIslamicBook>();
    for (const b of savedBooks) m.set(b.id, b);
    return m;
  }, [savedBooks]);

  const refreshSaved = useCallback(async () => {
    const list = await listSavedBooks();
    setSavedBooks(list);
  }, []);

  useEffect(() => {
    void refreshSaved();
  }, [refreshSaved]);

  const loadRemote = useCallback(async (tab: IslamicMediaType, nextPage: number, append: boolean) => {
    const reqId = ++remoteReqIdRef.current;
    setLoading(true);
    setErrorMsg(null);
    let hasSeed = append;
    if (!append && nextPage === 1) {
      const snap = await loadIslamicLibrarySnapshot(tab);
      if (remoteReqIdRef.current !== reqId) return;
      if (snap.length > 0) {
        setItems(snap);
        setTotalItems(snap.length);
        hasSeed = true;
      }
    }
    try {
      const res = await fetchIslamHouseList(tab, nextPage, 24);
      if (remoteReqIdRef.current !== reqId) return;
      setItems((prev) => {
        if (!append) return res.items;
        const seen = new Set(prev.map((x) => x.id));
        const merged = [...prev];
        for (const item of res.items) {
          if (!seen.has(item.id)) merged.push(item);
        }
        return merged;
      });
      setPage(nextPage);
      setTotalPages(Math.max(1, res.totalPages));
      setTotalItems(res.totalItems || res.items.length);
    } catch (err) {
      if (remoteReqIdRef.current !== reqId) return;
      if (!hasSeed) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'تعذّر تحميل محتوى المكتبة حاليًا. تحقق من الاتصال أو تصفح المحفوظات دون إنترنت.'
        );
        setItems([]);
      }
    } finally {
      if (remoteReqIdRef.current === reqId) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab !== 'saved') {
      void loadRemote(activeTab, 1, false);
    }
  }, [activeTab, loadRemote]);

  const filteredItems = useMemo(() => {
    const norm = normalizeArabicForSearch(searchQuery);
    if (!norm) return items;
    return items.filter(
      (item) =>
        normalizeArabicForSearch(item.title).includes(norm) ||
        normalizeArabicForSearch(item.description).includes(norm) ||
        item.authors.some((a) => normalizeArabicForSearch(a.title).includes(norm))
    );
  }, [items, searchQuery]);

  const filteredSaved = useMemo(() => {
    const norm = normalizeArabicForSearch(searchQuery);
    if (!norm) return savedBooks;
    return savedBooks.filter(
      (b) =>
        normalizeArabicForSearch(b.title).includes(norm) ||
        normalizeArabicForSearch(b.description).includes(norm) ||
        normalizeArabicForSearch(b.author).includes(norm)
    );
  }, [savedBooks, searchQuery]);

  const openDetail = async (item: IslamicLibraryItem) => {
    const reqId = ++detailReqIdRef.current;
    setSelectedItem(item);
    setOfflineBookData(null);

    const existing = savedMap.get(item.id);
    if (existing?.cachedLocally && existing.downloadUrl) {
      const buf = await getCachedBookArrayBuffer(existing.downloadUrl);
      if (detailReqIdRef.current !== reqId) return;
      if (buf) setOfflineBookData({ url: existing.downloadUrl, buffer: buf });
    }

    setDetailLoading(true);
    try {
      const full = await fetchIslamHouseItemDetail(item.id, item.type);
      if (detailReqIdRef.current !== reqId) return;
      if (full) {
        setSelectedItem(full);
        const firstUrl =
          full.attachments.find((a) => isPdfFile(a.extensionType, a.url))?.url ||
          full.attachments[0]?.url ||
          existing?.downloadUrl;
        if (firstUrl && !existing?.cachedLocally) {
          const maybeBuf = await getCachedBookArrayBuffer(firstUrl);
          if (detailReqIdRef.current !== reqId) return;
          if (maybeBuf) setOfflineBookData({ url: firstUrl, buffer: maybeBuf });
        }
      }
    } catch (err) {
      console.warn('[BooksPage] fetchIslamHouseItemDetail failed:', err);
    } finally {
      if (detailReqIdRef.current === reqId) setDetailLoading(false);
    }
  };

  const handleSaveOffline = async (item: IslamicLibraryItem) => {
    if (savingId) return;
    triggerHaptic('medium', settings.hapticsEnabled);
    setSavingId(item.id);
    try {
      let enriched = item;
      if (enriched.attachments.length === 0) {
        const fetched = await fetchIslamHouseItemDetail(item.id, item.type);
        if (fetched) enriched = fetched;
      }

      const preferredAtt =
        enriched.attachments.find((a) => a.extensionType === 'PDF') || enriched.attachments[0];
      const downloadUrl = preferredAtt?.url;
      let cachedLocally = false;
      let cachedBytes = 0;

      if (downloadUrl && item.type === 'book') {
        const cacheRes = await cacheBookFileLocally(downloadUrl);
        cachedLocally = cacheRes.ok;
        cachedBytes = cacheRes.bytes;
      }

      const entry: SavedIslamicBook = {
        id: enriched.id,
        title: enriched.title,
        description: enriched.description || enriched.fullDescription || '',
        author: enriched.authors.map((a) => a.title).join('، ') || 'المكتبة الإسلامية',
        type: enriched.type,
        downloadUrl,
        pageUrl: enriched.pageUrl,
        fileSizeText: preferredAtt?.size,
        mimeType: preferredAtt?.extensionType,
        cachedLocally,
        cachedBytes,
        savedAt: Date.now(),
      };

      await saveBookMeta(entry);
      await refreshSaved();

      if (cachedLocally) {
        showToast('حُفظ الكتاب كاملًا للقراءة داخل التطبيق دون إنترنت.', 'success');
      } else {
        showToast('حُفظت بطاقة المحتوى في المحفوظات لسهولة الرجوع إليها.', 'info');
      }
    } catch (err) {
      console.warn('[BooksPage] handleSaveOffline failed:', err);
      showToast('تعذّر حفظ المحتوى حاليًا. حاول لاحقًا.', 'warning');
    } finally {
      setSavingId(null);
    }
  };

  const handleRemoveSaved = async (book: SavedIslamicBook) => {
    triggerHaptic('light', settings.hapticsEnabled);
    try {
      await deleteSavedBook(book.id, book.downloadUrl);
      await refreshSaved();
      showToast('أُزيل المحتوى من المحفوظات.', 'info');
    } catch (err) {
      console.warn('[BooksPage] deleteSavedBook failed:', err);
      showToast('تعذّر إزالة المحتوى من المحفوظات.', 'danger');
    }
  };

  const handleShareItem = async (title: string, description: string, url?: string) => {
    const safeUrl = sanitizeSafeHttpsUrl(url);
    if (!safeUrl) {
      showToast('لا يتوفر رابط مباشر للمشاركة.', 'warning');
      return;
    }
    const res = await shareUniversalItem({
      type: 'link',
      url: safeUrl,
      title,
      description,
    });
    if (res === 'copied') {
      showToast('تم نسخ الرابط للمشاركة.', 'success');
    }
  };

  const openSavedBookInApp = async (book: SavedIslamicBook) => {
    if (!book.downloadUrl) {
      showToast('لا يتوفر ملف مباشر لهذا الكتاب.', 'warning');
      return;
    }
    const looksPdf = isPdfFile(book.mimeType, book.downloadUrl);
    setOpeningSavedId(book.id);
    try {
      const buffer = await getCachedBookArrayBuffer(book.downloadUrl);
      if (looksPdf || buffer) {
        if (buffer) {
          setActivePdfReader({
            id: book.id,
            title: book.title,
            author: book.author,
            data: buffer,
            remoteUrl: book.downloadUrl,
            isOffline: true,
          });
          return;
        }
        if (looksPdf) {
          setActivePdfReader({
            id: book.id,
            title: book.title,
            author: book.author,
            remoteUrl: book.downloadUrl,
            isOffline: false,
          });
          return;
        }
      }
      showToast('النسخة المحلية غير مكتملة — أعد تنزيل الكتاب.', 'warning');
    } finally {
      setOpeningSavedId(null);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader title="المكتبة الإسلامية والمرئيات" backTo="/more" />

      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 pb-16 space-y-4">
        {/* Compact 3D Library Intro Banner */}
        <Surface variant="default" padding="md" className="flex items-center gap-3.5">
          <span className="w-12 h-12 rounded-lg bg-[var(--primary-tint)] border border-[var(--line-strong)] flex items-center justify-center shrink-0">
            <Library3DIcon className="w-9 h-9" />
          </span>
          <div className="min-w-0">
            <h2 className="font-amiri text-xl font-bold text-[var(--ink)] leading-tight">
              مكتبة إسلام هاوس الشاملة
            </h2>
            <p className="text-xs text-[var(--ink-2)] mt-0.5 tabular-nums">
              {activeTab !== 'saved' && totalItems > 0
                ? `${toArabicDigits(totalItems, settings.digitsMode)} مادة موثقة في قسم «${TAB_LABELS[activeTab]}»`
                : 'كتب PDF وصوتيات ومقالات ودروس مرئية موثقة تعمل فورًا عبر الإنترنت ومن المحفوظات'}
            </p>
          </div>
        </Surface>

        {/* Tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="أقسام المكتبة الإسلامية"
        >
          {(['books', 'audios', 'articles', 'videos'] as const).map((tabId) => (
            <Chip
              key={tabId}
              active={activeTab === tabId}
              onClick={() => {
                triggerHaptic('light', settings.hapticsEnabled);
                setActiveTab(tabId);
              }}
            >
              {TAB_LABELS[tabId]}
            </Chip>
          ))}
          <Chip
            active={activeTab === 'saved'}
            onClick={() => {
              triggerHaptic('light', settings.hapticsEnabled);
              setActiveTab('saved');
              void refreshSaved();
            }}
          >
            المحفوظات ({toArabicDigits(savedBooks.length, settings.digitsMode)})
          </Chip>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالعنوان أو المؤلف أو الوصف..."
            aria-label="بحث في المكتبة"
            className="w-full min-h-[46px] ps-10 pe-10 rounded-md bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Saved Tab */}
        {activeTab === 'saved' ? (
          filteredSaved.length === 0 ? (
            <EmptyState
              icon={<Bookmark className="w-6 h-6" />}
              title="لا توجد محفوظات بعد"
              description="احفظ الكتب والدروس المفضلة للوصول إليها سريعًا وقراءتها دون اتصال."
              actionLabel="تصفح الكتب الدينية"
              onAction={() => setActiveTab('books')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredSaved.map((book) => (
                <Surface key={book.id} variant="default" padding="md" className="flex flex-col justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[var(--primary)]">
                        {getItemKindLabel(book.type)}
                      </span>
                      {book.cachedLocally && (
                        <>
                          <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--gold)]">
                            <WifiOff className="w-3.5 h-3.5" />
                            محفوظ محليًا
                            {book.cachedBytes ? ` (${formatBytesArabic(book.cachedBytes)})` : ''}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-amiri text-xl font-bold text-[var(--ink)] leading-snug allow-select">
                      {book.title}
                    </h3>
                    <p className="text-xs font-medium text-[var(--ink-2)] allow-select">{book.author}</p>
                    {book.description && (
                      <p className="text-xs text-[var(--ink-2)] leading-relaxed line-clamp-2 allow-select">
                        {book.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                    <div className="flex flex-wrap items-center gap-2">
                      {book.cachedLocally && book.downloadUrl ? (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={openingSavedId === book.id}
                          icon={<BookOpen className="w-3.5 h-3.5" />}
                          onClick={() => void openSavedBookInApp(book)}
                        >
                          قراءة داخل التطبيق
                        </Button>
                      ) : sanitizeSafeHttpsUrl(book.downloadUrl || book.pageUrl) ? (
                        <a
                          href={sanitizeSafeHttpsUrl(book.downloadUrl || book.pageUrl) || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3.5 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>فتح</span>
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          void handleShareItem(book.title, book.description, book.pageUrl || book.downloadUrl)
                        }
                        aria-label="مشاركة"
                        className="w-9 h-9 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveSaved(book)}
                      aria-label="حذف من المحفوظات"
                      className="w-9 h-9 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Surface>
              ))}
            </div>
          )
        ) : loading && items.length === 0 ? (
          <Surface variant="default" padding="lg" className="text-center space-y-2">
            <Loader2 className="w-6 h-6 text-[var(--primary)] animate-spin mx-auto" />
            <p className="text-sm font-medium text-[var(--ink-2)]">
              جارٍ تحميل {TAB_LABELS[activeTab]}...
            </p>
          </Surface>
        ) : errorMsg ? (
          <EmptyState
            icon={<WifiOff className="w-6 h-6" />}
            title="تعذّر تحميل المكتبة"
            description={errorMsg}
            actionLabel="إعادة المحاولة"
            onAction={() => void loadRemote(activeTab, 1, false)}
          />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={<Search className="w-6 h-6" />}
            title="لا توجد نتائج مطابقة"
            description="جرّب كلمة بحث أخرى أو امسح البحث."
            actionLabel="مسح البحث"
            onAction={() => setSearchQuery('')}
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredItems.map((item) => {
                const isSaved = savedMap.has(item.id);
                const isSaving = savingId === item.id;
                const firstAtt = item.attachments[0];
                return (
                  <Surface
                    key={item.id}
                    variant="default"
                    padding="md"
                    className="flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--primary)]">
                            {item.type === 'video' ? (
                              <Film className="w-3.5 h-3.5" />
                            ) : item.type === 'audio' ? (
                              <Headphones className="w-3.5 h-3.5" />
                            ) : item.type === 'article' ? (
                              <FileText className="w-3.5 h-3.5" />
                            ) : (
                              <BookOpen className="w-3.5 h-3.5" />
                            )}
                            {getItemKindLabel(item.type)}
                          </span>
                          {firstAtt?.extensionType && (
                            <>
                              <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                              <span className="font-semibold text-[var(--gold)]">
                                {firstAtt.extensionType}
                              </span>
                            </>
                          )}
                          {firstAtt?.size && (
                            <>
                              <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                              <span className="text-[var(--ink-2)] tabular-nums">{firstAtt.size}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <h3 className="font-amiri text-xl font-bold text-[var(--ink)] leading-snug">
                        {item.title}
                      </h3>

                      {item.authors.length > 0 && (
                        <p className="text-xs font-medium text-[var(--primary)]">
                          {item.authors.map((a) => a.title).join('، ')}
                        </p>
                      )}

                      {item.description && (
                        <p className="text-xs text-[var(--ink-2)] leading-relaxed line-clamp-3">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void openDetail(item)}
                        >
                          التفاصيل والملفات
                        </Button>
                        <Button
                          variant={isSaved ? 'ghost' : 'primary'}
                          size="sm"
                          disabled={isSaving || isSaved}
                          icon={
                            isSaving ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : isSaved ? (
                              <Check className="w-3.5 h-3.5 text-[var(--primary)]" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )
                          }
                          onClick={() => void handleSaveOffline(item)}
                        >
                          {isSaved ? 'محفوظ' : 'حفظ بلا إنترنت'}
                        </Button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void handleShareItem(
                            item.title,
                            item.description,
                            item.pageUrl || item.attachments[0]?.url
                          )
                        }
                        aria-label="مشاركة"
                        className="w-9 h-9 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </Surface>
                );
              })}
            </div>

            {page < totalPages && !searchQuery.trim() && (
              <div className="text-center pt-2">
                <Button
                  variant="secondary"
                  loading={loading}
                  onClick={() => void loadRemote(activeTab, page + 1, true)}
                >
                  عرض المزيد
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Item Detail Sheet */}
      <Sheet
        open={Boolean(selectedItem)}
        onClose={() => {
          setSelectedItem(null);
          setOfflineBookData(null);
        }}
        title={selectedItem?.title || 'التفاصيل'}
      >
        {selectedItem && (
          <div className="space-y-4 allow-select">
            {selectedItem.authors.length > 0 && (
              <p className="text-sm font-semibold text-[var(--primary)]">
                {selectedItem.authors.map((a) => a.title).join('، ')}
              </p>
            )}

            {detailLoading && (
              <div className="flex items-center gap-2 text-xs text-[var(--ink-2)]">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" />
                <span>جارٍ جلب الملفات والوصف الكامل...</span>
              </div>
            )}

            {(selectedItem.fullDescription || selectedItem.description) && (
              <p className="text-sm text-[var(--ink-2)] leading-relaxed whitespace-pre-line">
                {selectedItem.fullDescription || selectedItem.description}
              </p>
            )}

            {offlineBookData && (
              <div className="rounded-md bg-[var(--primary-tint)] border border-[var(--primary)] p-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
                  <WifiOff className="w-4 h-4" />
                  نسخة محلية جاهزة للقراءة بلا إنترنت
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActivePdfReader({
                      id: selectedItem.id,
                      title: selectedItem.title,
                      author: selectedItem.authors.map((a) => a.title).join('، ') || undefined,
                      data: offlineBookData.buffer,
                      remoteUrl: offlineBookData.url,
                      isOffline: true,
                    });
                  }}
                  className="text-xs font-semibold text-[var(--primary)] underline cursor-pointer shrink-0"
                >
                  قراءة الآن
                </button>
              </div>
            )}

            {selectedItem.attachments.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--ink)]">الملفات المرفقة</h3>
                <div className="space-y-2">
                  {selectedItem.attachments.map((att, i) => {
                    const pdfAttachment = isPdfFile(att.extensionType, att.url);
                    const hasCachedMatch = offlineBookData && offlineBookData.url === att.url;
                    if (pdfAttachment) {
                      return (
                        <div
                          key={`${att.url}-${i}`}
                          className="min-h-[46px] px-3.5 py-2.5 rounded-md bg-[var(--surface-2)] border border-[var(--line)] hover:border-[var(--primary)] flex items-center justify-between gap-2 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setActivePdfReader({
                                id: selectedItem.id,
                                title: selectedItem.title,
                                author: selectedItem.authors.map((a) => a.title).join('، ') || undefined,
                                data: hasCachedMatch ? offlineBookData.buffer : null,
                                remoteUrl: att.url,
                                isOffline: Boolean(hasCachedMatch),
                              })
                            }
                            className="flex-1 min-w-0 text-start cursor-pointer"
                          >
                            <p className="text-xs font-semibold text-[var(--ink)] truncate">
                              {att.description || 'قراءة كتاب PDF داخل التطبيق'}
                            </p>
                            <p className="text-xs text-[var(--ink-2)] tabular-nums">
                              {hasCachedMatch ? 'محفوظ محليًا · ' : ''}
                              {att.extensionType || 'PDF'}
                              {att.size ? ` · ${att.size}` : ''}
                            </p>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setActivePdfReader({
                                  id: selectedItem.id,
                                  title: selectedItem.title,
                                  author: selectedItem.authors.map((a) => a.title).join('، ') || undefined,
                                  data: hasCachedMatch ? offlineBookData.buffer : null,
                                  remoteUrl: att.url,
                                  isOffline: Boolean(hasCachedMatch),
                                })
                              }
                              aria-label="قراءة داخل التطبيق"
                              className="w-8 h-8 rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center cursor-pointer"
                            >
                              <BookOpen className="w-4 h-4" />
                            </button>
                            {sanitizeSafeHttpsUrl(att.url) && (
                              <a
                                href={sanitizeSafeHttpsUrl(att.url) || '#'}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="فتح خارجيًا"
                                className="w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    }
                    const safeAttUrl = sanitizeSafeHttpsUrl(att.url);
                    if (!safeAttUrl) return null;
                    return (
                      <a
                        key={`${att.url}-${i}`}
                        href={safeAttUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[46px] px-3.5 py-2.5 rounded-md bg-[var(--surface-2)] border border-[var(--line)] hover:border-[var(--primary)] flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--ink)] truncate">
                            {att.description || `ملف ${att.extensionType || 'مرفق'}`}
                          </p>
                          <p className="text-xs text-[var(--ink-2)] tabular-nums">
                            {att.extensionType}
                            {att.size ? ` · ${att.size}` : ''}
                          </p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-[var(--primary)] shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--line)]">
              <Button
                variant="primary"
                disabled={savingId === selectedItem.id || savedMap.has(selectedItem.id)}
                icon={
                  savedMap.has(selectedItem.id) ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )
                }
                onClick={() => void handleSaveOffline(selectedItem)}
              >
                {savedMap.has(selectedItem.id) ? 'محفوظ في المكتبة' : 'حفظ للقراءة بلا إنترنت'}
              </Button>
              {sanitizeSafeHttpsUrl(selectedItem.pageUrl) && (
                <a
                  href={sanitizeSafeHttpsUrl(selectedItem.pageUrl) || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>صفحة المصدر</span>
                </a>
              )}
            </div>
          </div>
        )}
      </Sheet>

      <InAppPdfReader
        source={activePdfReader}
        onClose={() => setActivePdfReader(null)}
      />
    </div>
  );
};
