import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  retryCount: number;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    retryCount: 0
  };

  public static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary intercepted error:', error, errorInfo);
    if (this.state.retryCount < 3) {
      this.setState((prev) => ({
        hasError: false,
        retryCount: prev.retryCount + 1
      }));
    }
  }

  public render() {
    return this.props.children;
  }
}

