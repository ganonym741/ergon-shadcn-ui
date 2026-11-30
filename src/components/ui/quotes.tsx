import * as React from 'react'
import { Quote as QuoteIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { productURL } from '@/components/ui/product-utils'

interface QuoteStyle {
  align: 'start' | 'center'
  size: 'sm' | 'default' | 'lg'
}
const Context = React.createContext<QuoteStyle>({ align: 'start', size: 'default' })
const textSizes = {
  sm: 'text-base leading-7',
  default: 'text-xl leading-8',
  lg: 'text-2xl leading-relaxed sm:text-3xl',
}
export interface QuoteProps extends React.ComponentProps<'figure'> {
  variant?: 'bordered' | 'soft' | 'card' | 'plain'
  align?: QuoteStyle['align']
  size?: QuoteStyle['size']
}
/** A block quotation and its attribution. Compose QuoteContent and QuoteAttribution as siblings. */
export function Quote({
  variant = 'bordered',
  align = 'start',
  size = 'default',
  className,
  ...props
}: QuoteProps) {
  return (
    <Context.Provider value={{ align, size }}>
      <figure
        {...props}
        data-slot="quote"
        data-variant={variant}
        data-align={align}
        data-size={size}
        className={cn(
          'm-0 flex min-w-0 flex-col gap-5',
          align === 'center' && 'text-center',
          variant === 'bordered' && 'border-s-[3px] border-primary py-1 ps-5',
          variant === 'soft' &&
            'rounded-2xl border border-primary/15 bg-primary/5 p-6 text-foreground',
          variant === 'card' && 'rounded-2xl border bg-card p-6 text-card-foreground shadow-sm',
          variant === 'plain' && 'py-2',
          className,
        )}
      />
    </Context.Provider>
  )
}
export function QuoteMark({ className, children, ...props }: React.ComponentProps<'span'>) {
  const { align, size } = React.useContext(Context)
  return (
    <span
      {...props}
      aria-hidden="true"
      data-slot="quote-mark"
      className={cn(
        'pointer-events-none flex w-fit select-none text-primary',
        align === 'center' && 'mx-auto',
        size === 'sm' ? '[&_svg]:size-6' : size === 'lg' ? '[&_svg]:size-10' : '[&_svg]:size-8',
        className,
      )}
    >
      {children ?? <QuoteIcon className="fill-current/10" />}
    </span>
  )
}
export function QuoteContent({ cite, className, ...props }: React.ComponentProps<'blockquote'>) {
  const { size } = React.useContext(Context)
  return (
    <blockquote
      {...props}
      cite={cite ? productURL(cite) : undefined}
      data-slot="quote-content"
      className={cn(
        'm-0 min-w-0 text-balance font-medium [overflow-wrap:anywhere] [&>p+p]:mt-4',
        textSizes[size],
        className,
      )}
    />
  )
}
/** Attribution belongs outside the blockquote; use QuoteSource only for a work's title. */
export function QuoteAttribution({ className, ...props }: React.ComponentProps<'figcaption'>) {
  const { align } = React.useContext(Context)
  return (
    <figcaption
      {...props}
      data-slot="quote-attribution"
      className={cn(
        'flex min-w-0 items-center gap-3',
        align === 'center' && 'justify-center',
        className,
      )}
    />
  )
}
export function QuoteAvatar({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      {...props}
      role={props.role ?? (props['aria-label'] || props['aria-labelledby'] ? 'img' : undefined)}
      data-slot="quote-avatar"
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted text-xs font-semibold text-muted-foreground [&_img]:size-full [&_img]:object-cover [&_svg]:size-5',
        className,
      )}
    />
  )
}
export function QuoteDetails({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      {...props}
      data-slot="quote-details"
      className={cn('min-w-0 space-y-0.5 [overflow-wrap:anywhere]', className)}
    />
  )
}
export function QuoteAuthor({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      {...props}
      data-slot="quote-author"
      className={cn('block text-sm font-semibold leading-5', className)}
    />
  )
}
export function QuoteRole({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      {...props}
      data-slot="quote-role"
      className={cn('block text-xs leading-5 text-muted-foreground', className)}
    />
  )
}
export interface QuoteSourceProps extends React.ComponentProps<'cite'> {
  href?: string
  target?: React.HTMLAttributeAnchorTarget
  rel?: string
}
export function QuoteSource({
  href,
  target,
  rel,
  className,
  children,
  ...props
}: QuoteSourceProps) {
  const url = href ? productURL(href) : undefined
  const linkRel =
    target === '_blank'
      ? [...new Set([...(rel?.split(/\s+/).filter(Boolean) ?? []), 'noopener', 'noreferrer'])].join(
          ' ',
        )
      : rel
  return (
    <cite
      {...props}
      data-slot="quote-source"
      className={cn('block text-xs not-italic leading-5 text-muted-foreground', className)}
    >
      {url ? (
        <a
          href={url}
          target={target}
          rel={linkRel}
          className="rounded-sm underline decoration-border underline-offset-4 outline-none hover:text-foreground hover:decoration-current focus-visible:ring-2 focus-visible:ring-ring"
        >
          {children}
          {target === '_blank' && <span className="sr-only"> (opens in a new tab)</span>}
        </a>
      ) : (
        children
      )}
    </cite>
  )
}
/** Native q punctuation follows the inherited language, including nested quotations. */
export function InlineQuote({ cite, className, ...props }: React.ComponentProps<'q'>) {
  return (
    <q
      {...props}
      cite={cite ? productURL(cite) : undefined}
      data-slot="inline-quote"
      className={cn('font-medium [overflow-wrap:anywhere]', className)}
    />
  )
}
export interface PullQuoteProps extends React.ComponentProps<'aside'> {
  align?: QuoteStyle['align']
  size?: QuoteStyle['size']
}
/** Highlights an article passage; compose Quote inside it when the passage cites an outside source. */
export function PullQuote({ align = 'start', size = 'lg', className, ...props }: PullQuoteProps) {
  return (
    <Context.Provider value={{ align, size }}>
      <aside
        {...props}
        data-slot="pull-quote"
        data-align={align}
        data-size={size}
        className={cn(
          'my-6 min-w-0 space-y-4 border-y border-primary/25 py-6 font-medium text-foreground [overflow-wrap:anywhere]',
          textSizes[size],
          align === 'center' && 'text-center',
          className,
        )}
      />
    </Context.Provider>
  )
}
