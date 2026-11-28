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
  ExternalLink,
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
import type { PreviewProps } from './preview'
import type { ButtonGroupProps } from '@/components/ui/button-group'
import type { MessageProps } from '@/components/ui/message-layout'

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
export default function CompositionPreview(props: PreviewProps) {
  switch (props.id) {
    case 'button-group':
      return <Actions {...props} />
    case 'message-layout':
      return <Messages {...props} />
    case 'context-menu':
      return <Context {...props} />
    default:
      return null
  }
}
