export function Input({
  label,
  id,
  error,
  helperText,
  icon: Icon,
  rightElement,
  className = '',
  ...props
}) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-slate-700">
          {label}
          {props.required && <span className="ml-0.5 text-orange-600">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        )}
        <input
          id={inputId}
          className={`block h-9 w-full rounded-lg border bg-white text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
            Icon ? 'pl-9' : 'px-3'
          } ${rightElement ? 'pr-9' : 'pr-3'} ${
            error
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/15'
              : 'border-slate-200 focus:border-orange-500 focus:ring-orange-500/15'
            } ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {rightElement && (
          <div className="absolute top-1/2 right-2 -translate-y-1/2">{rightElement}</div>
        )}
      </div>
      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
}
