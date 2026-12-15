"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { easeOut } from "@/features/public/LandingPage/components/landingData";

export interface AccordionItem {
  q: string;
  a: string;
}

export function FAQAccordion({
  items,
  idPrefix = "faq",
  headingLevel = "h3",
}: {
  items: AccordionItem[];
  idPrefix?: string;
  headingLevel?: "h3" | "h4";
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const Heading = headingLevel;

  return (
    <div className="flex flex-col space-y-3 w-full">
      {items.map((item, index) => {
        const panelId = `${idPrefix}-panel-${index}`;
        const buttonId = `${idPrefix}-button-${index}`;
        const open = openIndex === index;
        return (
          <div
            key={item.q}
            className={cn(
              "w-full overflow-hidden rounded-[16px] border bg-white shadow-card transition-colors duration-200",
              open ? "border-[#2563EB]" : "border-[#E2E8F0] hover:border-[#C7D9FF]",
            )}
          >
            <Heading>
              <button
                type="button"
                id={buttonId}
                aria-controls={panelId}
                aria-expanded={open}
                onClick={() => setOpenIndex((cur) => (cur === index ? null : index))}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#11183F] transition-colors hover:bg-[#EFF6FF]/50 sm:px-6 sm:text-[15px] cursor-pointer"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      open ? "bg-[#6D28D9]" : "bg-[#2563EB]",
                    )}
                    aria-hidden
                  />
                  <span>{item.q}</span>
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 transition-transform duration-200",
                    open ? "rotate-180 text-[#2563EB]" : "text-[#64748B]",
                  )}
                  aria-hidden
                />
              </button>
            </Heading>

            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: easeOut }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 pl-9 text-sm leading-relaxed text-[#64748B] sm:px-6 sm:pl-10">
                    {item.a}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export default FAQAccordion;
