import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { checkPassword, PASSWORD_REQUIREMENTS } from '@/utils/password'

const RULES = [
  { key: 'minLength', label: `${PASSWORD_REQUIREMENTS.minLength} or more characters` },
  { key: 'hasNumber', label: 'A number' },
  { key: 'hasUppercase', label: 'An uppercase letter' },
  { key: 'hasLowercase', label: 'A lowercase letter' },
] as const

// always shown, so typing the first letter doesn't push the form down
export const PasswordRequirements = ({ password }: { password: string }) => {
  const meets = checkPassword(password)

  return (
    <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
      {RULES.map(({ key, label }) => (
        <li key={key} className={cn('flex items-center gap-1.5', meets[key] ? 'text-success-fg' : 'text-muted-foreground')}>
          <span
            className={cn('grid size-4 shrink-0 place-items-center rounded-full border', meets[key] ? 'border-success' : 'border-input')}
          >
            {meets[key] && <Check className="size-3" aria-hidden />}
          </span>
          {label}
          {meets[key] && <span className="sr-only">, done</span>}
        </li>
      ))}
    </ul>
  )
}
