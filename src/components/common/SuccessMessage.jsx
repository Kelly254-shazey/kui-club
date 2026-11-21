const SuccessMessage = ({ message, className = '' }) => {
  return (
    <div className={`success-message ${className}`.trim()}>
      {message}
    </div>
  );
};

export default SuccessMessage;
