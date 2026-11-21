const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-brand">
          <img
            src="/kibabii-logo.jpg"
            alt="Kibabii University crest"
            className="footer-logo"
          />
          <div>
            <h2>KUI Computing Club</h2>
            <p>Connect. Learn. Build. Innovate.</p>
          </div>
        </div>
        <div className="footer-links">
          <a href="/about">About</a>
          <a href="/resources">Resources</a>
          <a href="/projects">Projects</a>
          <a href="/events">Events</a>
          <a href="/groups">Groups</a>
          <a href="/contact">Contact</a>
        </div>
      </div>
      <div className="footer-bottom">
        <p>
          &copy; {CURRENT_YEAR} Kibabii University Computing and Informatics Club.
        </p>
      </div>
    </footer>
  );
}
