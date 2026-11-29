import {
  Quote,
  QuoteMark,
  QuoteContent,
  QuoteAttribution,
  QuoteAvatar,
  QuoteDetails,
  QuoteAuthor,
  QuoteRole,
  QuoteSource,
  InlineQuote,
  PullQuote,
} from '@/components/ui/quotes'
import { productURL } from '@/components/ui/product-utils'
import { cn } from '@/lib/utils'
import type { PreviewProps } from './preview'
import type { QuoteProps } from '@/components/ui/quotes'

export default function QuotesPreview({ config: v }: PreviewProps) {
  const text = String(v.content),
    source = String(v.source),
    href = String(v.href),
    author = String(v.author)
  const align = v.align as QuoteProps['align'],
    size = v.size as QuoteProps['size']
  const mark = v.mark !== 'none' && (
    <QuoteMark>
      {v.mark === 'curly' ? (
        <span className="h-10 font-serif text-7xl leading-none">“</span>
      ) : undefined}
    </QuoteMark>
  )
  const body = (
    <>
      {text.split(/\n\s*\n/).map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </>
  )
  const attribution = !!v.attribution && (author || source || v.role) && (
    <QuoteAttribution>
      {v.avatar && (
        <QuoteAvatar aria-label={author || 'Quote author'}>
          {v.avatarUrl && productURL(String(v.avatarUrl), true) ? (
            <img src={productURL(String(v.avatarUrl), true)} alt="" />
          ) : (
            String(v.initials).slice(0, 4)
          )}
        </QuoteAvatar>
      )}
      <QuoteDetails>
        {author && <QuoteAuthor>{author}</QuoteAuthor>}
        {v.role && <QuoteRole>{String(v.role)}</QuoteRole>}
        {source && (
          <QuoteSource href={href} target={v.newTab ? '_blank' : undefined}>
            {source}
          </QuoteSource>
        )}
      </QuoteDetails>
    </QuoteAttribution>
  )
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {v.format === 'inline' ? (
        <p className="text-base leading-8 text-foreground">
          In our design notes, we wrote{' '}
          <InlineQuote cite={href} lang={String(v.language)}>
            {text}
          </InlineQuote>{' '}
          It is a principle we return to when shaping an interface.
          {source && (
            <span className="mt-4 block text-xs text-muted-foreground">
              Source:{' '}
              <QuoteSource href={href} target={v.newTab ? '_blank' : undefined} className="inline">
                {source}
              </QuoteSource>
            </span>
          )}
        </p>
      ) : v.format === 'pull' ? (
        <article className="space-y-4 text-sm leading-7">
          <p className="text-muted-foreground">
            The best experiences leave room for people to move at their own pace. This highlighted
            passage comes from the surrounding article.
          </p>
          <PullQuote
            align={align}
            size={size}
            aria-label="Highlighted passage"
            className={cn(v.serif && 'font-serif', v.italic && 'italic')}
          >
            {mark}
            {body}
          </PullQuote>
          <p className="text-muted-foreground">
            A pull quote brings a key idea into view while the full story continues around it.
          </p>
        </article>
      ) : (
        <Quote variant={v.variant as QuoteProps['variant']} align={align} size={size}>
          {mark}
          <QuoteContent cite={href} className={cn(v.serif && 'font-serif', v.italic && 'italic')}>
            {body}
          </QuoteContent>
          {attribution}
        </Quote>
      )}
      <p className="text-xs leading-5 text-muted-foreground">
        Original ErgonUI demonstration text and attribution. Edit the content and source for your
        own quotation.
      </p>
    </div>
  )
}
