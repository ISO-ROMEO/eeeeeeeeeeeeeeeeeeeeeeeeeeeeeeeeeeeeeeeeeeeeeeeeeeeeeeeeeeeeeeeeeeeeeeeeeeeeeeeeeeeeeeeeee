import React from 'react';
import { useNavigate } from 'react-router';
import { Sheet } from '../design/ui';
import { LegalDocumentView } from './LegalDocumentView';

interface LegalSheetProps {
  open: boolean;
  activeDoc: 'privacy' | 'terms';
  onSwitchDoc: (doc: 'privacy' | 'terms') => void;
  onClose: () => void;
}

export const LegalSheet: React.FC<LegalSheetProps> = ({
  open,
  activeDoc,
  onSwitchDoc,
  onClose,
}) => {
  const navigate = useNavigate();

  const handleOpenFullPage = () => {
    const target = activeDoc === 'privacy' ? '/privacy' : '/terms';
    onClose();
    navigate(target);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      fullScreen
      title={activeDoc === 'privacy' ? 'سياسة الخصوصية' : 'شروط الاستخدام'}
    >
      <LegalDocumentView
        activeDoc={activeDoc}
        onSwitchDoc={onSwitchDoc}
        compact
        onOpenFullPage={handleOpenFullPage}
      />
    </Sheet>
  );
};
