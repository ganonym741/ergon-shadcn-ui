export interface MarkdownSelection {
  start: number
  end: number
}
export type MarkdownCommand =
  | 'bold'
  | 'italic'
  | 'code'
  | 'heading'
  | 'quote'
  | 'bullet'
  | 'ordered'
  | 'task'
  | 'fence'
  | 'table'
  | 'divider'
  | 'diagram'
export interface MarkdownEdit {
  value: string
  selection: MarkdownSelection
}
const normalize = (value: string, range: MarkdownSelection) => ({
  start: Math.max(0, Math.min(value.length, range.start)),
  end: Math.max(0, Math.min(value.length, range.end)),
})
export function replaceMarkdown(
  value: string,
  range: MarkdownSelection,
  insertion: string,
  selected?: MarkdownSelection,
): MarkdownEdit {
  const { start, end } = normalize(value, range)
  return {
    value: value.slice(0, start) + insertion + value.slice(end),
    selection: selected
      ? { start: start + selected.start, end: start + selected.end }
      : { start: start + insertion.length, end: start + insertion.length },
  }
}
export function markdownCommand(
  value: string,
  range: MarkdownSelection,
  command: MarkdownCommand,
): MarkdownEdit {
  const { start, end } = normalize(value, range),
    selected = value.slice(start, end)
  if (command === 'code') {
    const before = /`+$/.exec(value.slice(0, start))?.[0],
      after = /^`+/.exec(value.slice(end))?.[0]
    if (before && before === after)
      return replaceMarkdown(
        value,
        { start: start - before.length, end: end + before.length },
        selected,
        { start: 0, end: selected.length },
      )
    const wrapped = /^(`+)([\s\S]+?)\1$/.exec(selected)
    if (wrapped && !wrapped[2].startsWith('`') && !wrapped[2].endsWith('`'))
      return replaceMarkdown(value, { start, end }, wrapped[2], {
        start: 0,
        end: wrapped[2].length,
      })
    const text = selected || 'code',
      mark = '`'.repeat(Math.max(1, ...(text.match(/`+/g) ?? []).map((run) => run.length + 1))),
      padding = /^`|`$/.test(text) ? ' ' : ''
    return replaceMarkdown(value, { start, end }, mark + padding + text + padding + mark, {
      start: mark.length + padding.length,
      end: mark.length + padding.length + text.length,
    })
  }
  if (['bold', 'italic'].includes(command)) {
    const mark = command === 'bold' ? '**' : '*'
    if (selected.startsWith(mark) && selected.endsWith(mark) && selected.length >= mark.length * 2)
      return replaceMarkdown(value, { start, end }, selected.slice(mark.length, -mark.length), {
        start: 0,
        end: selected.length - mark.length * 2,
      })
    if (
      value.slice(start - mark.length, start) === mark &&
      value.slice(end, end + mark.length) === mark
    )
      return replaceMarkdown(
        value,
        { start: start - mark.length, end: end + mark.length },
        selected,
        { start: 0, end: selected.length },
      )
    const text =
      selected || (command === 'bold' ? 'Bold text' : command === 'italic' ? 'Italic text' : 'code')
    return replaceMarkdown(value, { start, end }, mark + text + mark, {
      start: mark.length,
      end: mark.length + text.length,
    })
  }
  if (['heading', 'quote', 'bullet', 'ordered', 'task'].includes(command)) {
    const from = start === 0 ? 0 : value.lastIndexOf('\n', start - 1) + 1,
      toIndex = value.indexOf('\n', end),
      to = toIndex < 0 ? value.length : toIndex
    const lines = value.slice(from, to).split('\n'),
      pattern =
        command === 'heading'
          ? /^#{1,6} /
          : command === 'quote'
            ? /^> /
            : command === 'bullet'
              ? /^[-*+] /
              : command === 'ordered'
                ? /^\d+\. /
                : /^- \[[ xX]\] /
    const remove = lines.every((line) => pattern.test(line)),
      result = lines
        .map((line, index) =>
          remove
            ? line.replace(pattern, '')
            : (command === 'heading'
                ? '## '
                : command === 'quote'
                  ? '> '
                  : command === 'bullet'
                    ? '- '
                    : command === 'ordered'
                      ? `${index + 1}. `
                      : '- [ ] ') + line,
        )
        .join('\n')
    return replaceMarkdown(value, { start: from, end: to }, result, {
      start: 0,
      end: result.length,
    })
  }
  const code =
    command === 'diagram'
      ? selected ||
        'flowchart LR\n  A[Write Markdown] --> B[Live preview]\n  B --> C[Mermaid diagram]'
      : selected || 'Your code here'
  const fence = '`'.repeat(Math.max(3, ...(code.match(/`+/g) ?? []).map((run) => run.length + 1)))
  const body =
    command === 'table'
      ? '| Column | Value |\n| --- | --- |\n| Item | Details |'
      : command === 'divider'
        ? '---'
        : `${fence}${command === 'diagram' ? 'mermaid' : 'text'}\n${code}\n${fence}`
  const before =
      start > 0 && !value.slice(0, start).endsWith('\n\n')
        ? value[start - 1] === '\n'
          ? '\n'
          : '\n\n'
        : '',
    after = end < value.length && !value.slice(end).startsWith('\n\n') ? '\n\n' : '\n'
  return replaceMarkdown(value, { start, end }, before + body + after)
}
export const markdownLabel = (text: string) =>
  text
    .replace(/\\/g, '\\\\')
    .replace(/[[\]]/g, '\\$&')
    .replace(/[\r\n]/g, ' ')
export const markdownDestination = (url: string) =>
  `<${url.replace(/</g, '%3C').replace(/>/g, '%3E')}>`
/** Maps a pending insertion through a single contiguous text edit; removed/replaced anchors are abandoned. */
export function mapMarkdownSelection(
  previous: string,
  next: string,
  range: MarkdownSelection,
): MarkdownSelection | null {
  if (previous === next) return range
  let from = 0
  while (from < previous.length && from < next.length && previous[from] === next[from]) from++
  let suffix = 0
  while (
    suffix < previous.length - from &&
    suffix < next.length - from &&
    previous[previous.length - 1 - suffix] === next[next.length - 1 - suffix]
  )
    suffix++
  const to = previous.length - suffix,
    added = next.length - suffix - from,
    delta = added - (to - from)
  if (
    (range.start < to && range.end > from) ||
    (range.start === range.end && range.start > from && range.start < to)
  )
    return null
  const point = (position: number) =>
    position >= to ? position + delta : position > from ? from + added : position
  // A collapsed cursor follows typing inserted exactly at that cursor.
  if (from === to && range.start === from && range.end === from)
    return { start: from + added, end: from + added }
  return { start: point(range.start), end: point(range.end) }
}
