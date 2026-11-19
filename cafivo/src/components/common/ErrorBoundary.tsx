import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Coffee, RotateCcw } from 'lucide-react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || 'Unexpected rendering error' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Cafivo ErrorBoundary caught:', error, info.componentStack)
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' })
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-bg px-6 text-text">
          <div className="max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-muted text-primary">
              <Coffee className="h-5 w-5" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-medium text-text">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-text-muted leading-relaxed">
              The interface hit an unexpected error. Returning home will reset the current view while keeping your saved cafes intact.
            </p>
            {this.state.errorMessage ? (
              <p className="mt-3 rounded-lg border border-border bg-surface-muted px-3 py-2 font-mono text-xs text-text-subtle break-words">
                {this.state.errorMessage}
              </p>
            ) : null}
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" />
              Back to home
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
