import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <div className="brand">
            <span className="brand-dot" />
            LabFinal
          </div>
          <p className="footer-desc">
            Full-stack React + Express + MongoDB Atlas authentication starter with JWT &amp; 30s email reset.
          </p>
        </div>

        <div className="footer-links">
          <h4>Navigation</h4>
          <Link to="/">Home</Link>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
          <Link to="/forgot-password">Forgot Password</Link>
        </div>

        <div className="footer-links">
          <h4>API Endpoints</h4>
          <span>POST /api/v1/auth/login</span>
          <span>POST /api/v1/auth/register</span>
          <span>POST /api/v1/auth/forgot-password</span>
          <span>GET /api/v1/users</span>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">
          <span>&copy; {new Date().getFullYear()} LabFinal Project. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
