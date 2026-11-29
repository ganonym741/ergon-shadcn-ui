import * as React from 'react'
import {
  Archive,
  Copy,
  Download,
  MoreHorizontal,
  Minus,
  Plus,
  Send,
  Sparkles,
  Folder,
  Search,
  Check,
  Terminal,
  FileText,
  ExternalLink,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from '@/components/ui/button-group'
import {
  Message,
  MessageGroup,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  MessageBubble,
  MessageFooter,
} from '@/components/ui/message-layout'
import * as Menu from '@/components/ui/context-menu'
import * as Dropdown from '@/components/ui/dropdown-menu'
import * as Trace from '@/components/ui/trace'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
  useResizableGroupRef,
  useResizablePanelRef,
} from '@/components/ui/resizable'
import type { PreviewProps } from './preview'
import type { ButtonGroupProps } from '@/components/ui/button-group'
import type { MessageProps } from '@/components/ui/message-layout'
import type { TraceLineProps } from '@/components/ui/trace'
const TraceStreamPreview = React.lazy(() => import('./trace-stream-preview'))

function Actions({ config: v, onEvent }: PreviewProps) {
  const [quantity, setQuantity] = React.useState(2),
    [text, setText] = React.useState(''),
    [result, setResult] = React.useState('Choose an action')
  const act = (action: string) => {
    setResult(action)
    onEvent({ type: 'action', value: action, time: Date.now() })
  }
  const button = {
    variant: v.buttonVariant as React.ComponentProps<typeof Button>['variant'],
    size: v.size as React.ComponentProps<typeof Button>['size'],
    disabled: !!v.disabled,
  }
  return (
    <div className="mx-auto w-full max-w-xl space-y-6">
      <div className="flex min-h-40 items-center justify-center overflow-x-auto p-1">
        <ButtonGroup
          aria-label="Workspace actions"
          orientation={v.orientation as ButtonGroupProps['orientation']}
          variant={v.variant as ButtonGroupProps['variant']}
        >
          {v.example === 'quantity' ? (
            <>
              <Button
                {...button}
                aria-label="Decrease quantity"
                disabled={!!v.disabled || quantity === 0}
                onClick={() => {
                  setQuantity(quantity - 1)
                  act('Quantity decreased')
                }}
              >
                <Minus />
              </Button>
              <ButtonGroupText aria-live="polite">{quantity}</ButtonGroupText>
              <Button
                {...button}
                aria-label="Increase quantity"
                onClick={() => {
                  setQuantity(quantity + 1)
                  act('Quantity increased')
                }}
              >
                <Plus />
              </Button>
            </>
          ) : v.example === 'input' ? (
            <>
              <ButtonGroupText>https://</ButtonGroupText>
              <Input
                className="w-36 sm:w-48"
                aria-label="Workspace address"
                placeholder="your-workspace"
                disabled={!!v.disabled}
                value={text}
                onValueChange={setText}
              />
              <Button
                {...button}
                onClick={() => act(text ? `Opened ${text}` : 'Enter a workspace address')}
              >
                {v.icons && <ExternalLink />}Open
              </Button>
            </>
          ) : v.example === 'split' ? (
            <>
              <Button {...button} onClick={() => act('Download started')}>
                {v.icons && <Download />}Export
              </Button>
              <ButtonGroupSeparator
                orientation={v.orientation === 'vertical' ? 'horizontal' : 'vertical'}
              />
              <Dropdown.DropdownMenu>
                <Dropdown.DropdownMenuTrigger asChild>
                  <Button {...button} aria-label="Export options">
                    <MoreHorizontal />
                  </Button>
                </Dropdown.DropdownMenuTrigger>
                <Dropdown.DropdownMenuContent align="end">
                  <Dropdown.DropdownMenuItem onSelect={() => act('Exported PDF')}>
                    Export PDF
                  </Dropdown.DropdownMenuItem>
                  <Dropdown.DropdownMenuItem onSelect={() => act('Exported CSV')}>
                    Export CSV
                  </Dropdown.DropdownMenuItem>
                </Dropdown.DropdownMenuContent>
              </Dropdown.DropdownMenu>
            </>
          ) : (
            <>
              <Button {...button} onClick={() => act('Archived project')}>
                {v.icons && <Archive />}Archive
              </Button>
              <Button {...button} onClick={() => act('Duplicated project')}>
                {v.icons && <Copy />}Copy
              </Button>
              <Button {...button} onClick={() => act('Shared project')}>
                {v.icons && <Send />}Share
              </Button>
            </>
          )}
        </ButtonGroup>
      </div>
      <p role="status" className="text-center text-xs text-muted-foreground">
        {result}
      </p>
      <p className="text-xs text-muted-foreground">
        Tab moves between actions. Buttons keep their own behavior; use Toggle Group for selectable
        options.
      </p>
    </div>
  )
}
function Messages({ config: v, onEvent }: PreviewProps) {
  const [draft, setDraft] = React.useState(''),
    [replies, setReplies] = React.useState<string[]>([]),
    [notice, setNotice] = React.useState('')
  const row = (text: string, outgoing = false, showAvatar = true) => (
    <Message
      align={outgoing ? (v.align as MessageProps['align']) : 'start'}
      variant={outgoing ? (v.variant as MessageProps['variant']) : 'soft'}
      density={v.density as MessageProps['density']}
      aria-label={outgoing ? 'Your message' : 'Message from Nora'}
    >
      {v.avatar && (
        <MessageAvatar
          aria-label={showAvatar ? (outgoing ? 'You' : 'Nora') : undefined}
          aria-hidden={!showAvatar || undefined}
          className={!showAvatar ? 'invisible' : undefined}
        >
          {outgoing ? 'ME' : <Sparkles />}
        </MessageAvatar>
      )}
      <MessageContent>
        {v.header && (
          <MessageHeader>
            <span className="font-medium">{outgoing ? 'You' : 'Nora'}</span>
            <time dateTime="2026-11-27T09:41:00+07:00">09:41</time>
          </MessageHeader>
        )}
        <MessageBubble>{text}</MessageBubble>
        {v.footer && (
          <MessageFooter>
            {outgoing ? (
              'Delivered'
            ) : (
              <>
                <span>Workspace assistant</span>
                <button
                  type="button"
                  className="rounded px-1 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => {
                    setNotice('Thanks for your feedback.')
                    onEvent({ type: 'feedback', value: 'helpful', time: Date.now() })
                  }}
                >
                  Helpful
                </button>
              </>
            )}
          </MessageFooter>
        )}
      </MessageContent>
    </Message>
  )
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <MessageGroup aria-label="Workspace conversation">
        {row(String(v.incoming))}
        {v.grouped && row('I also saved a copy for the team.', false, false)}
        {row(String(v.outgoing), true)}
        {replies.map((text, i) => (
          <React.Fragment key={i}>{row(text, true)}</React.Fragment>
        ))}
      </MessageGroup>
      {v.composer && (
        <form
          className="flex gap-2 border-t pt-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!draft.trim()) return
            setReplies([...replies, draft.trim()])
            setDraft('')
            onEvent({ type: 'send', value: draft.trim(), time: Date.now() })
          }}
        >
          <Input
            aria-label="Reply message"
            placeholder="Write a reply…"
            value={draft}
            onValueChange={setDraft}
          />
          <Button type="submit" aria-label="Send reply" disabled={!draft.trim()}>
            <Send />
          </Button>
        </form>
      )}
      {notice && (
        <p role="status" className="text-xs text-muted-foreground">
          {notice}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Local conversation example. Your application supplies delivery, timestamps and persistence.
      </p>
    </div>
  )
}
function Context({ config: v, onEvent }: PreviewProps) {
  const [checked, setChecked] = React.useState(true),
    [view, setView] = React.useState('comfortable'),
    [action, setAction] = React.useState('No action selected')
  const select = (value: string) => {
    setAction(value)
    onEvent({ type: 'select', value, time: Date.now() })
  }
  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      <Menu.ContextMenu
        onOpenChange={(open) => onEvent({ type: 'open', value: open, time: Date.now() })}
      >
        <Menu.ContextMenuTrigger
          disabled={!!v.disabled}
          className="flex min-h-60 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed bg-muted/20 p-8 text-center"
        >
          <span className="grid size-12 place-items-center rounded-2xl border bg-background">
            <Folder className="size-5 text-primary" />
          </span>
          <span className="font-semibold">{String(v.label)}</span>
          <span className="text-xs text-muted-foreground">
            Right click, long press, or focus and press Shift + F10.
          </span>
        </Menu.ContextMenuTrigger>
        <Menu.ContextMenuContent>
          <Menu.ContextMenuLabel>Project actions</Menu.ContextMenuLabel>
          <Menu.ContextMenuGroup>
            <Menu.ContextMenuItem onSelect={() => select('Opened project')}>
              <Folder />
              Open{v.shortcuts && <Menu.ContextMenuShortcut>↵</Menu.ContextMenuShortcut>}
            </Menu.ContextMenuItem>
            <Menu.ContextMenuItem
              disabled={!!v.disabledItem}
              onSelect={() => select('Duplicated project')}
            >
              <Copy />
              Duplicate{v.shortcuts && <Menu.ContextMenuShortcut>⌘D</Menu.ContextMenuShortcut>}
            </Menu.ContextMenuItem>
          </Menu.ContextMenuGroup>
          {v.nested && (
            <Menu.ContextMenuSub>
              <Menu.ContextMenuSubTrigger>
                <Download />
                Export
              </Menu.ContextMenuSubTrigger>
              <Menu.ContextMenuSubContent>
                <Menu.ContextMenuItem onSelect={() => select('Exported PDF')}>
                  PDF document
                </Menu.ContextMenuItem>
                <Menu.ContextMenuItem onSelect={() => select('Exported image')}>
                  Image
                </Menu.ContextMenuItem>
              </Menu.ContextMenuSubContent>
            </Menu.ContextMenuSub>
          )}
          {v.checkbox && (
            <>
              <Menu.ContextMenuSeparator />
              <Menu.ContextMenuCheckboxItem
                checked={checked}
                onCheckedChange={(value) => {
                  setChecked(value === true)
                  select(`Grid ${value ? 'on' : 'off'}`)
                }}
              >
                Show grid
              </Menu.ContextMenuCheckboxItem>
            </>
          )}
          {v.radio && (
            <>
              <Menu.ContextMenuSeparator />
              <Menu.ContextMenuLabel inset>Density</Menu.ContextMenuLabel>
              <Menu.ContextMenuRadioGroup
                value={view}
                onValueChange={(value) => {
                  setView(value)
                  select(`Density: ${value}`)
                }}
              >
                <Menu.ContextMenuRadioItem value="comfortable">
                  Comfortable
                </Menu.ContextMenuRadioItem>
                <Menu.ContextMenuRadioItem value="compact">Compact</Menu.ContextMenuRadioItem>
              </Menu.ContextMenuRadioGroup>
            </>
          )}
          {v.destructive && (
            <>
              <Menu.ContextMenuSeparator />
              <Menu.ContextMenuItem
                variant="destructive"
                onSelect={() => select('Archive requested (example only)')}
              >
                <Archive />
                Archive project
              </Menu.ContextMenuItem>
            </>
          )}
        </Menu.ContextMenuContent>
      </Menu.ContextMenu>
      <p role="status" className="text-xs text-muted-foreground">
        {action} · Grid {checked ? 'on' : 'off'} · {view}
      </p>
      <p className="text-xs text-muted-foreground">
        Shortcut labels are hints. Register shortcuts in your application.
      </p>
    </div>
  )
}
function Resize({ config: v, onEvent }: PreviewProps) {
  const group = useResizableGroupRef(),
    sidebar = useResizablePanelRef(),
    [layout, setLayout] = React.useState(''),
    [collapsed, setCollapsed] = React.useState(false)
  const vertical = v.orientation === 'vertical'
  const pane = (title: string, detail: string) => (
    <div className="flex h-full min-h-0 min-w-0 flex-col items-center justify-center gap-2 overflow-auto p-4 text-center">
      <Folder className="size-5 shrink-0 text-primary" />
      <strong className="text-sm">{title}</strong>
      <span className="text-xs text-muted-foreground">{detail}</span>
    </div>
  )
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!!v.disabled}
          onClick={() =>
            group.current?.setLayout({ sidebar: Number(v.first), main: 100 - Number(v.first) })
          }
        >
          <RotateCcw />
          Reset layout
        </Button>
        {v.collapsible && (
          <Button
            variant="outline"
            size="sm"
            disabled={!!v.disabled}
            onClick={() => {
              if (sidebar.current?.isCollapsed()) sidebar.current.expand()
              else sidebar.current?.collapse()
            }}
          >
            {collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          </Button>
        )}
      </div>
      <div className="h-80">
        <ResizablePanelGroup
          key={JSON.stringify(v)}
          id="workspace-layout"
          groupRef={group}
          orientation={vertical ? 'vertical' : 'horizontal'}
          resizePreviewMode={v.preview as 'panel' | 'separator'}
          disabled={!!v.disabled}
          storageKey={v.persist ? `ergonui-resizable-demo-${v.orientation}-${v.nested}` : undefined}
          className="rounded-xl border bg-background"
          onLayoutChanged={(next) => {
            setLayout(`${Math.round(next.sidebar)}% / ${Math.round(next.main)}%`)
            onEvent({ type: 'layout', value: next, time: Date.now() })
          }}
        >
          <ResizablePanel
            id="sidebar"
            panelRef={sidebar}
            defaultSize={`${v.first}%`}
            minSize={`${v.minimum}%`}
            maxSize={`${v.maximum}%`}
            collapsible={!!v.collapsible}
            collapsedSize="0%"
            onResize={(size) => setCollapsed(size.asPercentage === 0)}
            className="bg-muted/30"
          >
            {pane('Library', 'Navigation and saved views')}
          </ResizablePanel>
          <ResizableHandle withHandle={!!v.handle} aria-label="Resize sidebar" />
          <ResizablePanel id="main" minSize="20%">
            {v.nested ? (
              <ResizablePanelGroup
                orientation={vertical ? 'horizontal' : 'vertical'}
                disabled={!!v.disabled}
              >
                <ResizablePanel id="editor" defaultSize="60%" minSize="20%">
                  {pane('Editor', 'Your content, with room to breathe')}
                </ResizablePanel>
                <ResizableHandle withHandle={!!v.handle} aria-label="Resize editor" />
                <ResizablePanel id="inspector" minSize="20%">
                  {pane('Inspector', 'Details stay close')}
                </ResizablePanel>
              </ResizablePanelGroup>
            ) : (
              pane('Workspace', 'Drag the divider or focus it and use arrow keys.')
            )}
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <p role="status" className="text-xs tabular-nums text-muted-foreground">
        Layout: {layout || `${v.first}% / ${100 - Number(v.first)}%`}
      </p>
      <p className="text-xs text-muted-foreground">
        Stable panel IDs support saved layouts. Arrow keys resize; Home/End move to a limit; Enter
        toggles a collapsible panel.
      </p>
    </div>
  )
}
function Activity({ config: v, onEvent }: PreviewProps) {
  const [open, setOpen] = React.useState(!!v.expanded),
    [phase, setPhase] = React.useState(0)
  React.useEffect(() => {
    if (phase < 1 || phase > 2) return
    const timer = setTimeout(() => setPhase(phase + 1), 900)
    return () => clearTimeout(timer)
  }, [phase])
  const running = phase === 1 || phase === 2,
    status = running ? 'running' : phase === 3 ? 'success' : (v.status as TraceLineProps['status'])
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Simulated application activity</p>
        <div className="flex gap-2">
          {v.controlled && (
            <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>
              {open ? 'Collapse summary' : 'Expand summary'}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={running}
            onClick={() => {
              setPhase(1)
              setOpen(true)
              onEvent({ type: 'replay', value: 'started', time: Date.now() })
            }}
          >
            <RotateCcw />
            Replay
          </Button>
        </div>
      </div>
      <Trace.Trace density={v.density as 'comfortable' | 'compact'} connected={!!v.connected}>
        <Trace.TraceCollapsible
          open={v.controlled ? open : undefined}
          defaultOpen={!!v.expanded}
          disabled={!!v.disabled}
          onOpenChange={(next) => {
            setOpen(next)
            onEvent({ type: 'expand', value: next, time: Date.now() })
          }}
        >
          <Trace.TraceCollapsibleTrigger>
            <Trace.TraceLine status={status}>
              <Trace.TraceIcon>
                <Sparkles />
              </Trace.TraceIcon>
              <Trace.TraceTitle>
                {running
                  ? 'Preparing the workspace'
                  : status === 'error'
                    ? 'Failed to prepare the workspace'
                    : String(v.title)}
              </Trace.TraceTitle>
              <Trace.TraceDescription>{running ? 'In progress' : '1.8s'}</Trace.TraceDescription>
            </Trace.TraceLine>
          </Trace.TraceCollapsibleTrigger>
          <Trace.TraceCollapsibleContent keepMounted={!!v.keepMounted}>
            <p className="mb-3">Published progress summaries from your application appear here.</p>
            {v.nested && (
              <Trace.Trace connected>
                <Trace.TraceLine status={phase === 1 ? 'running' : 'success'}>
                  <Trace.TraceIcon>
                    <Search />
                  </Trace.TraceIcon>
                  <Trace.TraceTitle>
                    {phase === 1 ? 'Finding workspace settings' : 'Found workspace settings'}
                  </Trace.TraceTitle>
                  <Trace.TraceDescription>3 files</Trace.TraceDescription>
                </Trace.TraceLine>
                <Trace.TraceCollapsible defaultOpen>
                  <Trace.TraceCollapsibleTrigger>
                    <Trace.TraceLine status={phase === 2 ? 'running' : 'success'}>
                      <Trace.TraceIcon>
                        <Terminal />
                      </Trace.TraceIcon>
                      <Trace.TraceTitle>
                        {phase === 2 ? 'Checking configuration' : 'Checked configuration'}
                      </Trace.TraceTitle>
                    </Trace.TraceLine>
                  </Trace.TraceCollapsibleTrigger>
                  <Trace.TraceCollapsibleContent keepMounted={!!v.keepMounted}>
                    <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-3 text-xs text-foreground">
                      {'Configuration valid\nTheme tokens ready\nNo changes required'}
                    </pre>
                  </Trace.TraceCollapsibleContent>
                </Trace.TraceCollapsible>
              </Trace.Trace>
            )}
          </Trace.TraceCollapsibleContent>
        </Trace.TraceCollapsible>
        {v.sources && (
          <Trace.TraceCollapsible>
            <Trace.TraceCollapsibleTrigger>
              <Trace.TraceLine>
                <Trace.TraceIcon>
                  <FileText />
                </Trace.TraceIcon>
                <Trace.TraceTitle>Used workspace documentation</Trace.TraceTitle>
                <Trace.TraceDescription>1 source</Trace.TraceDescription>
              </Trace.TraceLine>
            </Trace.TraceCollapsibleTrigger>
            <Trace.TraceCollapsibleContent>
              <Trace.Trace>
                <a href="#/docs/theming">
                  <Trace.TraceLine>
                    <Trace.TraceIcon>
                      <ExternalLink />
                    </Trace.TraceIcon>
                    <Trace.TraceTitle>Read the theming guide</Trace.TraceTitle>
                  </Trace.TraceLine>
                </a>
              </Trace.Trace>
            </Trace.TraceCollapsibleContent>
          </Trace.TraceCollapsible>
        )}
        {v.dialog && (
          <Dialog>
            <DialogTrigger asChild>
              <button
                type="button"
                className="w-full rounded-lg outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Trace.TraceLine>
                  <Trace.TraceIcon>
                    <Check />
                  </Trace.TraceIcon>
                  <Trace.TraceTitle>View the preparation result</Trace.TraceTitle>
                  <Trace.TraceDescription>Details</Trace.TraceDescription>
                </Trace.TraceLine>
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Workspace ready</DialogTitle>
                <DialogDescription>
                  This local example checked configuration and prepared the theme. Your application
                  supplies real activity events.
                </DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        )}
      </Trace.Trace>
    </div>
  )
}
export default function CompositionPreview(props: PreviewProps) {
  switch (props.id) {
    case 'button-group':
      return <Actions {...props} />
    case 'message-layout':
      return <Messages {...props} />
    case 'context-menu':
      return <Context {...props} />
    case 'resizable':
      return <Resize {...props} />
    case 'trace':
      return props.config.example === 'activity' ? (
        <Activity {...props} />
      ) : (
        <TraceStreamPreview {...props} />
      )
    default:
      return null
  }
}
