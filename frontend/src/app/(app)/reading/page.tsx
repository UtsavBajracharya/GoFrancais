"use client";

import { BookOpen } from "lucide-react";
import { ModulePage } from "@/components/ModulePage";

export default function ReadingPage() {
  return (
    <ModulePage
      module="reading"
      title="Reading"
      fr="Compréhension écrite"
      subtitle="Read authentic French texts sentence by sentence. Click any word for its meaning, reveal translations when you need them, then answer the questions."
      icon={BookOpen}
    />
  );
}
