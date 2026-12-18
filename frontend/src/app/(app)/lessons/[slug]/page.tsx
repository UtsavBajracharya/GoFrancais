import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import { LessonView } from "./lesson-view";

export default function LessonPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <LessonView />
    </Suspense>
  );
}
