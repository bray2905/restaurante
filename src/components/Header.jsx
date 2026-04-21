import { useState, useEffect } from 'react'

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header id="header" className={scrolled ? 'scrolled' : ''}>
      <div className="container nav-container">
        <a href="#inicio" className="logo">PRIMITIVOS</a>
        <nav>
          <ul className="nav-links">
            <li><a href="#inicio">Inicio</a></li>
            <li><a href="#menu">Menú</a></li>
            <li><a href="#experiencia">Experiencia</a></li>
            <li><a href="#juegos">Juegos</a></li>
            <li><a href="#tetrix">Tetrix</a></li>
            <li><a href="#reservas">Reservas</a></li>
            <li><a href="#ubicacion">Ubicación</a></li>
            <li><a href="#reservas" className="nav-btn">Reservar Ahora</a></li>
          </ul>
        </nav>

        <div className="menu-toggle" id="mobile-menu" onClick={() => setMobileOpen(!mobileOpen)}>
          <i className={`fas ${mobileOpen ? 'fa-times' : 'fa-bars'}`}></i>
        </div>
      </div>

      <div className={`mobile-nav-content${mobileOpen ? ' active' : ''}`}>
        <a href="#inicio" onClick={() => setMobileOpen(false)}>Inicio</a>
        <a href="#menu" onClick={() => setMobileOpen(false)}>Menú</a>
        <a href="#experiencia" onClick={() => setMobileOpen(false)}>Experiencia</a>
        <a href="#juegos" onClick={() => setMobileOpen(false)}>Juegos</a>
        <a href="#tetrix" onClick={() => setMobileOpen(false)}>Tetrix</a>
        <a href="#reservas" onClick={() => setMobileOpen(false)}>Reservas</a>
        <a href="#ubicacion" onClick={() => setMobileOpen(false)}>Ubicación</a>
        <a href="#reservas" className="nav-btn" onClick={() => setMobileOpen(false)}>Reservar Ahora</a>
      </div>
    </header>
  )
}

export default Header