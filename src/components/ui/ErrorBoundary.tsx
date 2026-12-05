import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Something unexpected occurred while loading your PARINAY session.';
    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
        if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
          friendly =
            'Your session does not have permission for that profile action. Please sign in with your verified Google account and try again.';
        } else if (parsed.error) {
          friendly = parsed.error;
        }
      } catch {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error) {
    console.error('PARINAY ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFDFD] text-[#240A0E] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#F0E2E4] rounded-2xl p-7 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#FFFDFD] border border-[#F0E2E4] flex items-center justify-center text-[#B8001F]">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-editorial text-2xl text-[#B8001F]">Session Interrupted</h1>
            <p className="text-sm text-[#6B4C51] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-6 rounded-xl bg-[#B8001F] text-white text-sm font-medium hover:bg-[#8F0018] transition-colors cursor-pointer"
            >
              Reload PARINAY
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
