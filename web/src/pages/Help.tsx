import { DocsLayout, type DocsSection } from '@/components/DocsLayout'
import { QuestionList } from '@/components/site/QuestionList'
import { Button } from '@/components/ui/button'
import { QUESTION_GROUPS } from '@/lib/questions'
import { SUPPORT_EMAIL } from '@/lib/site'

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
        <Button asChild>
          <a href={`mailto:${SUPPORT_EMAIL}`}>Email support</a>
        </Button>
      </>
    ),
  },
]

export const Help = () => <DocsLayout title="Help" sections={SECTIONS} />
