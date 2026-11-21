const Loading = ({ className = '', size = 'medium', text } = {}) => {
  const sizeClasses = {
    small: 'loading-sm',
    medium: 'loading-md',
    large: 'loading-lg',
  };

  return (
    <div className={`loading-container ${sizeClasses[size]} ${className}`.trim()}>
      <div className="loading-spinner" />
      {text && <p className="loading-text">{text}</p>}
    </div>
  );
};

export default Loading;
