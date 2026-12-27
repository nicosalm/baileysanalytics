import { lazy, Suspense } from 'react'
import { LoadingState } from '@/components/LoadingState'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useViewParam } from '@/hooks/use-view-param'
import { GuestsTab } from './GuestsTab'

const CanceledTab = lazy(() => import('./CanceledTab').then((m) => ({ default: m.CanceledTab })))
const InquiriesTab = lazy(() => import('./InquiriesTab').then((m) => ({ default: m.InquiriesTab })))

const VIEWS = ['guests', 'canceled', 'inquiries'] as const

export const GuestsDashboard = () => {
  const [view, setView] = useViewParam(VIEWS)

  return (
    <Tabs value={view} onValueChange={setView} className="gap-6">
      <TabsList className="w-full sm:w-fit">
        <TabsTrigger value="guests">Guests</TabsTrigger>
        <TabsTrigger value="canceled">Canceled</TabsTrigger>
        <TabsTrigger value="inquiries">Inquiries</TabsTrigger>
      </TabsList>
      <TabsContent value="guests">
        <GuestsTab />
      </TabsContent>
      <TabsContent value="canceled">
        <Suspense fallback={<LoadingState />}>
          <CanceledTab />
        </Suspense>
      </TabsContent>
      <TabsContent value="inquiries">
        <Suspense fallback={<LoadingState />}>
          <InquiriesTab />
        </Suspense>
      </TabsContent>
    </Tabs>
  )
}
