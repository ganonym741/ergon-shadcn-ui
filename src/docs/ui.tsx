import * as React from 'react'
import { Check, Copy, Terminal } from 'lucide-react'
import { toast } from 'sonner'
export function BrandMark() {
  return (
    <svg
      className="brand-mark"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M29.5 4H20C10.1 4 4 10.4 4 20s6.1 16 16 16h8.5a4.5 4.5 0 0 0 0-9H20c-4.4 0-7-2.7-7-7s2.6-7 7-7h9.5a4.5 4.5 0 0 0 0-9Z"
        fill="currentColor"
      />
      <path
        d="m23.1 17.1 8.9-1.6a3.5 3.5 0 1 1 1.2 6.9l-8.9 1.6a3.5 3.5 0 0 1-1.2-6.9Z"
        fill="currentColor"
      />
    </svg>
  )
}
// GitHub mark from Simple Icons (90646e4bf7f3b89df6c37e65baf3e7bc759a517c), CC0.
// https://raw.githubusercontent.com/simple-icons/simple-icons/90646e4bf7f3b89df6c37e65baf3e7bc759a517c/icons/github.svg
export function GitHubMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  )
}
// npm mark from Simple Icons (90646e4bf7f3b89df6c37e65baf3e7bc759a517c), CC0.
export function NpmMark() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L12.04 19.17H5.113z" />
    </svg>
  )
}
export function CodeBlock({ code, title }: { code: string; title?: string }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <div className="code-block">
      {title && (
        <div className="code-header">
          <Terminal size={12} />
          {title}
        </div>
      )}
      <pre>
        <code>{code}</code>
      </pre>
      <button
        className="copy-code"
        aria-label="Copy code"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code)
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
          } catch {
            toast.error('Unable to copy. Select and copy the code manually.')
          }
        }}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
      </button>
    </div>
  )
}
export function Footer() {
  return (
    <footer className="docs-footer">
      <span>
        Built on{' '}
        <a href="https://ui.shadcn.com" target="_blank" rel="noreferrer">
          shadcn/ui
        </a>{' '}
        component source and community work. Yours to make your own.
      </span>
      <span className="footer-right">
        <a href="#/docs/credits">Attribution & licenses</a>
        <a href="#/docs/coverage">Feature coverage</a>
        <span>ErgonUI © 2026</span>
      </span>
    </footer>
  )
}
