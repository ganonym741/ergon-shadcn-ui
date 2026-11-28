import * as React from 'react'
import {
  Archive,
  Copy,
  Download,
  MoreHorizontal,
  Minus,
  Plus,
  Send,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from '@/components/ui/button-group'
import * as Dropdown from '@/components/ui/dropdown-menu'
import type { PreviewProps } from './preview'
import type { ButtonGroupProps } from '@/components/ui/button-group'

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
export default function CompositionPreview(props: PreviewProps) {
  switch (props.id) {
    case 'button-group':
      return <Actions {...props} />
    default:
      return null
  }
}
