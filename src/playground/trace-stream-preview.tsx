import * as React from 'react'
import {
  Sparkles,
  Terminal,
  Search,
  Send,
  Square,
  RotateCcw,
  FileText,
  CircleAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageBubble,
  MessageHeader,
} from '@/components/ui/message-layout'
import {
  Trace,
  TraceLine,
  TraceIcon,
  TraceTitle,
  TraceDescription,
  TraceCollapsible,
  TraceCollapsibleTrigger,
  TraceCollapsibleContent,
  TraceText,
} from '@/components/ui/trace'
import { traceDemoStream } from './trace-stream-data'
import type { PreviewProps } from './preview'
import type { TraceLineProps } from '@/components/ui/trace'

type Phase = 'idle' | 'running' | 'complete' | 'stopped' | 'error'
interface Run {
  phase: Phase
  stage: 'reasoning' | 'tool' | 'reply'
  reasoning: string
  tool: string
  reply: string
  error: string
  question: string
}
const empty: Run = {
  phase: 'idle',
  stage: 'reasoning',
  reasoning: '',
  tool: '',
  reply: '',
  error: '',
  question: '',
}
export default function TraceStreamPreview({ config: v, onEvent }: PreviewProps) {
  const [run, setRun] = React.useState<Run>(empty),
    [draft, setDraft] = React.useState(String(v.question)),
    [session, setSession] = React.useState(0)
  const active = React.useRef<AbortController | null>(null)
  React.useEffect(
    () => () => {
      active.current?.abort()
      active.current = null
    },
    [],
  )
  const busy = run.phase === 'running'
  const start = async () => {
    if (active.current || !draft.trim() || v.disabled) return
    const controller = new AbortController()
    active.current = controller
    setSession((value) => value + 1)
    setRun({ ...empty, phase: 'running', question: draft.trim() })
    onEvent({ type: 'stream:start', value: draft.trim(), time: Date.now() })
    try {
      for await (const event of traceDemoStream({
        signal: controller.signal,
        delay: Number(v.chunkDelay),
        toolFailure: !!v.toolFailure,
        responseFailure: !!v.responseFailure,
      })) {
        if (active.current !== controller || controller.signal.aborted) break
        setRun((current) => ({
          ...current,
          stage: event.part,
          [event.part]: current[event.part] + event.delta,
        }))
      }
      if (active.current === controller && !controller.signal.aborted) {
        setRun((current) => ({
          ...current,
          phase: 'complete',
        }))
        onEvent({ type: 'stream:complete', value: 'response finished', time: Date.now() })
      }
    } catch (failure) {
      if (active.current === controller && !controller.signal.aborted) {
        const error = failure instanceof Error ? failure.message : 'The response stream failed.'
        setRun((current) => ({ ...current, phase: 'error', error }))
        onEvent({ type: 'stream:error', value: error, time: Date.now() })
      }
    } finally {
      if (active.current === controller) active.current = null
    }
  }
  const stop = () => {
    active.current?.abort()
    active.current = null
    setRun((current) => ({ ...current, phase: 'stopped' }))
    onEvent({ type: 'stream:stop', value: 'reader stopped response', time: Date.now() })
  }
  const textProps = {
    textAnimation: v.textAnimation as 'none' | 'typewriter',
    charactersPerSecond: Number(v.charactersPerSecond),
    streamKey: session,
  }
  const reasoningBusy = busy && run.stage === 'reasoning',
    toolBusy = busy && run.stage === 'tool',
    replyBusy = busy && run.stage === 'reply'
  const reasoningStopped = run.phase === 'stopped' && run.stage === 'reasoning'
  const hasTool = !!run.tool,
    hasReply = !!run.reply
  const toolStatus: TraceLineProps['status'] = toolBusy
    ? 'running'
    : hasTool
      ? run.phase === 'stopped' && run.stage === 'tool'
        ? 'pending'
        : v.toolFailure
          ? 'error'
          : 'success'
      : 'pending'
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5" data-slot="trace-stream-demo">
      <p className="text-xs text-muted-foreground">
        Simulated stream · Text arrives in chunks. Collapse a running row to keep it closed.
      </p>
      {run.question && (
        <Message align="end" variant="soft" aria-label="Your question">
          <MessageContent>
            <MessageBubble>{run.question}</MessageBubble>
          </MessageContent>
        </Message>
      )}
      <Trace
        density={v.density as 'comfortable' | 'compact'}
        connected={!!v.connected}
        aria-label="Response activity"
      >
        <TraceCollapsible
          key={`reasoning-${session}`}
          streaming={reasoningBusy}
          defaultOpen={!!v.expanded}
          disabled={!!v.disabled}
          onOpenChange={(open) =>
            onEvent({ type: 'reasoning:expand', value: open, time: Date.now() })
          }
        >
          <TraceCollapsibleTrigger>
            <TraceLine
              status={
                reasoningBusy
                  ? 'running'
                  : run.reasoning && !reasoningStopped
                    ? 'success'
                    : 'pending'
              }
            >
              <TraceIcon>
                <Sparkles />
              </TraceIcon>
              <TraceTitle>
                {reasoningBusy
                  ? 'Investigating the build failure'
                  : reasoningStopped
                    ? 'Investigation stopped'
                    : run.reasoning
                      ? 'Reviewed the build context'
                      : 'Ready to investigate'}
              </TraceTitle>
              <TraceDescription>
                {reasoningBusy
                  ? 'Streaming'
                  : run.reasoning
                    ? reasoningStopped
                      ? 'Stopped'
                      : 'Done'
                    : 'Waiting'}
              </TraceDescription>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent keepMounted={!!v.keepMounted}>
            <TraceText
              {...textProps}
              content={run.reasoning}
              streaming={reasoningBusy}
              aria-label="Investigation summary"
            />
          </TraceCollapsibleContent>
        </TraceCollapsible>
        {hasTool && (
          <TraceLine status="success">
            <TraceIcon>
              <Search />
            </TraceIcon>
            <TraceTitle>Read workspace configuration</TraceTitle>
            <TraceDescription>2 files</TraceDescription>
          </TraceLine>
        )}
        {hasTool && (
          <TraceCollapsible key={`tool-${session}`} streaming={toolBusy} disabled={!!v.disabled}>
            <TraceCollapsibleTrigger>
              <TraceLine status={toolStatus}>
                <TraceIcon>{toolStatus === 'error' ? <CircleAlert /> : <Terminal />}</TraceIcon>
                <TraceTitle>
                  {toolBusy
                    ? 'Running workspace build'
                    : toolStatus === 'error'
                      ? 'Workspace build failed'
                      : toolStatus === 'pending'
                        ? 'Workspace build stopped'
                        : 'Workspace build passed'}
                </TraceTitle>
              </TraceLine>
            </TraceCollapsibleTrigger>
            <TraceCollapsibleContent keepMounted={!!v.keepMounted}>
              <TraceText
                {...textProps}
                content={run.tool}
                streaming={toolBusy}
                aria-label="Build output"
                className="overflow-x-auto rounded-lg border bg-muted/30 p-3 font-mono text-xs text-foreground"
              />
            </TraceCollapsibleContent>
          </TraceCollapsible>
        )}
        {v.sources && hasReply && (
          <TraceCollapsible>
            <TraceCollapsibleTrigger>
              <TraceLine>
                <TraceIcon>
                  <FileText />
                </TraceIcon>
                <TraceTitle>Used workspace documentation</TraceTitle>
                <TraceDescription>1 source</TraceDescription>
              </TraceLine>
            </TraceCollapsibleTrigger>
            <TraceCollapsibleContent>
              <a href="#/docs/theming" className="text-foreground underline underline-offset-4">
                ErgonUI theming guide
              </a>
            </TraceCollapsibleContent>
          </TraceCollapsible>
        )}
      </Trace>
      {hasReply && (
        <Message aria-label="Assistant reply">
          <MessageAvatar aria-label="Workspace assistant">
            <Sparkles />
          </MessageAvatar>
          <MessageContent>
            <MessageHeader>Workspace assistant</MessageHeader>
            <MessageBubble>
              <TraceText
                {...textProps}
                content={run.reply}
                streaming={replyBusy}
                aria-label="Streamed reply"
              />
            </MessageBubble>
          </MessageContent>
        </Message>
      )}
      {run.error && (
        <p role="alert" className="text-sm text-destructive">
          {run.error}
        </p>
      )}
      <p role="status" className="text-xs text-muted-foreground">
        {run.phase === 'idle'
          ? 'Send a message to see reasoning, tool output and the reply stream.'
          : busy
            ? 'Receiving response…'
            : run.phase === 'complete'
              ? 'Response complete.'
              : run.phase === 'stopped'
                ? 'Response stopped. Partial content is kept.'
                : 'Response interrupted. Partial content is kept.'}
      </p>
      <form
        className="flex flex-wrap gap-2 border-t pt-4"
        onSubmit={(event) => {
          event.preventDefault()
          void start()
        }}
      >
        <Input
          aria-label="Trace question"
          className="min-w-40 flex-1"
          value={draft}
          onValueChange={setDraft}
          disabled={busy || !!v.disabled}
        />
        <Button type="submit" disabled={busy || !!v.disabled || !draft.trim()}>
          <Send />
          Send message
        </Button>
        {busy ? (
          <Button type="button" variant="outline" onClick={stop}>
            <Square />
            Stop
          </Button>
        ) : (
          run.phase !== 'idle' && (
            <Button
              type="button"
              variant="outline"
              disabled={!!v.disabled}
              onClick={() => void start()}
            >
              <RotateCcw />
              Retry
            </Button>
          )
        )}
      </form>
    </div>
  )
}
