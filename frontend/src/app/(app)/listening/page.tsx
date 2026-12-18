"use client";

import { Headphones } from "lucide-react";
import { ModulePage } from "@/components/ModulePage";

export default function ListeningPage() {
  return (
    <ModulePage
      module="listening"
      title="Listening"
      fr="Compréhension orale"
      subtitle="Train your ear with recordings read aloud in French, then answer questions or write what you hear in dictations. Transcripts and translations unlock after you submit."
      icon={Headphones}
    />
  );
}
