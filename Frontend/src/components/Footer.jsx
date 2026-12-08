import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/LOGO.png";

export default function Footer() {
  const [settings, setSettings] = useState({
    contact_email: "hello@tam.example",
    contact_phone: "+91 9840647221",
    contact_phone_raw: "+919840647221",
    address: "Chennai, Tamil Nadu, India",
  });

  useEffect(() => {
    fetch("http://localhost:5000/api/settings")
      .then((res) => res.json())
      .then((data) => setSettings((prev) => ({ ...prev, ...data })))
      .catch(() => {});
  }, []);

  // Social icons come from Site Settings. Empty links are hidden.
  const socialLinks = [
    { name: "Instagram", icon: "bi-instagram", url: settings.social_instagram },
    { name: "Facebook", icon: "bi-facebook", url: settings.social_facebook },
    { name: "YouTube", icon: "bi-youtube", url: settings.social_youtube },
    { name: "LinkedIn", icon: "bi-linkedin", url: settings.social_linkedin },
  ].filter((item) => item.url);

  return (
    <>
      <footer className="footer">
        <div className="footer-main">
          {/* Social Media Section */}
          <div className="footer-social">
            <span className="footer-kicker">LET'S BE SOCIAL</span>
            <h3>Follow TAM DEVELOPERS</h3>
            <p>
              Home inspiration, fresh listings and little ideas for better
              living.
            </p>

            <div className="social-icons">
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

          {/* House Illustration */}
          <div
            className="footer-house"
            aria-label="A little TAM house illustration"
          >
            <div className="house-sun"></div>

            <svg
              viewBox="0 0 260 190"
              role="img"
              aria-label="Cute little green house"
            >
              <path
                d="M30 91 L130 18 L230 91"
                fill="none"
                stroke="#b58a00"
                strokeWidth="13"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <path
                d="M52 82 V166 H208 V82 L130 29 Z"
                fill="#fff1bb"
                stroke="#b58a00"
                strokeWidth="5"
                strokeLinejoin="round"
              />

              <path
                d="M111 166 V111 Q130 91 149 111 V166"
                fill="#ffe28a"
                stroke="#b58a00"
                strokeWidth="4"
              />

              <rect
                x="69"
                y="104"
                width="29"
                height="29"
                rx="5"
                fill="#fff"
                stroke="#b58a00"
                strokeWidth="4"
              />

              <path
                d="M83.5 104 V133 M69 118.5 H98"
                stroke="#b58a00"
                strokeWidth="3"
              />

              <rect
                x="163"
                y="104"
                width="29"
                height="29"
                rx="5"
                fill="#fff"
                stroke="#b58a00"
                strokeWidth="4"
              />

              <path
                d="M177.5 104 V133 M163 118.5 H192"
                stroke="#b58a00"
                strokeWidth="3"
              />

              <circle cx="141" cy="139" r="3" fill="#b58a00" />

              <path
                d="M28 169 Q55 154 78 169 T128 169 T178 169 T232 169"
                fill="none"
                stroke="#e4bd3f"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <path
                d="M24 145 Q9 129 19 116 Q36 120 34 139 M24 145 Q44 128 51 139 Q45 155 24 145"
                fill="#ffe28a"
                stroke="#b58a00"
                strokeWidth="2"
              />

              <path
                d="M230 145 Q216 128 226 116 Q243 120 240 139 M230 145 Q250 128 257 139 Q251 155 230 145"
                fill="#ffe28a"
                stroke="#b58a00"
                strokeWidth="2"
              />
            </svg>

            <strong>Find your happy place.</strong>
            <span>There's no place like TAM.</span>
          </div>

          {/* Contact Section */}
          <div className="footer-contact">
            <span className="footer-kicker">NEED A HAND?</span>
            <h3>Talk to our team</h3>

            <a href={`mailto:${settings.contact_email}`}>
              <i className="bi bi-envelope-fill"></i> {settings.contact_email}
            </a>

            <a href={`tel:${settings.contact_phone_raw}`}>
              <i className="bi bi-telephone-fill"></i> {settings.contact_phone}
            </a>

            <p>
              <i className="bi bi-geo-alt-fill"></i> {settings.address}
            </p>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <Link
            to="/"
            className="logo"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <img src={logo} alt="TAM Developers" className="home-logo" />{" "}
          </Link>

          <p>
            © {new Date().getFullYear()} TAM DEVELOPERS. All rights reserved.
          </p>

          <p className="powered-by">
            Powered by{" "}
            <a
              href="https://trilandstudios.in/"
              target="_blank"
              rel="noreferrer"
            >
              Triland
            </a>
          </p>

          <div>
            <Link
              to="/properties"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              Browse properties
            </Link>
            <Link
              to="/contact"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              Contact
            </Link>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <a
        href={`https://wa.me/${settings.contact_phone_raw.replace("+", "")}?text=${encodeURIComponent("Hello TAM! I am interested in your properties.")}`}
        className="whatsapp-launcher"
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with TAM on WhatsApp"
        title="Chat with us on WhatsApp"
      >
        <i className="bi bi-chat-dots-fill"></i>{" "}
      </a>
    </>
  );
}