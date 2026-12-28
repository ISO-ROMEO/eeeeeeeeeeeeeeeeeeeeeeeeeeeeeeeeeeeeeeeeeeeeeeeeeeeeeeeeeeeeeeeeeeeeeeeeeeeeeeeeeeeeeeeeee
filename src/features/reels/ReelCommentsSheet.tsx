import React from 'react';
import { MessageCircle, Send, Trash2 } from 'lucide-react';
import type { DigitsMode, ReelComment, ReelItem, UserProfile } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Button, EmptyState, IconButton, Sheet, Surface } from '../../design/ui';
import { QUICK_DUA_REPLIES, formatRelativeArabic } from './sanctuaryReflections';

export interface ReelCommentsSheetProps {
  commentsReel: ReelItem | null;
  comments: ReelComment[];
  commentText: string;
  postingComment: boolean;
  user: UserProfile | null;
  canManage: boolean;
  digitsMode: DigitsMode;
  onClose: () => void;
  onChangeCommentText: (val: string) => void;
  onPostComment: (e: React.FormEvent) => void;
  onDeleteComment: (reelId: string, commentId: string) => void;
}

export const ReelCommentsSheet: React.FC<ReelCommentsSheetProps> = ({
  commentsReel,
  comments,
  commentText,
  postingComment,
  user,
  canManage,
  digitsMode,
  onClose,
  onChangeCommentText,
  onPostComment,
  onDeleteComment,
}) => (
  <Sheet
    open={Boolean(commentsReel)}
    onClose={onClose}
    title={`التعليقات (${toArabicDigits(comments.length, digitsMode)})`}
    footer={
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_DUA_REPLIES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() =>
                onChangeCommentText(commentText.trim() ? `${commentText.trim()} ${phrase}` : phrase)
              }
              className="shrink-0 min-h-[34px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--primary)] hover:border-[var(--primary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {phrase}
            </button>
          ))}
        </div>
        <form onSubmit={onPostComment} className="flex items-center gap-2">
          <input
            type="text"
            value={commentText}
            onChange={(e) => onChangeCommentText(e.target.value)}
            placeholder={user ? 'اكتب تعليقًا طيبًا…' : 'سجّل الدخول للتعليق'}
            maxLength={600}
            className="flex-1 min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm"
          />
          <Button
            type="submit"
            variant="primary"
            loading={postingComment}
            icon={<Send className="w-4 h-4" />}
          >
            إرسال
          </Button>
        </form>
      </div>
    }
  >
    {comments.length === 0 ? (
      <EmptyState
        icon={<MessageCircle className="w-6 h-6" />}
        title="لا توجد تعليقات بعد"
        description="كن أول من يشارك كلمة طيبة أو دعاءً حول هذا المقطع."
      />
    ) : (
      <div className="space-y-3">
        {comments.map((cm) => {
          const canDeleteComment = user && (user.uid === cm.authorUid || canManage);
          const initial = (cm.authorName || 'م').trim().slice(0, 1);
          return (
            <Surface
              key={cm.id}
              variant="inset"
              padding="sm"
              className="flex items-start gap-2.5"
            >
              {cm.authorPhotoURL ? (
                <img
                  src={cm.authorPhotoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-lg object-cover border border-[var(--line)] shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] font-semibold text-sm flex items-center justify-center shrink-0"
                >
                  {initial}
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 text-xs flex-wrap">
                  <span className="font-semibold text-[var(--primary)] truncate">
                    {cm.authorName}
                  </span>
                  {(cm.authorRole === 'reader' || cm.authorRole === 'owner') && (
                    <span className="text-[var(--gold)] font-semibold">
                      · {cm.authorRole === 'reader' ? 'القارئ' : 'الإدارة'}
                    </span>
                  )}
                  {cm.createdAt > 0 && (
                    <span className="text-[var(--ink-2)]">
                      · {formatRelativeArabic(cm.createdAt, digitsMode)}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[var(--ink)] leading-relaxed break-words">
                  {cm.text}
                </p>
              </div>
              {canDeleteComment && commentsReel && (
                <IconButton
                  label="حذف التعليق"
                  variant="ghost"
                  onClick={() => onDeleteComment(commentsReel.id, cm.id)}
                >
                  <Trash2 className="w-4 h-4 text-[var(--danger)]" />
                </IconButton>
              )}
            </Surface>
          );
        })}
      </div>
    )}
  </Sheet>
);
