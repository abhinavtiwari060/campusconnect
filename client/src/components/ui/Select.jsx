export function Select({
  label,
  id,
  error,
  helperText,
  options = [],
  placeholder,
  className = '',
  ...props
}) {
  const selectId = id || props.name;
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-medium text-slate-700">
          {label}
          {props.required && <span className="ml-0.5 text-orange-600">*</span>}
        </label>
      )}
      <select
        id={selectId}
        className={`block h-9 w-full rounded-lg border bg-white px-3 text-[13px] text-slate-900 transition-colors focus:outline-none focus:ring-2 ${
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500/15'
            : 'border-slate-200 focus:border-orange-500 focus:ring-orange-500/15'
        } ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          const value = typeof opt === 'string' ? opt : opt.value;
          const text = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
}
