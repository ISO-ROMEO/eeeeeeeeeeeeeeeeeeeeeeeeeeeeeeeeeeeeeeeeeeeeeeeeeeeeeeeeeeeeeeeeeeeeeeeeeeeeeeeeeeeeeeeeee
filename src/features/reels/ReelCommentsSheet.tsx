import React, { useMemo } from 'react';
import { CornerDownLeft, Heart, MessageCircle, Send, Trash2, X } from 'lucide-react';
import type { DigitsMode, ReelComment, ReelItem, UserProfile } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Button, EmptyState, IconButton, Sheet, Surface } from '../../design/ui';
import { QUICK_DUA_REPLIES, formatRelativeArabic } from './sanctuaryReflections';

export interface CommentReplyTarget {
  parentCommentId: string;
  replyToName: string;
}

export interface ReelCommentsSheetProps {
  commentsReel: ReelItem | null;
  comments: ReelComment[];
  commentText: string;
  postingComment: boolean;
  user: UserProfile | null;
  canManage: boolean;
  digitsMode: DigitsMode;
  likedCommentIds: Set<string>;
  replyTarget: CommentReplyTarget | null;
  onClose: () => void;
  onChangeCommentText: (val: string) => void;
  onPostComment: (e: React.FormEvent) => void;
  onDeleteComment: (reelId: string, commentId: string) => void;
  onToggleLikeComment: (reelId: string, comment: ReelComment) => void;
  onSelectReplyTarget: (target: CommentReplyTarget | null) => void;
}

export const ReelCommentsSheet: React.FC<ReelCommentsSheetProps> = ({
  commentsReel,
  comments,
  commentText,
  postingComment,
  user,
  canManage,
  digitsMode,
  likedCommentIds,
  replyTarget,
  onClose,
  onChangeCommentText,
  onPostComment,
  onDeleteComment,
  onToggleLikeComment,
  onSelectReplyTarget,
}) => {
  const { rootComments, repliesByParent } = useMemo(() => {
    const byId = new Set(comments.map((c) => c.id));
    const roots: ReelComment[] = [];
    const repliesMap = new Map<string, ReelComment[]>();

    for (const cm of comments) {
      if (cm.parentCommentId && byId.has(cm.parentCommentId)) {
        const list = repliesMap.get(cm.parentCommentId) || [];
        list.push(cm);
        repliesMap.set(cm.parentCommentId, list);
      } else {
        roots.push(cm);
      }
    }

    // Show replies chronologically (oldest first) so conversations read naturally
    for (const list of repliesMap.values()) {
      list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    }

    return { rootComments: roots, repliesByParent: repliesMap };
  }, [comments]);

  const renderCommentCard = (cm: ReelComment, isReply = false) => {
    const canDeleteComment = user && (user.uid === cm.authorUid || canManage);
    const initial = (cm.authorName || 'م').trim().slice(0, 1);
    const isReader = cm.authorRole === 'reader';
    const isLiked = likedCommentIds.has(cm.id);
    const likeCount = Math.max(0, cm.likeCount || 0);
    // Keep threads cleanly 2 levels deep: replies to a reply attach to the same root comment
    const threadRootId = cm.parentCommentId || cm.id;

    return (
      <Surface
        key={cm.id}
        variant="inset"
        padding="sm"
        className={`flex items-start gap-2.5 ${isReply ? 'bg-[var(--surface-2)]/75' : ''}`}
      >
        {cm.authorPhotoURL ? (
          <img
            src={cm.authorPhotoURL}
            alt=""
            referrerPolicy="no-referrer"
            className={`${isReply ? 'w-7 h-7' : 'w-9 h-9'} rounded-lg object-cover border border-[var(--line)] shrink-0`}
          />
        ) : (
          <div
            aria-hidden="true"
            className={`${isReply ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm'} rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] font-semibold flex items-center justify-center shrink-0`}
          >
            {initial}
          </div>
        )}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-xs flex-wrap">
            <span className="font-semibold text-[var(--primary)] truncate">
              {cm.authorName}
            </span>
            {isReader && (
              <span className="text-[var(--gold)] font-semibold">
                · القارئ
              </span>
            )}
            {cm.createdAt > 0 && (
              <span className="text-[var(--ink-2)]">
                · {formatRelativeArabic(cm.createdAt, digitsMode)}
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--ink)] leading-relaxed break-words">
            {cm.replyToName && (
              <span className="text-[var(--primary)] font-semibold me-1">
                @{cm.replyToName}
              </span>
            )}
            {cm.text}
          </p>
          {commentsReel && (
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                aria-pressed={isLiked}
                onClick={() => onToggleLikeComment(commentsReel.id, cm)}
                aria-label={isLiked ? 'إلغاء الإعجاب بالتعليق' : 'إعجاب بالتعليق'}
                className={`inline-flex items-center gap-1 min-h-[44px] px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  isLiked
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--ink-2)] hover:text-[var(--primary)]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                {likeCount > 0 ? (
                  <span className="tabular-nums">{toArabicDigits(likeCount, digitsMode)}</span>
                ) : (
                  <span>إعجاب</span>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  onSelectReplyTarget({
                    parentCommentId: threadRootId,
                    replyToName: cm.authorName || 'مستمع كريم',
                  })
                }
                className="inline-flex items-center gap-1 min-h-[44px] px-2 rounded-md text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--primary)] transition-colors cursor-pointer"
              >
                <CornerDownLeft className="w-3.5 h-3.5" />
                <span>رد</span>
              </button>
            </div>
          )}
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
  };

  return (
    <Sheet
      open={Boolean(commentsReel)}
      onClose={onClose}
      title={`التعليقات (${toArabicDigits(comments.length, digitsMode)})`}
      footer={
        <div className="space-y-2.5">
          {replyTarget && (
            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[var(--primary-tint)] border border-[var(--primary)]/25 text-xs text-[var(--primary)]">
              <span className="truncate font-semibold">
                الرد على: {replyTarget.replyToName}
              </span>
              <button
                type="button"
                aria-label="إلغاء الرد"
                onClick={() => onSelectReplyTarget(null)}
                className="min-w-[44px] min-h-[44px] -my-1.5 -me-2 flex items-center justify-center rounded hover:bg-[var(--surface)]/60 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_DUA_REPLIES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() =>
                  onChangeCommentText(commentText.trim() ? `${commentText.trim()} ${phrase}` : phrase)
                }
                className="shrink-0 min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--primary)] hover:border-[var(--primary)] transition-colors cursor-pointer whitespace-nowrap"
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
              placeholder={
                user
                  ? replyTarget
                    ? `اكتب ردك على ${replyTarget.replyToName}…`
                    : 'اكتب تعليقًا طيبًا…'
                  : 'سجّل الدخول للتعليق والرد'
              }
              aria-label={replyTarget ? `اكتب ردك على ${replyTarget.replyToName}` : 'اكتب تعليقًا'}
              maxLength={600}
              className="flex-1 min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm"
            />
            <Button
              type="submit"
              variant="primary"
              loading={postingComment}
              icon={<Send className="w-4 h-4" />}
            >
              {replyTarget ? 'رد' : 'إرسال'}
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
          {rootComments.map((cm) => {
            const replies = repliesByParent.get(cm.id) || [];
            return (
              <div key={cm.id} className="space-y-2">
                {renderCommentCard(cm, false)}
                {replies.length > 0 && (
                  <div className="ms-5 ps-3 border-s-2 border-[var(--line-strong)] space-y-2">
                    {replies.map((reply) => renderCommentCard(reply, true))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Sheet>
  );
};
