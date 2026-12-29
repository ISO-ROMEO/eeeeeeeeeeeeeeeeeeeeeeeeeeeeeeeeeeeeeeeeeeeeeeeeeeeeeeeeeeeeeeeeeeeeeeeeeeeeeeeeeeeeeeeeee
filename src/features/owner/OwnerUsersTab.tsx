import React from 'react';
import { Check, Copy, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react';
import type { UserProfile } from '../../types';
import { BOOTSTRAP_READER_EMAIL, deriveDisplayName } from '../../services/firebase';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Button, EmptyState, IconButton, ListGroup, ListRow, Surface } from '../../design/ui';

export interface OwnerUsersTabProps {
  currentUser: UserProfile;
  users: UserProfile[];
  roleDocsMap: Record<string, 'owner' | 'reader' | 'listener'>;
  userSearch: string;
  onUserSearchChange: (next: string) => void;
  loadingUsers: boolean;
  usersError: string | null;
  copiedRules: boolean;
  sendingVerify: boolean;
  refreshingVerify: boolean;
  updatingRoleUid: string | null;
  roleActionError: { code: string; detail: string } | null;
  digitsMode: 'arabic' | 'latin';
  onCopyRules: () => void;
  onCopyText: (text: string, successMsg: string, fallbackToast?: string) => void;
  onResendVerify: () => void;
  onRefreshVerify: () => void;
  onLoadUsers: () => void;
  onToggleRole: (user: UserProfile, nextRole: 'reader' | 'listener') => void;
  onRequestDeleteUser: (user: UserProfile) => void;
  verifyEmailTemplateHtml: string;
  resetPasswordTemplateHtml: string;
}

export const OwnerUsersTab: React.FC<OwnerUsersTabProps> = ({
  currentUser,
  users,
  roleDocsMap,
  userSearch,
  onUserSearchChange,
  loadingUsers,
  usersError,
  copiedRules,
  sendingVerify,
  refreshingVerify,
  updatingRoleUid,
  roleActionError,
  digitsMode,
  onCopyRules,
  onCopyText,
  onResendVerify,
  onRefreshVerify,
  onLoadUsers,
  onToggleRole,
  onRequestDeleteUser,
  verifyEmailTemplateHtml,
  resetPasswordTemplateHtml,
}) => (
  <div className="space-y-4">
    <Surface variant="inset" padding="md" className="space-y-3 text-xs text-[var(--ink-2)] leading-relaxed">
      <p>
        يمكنك ترقية أي مستخدم مسجّل إلى صلاحية <strong>القارئ</strong> (الاستوديو) أو إعادته إلى <strong>مستمع</strong> مباشرة من هنا. لحفظ التعديلات في السحابة، يجب اعتماد أحدث نسخة من إعدادات الحماية.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          icon={copiedRules ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          onClick={onCopyRules}
        >
          {copiedRules ? 'تم النسخ' : 'نسخ إعدادات الحماية'}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={<Copy className="w-3.5 h-3.5" />}
          onClick={() =>
            onCopyText(
              'فريق دعم تطبيق القارئ فريد حسين',
              'تم نسخ اسم المرسل: فريق دعم تطبيق القارئ فريد حسين'
            )
          }
        >
          نسخ اسم المرسل
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={<Copy className="w-3.5 h-3.5" />}
          onClick={() =>
            onCopyText(
              verifyEmailTemplateHtml,
              'تم نسخ كود HTML لقالب التحقق جاهزًا للصق.',
              'تعذر النسخ التلقائي — افتح public/email-templates/verify-email.html'
            )
          }
        >
          نسخ HTML التحقق
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={<Copy className="w-3.5 h-3.5" />}
          onClick={() =>
            onCopyText(
              resetPasswordTemplateHtml,
              'تم نسخ قالب البريد الإلكتروني لكلمة المرور بنجاح.',
              'تعذر النسخ التلقائي — افتح public/email-templates/reset-password.html'
            )
          }
        >
          نسخ HTML كلمة المرور
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
        <a
          href={`${import.meta.env.BASE_URL || '/'}email-templates/verify-email.html`}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] inline-flex items-center text-[var(--primary)] font-semibold underline"
        >
          معاينة قالب التحقق HTML
        </a>
        <a
          href={`${import.meta.env.BASE_URL || '/'}email-templates/reset-password.html`}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] inline-flex items-center text-[var(--primary)] font-semibold underline"
        >
          معاينة قالب كلمة المرور HTML
        </a>
      </div>
    </Surface>

    {currentUser.emailVerified === false && (
      <Surface
        variant="default"
        padding="sm"
        className="bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold leading-relaxed space-y-2"
      >
        <p>
          بريدك الإلكتروني غير موثّق حاليًا في جلسة الدخول. قواعد الأمان تشترط توثيق البريد (أو الدخول عبر Google) للسماح بالكتابة في السحابة.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" loading={sendingVerify} onClick={onResendVerify}>
            إعادة إرسال رابط التوثيق
          </Button>
          <Button size="sm" variant="ghost" loading={refreshingVerify} onClick={onRefreshVerify}>
            تحديث حالة التوثيق
          </Button>
        </div>
      </Surface>
    )}

    {roleActionError && (
      <Surface
        variant="default"
        padding="md"
        className="bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs space-y-2 leading-relaxed"
      >
        <p className="font-semibold">
          تعذر حفظ الصلاحية في السحابة — رمز الخطأ: <span dir="ltr">{roleActionError.code}</span>
        </p>
        <p className="text-[var(--ink)]">{roleActionError.detail}</p>
        <Button
          size="sm"
          variant="secondary"
          icon={copiedRules ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          onClick={onCopyRules}
        >
          {copiedRules ? 'تم النسخ للحافظة' : 'نسخ إعدادات الحماية للنشر'}
        </Button>
      </Surface>
    )}

    <div className="flex items-center gap-2 min-w-0">
      <div className="relative flex-1 min-w-0">
        <input
          type="text"
          value={userSearch}
          onChange={(e) => onUserSearchChange(e.target.value)}
          placeholder="ابحث بالاسم أو البريد الإلكتروني..."
          aria-label="ابحث بالاسم أو البريد الإلكتروني"
          className="w-full min-w-0 min-h-[44px] ps-10 pe-4 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm"
        />
        <Search className="w-4 h-4 text-[var(--gold)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
      <IconButton
        label="تحديث القائمة"
        variant="surface"
        disabled={loadingUsers}
        onClick={onLoadUsers}
      >
        <RefreshCw className={`w-4 h-4 ${loadingUsers ? 'animate-spin' : ''}`} />
      </IconButton>
    </div>

    {usersError && (
      <Surface
        variant="default"
        padding="sm"
        className="bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold"
      >
        {usersError}
      </Surface>
    )}

    {loadingUsers ? (
      <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-2)]">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>جاري تحميل المستخدمين...</span>
      </div>
    ) : users.length === 0 ? (
      <EmptyState title="لا يوجد مستخدمون مطابقون لبحثك" />
    ) : (
      <ListGroup title={`المستخدمون (${toArabicDigits(users.length, digitsMode)})`}>
        {users.map((u) => {
          const isBootstrapReader =
            (u.email || '').trim().toLowerCase() === BOOTSTRAP_READER_EMAIL;
          const explicitRole = roleDocsMap[u.uid];
          const effectiveRole =
            explicitRole || (isBootstrapReader ? 'reader' : u.role || 'listener');
          const friendlyName = deriveDisplayName(u.displayName, u.email);
          const isSelf = u.uid === currentUser.uid;
          const isBusy = updatingRoleUid === u.uid;
          const subtitleText = isBootstrapReader
            ? explicitRole === 'listener'
              ? `${u.email || u.uid} · قارئ مُعطّل بواسطة المالك`
              : `${u.email || u.uid} · قارئ افتراضي (قابل للتعديل)`
            : u.email || u.uid;
          return (
            <ListRow
              key={u.uid}
              title={friendlyName}
              subtitle={subtitleText}
              trailing={
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-sm bg-[var(--primary-tint)] text-[var(--primary)]">
                    {effectiveRole === 'owner'
                      ? 'مالك'
                      : effectiveRole === 'reader'
                        ? 'قارئ'
                        : 'مستمع'}
                  </span>
                  {effectiveRole !== 'owner' && !isSelf && (
                    <>
                      <Button
                        size="sm"
                        variant={effectiveRole === 'reader' ? 'ghost' : 'secondary'}
                        loading={isBusy}
                        onClick={() =>
                          onToggleRole(u, effectiveRole === 'reader' ? 'listener' : 'reader')
                        }
                      >
                        {effectiveRole === 'reader' ? 'إرجاع لمستمع' : 'ترقية لقارئ'}
                      </Button>
                      <IconButton
                        label={`حذف ${friendlyName}`}
                        variant="ghost"
                        onClick={() => onRequestDeleteUser(u)}
                        className="text-[var(--danger)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </>
                  )}
                </div>
              }
            />
          );
        })}
      </ListGroup>
    )}
  </div>
);
