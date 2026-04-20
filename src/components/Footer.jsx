function Footer() {
  return (
    <footer>
      <div className="container footer-grid">
        <div className="footer-col">
          <h3 className="footer-logo">PRIMITIVOS</h3>
          <p>Restaurante temático con bar, bolera, mini bolera, billares, ping pong y futbolines en el corazón de Bogotá</p>
          <div className="social-icons">
            <a href="#"><i className="fab fa-facebook-f" /></a>
            <a href="#"><i className="fab fa-instagram" /></a>
            <a href="#"><i className="fab fa-whatsapp" /></a>
          </div>
        </div>

        <div className="footer-col">
          <h4>Navegación</h4>
          <ul>
            <li><a href="#inicio">Inicio</a></li>
            <li><a href="#menu">Menú</a></li>
            <li><a href="#experiencia">Experiencia</a></li>
            <li><a href="#juegos">Juegos</a></li>
            <li><a href="#reservas">Reservas</a></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Horario</h4>
          <p><i className="fas fa-clock" /> Lunes - Domingo</p>
          <p style={{ color: 'var(--color-gold)' }}>Abierto hasta las 11:45 PM</p>
        </div>

        <div className="footer-col">
          <h4>Contacto</h4>
          <p><i className="fas fa-map-marker-alt" /> Centro Comercial Multiplaza, Bogotá</p>
          <p><i className="fas fa-phone" /> 300 750 9970</p>
          <p><i className="fas fa-globe" /> primitivorestaurantebolerabar.com</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; 2026 Primitivos - Dinoverso. Todos los derechos reservados.</p>
      </div>

      <div style={{ textAlign: 'center', padding: '20px', borderTop: '1px solid rgba(255,215,0,0.1)' }}>
        <a href="#login" style={{ color: 'rgba(255,215,0,0.3)', fontSize: '0.75rem', textDecoration: 'none', transition: 'all 0.3s' }}>
          <i className="fas fa-lock" /> Acceso Admin
        </a>
      </div>
    </footer>
  )
}

export default Footer
