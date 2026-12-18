import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import { CourseDetail } from "./course-detail";

export default function CoursePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <CourseDetail />
    </Suspense>
  );
}
