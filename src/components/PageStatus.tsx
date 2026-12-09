import { Sparkles } from 'lucide-react';

export function Loading({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400" role="status">
      <Sparkles className="h-8 w-8 text-gold animate-spin mb-3" />
      <p>{label}</p>
    </div>
  );
}

export function LoadError({ message = 'Could not load this right now.' }: { message?: string }) {
  return (
    <div className="text-center py-20">
      <p className="text-slate-300 text-lg mb-4">{message}</p>
      <button
        onClick={() => window.location.reload()}
        className="px-6 py-2 rounded-full bg-gold text-slate-900 font-medium hover:bg-yellow-500 transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
