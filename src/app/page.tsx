import { Suspense } from "react";
import HomePageClient from "@/components/HomePageClient";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex-grow flex items-center justify-center p-12">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-indigo-600"></div>
        </div>
      }
    >
      <HomePageClient />
    </Suspense>
  );
}
