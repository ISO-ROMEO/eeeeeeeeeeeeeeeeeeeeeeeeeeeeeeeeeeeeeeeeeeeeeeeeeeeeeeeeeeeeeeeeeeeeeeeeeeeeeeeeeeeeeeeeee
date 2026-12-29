import React from 'react';
import { ExternalLink, FolderOpen, Trash2 } from 'lucide-react';
import type { GoogleDriveFileItem } from '../../services/googleDriveStore';
import { Button, EmptyState, IconButton, Sheet, Surface } from '../../design/ui';

export interface StudioCloudFilesSheetProps {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  error: string | null;
  connected: boolean;
  files: GoogleDriveFileItem[];
  deleteTarget: GoogleDriveFileItem | null;
  deleting: boolean;
  formatFileMb: (bytes: number) => string;
  onReload: () => void;
  onRequestDelete: (file: GoogleDriveFileItem) => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  renderConnectButton: (label: string) => React.ReactNode;
}

export const StudioCloudFilesSheet: React.FC<StudioCloudFilesSheetProps> = ({
  open,
  onClose,
  loading,
  error,
  connected,
  files,
  deleteTarget,
  deleting,
  formatFileMb,
  onReload,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
  renderConnectButton,
}) => (
  <>
    <Sheet
      open={open}
      onClose={onClose}
      title="ملفات التلاوات في المساحة السحابية"
      footer={
        <Button variant="secondary" fullWidth onClick={onReload} loading={loading}>
          تحديث القائمة
        </Button>
      }
    >
      <div className="space-y-3">
        {loading ? (
          <div className="space-y-2 py-2">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-14 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <Surface
            variant="inset"
            padding="md"
            className="border-[var(--danger)] bg-[var(--danger-tint)] space-y-2.5 text-center"
          >
            <p className="text-xs font-semibold text-[var(--danger)]">{error}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {!connected ? (
                renderConnectButton('إعادة ربط المساحة السحابية')
              ) : (
                <Button variant="secondary" size="sm" onClick={onReload}>
                  إعادة المحاولة
                </Button>
              )}
            </div>
          </Surface>
        ) : files.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="w-6 h-6" />}
            title="المجلد فارغ حاليًا"
            description="لم يتم رفع أي ملفات صوتية بعد إلى مجلد التطبيق السحابي."
          />
        ) : (
          <div className="space-y-2">
            {files.map((file) => (
              <Surface
                key={file.id}
                variant="inset"
                padding="sm"
                className="flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1 text-start">
                  <div className="text-xs font-semibold text-[var(--ink)] truncate" dir="ltr">
                    {file.name}
                  </div>
                  <div className="text-xs text-[var(--ink-2)] tabular-nums mt-0.5">
                    {formatFileMb(file.size)}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {file.webViewLink && (
                    <a
                      href={file.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-sm hover:bg-[var(--surface)] text-[var(--primary)]"
                      aria-label="فتح في المساحة السحابية"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <IconButton
                    label={`حذف ${file.name} من المساحة السحابية`}
                    variant="ghost"
                    className="text-[var(--danger)]"
                    onClick={() => onRequestDelete(file)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </IconButton>
                </div>
              </Surface>
            ))}
          </div>
        )}
      </div>
    </Sheet>

    <Sheet
      open={Boolean(deleteTarget)}
      onClose={() => !deleting && onCancelDelete()}
      title="تأكيد حذف ملف من المساحة السحابية"
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={deleting} onClick={onCancelDelete}>
            إلغاء
          </Button>
          <Button variant="danger" loading={deleting} onClick={onConfirmDelete}>
            حذف نهائي
          </Button>
        </div>
      }
    >
      <p className="text-sm text-[var(--ink)] leading-relaxed">
        هل أنت متأكد من حذف الملف <strong dir="ltr">{deleteTarget?.name}</strong> نهائيًا من{' '}
        <strong>المساحة السحابية</strong>؟ لا يمكن التراجع عن هذا الإجراء.
      </p>
    </Sheet>
  </>
);
