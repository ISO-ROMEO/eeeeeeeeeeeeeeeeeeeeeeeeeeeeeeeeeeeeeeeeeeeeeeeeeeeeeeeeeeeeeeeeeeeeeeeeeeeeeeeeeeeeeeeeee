import React from 'react';
import { useNavigate } from 'react-router';
import { ScreenHeader } from '../design/ui';
import { LegalDocumentView } from '../components/LegalDocumentView';

interface LegalPageProps {
  defaultDoc: 'privacy' | 'terms';
}

export const LegalPage: React.FC<LegalPageProps> = ({ defaultDoc }) => {
  const navigate = useNavigate();

  const handleSwitchDoc = (next: 'privacy' | 'terms') => {
    navigate(next === 'privacy' ? '/privacy' : '/terms', { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--canvas)]">
      <ScreenHeader
        title={defaultDoc === 'privacy' ? 'سياسة الخصوصية' : 'شروط الاستخدام'}
        backTo="/more"
      />
      <main className="flex-1 pb-16">
        <LegalDocumentView activeDoc={defaultDoc} onSwitchDoc={handleSwitchDoc} />
      </main>
    </div>
  );
};
