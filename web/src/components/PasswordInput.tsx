import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface PasswordInputProps extends Omit<ComponentProps<typeof Input>, 'type'> {
  id: string
  label: string
  autoComplete: 'current-password' | 'new-password'
}

export const PasswordInput = ({ id, label, className, disabled, ...props }: PasswordInputProps) => {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <div>
      <Label htmlFor={id} className="mb-2">
        {label}
      </Label>
      <div className="relative">
        <Input id={id} type={visible ? 'text' : 'password'} className={cn('pr-12', className)} disabled={disabled} {...props} />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          disabled={disabled}
        >
          <Icon className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  )
}
