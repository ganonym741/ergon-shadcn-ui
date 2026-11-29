import * as React from 'react'
import {
  Layers,
  Sparkles,
  MessageCircle,
  Check,
  X,
  TriangleAlert,
  LoaderCircle,
  PencilLine,
} from 'lucide-react'
import {
  FloatingChatbot,
  FloatingChatbotImage,
  FloatingChatbotMascot,
  useFloatingChatbot,
  type FloatingChatbotMessage,
  type FloatingChatbotLauncherState,
} from '@/components/ui/floating-chatbot'
import { Button } from '@/components/ui/button'
import { parseData } from './schema'
import type { PreviewProps } from './preview'

function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('Cancelled', 'AbortError'))
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('Cancelled', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, ms)
    signal.addEventListener('abort', abort, { once: true })
  })
}
function LauncherIcon({
  state = 'idle',
  custom = false,
}: {
  state?: FloatingChatbotLauncherState
  custom?: boolean
}) {
  const c = useFloatingChatbot()
  const Icon = {
    idle: custom ? Sparkles : MessageCircle,
    yes: Check,
    no: X,
    warning: TriangleAlert,
    loading: LoaderCircle,
    waiting: PencilLine,
  }[state]
  return (
    <span
      className={`grid size-full place-content-center bg-primary text-primary-foreground shadow-lg ${custom ? 'rounded-2xl' : 'rounded-full'}`}
    >
      <Icon className={`size-7 ${state === 'loading' && c.motionAllowed ? 'animate-spin' : ''}`} />
    </span>
  )
}
export default function FloatingChatbotPreview({ config: v, onEvent }: PreviewProps) {
  const [messages, setMessages] = React.useState<FloatingChatbotMessage[]>([]),
    attempts = React.useRef(0)
  const [file, setFile] = React.useState<File | null>(null),
    [image, setImage] = React.useState('')
  React.useEffect(() => {
    if (!file) {
      setImage('')
      return
    }
    const url = URL.createObjectURL(file)
    setImage(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const suggestions = parseData(v, 'suggestions', [
    'What can you help with?',
    'How do I get started?',
  ])
  if (!Array.isArray(suggestions) || suggestions.some((item) => typeof item !== 'string'))
    return <p role="alert">Suggestions must be an array of text strings.</p>
  const emit = (type: string, value: unknown) => onEvent({ type, value, time: Date.now() })
  const defaultAnimation = v.launcherContent === 'GIF mascot'
  const assetBase = `${import.meta.env.BASE_URL}animations/`
  const stateContent = (state: FloatingChatbotLauncherState) =>
    defaultAnimation ? (
      <FloatingChatbotImage
        src={`${assetBase}ai-robo-${state}.gif`}
        staticSrc={`${assetBase}ai-robo-${state}.png`}
      />
    ) : (
      <LauncherIcon state={state} custom={v.launcherContent === 'Custom component'} />
    )
  const customImage = image || String(v.imageSrc || '')
  const launcher = customImage ? (
    <FloatingChatbotImage
      src={customImage}
      staticSrc={String(v.staticImageSrc || '') || undefined}
    />
  ) : defaultAnimation ? (
    stateContent('idle')
  ) : v.launcherContent === 'SVG mascot' ? (
    <FloatingChatbotMascot className="size-full" />
  ) : v.launcherContent === 'Image URL' ? (
    <LauncherIcon />
  ) : v.launcherContent === 'Custom component' ? (
    <LauncherIcon custom />
  ) : undefined
  return (
    <div className="w-full space-y-3">
      <div
        className="relative h-[700px] w-full overflow-hidden rounded-2xl border bg-background"
        data-slot="chatbot-preview-page"
      >
        <div className="flex items-center justify-between border-b px-5 py-4">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <Layers className="size-5 text-primary" />
            Studio
          </span>
          <span className="text-[10px] text-muted-foreground">Your workspace</span>
        </div>
        <div className="bg-linear-to-b from-primary/5 to-transparent px-6 pb-12 pt-10">
          <span className="text-[10px] uppercase tracking-widest text-primary">
            A little help nearby
          </span>
          <h3 className="mt-3 max-w-xs text-3xl font-semibold tracking-tight">
            Good ideas start with a conversation.
          </h3>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Your assistant is just a click away. Try its launcher, ask a question, then minimize and
            return.
          </p>
          <div className="mt-8 grid gap-3">
            <div className="h-24 rounded-xl border bg-background/80 p-4">
              <div className="h-2 w-1/2 rounded bg-muted" />
              <div className="mt-3 h-2 w-3/4 rounded bg-muted/60" />
            </div>
            <div className="h-24 rounded-xl border bg-background/80 p-4">
              <div className="h-2 w-1/3 rounded bg-muted" />
              <div className="mt-3 h-2 w-2/3 rounded bg-muted/60" />
            </div>
          </div>
        </div>
        <FloatingChatbot
          position="absolute"
          title={String(v.title)}
          description={String(v.description)}
          defaultOpen={!!v.open}
          launcher={launcher}
          launcherSize={Number(v.launcherSize)}
          launcherState={v.launcherState as FloatingChatbotLauncherState | 'auto'}
          yesState={v.yesState ? stateContent('yes') : undefined}
          noState={v.noState ? stateContent('no') : undefined}
          loadingState={v.loadingState ? stateContent('loading') : undefined}
          waitingState={v.waitingState ? stateContent('waiting') : undefined}
          warningState={v.warningState ? stateContent('warning') : undefined}
          motion={v.motion as 'system' | 'full' | 'none'}
          greeting={v.greeting ? String(v.greetingText) : undefined}
          greetingAnimation={v.greetingAnimation as 'none' | 'typewriter'}
          greetingCharactersPerSecond={Number(v.greetingSpeed)}
          greetingLoopInterval={Number(v.greetingInterval) * 1000}
          side={v.side as 'left' | 'right'}
          width={Number(v.width)}
          height={Number(v.height)}
          offset={Number(v.offset)}
          disabled={!!v.disabled}
          unreadCount={v.unread ? Number(v.unread) : undefined}
          placeholder={String(v.placeholder)}
          maxLength={Number(v.maxLength)}
          suggestions={suggestions}
          footer={v.footer ? 'Local demo · responses are simulated' : undefined}
          dismissOnOutsideClick={!!v.outside}
          messages={messages}
          onMessagesChange={(next) => {
            setMessages(next)
            emit(
              'messages',
              next.map(({ id, role, status }) => ({ id, role, status })),
            )
          }}
          onOpenChange={(open) => emit('open', open)}
          onError={(error) => emit('error', error.message)}
          onSendMessage={
            v.connected
              ? async (text, { signal }) => {
                  emit('send', text)
                  attempts.current++
                  await delay(Number(v.delay), signal)
                  if (v.failure && attempts.current === 1)
                    throw new Error('The local demo failed once. Try Retry to continue.')
                  const reply = `Hi! This is a simulated reply to “${text}”.\n\nYou can customize the launcher, colors, messages and behavior. Connect onSendMessage to your own server for real AI responses.`
                  if (!v.streaming) return reply
                  return (async function* () {
                    for (let index = 0; index < reply.length; index += 22) {
                      await delay(65, signal)
                      yield reply.slice(index, index + 22)
                    }
                  })()
                }
              : undefined
          }
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded-md border px-3 py-2 text-xs hover:bg-muted">
          Try your own mascot
          <input
            type="file"
            accept="image/png,image/webp,image/gif,image/svg+xml,image/avif"
            className="sr-only"
            onChange={(event) => {
              const next = event.target.files?.[0]
              event.target.value = ''
              if (next) {
                setFile(next)
                emit('local-mascot', next.name)
              }
            }}
          />
        </label>
        {file && (
          <Button type="button" size="sm" variant="ghost" onClick={() => setFile(null)}>
            Reset mascot
          </Button>
        )}
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-muted-foreground">
          Local simulation. Mascot files stay in this browser; real AI requests and storage come
          from your callbacks. Uploads replace the default launcher; turn off a state visual to try
          its fallback.
        </p>
      </div>
      {defaultAnimation && (
        <>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Cropped state animations adapted from{' '}
            <a
              href="https://lottiefiles.com/free-animation/ai-robo-ldhczFXzZC"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2"
            >
              AI robo by Maxence Chanel on LottieFiles
            </a>{' '}
            ·{' '}
            <a
              href={`${import.meta.env.BASE_URL}LICENSES/lottie-simple.txt`}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2"
            >
              Lottie Simple License
            </a>
            . Only the active state clip loads. Loading uses the creator's thinking segment; typing
            uses the jump segment.
          </p>
          <details className="rounded-lg border p-3 text-xs text-muted-foreground">
            <summary className="cursor-pointer font-medium text-foreground">
              Download cropped state clips and still images
            </summary>
            <p className="mt-3 leading-relaxed">
              Keep the Lottie Simple License with your copies. Idle, loading and waiting loop; yes,
              no and warning play once and hold their last frame. Your application decides when to
              return to automatic state.
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {(['idle', 'yes', 'no', 'loading', 'waiting', 'warning'] as const).map((state) => (
                <li key={state} className="flex items-center gap-3">
                  <span className="min-w-16 capitalize">{state}</span>
                  <a
                    href={`${assetBase}ai-robo-${state}.gif`}
                    download
                    className="underline underline-offset-2"
                  >
                    GIF
                  </a>
                  <a
                    href={`${assetBase}ai-robo-${state}.png`}
                    download
                    className="underline underline-offset-2"
                  >
                    Still image
                  </a>
                </li>
              ))}
            </ul>
            <a
              href={`${assetBase}ai-robo-states.json`}
              className="mt-3 inline-block underline underline-offset-2"
              target="_blank"
              rel="noreferrer"
            >
              Source markers, crop bounds and timing
            </a>
          </details>
        </>
      )}
    </div>
  )
}
