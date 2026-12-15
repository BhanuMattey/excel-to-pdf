import { Badge } from '@/components/reui/badge'

export type StatusTone = 'success' | 'danger' | 'pending' | 'neutral'

const VARIANT = {
  success: 'success-light',
  danger: 'destructive-light',
  pending: 'warning-light',
  neutral: 'secondary',
} as const

// Status as a word with a dot (CLAUDE.md: never colour alone), on ReUI's badge.
const StatusBadge = ({ tone, children }: { tone: StatusTone; children: string }) => (
  <Badge variant={VARIANT[tone]} size="xl" radius="full" className="gap-1.5 px-2.5 font-medium">
    <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
    {children}
  </Badge>
)

export default StatusBadge
