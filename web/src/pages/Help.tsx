import { DocsLayout, type DocsSection } from '@/components/DocsLayout'
import { QuestionList } from '@/components/site/QuestionList'
import { Button } from '@/components/ui/button'
import { QUESTION_GROUPS } from '@/lib/questions'
import { STATUS_URL, SUPPORT_EMAIL } from '@/lib/site'

const SECTIONS: readonly DocsSection[] = [
  ...QUESTION_GROUPS.map(({ id, title, questions }) => ({ id, title, content: <QuestionList questions={questions} /> })),
  {
    id: 'contact',
    title: 'Contact us',
    content: (
      <>
        <p>
          If you can't find your answer, email us at {SUPPORT_EMAIL}. We also want to hear what is missing or confusing. We read every
          message.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <a href={`mailto:${SUPPORT_EMAIL}`}>Email support</a>
          </Button>
          <Button asChild variant="outline">
            <a href={STATUS_URL} target="_blank" rel="noopener noreferrer">
              System status
            </a>
          </Button>
        </div>
      </>
    ),
  },
]

export const Help = () => (
  <DocsLayout
    title="Help"
    summary="If something is missing in OwnerRez, such as a guest's phone number, it will be missing here too."
    sections={SECTIONS}
  />
)
