export interface TraceDemoEvent {
  part: 'reasoning' | 'tool' | 'reply'
  delta: string
}
/** Simulated application events; no network connection or provider SDK. */
export async function* traceDemoStream({
  signal,
  delay,
  toolFailure,
  responseFailure,
}: {
  signal: AbortSignal
  delay: number
  toolFailure: boolean
  responseFailure: boolean
}): AsyncGenerator<TraceDemoEvent> {
  const sections: { part: TraceDemoEvent['part']; text: string }[] = [
    {
      part: 'reasoning',
      text: 'I’ll check the workspace configuration, then compare the build output with the expected theme settings. The useful clues are the failing file and the first reported error.',
    },
    {
      part: 'tool',
      text: toolFailure
        ? '$ npm run build\nReading workspace configuration…\nChecking theme tokens…\nError: the dashboard uses an undefined color token.\nBuild exited with code 1.'
        : '$ npm run build\nReading workspace configuration…\nChecking theme tokens…\nAll required tokens are present.\nBuild completed successfully.',
    },
    {
      part: 'reply',
      text: toolFailure
        ? 'The build failed because the dashboard refers to a color token that is missing from the theme. Add the token to your theme, or update the component to use an existing semantic color, then run the build again.'
        : 'The workspace build passes and the required theme tokens are present. If the failure happened in CI, compare its environment and committed configuration with this workspace.',
    },
  ]
  for (const section of sections) {
    let chunks = 0
    for (const delta of section.text.match(/\S+\s*|\s+/g) ?? []) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
      await new Promise<void>((resolve, reject) => {
        const abort = () => {
          clearTimeout(timer)
          reject(new DOMException('Aborted', 'AbortError'))
        }
        const timer = setTimeout(() => {
          signal.removeEventListener('abort', abort)
          resolve()
        }, delay)
        signal.addEventListener('abort', abort, { once: true })
      })
      if (responseFailure && section.part === 'reply' && ++chunks === 9)
        throw new Error(
          'The simulated response stream disconnected. Retry to start a new response.',
        )
      yield { part: section.part, delta }
    }
  }
}
