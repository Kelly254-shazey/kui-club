const Badge = ({ variant = 'primary', children, className = '', style }) => {
  const variants = {
    primary: 'badge-primary',
    success: 'badge-success',
    warning: 'badge-warning',
    error: 'badge-error',
  };

  return (
    <span
      className={`badge ${variants[variant]} ${className}`.trim()}
      style={style}
    >
      {children}
    </span>
  );
};

export default Badge;
