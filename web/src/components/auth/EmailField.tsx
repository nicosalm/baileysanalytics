import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const EmailField = (props: Omit<ComponentProps<typeof Input>, 'id' | 'type'>) => (
  <div>
    <Label htmlFor="email" className="mb-2">
      Email
    </Label>
    <Input id="email" type="email" autoComplete="email" placeholder="name@example.com" className="h-11" required {...props} />
  </div>
)
