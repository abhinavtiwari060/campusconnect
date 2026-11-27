export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-lg border border-slate-200 bg-white ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={`border-b border-slate-100 px-5 py-3.5 ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return (
    <h2 className={`text-[15px] font-semibold tracking-tight text-slate-900 ${className}`}>
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = '' }) {
  return <p className={`mt-0.5 text-xs text-slate-500 ${className}`}>{children}</p>;
}

export function CardContent({ children, className = '' }) {
  return <div className={`px-5 py-4 ${className}`}>{children}</div>;
}
