function SectionCard({ title, children, action, className = '' }) {
  return (
    <section className={`section-card ${className}`.trim()}>
      {title || action ? (
        <header className="dashboard-card-header">
          {title ? <h2 className="dashboard-card-title">{title}</h2> : <span />}
          {action ? <div className="dashboard-card-action">{action}</div> : null}
        </header>
      ) : null}
      <div className="dashboard-card-body">{children}</div>
    </section>
  )
}

export default SectionCard
