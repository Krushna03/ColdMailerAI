import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";
import { faqData } from "../data/faqData";

export default function Faq() {
  return (
    <Accordion type="single" collapsible className="w-full h-full flex flex-col justify-between gap-3">
      {faqData.map(({ id, question, answer }) => (
        <AccordionItem
          key={id}
          value={id}
          className="rounded-xl border border-white/10 bg-surface-900 px-6 transition-colors hover:border-brand-300/40"
        >
          <AccordionTrigger className="text-left text-base sm:text-lg font-medium text-white hover:text-brand-300 hover:no-underline py-4">
            {question}
          </AccordionTrigger>
          <AccordionContent className="text-sm sm:text-base text-gray-400 leading-relaxed pb-4">
            {answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
