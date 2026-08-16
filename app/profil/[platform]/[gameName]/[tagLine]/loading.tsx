import { WardIcon } from "@/app/components/WardIcon";

export default function Loading() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center gap-4 px-4 py-16">
      <WardIcon className="w-14 h-14" />
      <p className="text-sm text-muted">Analyse des dernières games en cours...</p>
    </main>
  );
}
