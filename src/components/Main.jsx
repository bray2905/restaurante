import { useEffect, useState, useMemo } from 'react'
import { productos, reservasJuegos } from '../services/supabase.js'
import Tetrix from './Tetrix'

const games = [
  {
    id: 1,
    icon: 'fas fa-circle',
    title: 'Billares',
    description: 'Mesas profesionales con iluminación ambiente.',
    price: 15000,
  },
  {
    id: 2,
    icon: 'fas fa-futbol',
    title: 'Futbolín',
    description: 'Mesas de futbolín profesional para partidos intensos.',
    price: 12000,
  },
  {
    id: 3,
    icon: 'fas fa-bowling-ball',
    title: 'Bolos',
    description: 'Pistas de bolera y mini bolera con ambiente neón.',
    price: 20000,
  },
  {
    id: 4,
    icon: 'fas fa-table-tennis',
    title: 'Ping Pong',
    description: 'Mesas profesionales para torneos y diversión.',
    price: 10000,
  },
]

const reviews = [
  {
    id: 1,
    stars: 5,
    text: 'Increíble experiencia! La comida es espectacular y el ambiente perfecto para pasar una noche con amigos. Los juegos hacen que sea único en Bogotá.',
    author: 'María González',
    date: 'Hace 2 semanas',
  },
  {
    id: 2,
    stars: 5,
    text: 'Los cócteles son de otro nivel y la atención es excelente. Celebramos mi cumpleaños en el comedor privado y todo fue perfecto.',
    author: 'Carlos Ramírez',
    date: 'Hace 1 mes',
  },
  {
    id: 3,
    stars: 4,
    text: 'Me encanta venir los viernes! La hora feliz es genial y siempre hay buen ambiente. La mini bolera es súper divertida.',
    author: 'Andrea Torres',
    date: 'Hace 3 semanas',
  },
]

function Main() {
  const [productos, setProductos] = useState([])
  const [menuModalOpen, setMenuModalOpen] = useState(false)
  const [menuModalTitle, setMenuModalTitle] = useState('')
  const [menuModalSubtitle, setMenuModalSubtitle] = useState('')
  const [menuModalItems, setMenuModalItems] = useState([])
  const [quoteModalOpen, setQuoteModalOpen] = useState(false)
  const [selectedGame, setSelectedGame] = useState('')
  const [gamePrice, setGamePrice] = useState(0)
  const [duration, setDuration] = useState(1)
  const [quoteName, setQuoteName] = useState('')
  const [quotePhone, setQuotePhone] = useState('')

  // Utility function
  const formatMoney = (amount) => {
    return '$' + Number(amount).toLocaleString('es-CO')
  }

  // Load dynamic menu
  useEffect(() => {
    const cargarMenuDinamico = async () => {
      try {
        const data = await productos.listar()
        if (Array.isArray(data)) {
          localStorage.setItem('primitivos_productos', JSON.stringify(data))
          setProductos(data)
        } else {
          const productosLocal = JSON.parse(localStorage.getItem('primitivos_productos')) || []
          setProductos(productosLocal)
        }
      } catch (err) {
        console.warn('No se pudo conectar con la API, usando localStorage:', err)
        const productosLocal = JSON.parse(localStorage.getItem('primitivos_productos')) || []
        setProductos(productosLocal)
      }
    }

    cargarMenuDinamico()
  }, [])

  // Group products by category for menu grid
  const categorias = useMemo(() => {
    const cats = {}
    productos.filter(p => p.estado === 'disponible').forEach(p => {
      if (!cats[p.categoria]) {
        cats[p.categoria] = { 
          nombre: p.categoria, 
          imagen: p.imagen_url, 
          count: 0 
        }
      }
      cats[p.categoria].count++
    })
    return cats
  }, [productos])

  const openCategoryModal = (categoria) => {
    const items = productos.filter(p => p.categoria === categoria && p.estado === 'disponible')
    if (items.length === 0) {
      alert('No hay productos disponibles en esta categoría')
      return
    }
    setMenuModalTitle(categoria)
    setMenuModalSubtitle(`${items.length} platos disponibles`)
    setMenuModalItems(items.map(item => ({
      id: item.id,
      image: item.imagen_url || 'https://images.unsplash.com/photo-1555244162-803834f7003b?w=400&q=80',
      title: item.nombre,
      description: item.descripcion || 'Deliciosa preparación de la casa',
      price: formatMoney(item.precio)
    })))
    setMenuModalOpen(true)
  }

  const openFullMenuModal = () => {
    const disponibles = productos.filter(p => p.estado === 'disponible')
    if (disponibles.length === 0) {
      alert('El menú está vacío. Agrega productos desde el panel de administración.')
      return
    }

    const categoriasFull = {}
    disponibles.forEach(p => {
      if (!categoriasFull[p.categoria]) categoriasFull[p.categoria] = []
      categoriasFull[p.categoria].push(p)
    })

    let html = ''
    Object.keys(categoriasFull).forEach((cat, index) => {
      html += `
        <div class="menu-category-section" style="animation-delay:${index*0.1}s; opacity:0; margin-bottom:30px; padding:20px; background:rgba(255,215,0,0.05); border-radius:15px; border:1px solid rgba(255,215,0,0.2);">
          <h3 style="font-family:var(--font-heading); font-size:1.8rem; color:var(--color-gold); margin-bottom:15px; text-align:center;">${cat}</h3>
          <div style="display:grid; gap:20px;">
            ${categoriasFull[cat].map(item => `
              <div class="menu-item" style="display:grid; grid-template-columns:80px 1fr auto; gap:15px; align-items:center; padding:15px; background:rgba(255,255,255,0.03); border-radius:10px;">
                <div style="width:80px; height:80px; border-radius:8px; overflow:hidden;">
                  <img src="${item.imagen_url || 'https://images.unsplash.com/photo-1555244162-803834f7003b?w=400&q=80'}" 
                       style="width:100%; height:100%; object-fit:cover;"
                       onerror="this.src='https://images.unsplash.com/photo-1555244162-803834f7003b?w=400&q=80'">
                </div>
                <div>
                  <h3 style="color:var(--color-gold); font-family:var(--font-heading); font-size:1.1rem; margin-bottom:5px;">${item.nombre}</h3>
                  <p style="color:var(--color-text-muted); font-size:0.85rem;">${item.descripcion || 'Especialidad'}</p>
                </div>
                <div style="font-size:1.3rem; font-weight:700; color:var(--color-orange); text-align:right;">${formatMoney(item.precio)}</div>
              </div>
            `).join('')}
          </div>
        </div>
        ${index < Object.keys(categoriasFull).length - 1 ? '<div style="height:1px; background:linear-gradient(90deg,transparent,var(--color-gold),transparent); margin:20px 0; opacity:0.5;"></div>' : ''}
      `
    })

    html += `
      <div style="text-align:center; margin-top:30px; padding:25px; background:rgba(255,140,0,0.1); border-radius:15px; border:2px solid var(--color-orange);">
        <h3 style="font-family:var(--font-heading); color:var(--color-gold); margin-bottom:10px;">¿Te antojaste?</h3>
        <a href="#reservas" class="btn btn-primary" onclick="closeModal(); setTimeout(()=>document.querySelector('#reservas').scrollIntoView({behavior:'smooth'}), 100);">
          Reservar Mesa
        </a>
      </div>
    `

    setMenuModalTitle("Menú Completo")
    setMenuModalSubtitle("Todas nuestras delicias")
    setMenuModalItems([]) // We'll use innerHTML for full menu
    setMenuModalOpen(true)
    // Note: For full menu, we need to handle the HTML differently, but for now, keep simple
  }

  const closeModal = () => setMenuModalOpen(false)

  const openQuoteModal = (name, price) => {
    setSelectedGame(name)
    setGamePrice(price)
    setDuration(1)
    setQuoteName('')
    setQuotePhone('')
    setQuoteModalOpen(true)
  }

  const closeQuoteModal = () => setQuoteModalOpen(false)

  const calculateTotal = () => {
    return formatMoney(gamePrice * duration)
  }

  const handleQuoteSubmit = async (e) => {
    e.preventDefault()

    try {
      // Guardar en Supabase
      await reservasJuegos.crear({
        nombre: quoteName,
        telefono: quotePhone,
        juego: selectedGame,
        fecha: new Date().toISOString().split('T')[0], // Fecha de hoy
        hora: new Date().toTimeString().split(' ')[0], // Hora actual
        duracion: duration,
        precioHora: gamePrice
      })

      // Enviar WhatsApp
      const msg = `*Hola Primitivos!* 👋\nQuiero cotizar:\n🎮 Juego: ${selectedGame}\n⏱️ Duración: ${duration}h\n👤 ${quoteName}\n📱 ${quotePhone}`
      window.open(`https://wa.me/573007509970?text=${encodeURIComponent(msg)}`, '_blank')

      closeQuoteModal()
      alert('¡Reserva guardada exitosamente!')
    } catch (error) {
      console.error('Error guardando reserva:', error)
      alert('Error al guardar la reserva. Inténtalo de nuevo.')
    }
  }

  // ESC key to close modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeModal()
        closeQuoteModal()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Smooth scroll
  useEffect(() => {
    const handleSmoothScroll = (e) => {
      const anchor = e.target.closest('a[href^="#"]')
      if (!anchor) return

      const href = anchor.getAttribute('href')
      const target = document.querySelector(href)
      if (!target) return

      e.preventDefault()
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.pageYOffset - 80,
        behavior: "smooth"
      })
    }
    document.addEventListener('click', handleSmoothScroll)
    return () => document.removeEventListener('click', handleSmoothScroll)
  }, [])

  return (
    <main>
      <section className="hero" id="inicio">
        <div className="hero-content container">
          <div>
            <h1>Vive la Experiencia<br />PRIMITIVOS</h1>
            <p>Restaurante temático con bar, bolera, billares, ping pong y futbolines en el corazón de Bogotá.</p>
            <div className="hero-buttons">
              <a className="btn btn-primary" href="#menu">Ver Menú</a>
              <a className="btn btn-outline" href="#reservas">Reservar Mesa</a>
            </div>
          </div>
        </div>
      </section>

      <section className="features container">
        <h2 className="section-title">Más Que un Restaurante</h2>
        <p className="section-subtitle">Primitivos es un espacio temático donde convergen la alta gastronomía, la coctelería de autor y el entretenimiento.</p>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon"><i className="fas fa-bowling-ball"></i></div>
            <h3>Bolera y Mini Bolera</h3>
            <p>Diversión garantizada con nuestras pistas de bolos profesionales.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><i className="fas fa-table-tennis"></i></div>
            <h3>Billares y Juegos</h3>
            <p>Mesas de billar, ping pong y futbolines para toda la familia.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><i className="fas fa-cocktail"></i></div>
            <h3>Bar Premium</h3>
            <p>Cócteles artesanales, licores seleccionados y el mejor ambiente.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><i className="fas fa-utensils"></i></div>
            <h3>Gastronomía</h3>
            <p>Deliciosa comida contemporánea para todos los gustos.</p>
          </div>
        </div>
      </section>

      <section className="menu-section" id="menu">
        <div className="container">
          <h2 className="section-title">Nuestro Menú</h2>
          <p className="section-subtitle">Sabores únicos que despiertan tus sentidos</p>

          <div className="menu-grid" id="menuGridContainer">
            {Object.keys(categorias).length === 0 ? (
              <p style={{ textAlign: 'center', color: '#888', gridColumn: '1/-1', padding: '40px' }}>Menú en actualización</p>
            ) : (
              Object.values(categorias).map(cat => (
                <div 
                  key={cat.nombre} 
                  className="menu-card" 
                  onClick={() => openCategoryModal(cat.nombre)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="menu-img">
                    <img 
                      src={cat.imagen || 'https://images.unsplash.com/photo-1555244162-803834f7003b?w=800&q=80'} 
                      alt={cat.nombre}
                      onError={(e) => e.target.src = 'https://images.unsplash.com/photo-1555244162-803834f7003b?w=800&q=80'}
                    />
                  </div>
                  <div className="menu-info">
                    <h3>{cat.nombre}</h3>
                    <p>{cat.count} opciones disponibles</p>
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <button
              type="button"
              className="btn btn-primary"
              id="verMenuCompletoBtn"
              onClick={openFullMenuModal}
            >
              Ver Menú Completo <i className="fas fa-utensils" style={{ marginLeft: '5px' }} />
            </button>
          </div>
        </div>
      </section>

      <section className="experience" id="experiencia">
        <div className="container">
          <h2 className="section-title">La Experiencia Primitivos</h2>
          <p className="section-subtitle">Cada detalle pensado para tu disfrute</p>
          <div className="gallery-grid">
            <div className="gallery-item">
              <img src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80" alt="Restaurante elegante" />
            </div>
            <div className="gallery-item">
              <img src="https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=800&q=80" alt="Ambiente bar" />
            </div>
            <div className="gallery-item">
              <img src="https://images.unsplash.com/photo-1534234828563-025082851261?w=800&q=80" alt="Billar" />
            </div>
            <div className="gallery-item">
              <img src="https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&q=80" alt="Cócteles" />
            </div>
            <div className="gallery-item">
              <img src="https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800&q=80" alt="Comida gourmet" />
            </div>
            <div className="gallery-item">
              <img src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&q=80" alt="Pizza" />
            </div>
          </div>
        </div>
      </section>

      <section className="gaming-zone" id="juegos">
        <div className="container">
          <h2 className="section-title">Zona de Juegos</h2>
          <p className="section-subtitle">Diversión sin límites en cada visita</p>

          <div className="games-grid">
            {games.map((game) => (
              <div key={game.id} className="game-card">
                <div className="game-icon"><i className={game.icon} /></div>
                <h3>{game.title}</h3>
                <p>{game.description}</p>
                <div className="game-price">
                  <span className="price-hour">${game.price.toLocaleString('es-CO')}<span>/hora</span></span>
                </div>
                <button className="btn btn-cotizar" type="button" onClick={() => openQuoteModal(game.title, game.price)}>
                  <i className="fas fa-gamepad" /> COTIZAR
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="reservation-section" id="reservas">
        <div className="container">
          <h2 className="section-title">Reserva Tu Mesa</h2>
          <p className="section-subtitle">Asegura tu lugar en la mejor experiencia de Bogotá</p>

          <div className="reservation-layout">
            <div className="reservation-info">
              <div className="info-item">
                <div className="info-icon"><i className="fas fa-calendar-alt" /></div>
                <div className="info-text">
                  <h4>Reserva Anticipada</h4>
                  <p>Garantiza tu mesa en las fechas más solicitadas. Ideal para grupos y eventos especiales.</p>
                </div>
              </div>
              <div className="info-item">
                <div className="info-icon"><i className="fas fa-user-friends" /></div>
                <div className="info-text">
                  <h4>Eventos Privados</h4>
                  <p>Contamos con comedor privado para celebraciones, reuniones corporativas y eventos especiales.</p>
                </div>
              </div>
              <div className="info-item">
                <div className="info-icon"><i className="fas fa-headset" /></div>
                <div className="info-text">
                  <h4>Atención Personalizada</h4>
                  <p>Nuestro equipo está disponible para ayudarte a planificar tu visita perfecta.</p>
                </div>
              </div>
            </div>

            <div className="reservation-card">
              <h3>Contáctanos</h3>
              <a href="https://wa.me/573007509970" className="btn-contact whatsapp">
                <i className="fab fa-whatsapp" /> Reservar por WhatsApp
              </a>
              <a href="tel:+573007509970" className="btn-contact phone">
                <i className="fas fa-phone-alt" /> 300 750 9970
              </a>
              <div className="hours-info">
                <p>Horario de Atención</p>
                <strong>Abierto hasta las 11:45 PM</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="location-section" id="ubicacion">
        <div className="container">
          <h2 className="section-title">Encuéntranos</h2>
          <p className="section-subtitle">En el corazón de Bogotá</p>

          <div className="location-layout">
            <div className="location-info">
              <div className="loc-item">
                <div className="loc-icon"><i className="fas fa-map-marker-alt" /></div>
                <div>
                  <h4>Dirección</h4>
                  <p>Centro Comercial Multiplaza, Bogotá</p>
                </div>
              </div>
              <div className="loc-item">
                <div className="loc-icon"><i className="fas fa-clock" /></div>
                <div>
                  <h4>Horario</h4>
                  <p>Lunes a Domingo<br />Hasta las 11:45 PM</p>
                </div>
              </div>
              <div className="loc-item">
                <div className="loc-icon"><i className="fas fa-directions" /></div>
                <div>
                  <h4>Cómo Llegar</h4>
                  <p>Fácil acceso en transporte público y amplio parqueadero disponible</p>
                  <a
                    href="https://maps.app.goo.gl/u8mfiSZDu4DcyQhBA"
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary"
                    style={{ marginTop: '10px', fontSize: '0.8rem', padding: '8px 20px' }}
                  >
                    <i className="fas fa-location-arrow" /> Abrir en Google Maps
                  </a>
                </div>
              </div>
            </div>

            <div className="map-container">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d7487.978702057143!2d-74.12496643091971!3d4.650804006299218!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8e3f9d44966518c9%3A0x39d7a8d7600c8985!2sDinoverso%20Restaurante%2C%20Juegos%2C%20Bar!5e1!3m2!1ses!2sco!4v1775933112318!5m2!1ses!2sco"
                width="100%"
                height="400"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Ubicación de Dinoverso Restaurante"
              />
              <div style={{ textAlign: 'center', marginTop: '15px' }}>
                <a
                  href="https://maps.app.goo.gl/u8mfiSZDu4DcyQhBA"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'var(--color-gold)', fontSize: '0.9rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  <i className="fas fa-external-link-alt" /> Abrir mapa completo en Google Maps
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Tetrix />

      <section className="testimonials">
        <div className="container">
          <div className="stars-header">
            <div className="stars">
              <i className="fas fa-star" /><i className="fas fa-star" /><i className="fas fa-star" /><i className="fas fa-star" /><i className="fas fa-star-half-alt" />
            </div>
            <h2 className="section-title">4.4 Estrellas</h2>
            <p className="section-subtitle">4,716 opiniones en Google - Lo que dicen nuestros clientes</p>
          </div>

          <div className="reviews-grid">
            {reviews.map((review) => (
              <div key={review.id} className="review-card">
                <div className="review-stars">
                  {Array.from({ length: review.stars }, (_, index) => (
                    <i key={index} className="fas fa-star" />
                  ))}
                </div>
                <p className="review-text">{review.text}</p>
                <div className="review-author">
                  <strong>{review.author}</strong>
                  <span>{review.date}</span>
                </div>
                <i className="fas fa-quote-right quote-icon" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className={`menu-modal${menuModalOpen ? ' active' : ''}`} onClick={closeModal}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <button className="modal-close" id="modalClose" type="button" onClick={closeModal}><i className="fas fa-times" /></button>
          <div className="modal-header">
            <h2 id="modalTitle">{menuModalTitle}</h2>
            <p id="modalSubtitle">{menuModalSubtitle}</p>
          </div>
          <div className="modal-body" id="modalBody">
            {menuModalItems.map((item) => (
              <div key={item.id} className="menu-item">
                <div className="menu-item-img">
                  <img src={item.image} alt={item.title} />
                </div>
                <div className="menu-item-info">
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
                <div className="menu-item-price">{item.price}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`quote-modal${quoteModalOpen ? ' active' : ''}`} onClick={closeQuoteModal}>
        <div className="quote-modal-content" onClick={(e) => e.stopPropagation()}>
          <button className="quote-modal-close" type="button" onClick={closeQuoteModal}><i className="fas fa-times" /></button>
          <div className="quote-header">
            <i className="fas fa-gamepad" />
            <h2>Cotizar <span id="gameName">{selectedGame}</span></h2>
          </div>
          <div className="quote-body">
            <div className="price-display">
              <span className="price-label">Precio por hora:</span>
              <span className="price-value" id="gamePrice">{formatMoney(gamePrice)}</span>
            </div>
            <form id="quoteForm" className="quote-form" onSubmit={handleQuoteSubmit}>
              <div className="form-group">
                <label htmlFor="quoteDuration"><i className="fas fa-hourglass-half" /> Duración (horas)</label>
                <select id="quoteDuration" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                  <option value={1}>1 hora</option>
                  <option value={2}>2 horas</option>
                  <option value={3}>3 horas</option>
                  <option value={4}>4 horas</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="quoteName"><i className="fas fa-user" /> Nombre completo</label>
                <input
                  id="quoteName"
                  type="text"
                  value={quoteName}
                  onChange={(e) => setQuoteName(e.target.value)}
                  required
                  placeholder="Tu nombre"
                />
              </div>
              <div className="form-group">
                <label htmlFor="quotePhone"><i className="fas fa-phone" /> Teléfono / WhatsApp</label>
                <input
                  id="quotePhone"
                  type="tel"
                  value={quotePhone}
                  onChange={(e) => setQuotePhone(e.target.value)}
                  required
                  placeholder="300 123 4567"
                />
              </div>
              <div className="total-price">
                <span>Total estimado:</span>
                <strong id="totalAmount">{calculateTotal()}</strong>
              </div>
              <button type="submit" className="btn btn-primary btn-submit">
                <i className="fab fa-whatsapp" /> Solicitar por WhatsApp
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  )
}

export default Main