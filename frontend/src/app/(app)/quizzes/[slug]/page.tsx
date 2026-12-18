import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import { QuizView } from "./quiz-view";

export default function QuizPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <QuizView />
    </Suspense>
  );
}
