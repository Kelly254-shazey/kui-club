import { forwardRef } from 'react';

const Input = forwardRef(({ className = '', label, type = 'text', placeholder = '', value, onChange, error, required, disabled, ...props }, ref) => {
  return (
    <div className="input-group">
      {label && <label className="input-label">{label}{required && <span className="required">*</span>}</label>}
      <input
        ref={ref}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
        className={`input ${error ? 'input-error' : ''} ${className}`.trim()}
        {...props}
      />
      {error && <span className="input-error-text">{error}</span>}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
