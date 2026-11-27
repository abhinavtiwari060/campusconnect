export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-shadow duration-150 hover:shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={`border-b border-slate-100 px-6 py-4 ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return (
    <h2 className={`text-base font-semibold tracking-tight text-slate-900 ${className}`}>
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = '' }) {
  return <p className={`mt-0.5 text-sm text-slate-500 ${className}`}>{children}</p>;
}

export function CardContent({ children, className = '' }) {
  return <div className={`px-6 py-5 ${className}`}>{children}</div>;
}
