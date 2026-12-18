import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import { PracticeView } from "./practice-view";

export default function PracticePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PracticeView />
    </Suspense>
  );
}
