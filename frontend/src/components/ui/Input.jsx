import { forwardRef } from 'react';
import { cn } from '../../lib/cn.js';

const Input = forwardRef(function Input(
  { label, error, hint, icon: Icon, rightElement, className, id, ...props },
  ref,
) {
  const inputId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="label">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            <Icon size={17} />
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'input',
            Icon && 'pl-10',
            rightElement && 'pr-11',
            error && 'border-danger focus:border-danger focus:ring-danger/10',
          )}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2">{rightElement}</span>
        )}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>
      )}
    </div>
  );
});

export default Input;
