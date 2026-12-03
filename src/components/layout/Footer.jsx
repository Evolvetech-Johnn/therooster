import React from "react";
import { Link } from "react-router-dom";
import { Instagram, MapPin, Phone, ShieldCheck, FileText } from "lucide-react";
import "./Footer.css";
import { STORE_INFO } from "../../config/storeInfo";
import logoImg from "../../assets/logotherooster-nobg.png";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-overlay"></div>

      <div className="container footer-container">
        {/* Top Section: Brand & About */}
        <div className="footer-top">
          <div className="footer-brand-col">
            <img src={logoImg} alt="The Rooster" className="footer-logo" />
            <p className="footer-tagline">
              O melhor frango no balde da cidade. Crocante, saboroso e
              irresistível.
            </p>
            <div className="social-links">
              <a
                href={STORE_INFO.instagramUrl}
                aria-label="Instagram"
                target="_blank"
                rel="noopener noreferrer"
                className="social-btn"
              >
                <Instagram size={20} />
              </a>
            </div>
          </div>

          <div className="footer-links-col">
            <h3>Navegação</h3>
            <ul>
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/catalogo">Cardápio</Link>
              </li>
              <li>
                <Link to="/promocoes">Promoções</Link>
              </li>
              <li>
                <Link to="/login">Minha Conta</Link>
              </li>
            </ul>
          </div>

          <div className="footer-contact-col">
            <h3>Contato & Localização</h3>
            <div className="contact-item">
              <MapPin size={20} className="contact-icon" />
              <p>
                {STORE_INFO.address && (
                  <>
                    {STORE_INFO.address}
                    <br />
                  </>
                )}
                {STORE_INFO.city} - {STORE_INFO.state}
              </p>
            </div>
            {STORE_INFO.phone && (
              <div className="contact-item">
                <Phone size={20} className="contact-icon" />
                <p>{STORE_INFO.phone}</p>
              </div>
            )}
            {STORE_INFO.franchisePhone && (
              <div className="contact-item">
                <Phone size={20} className="contact-icon" />
                <div>
                  <p className="franchise-highlight">
                    <strong>Seja um franqueado:</strong>
                    <br />
                    {STORE_INFO.franchisePhone}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="footer-divider"></div>

        {/* Bottom Section: Copyright & Legal */}
        <div className="footer-bottom">
          <div className="copyright">
            <p>
              &copy; {currentYear} The Rooster. Todos os direitos reservados.
            </p>
          </div>

          <div className="legal-links">
            <Link to="/politica-de-privacidade" className="legal-link">
              <ShieldCheck size={14} /> Política de Privacidade
            </Link>
            <Link to="/termos-de-uso" className="legal-link">
              <FileText size={14} /> Termos de Uso
            </Link>
          </div>

          <div className="developer-credit">
            Desenvolvido com <span style={{ color: "#f43f5e" }}>❤</span> por
            Evolvetech
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
