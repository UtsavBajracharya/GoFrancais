import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import { ResourceView } from "./resource-view";

export default function ResourcePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ResourceView />
    </Suspense>
  );
}
