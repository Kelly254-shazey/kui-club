const ErrorMessage = ({ message, className = '' }) => {
  return (
    <div className={`error-message ${className}`.trim()}>
      {message}
    </div>
  );
};

export default ErrorMessage;
