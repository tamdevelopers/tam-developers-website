import { NavLink, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import logo from "../assets/LOGO.png";
import { getContactSettings } from "../services/propertyService";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    getContactSettings()
      .then(setSettings)
      .catch(() => {});
  }, []);

  // Social icons come from Site Settings. Empty links are hidden.
  const socialLinks = [
    { name: "Instagram", icon: "bi-instagram", url: settings.social_instagram },
    { name: "Facebook", icon: "bi-facebook", url: settings.social_facebook },
    { name: "YouTube", icon: "bi-youtube", url: settings.social_youtube },
    { name: "LinkedIn", icon: "bi-linkedin", url: settings.social_linkedin },
  ].filter((item) => item.url);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  const handleNavClick = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    closeMenu();
  };

  const linkClass = ({ isActive }) => (isActive ? "active" : "");

  return (
    <header className="navbar animated-navbar">
      {/* Logo */}
      <Link to="/" className="logo" onClick={handleNavClick}>
        <img src={logo} alt="TAM Developers" className="home-logo" />
      </Link>

      {/* Hamburger Button */}
      <button
        type="button"
        className={`hamburger-btn ${menuOpen ? "open" : ""}`}
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
        aria-expanded={menuOpen}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      {/* Navigation and Social Menu */}
      <div className={`navbar-menu ${menuOpen ? "mobile-open" : ""}`}>
        <nav aria-label="Main navigation">
          <NavLink to="/" end className={linkClass} onClick={handleNavClick}>
            Home
          </NavLink>
          <NavLink to="/properties" end className={linkClass} onClick={handleNavClick}>
            Properties
          </NavLink>
          <NavLink to="/about" className={linkClass} onClick={handleNavClick}>
            About
          </NavLink>
          <NavLink to="/contact" className={linkClass} onClick={handleNavClick}>
            Contact
          </NavLink>
        </nav>

        {/* Social Media Icons */}
        <div className="navbar-social">
          {socialLinks.map((item) => (
            <a
              key={item.name}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              aria-label={item.name}
              title={item.name}
            >
              <i className={`bi ${item.icon}`}></i>
            </a>
          ))}
        </div>
      </div>
    </header>
  );
}