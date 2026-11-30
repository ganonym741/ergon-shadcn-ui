import * as React from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Quote,
  QuoteContent,
  QuoteAttribution,
  QuoteAuthor,
  QuoteSource,
  QuoteDetails,
  QuoteRole,
  QuoteAvatar,
  QuoteMark,
  InlineQuote,
  PullQuote,
} from '@/components/ui/quotes'
import QuotesPreview from '@/playground/quotes-preview'
import { defaultConfig } from '@/playground/schema'

describe('Quotes', () => {
  it('keeps quotation and attribution in separate semantic elements', () => {
    const { container } = render(
      <Quote aria-label="Design quotation">
        <QuoteMark />
        <QuoteContent cite="https://example.com/notes">
          <p>Make room for people.</p>
          <p>Then refine the details.</p>
        </QuoteContent>
        <QuoteAttribution>
          <QuoteAvatar aria-label="Design team">EU</QuoteAvatar>
          <QuoteDetails>
            <QuoteAuthor>ErgonUI studio</QuoteAuthor>
            <QuoteRole>Design team</QuoteRole>
            <QuoteSource href="https://example.com/notes">Interface notes</QuoteSource>
          </QuoteDetails>
        </QuoteAttribution>
      </Quote>,
    )
    const figure = screen.getByRole('figure', { name: 'Design quotation' }),
      blockquote = container.querySelector('blockquote')!,
      caption = container.querySelector('figcaption')!
    expect(blockquote.parentElement).toBe(figure)
    expect(caption.parentElement).toBe(figure)
    expect(blockquote).not.toContainElement(caption)
    expect(blockquote).toHaveAttribute('cite', 'https://example.com/notes')
    expect(container.querySelector('cite')).toHaveTextContent('Interface notes')
    expect(container.querySelector('cite')).not.toHaveTextContent('ErgonUI studio')
    expect(screen.getByRole('img', { name: 'Design team' })).toBeInTheDocument()
    expect(container.querySelector('[data-slot="quote-mark"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })
  it('allows custom content and native refs without requiring metadata', () => {
    const root = React.createRef<HTMLElement>(),
      content = React.createRef<HTMLQuoteElement>()
    render(
      <Quote ref={root} variant="plain">
        <QuoteContent ref={content}>
          <p>
            A quotation with <strong>emphasis</strong> and an <a href="/notes">original source</a>.
          </p>
        </QuoteContent>
      </Quote>,
    )
    expect(root.current?.tagName).toBe('FIGURE')
    expect(content.current?.tagName).toBe('BLOCKQUOTE')
    expect(screen.getByRole('link', { name: 'original source' })).toHaveAttribute('href', '/notes')
  })
  it('keeps source links keyboard accessible and secures new-tab targets', async () => {
    const user = userEvent.setup()
    render(
      <Quote>
        <QuoteContent>Design a comfortable web.</QuoteContent>
        <QuoteAttribution>
          <QuoteSource href="https://example.com/notes" target="_blank" rel="nofollow">
            Interface notes
          </QuoteSource>
        </QuoteAttribution>
      </Quote>,
    )
    const link = screen.getByRole('link', { name: /Interface notes\s*\(opens in a new tab\)/ })
    expect(link).toHaveAttribute('rel', 'nofollow noopener noreferrer')
    await user.tab()
    expect(link).toHaveFocus()
  })
  it('renders unsupported source URLs as text and omits invalid cite metadata', () => {
    const { container } = render(
      <Quote>
        <QuoteContent cite="javascript:alert(1)">Safe content</QuoteContent>
        <QuoteAttribution>
          <QuoteSource href="javascript:alert(1)">Unsafe address</QuoteSource>
        </QuoteAttribution>
      </Quote>,
    )
    expect(container.querySelector('blockquote')).not.toHaveAttribute('cite')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('Unsafe address')).toBeInTheDocument()
  })
  it('preserves relative source URLs and caller native language/direction', () => {
    const { container } = render(
      <Quote dir="rtl" lang="ar">
        <QuoteContent cite="/articles/design">التصميم للجميع</QuoteContent>
        <QuoteAttribution>
          <QuoteSource href="#source">ملاحظات التصميم</QuoteSource>
        </QuoteAttribution>
      </Quote>,
    )
    expect(container.querySelector('figure')).toHaveAttribute('dir', 'rtl')
    expect(container.querySelector('figure')).toHaveAttribute('lang', 'ar')
    expect(container.querySelector('blockquote')).toHaveAttribute('cite', '/articles/design')
    expect(screen.getByRole('link')).toHaveAttribute('href', '#source')
  })
  it('uses q for inline quotes and an aside for a pull quote', () => {
    const { container } = render(
      <article>
        <p>
          A principle:{' '}
          <InlineQuote lang="fr" cite="/notes">
            Make room for people.
          </InlineQuote>
        </p>
        <PullQuote aria-label="Highlighted passage">
          <p>Give the details room to breathe.</p>
        </PullQuote>
      </article>,
    )
    expect(container.querySelector('q')).toHaveAttribute('lang', 'fr')
    expect(container.querySelector('q')).toHaveAttribute('cite', '/notes')
    expect(screen.getByRole('complementary', { name: 'Highlighted passage' }).tagName).toBe('ASIDE')
    expect(container.querySelector('blockquote')).toBeNull()
  })
  it('switches the real playground between block, inline and pull markup', () => {
    const config = defaultConfig('quotes'),
      onEvent = () => {}
    const { container, rerender } = render(
      <QuotesPreview id="quotes" config={config} onEvent={onEvent} />,
    )
    expect(container.querySelector('blockquote')).toBeInTheDocument()
    expect(container.querySelector('figcaption')).toBeInTheDocument()
    rerender(
      <QuotesPreview id="quotes" config={{ ...config, format: 'inline' }} onEvent={onEvent} />,
    )
    expect(container.querySelector('q')).toBeInTheDocument()
    expect(container.querySelector('blockquote')).toBeNull()
    rerender(<QuotesPreview id="quotes" config={{ ...config, format: 'pull' }} onEvent={onEvent} />)
    expect(screen.getByRole('complementary', { name: 'Highlighted passage' })).toBeInTheDocument()
    expect(container.querySelector('q')).toBeNull()
  })
  it('renders multiple paragraphs and supports a text-only quotation', () => {
    const config = {
      ...defaultConfig('quotes'),
      content: 'First thought.\n\nSecond thought.',
      attribution: false,
      mark: 'none',
    }
    const { container } = render(<QuotesPreview id="quotes" config={config} onEvent={() => {}} />)
    expect(container.querySelectorAll('blockquote p')).toHaveLength(2)
    expect(container.querySelector('figcaption')).toBeNull()
    expect(container.querySelector('[data-slot="quote-mark"]')).toBeNull()
  })
})
