import React from 'react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  resetKey?: string;
  onError?: (error: Error, info: React.ErrorInfo) => void;
  onGoHome?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.props.onError?.(error, info);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  handleGoHome = () => {
    this.setState({ hasError: false });
    if (this.props.onGoHome) {
      this.props.onGoHome();
    } else if (typeof window !== 'undefined') {
      window.location.assign('/');
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[260px] flex flex-col items-center justify-center p-6 text-center space-y-3">
          <h2 className="font-amiri text-lg font-semibold text-[var(--ink)]">
            {this.props.fallbackTitle || 'حدث عارض غير متوقع في هذه الصفحة'}
          </h2>
          <p className="text-xs text-[var(--ink-2)] max-w-sm leading-relaxed">
            يمكنك إعادة المحاولة الآن دون فقدان بياناتك أو إعداداتك المحفوظة، وتم إرسال تنبيه تلقائي لمعالجة العارض.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Button variant="primary" size="sm" onClick={this.handleRetry}>
              إعادة المحاولة
            </Button>
            <Button variant="secondary" size="sm" onClick={this.handleGoHome}>
              العودة للرئيسية
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
