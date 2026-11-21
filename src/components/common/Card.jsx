const Card = ({ className = '', children, header, footer }) => {
  return (
    <div className={`card ${className}`.trim()}>
      {header && <div className="card-header">{header}</div>}
      <div className="card-body">{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </div>
  );
};

export default Card;
