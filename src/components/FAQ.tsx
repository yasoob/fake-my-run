import * as Accordion from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import { HOME_PAGE, type SeoFaqItem } from "../seo/pages";

export interface FAQProps {
  items?: SeoFaqItem[];
  heading?: string;
  subtitle?: string;
}

export function FAQ({
  items = HOME_PAGE.faqs,
  heading = "Frequently Asked Questions",
  subtitle = "Everything you need to know about generating fake GPX running routes.",
}: FAQProps) {
  const midpoint = Math.ceil(items.length / 2);
  const leftColumn = items.slice(0, midpoint);
  const rightColumn = items.slice(midpoint);

  return (
    <section className="w-full bg-white py-20 px-4">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-2">
          {heading}
        </h2>
        <p className="text-center text-gray-500 mb-10">{subtitle}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
          <Accordion.Root type="multiple" className="space-y-3">
            {leftColumn.map((faq, index) => (
              <Accordion.Item
                key={index}
                value={`faq-${index}`}
                className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm"
              >
                <Accordion.Header>
                  <Accordion.Trigger className="w-full flex items-center justify-between px-6 py-4 text-left text-gray-900 font-medium hover:bg-gray-50 transition-colors cursor-pointer group">
                    <span>{faq.question}</span>
                    <ChevronDown className="w-5 h-5 text-gray-400 shrink-0 ml-2 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="overflow-hidden data-[state=open]:animate-slideDown data-[state=closed]:animate-slideUp">
                  <p className="px-6 pb-4 text-gray-600 leading-relaxed">
                    {faq.answer}
                  </p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>

          <Accordion.Root type="multiple" className="space-y-3">
            {rightColumn.map((faq, index) => (
              <Accordion.Item
                key={index}
                value={`faq-right-${index}`}
                className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm"
              >
                <Accordion.Header>
                  <Accordion.Trigger className="w-full flex items-center justify-between px-6 py-4 text-left text-gray-900 font-medium hover:bg-gray-50 transition-colors cursor-pointer group">
                    <span>{faq.question}</span>
                    <ChevronDown className="w-5 h-5 text-gray-400 shrink-0 ml-2 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="overflow-hidden data-[state=open]:animate-slideDown data-[state=closed]:animate-slideUp">
                  <p className="px-6 pb-4 text-gray-600 leading-relaxed">
                    {faq.answer}
                  </p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </div>
      </div>
    </section>
  );
}
