interface FigureTooltipProps {
  label: string
  figures: { name: string; value: string }[]
}

// what a chart shows for one point, as names and values
export const FigureTooltip = ({ label, figures }: FigureTooltipProps) => (
  <div className="rounded-lg border border-border bg-card p-3 text-xs shadow-lg">
    <p className="mb-2 text-sm font-semibold">{label}</p>
    <dl className="space-y-1">
      {figures.map(({ name, value }) => (
        <div key={name} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{name}</dt>
          <dd className="font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  </div>
)
