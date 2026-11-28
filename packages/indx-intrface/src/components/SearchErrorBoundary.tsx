import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error boundary for the search components.
 *
 * Catches errors thrown while *rendering* the tree below it (a render prop
 * that throws, a misconfigured component). It does not see failed requests:
 * initialisation failures (bad token, unknown dataset, unreachable server)
 * and failed searches are stored in the search context as `authError` and
 * `state.error`, and `SearchResults` renders them in place of the result list.
 *
 * @example
 * <SearchErrorBoundary>
 *   <SearchProvider {...props}>
 *     {children}
 *   </SearchProvider>
 * </SearchErrorBoundary>
 *
 * @example Custom fallback
 * <SearchErrorBoundary
 *   fallback={(error, reset) => (
 *     <div>
 *       <h2>Something went wrong</h2>
 *       <p>{error.message}</p>
 *       <button onClick={reset}>Try Again</button>
 *     </div>
 *   )}
 * >
 *   <SearchProvider {...props}>
 *     {children}
 *   </SearchProvider>
 * </SearchErrorBoundary>
 */
export class SearchErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[SearchErrorBoundary] Caught error:', error, errorInfo);
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.reset);
      }

      // Default error UI
      return (
        <div style={{
          padding: '2rem',
          backgroundColor: '#fee',
          border: '2px solid #c33',
          borderRadius: '8px',
          maxWidth: '600px',
          margin: '2rem auto',
        }}>
          <h2 style={{ color: '#c33', marginTop: 0 }}>
            ⚠️ Search Initialization Error
          </h2>
          <p style={{ marginBottom: '1rem' }}>
            <strong>Error:</strong> {this.state.error.message}
          </p>
          <div style={{
            backgroundColor: '#fff',
            padding: '1rem',
            borderRadius: '4px',
            marginBottom: '1rem',
            fontSize: '0.9rem',
          }}>
            <strong>💡 Common fixes:</strong>
            <ul style={{ marginBottom: 0, paddingLeft: '1.5rem' }}>
              <li>Check browser console for detailed error messages</li>
              <li>Verify the url passed to SearchProvider is correct</li>
              <li>Verify your bearer token is valid (create or check it on the Indx Dashboard)</li>
              <li>Ensure INDX server is running</li>
              <li>Check dataset name spelling</li>
            </ul>
          </div>
          {/* A plain button, so the boundary brings no look of its own and serves both entries (27 Nov 2026). */}
          <button type="button" onClick={this.reset}
                  style={{ padding: '6px 12px', border: '1px solid currentColor', borderRadius: '6px', background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer' }}>
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
