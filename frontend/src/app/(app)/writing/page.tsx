"use client";

import { PenLine } from "lucide-react";
import { ModulePage } from "@/components/ModulePage";

export default function WritingPage() {
  return (
    <ModulePage
      module="writing"
      title="Writing"
      fr="Expression écrite"
      subtitle="Practise TCF and TEF writing tasks. Get a score, line-by-line corrections, a corrected version and an English translation of what you wrote."
      icon={PenLine}
    />
  );
}
