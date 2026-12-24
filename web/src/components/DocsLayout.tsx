import { useEffect, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { usePageTitle } from '@/hooks/use-page-title'
import { SITE_BAND_SMALL, SITE_COLUMN, SITE_HEADING, SITE_OPENING } from '@/lib/site'
import { cn } from '@/lib/utils'
import { SiteFooter } from '@/components/site/SiteFooter'
import { SiteHeader } from '@/components/site/SiteHeader'

export interface DocsSection {
  id: string
  title: string
  content: ReactNode
}

interface DocsLayoutProps {
  title: string
  // a sentence only where the title doesn't already say it, or the date a policy took effect
  summary?: string
  sections: readonly DocsSection[]
}

// how far down the window a section's heading is when it becomes the current one
const CURRENT_SECTION_MARGIN = '-20% 0px -70% 0px'

const useCurrentSection = (sections: readonly DocsSection[]) => {
  const [current, setCurrent] = useState(sections[0]?.id)
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((entry) => entry.isIntersecting)
        if (entered) setCurrent(entered.target.id)
      },
      { rootMargin: CURRENT_SECTION_MARGIN },
    )
    for (const { id } of sections) {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [sections])
  return current
}

// running text on these pages is styled here once, so the pages hold only words
const PROSE = [
  'space-y-4 leading-relaxed text-muted-foreground',
  '[&_h3]:pt-2 [&_h3]:font-semibold [&_h3]:text-foreground',
  '[&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5',
  '[&_table]:w-full [&_table]:text-sm [&_tr]:border-b [&_tr]:border-border [&_th]:py-2 [&_th]:pr-4 [&_th]:text-left',
  '[&_th]:font-medium [&_th]:text-foreground [&_td]:py-2 [&_td]:pr-4 [&_td]:align-top',
  '[&_a:not([data-slot=button])]:font-medium [&_a:not([data-slot=button])]:text-foreground [&_a:not([data-slot=button])]:underline',
  '[&_a:not([data-slot=button])]:underline-offset-4 [&_strong]:font-semibold [&_strong]:text-foreground',
].join(' ')

export const DocsLayout = ({ title, summary, sections }: DocsLayoutProps) => {
  usePageTitle(title)
  const current = useCurrentSection(sections)

  // the page draws after the browser has already looked for the address's section
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
  }, [])

  const contents = (
    <ul>
      {sections.map((section) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            aria-current={section.id === current ? 'location' : undefined}
            className={cn(
              'block rounded-md px-3 py-1.5 text-sm transition-colors',
              section.id === current ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {section.title}
          </a>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="flex min-h-screen flex-col bg-card">
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <div className={SITE_OPENING}>
          <div className={cn(SITE_COLUMN, SITE_BAND_SMALL)}>
            <h1 className={SITE_HEADING}>{title}</h1>
            {summary && <p className="mt-3 max-w-2xl text-muted-foreground">{summary}</p>}
          </div>
        </div>

        <div className={cn(SITE_COLUMN, SITE_BAND_SMALL, 'grid flex-1 gap-8 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-14')}>
          <nav aria-label="On this page" className="md:sticky md:top-24 md:max-h-[calc(100vh-8rem)] md:self-start md:overflow-y-auto">
            <details className="group rounded-lg border border-border md:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-foreground">
                On this page
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="border-t border-border p-2">{contents}</div>
            </details>
            <div className="hidden md:block">{contents}</div>
          </nav>

          <div className="min-w-0 max-w-3xl divide-y divide-border">
            {sections.map(({ id, title: heading, content }) => (
              <section key={id} id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-20 py-10 first:pt-0 last:pb-0">
                <h2 id={`${id}-heading`} className="mb-4 text-xl font-semibold tracking-tight text-foreground md:text-2xl">
                  {heading}
                </h2>
                <div className={PROSE}>{content}</div>
              </section>
            ))}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
