import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  label: string
  className?: string
}

export const SearchInput = ({ value, onChange, label, className }: SearchInputProps) => (
  <div className={cn('relative', className)}>
    <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
    <Input
      type="search"
      placeholder="Search"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 pl-8"
    />
  </div>
)
