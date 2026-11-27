function DashboardCard({ icon, title, number }) {
  return (
    <article className="dashboard-card">
      <span className="card-icon" aria-hidden="true">
        {icon}
      </span>

      <div>
        <p>{title}</p>
        <h2>{number}</h2>
      </div>
    </article>
  );
}

export default DashboardCard;