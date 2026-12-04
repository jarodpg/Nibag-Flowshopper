import { Suspense } from "react";
import HomeContent from "@/components/HomeContent";

// HomeContent lit l'adresse (?q=, ?category=, ?page=) : Next demande un <Suspense> autour
export default function Home() {
  return (
    <Suspense>
      <HomeContent />
    </Suspense>
  );
}
