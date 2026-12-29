import React from 'react';
import { Bell } from 'lucide-react';
import { Button, Surface } from '../../design/ui';

export interface StudioNotifyTabProps {
  title: string;
  message: string;
  sending: boolean;
  onTitleChange: (v: string) => void;
  onMessageChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const StudioNotifyTab: React.FC<StudioNotifyTabProps> = ({
  title,
  message,
  sending,
  onTitleChange,
  onMessageChange,
  onSubmit,
}) => (
  <Surface variant="elevated" padding="lg">
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-center gap-2">
        <Bell className="w-5 h-5 text-[var(--gold)]" />
        <h2 className="font-amiri text-lg font-bold text-[var(--primary)]">
          بث إشعار للمتابعين
        </h2>
      </div>

      <input
        type="text"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        aria-label="عنوان الإشعار"
        placeholder="عنوان الإشعار (مثال: إضافة تلاوة سورة مريم)"
        className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        required
      />
      <textarea
        rows={3}
        value={message}
        onChange={(e) => onMessageChange(e.target.value)}
        aria-label="نص الإشعار"
        placeholder="نص الرسالة المختصرة..."
        className="w-full p-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        required
      />
      <Button type="submit" variant="primary" loading={sending} fullWidth>
        إرسال الإشعار
      </Button>
    </form>
  </Surface>
);
