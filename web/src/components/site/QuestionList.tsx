import type { Question } from '@/lib/questions'

// questions with their answers in view, each with an address of its own
export const QuestionList = ({ questions }: { questions: readonly Question[] }) => (
  <dl className="divide-y divide-border border-t border-border">
    {questions.map(({ id, question, answer }) => (
      <div key={id} id={id} className="scroll-mt-24 py-5">
        <dt className="font-semibold text-foreground">{question}</dt>
        <dd className="mt-1.5 max-w-2xl space-y-3 leading-relaxed text-muted-foreground [&_li]:ml-5 [&_li]:list-disc">{answer}</dd>
      </div>
    ))}
  </dl>
)
