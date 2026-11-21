const PageHeader = ({ label, title, description, actions }) => {
  return (
    <div className="page-header">
      <span className="section-label">{label}</span>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
};

export default PageHeader;
