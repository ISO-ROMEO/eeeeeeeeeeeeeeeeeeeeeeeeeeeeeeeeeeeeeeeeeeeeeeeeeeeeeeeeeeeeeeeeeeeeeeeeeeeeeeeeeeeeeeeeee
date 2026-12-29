import React from 'react';
import { ReciterImageEditor } from '../../components/ReciterImageEditor';
import { Button, Surface } from '../../design/ui';

export interface StudioProfileTabProps {
  profileName: string;
  profileBio: string;
  profileAvatarUrl: string;
  focalX: number;
  focalY: number;
  youtube: string;
  telegram: string;
  whatsapp: string;
  instagram: string;
  facebook: string;
  xLink: string;
  saving: boolean;
  onNameChange: (v: string) => void;
  onBioChange: (v: string) => void;
  onAvatarChange: (v: string) => void;
  onFocalXChange: (v: number) => void;
  onFocalYChange: (v: number) => void;
  onYoutubeChange: (v: string) => void;
  onTelegramChange: (v: string) => void;
  onWhatsappChange: (v: string) => void;
  onInstagramChange: (v: string) => void;
  onFacebookChange: (v: string) => void;
  onXLinkChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const StudioProfileTab: React.FC<StudioProfileTabProps> = ({
  profileName,
  profileBio,
  profileAvatarUrl,
  focalX,
  focalY,
  youtube,
  telegram,
  whatsapp,
  instagram,
  facebook,
  xLink,
  saving,
  onNameChange,
  onBioChange,
  onAvatarChange,
  onFocalXChange,
  onFocalYChange,
  onYoutubeChange,
  onTelegramChange,
  onWhatsappChange,
  onInstagramChange,
  onFacebookChange,
  onXLinkChange,
  onSubmit,
}) => (
  <Surface variant="elevated" padding="lg">
    <form onSubmit={onSubmit} className="space-y-4">
      <h2 className="font-amiri text-lg font-bold text-[var(--primary)]">
        سيرة القارئ وبؤرة الصورة والروابط الرسمية
      </h2>

      <ReciterImageEditor
        avatarUrl={profileAvatarUrl}
        altName={profileName}
        focalX={focalX}
        focalY={focalY}
        onAvatarChange={onAvatarChange}
        onFocalXChange={onFocalXChange}
        onFocalYChange={onFocalYChange}
      />

      <div>
        <label htmlFor="studio-profile-name" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
          اسم القارئ
        </label>
        <input
          id="studio-profile-name"
          type="text"
          value={profileName}
          onChange={(e) => onNameChange(e.target.value)}
          className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
      </div>

      <div>
        <label htmlFor="studio-profile-bio" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
          النبذة التعريفية
        </label>
        <textarea
          id="studio-profile-bio"
          rows={3}
          value={profileBio}
          onChange={(e) => onBioChange(e.target.value)}
          className="w-full p-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" dir="ltr">
        <input
          type="url"
          value={youtube}
          onChange={(e) => onYoutubeChange(e.target.value)}
          aria-label="رابط يوتيوب"
          placeholder="رابط المقطع"
          className="min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
        <input
          type="url"
          value={telegram}
          onChange={(e) => onTelegramChange(e.target.value)}
          aria-label="رابط تيليجرام"
          placeholder="Telegram URL"
          className="min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
        <input
          type="url"
          value={whatsapp}
          onChange={(e) => onWhatsappChange(e.target.value)}
          aria-label="رابط واتساب"
          placeholder="WhatsApp URL"
          className="min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
        <input
          type="url"
          value={instagram}
          onChange={(e) => onInstagramChange(e.target.value)}
          aria-label="رابط إنستغرام"
          placeholder="Instagram URL"
          className="min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
        <input
          type="url"
          value={facebook}
          onChange={(e) => onFacebookChange(e.target.value)}
          aria-label="رابط فيسبوك"
          placeholder="Facebook URL"
          className="min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
        <input
          type="url"
          value={xLink}
          onChange={(e) => onXLinkChange(e.target.value)}
          aria-label="رابط إكس"
          placeholder="X URL"
          className="min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
      </div>

      <Button type="submit" variant="primary" loading={saving} fullWidth>
        حفظ ملف القارئ
      </Button>
    </form>
  </Surface>
);
