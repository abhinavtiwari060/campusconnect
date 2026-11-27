import { Eye } from 'lucide-react';

export function PreviewBanner({ context = 'UI Preview Mode' }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
      <div className="flex items-center gap-2">
        <Eye className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
        <span>
          <strong className="font-semibold">{context}:</strong> Displaying clearly labelled
          temporary UI sample data. Live database &amp; Gemini API integration starts in the
          next phase.
        </span>
      </div>
    </div>
  );
}
