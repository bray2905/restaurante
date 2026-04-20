import { useEffect, useMemo, useState } from 'react'
import { productos, pedidos, mesas as mesasService, clientes, facturas, reservasJuegos, configuracion } from '../services/supabase.js'
import '../admin.css'

const initialPedidoForm = {
  cliente: '',
  mesa: '',
  items: [{ descripcion: '', cantidad: 1, precio: 0, productoId: null }],
}

const initialPedidoEdit = {
  id: null,
  cliente: '',
  mesa: '',
  estado: 'pendiente',
  items: [{ descripcion: '', cantidad: 1, precio: 0, productoId: null }],
}

const initialReservaForm = {
  juego: '',
  cliente: '',
  telefono: '',
  fecha: '',
  hora: '',
  duracion: 1,
  personas: 2,
  precioHora: 0,
  total: 0,
}

const initialProductoForm = {
  id: null,
  nombre: '',
  categoria: 'Entradas',
  precio: 0,
  stock: 0,
  estado: 'disponible',
  descripcion: '',
  imagenPreview: '',
  imagenData: '',
}

const initialFacturaForm = {
  tipoDoc: 'CC',
  numero: '',
  nombre: '',
  email: '',
  telefono: '',
  direccion: '',
  items: [{ descripcion: '', cantidad: 1, valorUnitario: 0, productoId: null }],
}

const initialConfigForm = {
  razon_social: 'Primitivos Restaurante Bar SAS',
  nit: '901.234.567-8',
  resolucion_dian: '18740012345678',
  iva_porcentaje: '19',
  retencion_fuente: '2.5',
}

function formatMoney(value) {
  return '$' + Number(value || 0).toLocaleString('es-CO')
}

function generateCUFE() {
  return 'PRIM' + new Date().toISOString().replace(/[-:T.Z]/g, '').substring(0, 14) +
    Math.random().toString(36).substring(2, 10).toUpperCase()
}

function Admin() {
  const [activeSection, setActiveSection] = useState('dashboard')
  const [sidebarActive, setSidebarActive] = useState(false)
  const [adminName, setAdminName] = useState('Administrador')
  const [orders, setOrders] = useState([])
  const [reservations, setReservations] = useState([])
  const [inventory, setInventory] = useState([])
  const [invoices, setInvoices] = useState([])
  const [clients, setClients] = useState([])
  const [mesas, setMesas] = useState([])
  const [stats, setStats] = useState({
    pedidosHoy: 0,
    ventasHoy: 0,
    clientesHoy: 0,
    mesasOcupadas: '0/0',
    bolos: 0,
    futbolin: 0,
    pingPong: 0,
    billares: 0,
  })

  const [alert, setAlert] = useState({ visible: false, message: '', type: 'success' })
  const [loading, setLoading] = useState(false)
  const [pedidoFilter, setPedidoFilter] = useState('todos')

  const [pedidoModalOpen, setPedidoModalOpen] = useState(false)
  const [editarPedidoModalOpen, setEditarPedidoModalOpen] = useState(false)
  const [reservaJuegoModalOpen, setReservaJuegoModalOpen] = useState(false)
  const [productoModalOpen, setProductoModalOpen] = useState(false)
  const [facturaModalOpen, setFacturaModalOpen] = useState(false)
  const [savingPedido, setSavingPedido] = useState(false)
  const [savingPedidoEdit, setSavingPedidoEdit] = useState(false)
  const [savingReserva, setSavingReserva] = useState(false)
  const [savingProducto, setSavingProducto] = useState(false)
  const [savingFactura, setSavingFactura] = useState(false)
  const [savingConfig, setSavingConfig] = useState(false)

  const [pedidoForm, setPedidoForm] = useState(initialPedidoForm)
  const [pedidoEdit, setPedidoEdit] = useState(initialPedidoEdit)
  const [reservaForm, setReservaForm] = useState(initialReservaForm)
  const [productoForm, setProductoForm] = useState(initialProductoForm)
  const [facturaForm, setFacturaForm] = useState(initialFacturaForm)
  const [configForm, setConfigForm] = useState(initialConfigForm)

  const fechaHoy = useMemo(() => new Date().toLocaleDateString('es-CO', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  }), [])

  const filteredOrders = useMemo(() => {
    if (pedidoFilter === 'todos') return orders
    return orders.filter((pedido) => pedido.estado === pedidoFilter)
  }, [orders, pedidoFilter])

  const pedidoTotal = useMemo(() => {
    return pedidoForm.items.reduce((sum, item) => sum + Number(item.cantidad || 0) * Number(item.precio || 0), 0)
  }, [pedidoForm.items])

  const editarPedidoTotal = useMemo(() => {
    return pedidoEdit.items.reduce((sum, item) => sum + Number(item.cantidad || 0) * Number(item.precio || 0), 0)
  }, [pedidoEdit.items])

  const facturaTotales = useMemo(() => {
    const subtotal = facturaForm.items.reduce((sum, item) => sum + Number(item.cantidad || 0) * Number(item.valorUnitario || 0), 0)
    const iva = Math.round(subtotal * 0.19)
    return { subtotal, iva, total: subtotal + iva }
  }, [facturaForm.items])

  const mergedClients = useMemo(() => {
    const clientMap = new Map()

    const parseDate = (value) => {
      if (!value) return null
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? null : date
    }

    const buildKey = ({ numeroDocumento, email, telefono, nombre }) => {
      const doc = String(numeroDocumento || '').trim().toLowerCase()
      if (doc) return `doc:${doc}`
      const mail = String(email || '').trim().toLowerCase()
      if (mail) return `mail:${mail}`
      const phone = String(telefono || '').trim().toLowerCase()
      if (phone) return `phone:${phone}`
      return `name:${String(nombre || 'anonimo').trim().toLowerCase()}`
    }

    const upsertClient = ({
      nombre,
      numeroDocumento,
      telefono,
      email,
      total = 0,
      visita = null,
    }) => {
      if (!String(nombre || '').trim()) return
      const key = buildKey({ numeroDocumento, email, telefono, nombre })
      const existing = clientMap.get(key) || {
        nombre: '',
        numero_documento: '',
        telefono: '',
        email: '',
        total_compras: 0,
        ultima_visita: null,
      }

      const visitaDate = parseDate(visita)
      const ultimaActual = parseDate(existing.ultima_visita)
      const ultimaVisita =
        visitaDate && (!ultimaActual || visitaDate > ultimaActual)
          ? visitaDate.toISOString()
          : existing.ultima_visita

      clientMap.set(key, {
        nombre: existing.nombre || nombre || '',
        numero_documento: existing.numero_documento || numeroDocumento || '',
        telefono: existing.telefono || telefono || '',
        email: existing.email || email || '',
        total_compras: Number(existing.total_compras || 0) + Number(total || 0),
        ultima_visita: ultimaVisita,
      })
    }

    ;(Array.isArray(clients) ? clients : []).forEach((cliente) => {
      upsertClient({
        nombre: cliente.nombre,
        numeroDocumento: cliente.numero_documento || cliente.documento,
        telefono: cliente.telefono,
        email: cliente.email,
        total: cliente.total_compras || cliente.totalCompras || 0,
        visita: cliente.ultima_visita,
      })
    })

    // Clientes con pedidos (ej. los que estan en mesa)
    ;(Array.isArray(orders) ? orders : []).forEach((pedido) => {
      upsertClient({
        nombre: pedido.cliente_nombre || pedido.cliente,
        total: pedido.total || 0,
        visita: pedido.fecha_pedido || pedido.fecha,
      })
    })

    // Clientes con facturas emitidas
    ;(Array.isArray(invoices) ? invoices : []).forEach((factura) => {
      upsertClient({
        nombre: factura.cliente_nombre || factura.cliente,
        numeroDocumento: factura.numero_documento || factura.numero,
        telefono: factura.telefono,
        email: factura.email,
        total: factura.total || 0,
        visita: factura.fecha_emision,
      })
    })

    ;(Array.isArray(reservations) ? reservations : []).forEach((reserva) => {
      upsertClient({
        nombre: reserva.cliente_nombre || reserva.cliente,
        telefono: reserva.telefono,
        total: reserva.total || 0,
        visita: reserva.fecha_creacion || reserva.fecha,
      })
    })

    return Array.from(clientMap.values()).sort((a, b) => {
      const aDate = parseDate(a.ultima_visita)
      const bDate = parseDate(b.ultima_visita)
      if (!aDate && !bDate) return String(a.nombre).localeCompare(String(b.nombre))
      if (!aDate) return 1
      if (!bDate) return -1
      return bDate - aDate
    })
  }, [clients, orders, invoices, reservations])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (localStorage.getItem('primitivos_admin_logged') !== 'true') {
      window.location.hash = '#login'
      return
    }
    const savedUser = localStorage.getItem('primitivos_admin_user')
    if (savedUser) setAdminName(savedUser.charAt(0).toUpperCase() + savedUser.slice(1))
    if (window.location.hash.startsWith('#factura')) setActiveSection('facturacion')
    loadInitialData()
  }, [])

  useEffect(() => {
    const totalMesas = mesas.length
    const ocupadas = mesas.filter((mesa) => mesa.estado === 'ocupada').length
    const pedidosHoy = orders.filter((pedido) => isToday(pedido.fecha_pedido || pedido.fecha)).length
    const reservasHoy = reservations.filter((reserva) => isToday(reserva.fecha || reserva.fecha_creacion)).length

    const ventasPedidos = orders.reduce((sum, pedido) => sum + Number(pedido.total || 0), 0)
    const ventasJuegos = reservations.reduce((sum, reserva) => sum + Number(reserva.total || 0), 0)

    const clientesSet = new Set([
      ...orders.map((p) => p.cliente_nombre || p.cliente),
      ...reservations.map((r) => r.cliente_nombre || r.cliente),
    ].filter(Boolean))

    const resumenJuegos = ['Bolos', 'Futbolín', 'Ping Pong', 'Billares'].reduce((acc, juego) => {
      acc[juego] = reservations.filter((r) => r.juego === juego).length
      return acc
    }, {})

    setStats({
      pedidosHoy: pedidosHoy + reservasHoy,
      ventasHoy: ventasPedidos + ventasJuegos,
      clientesHoy: clientesSet.size,
      mesasOcupadas: `${ocupadas}/${totalMesas}`,
      bolos: resumenJuegos.Bolos || 0,
      futbolin: resumenJuegos['Futbolín'] || 0,
      pingPong: resumenJuegos['Ping Pong'] || 0,
      billares: resumenJuegos.Billares || 0,
    })
  }, [orders, reservations, mesas])

  const isToday = (value) => {
    if (!value) return false
    const date = new Date(value)
    const today = new Date()
    return date.toDateString() === today.toDateString()
  }

  const showAlert = (message, type = 'success') => {
    setAlert({ visible: true, message, type })
    window.setTimeout(() => {
      setAlert((prev) => ({ ...prev, visible: false }))
    }, 3000)
  }

  const loadInitialData = async () => {
    setLoading(true)
    try {
      await Promise.all([
        loadOrders(),
        loadInventory(),
        loadMesas(),
        loadReservations(),
        loadInvoices(),
        loadClients(),
        loadConfig(),
      ])
    } catch (error) {
      showAlert(error.message || 'Error cargando datos', 'error')
    } finally {
      setLoading(false)
    }
  }

  const loadOrders = async () => {
    try {
      const data = await pedidos.listar()
      setOrders(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('loadOrders', error)
    }
  }

  const loadInventory = async () => {
    try {
      const data = await productos.listar()
      setInventory(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('loadInventory', error)
    }
  }

  const loadMesas = async () => {
    try {
      const data = await mesasService.listar()
      setMesas(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('loadMesas', error)
    }
  }

  const loadInvoices = async () => {
    try {
      const data = await facturas.listar()
      setInvoices(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('loadInvoices', error)
    }
  }

  const loadClients = async () => {
    try {
      const data = await clientes.listar()
      setClients(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('loadClients', error)
    }
  }

  const loadReservations = async () => {
    try {
      const data = await reservasJuegos.listar()
      setReservations(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('loadReservations', error)
    }
  }

  const loadConfig = async () => {
    try {
      const data = await configuracion.listar()
      const mapped = (Array.isArray(data) ? data : []).reduce((acc, item) => {
        acc[item.clave] = item.valor
        return acc
      }, {})
      setConfigForm((prev) => ({ ...prev, ...mapped }))
    } catch (error) {
      console.error('loadConfig', error)
    }
  }

  const handleSectionChange = (section) => {
    setActiveSection(section)
    setSidebarActive(false)
    if (section === 'pedidos') loadOrders()
    if (section === 'inventario') loadInventory()
    if (section === 'facturacion') loadInvoices()
    if (section === 'clientes') loadClients()
    if (section === 'mesas') loadMesas()
    if (section === 'reservas-juegos') loadReservations()
    if (section === 'configuracion') loadConfig()
  }

  const logout = () => {
    localStorage.removeItem('primitivos_admin_logged')
    localStorage.removeItem('primitivos_admin_user')
    window.location.hash = '#login'
  }

  const toggleSidebar = () => setSidebarActive((prev) => !prev)

  const openModal = (modalName) => {
    switch (modalName) {
      case 'pedidoModal':
        setPedidoForm(initialPedidoForm)
        setPedidoModalOpen(true)
        break
      case 'editarPedidoModal':
        setEditarPedidoModalOpen(true)
        break
      case 'reservaJuegoModal':
        setReservaForm(initialReservaForm)
        setReservaJuegoModalOpen(true)
        break
      case 'productoModal':
        setProductoForm(initialProductoForm)
        setProductoModalOpen(true)
        break
      case 'facturaModal':
        setFacturaForm(initialFacturaForm)
        setFacturaModalOpen(true)
        break
      default:
        break
    }
    document.body.style.overflow = 'hidden'
  }

  const closeModal = (modalName) => {
    switch (modalName) {
      case 'pedidoModal':
        setPedidoModalOpen(false)
        break
      case 'editarPedidoModal':
        setEditarPedidoModalOpen(false)
        break
      case 'reservaJuegoModal':
        setReservaJuegoModalOpen(false)
        break
      case 'productoModal':
        setProductoModalOpen(false)
        break
      case 'facturaModal':
        setFacturaModalOpen(false)
        break
      default:
        break
    }
    document.body.style.overflow = ''
  }

  const updatePedidoItem = (index, field, value, edit = false) => {
    const form = edit ? pedidoEdit : pedidoForm
    const updatedItems = form.items.map((item, idx) => {
      if (idx !== index) return item

      if (field === 'productoId') {
        const selectedId = Number(value)
        const productMatch = inventory.find((producto) => Number(producto.id) === selectedId)

        return {
          ...item,
          descripcion: productMatch?.nombre || '',
          productoId: productMatch?.id || null,
          // Siempre usa el precio actual del inventario para evitar inconsistencias.
          precio: Number(productMatch?.precio || 0),
        }
      }

      return {
        ...item,
        [field]: Number(value),
      }
    })

    if (edit) {
      setPedidoEdit((prev) => ({ ...prev, items: updatedItems }))
    } else {
      setPedidoForm((prev) => ({ ...prev, items: updatedItems }))
    }
  }

  const addPedidoItem = () => {
    setPedidoForm((prev) => ({
      ...prev,
      items: [...prev.items, { descripcion: '', cantidad: 1, precio: 0, productoId: null }],
    }))
  }

  const addPedidoEditItem = () => {
    setPedidoEdit((prev) => ({
      ...prev,
      items: [...prev.items, { descripcion: '', cantidad: 1, precio: 0, productoId: null }],
    }))
  }

  const guardarPedido = async (event) => {
    event.preventDefault()
    if (!pedidoForm.mesa) return showAlert('Selecciona una mesa', 'error')
    if (!pedidoForm.items.some((item) => item.productoId && item.cantidad > 0)) {
      return showAlert('Agrega al menos un producto', 'error')
    }

    try {
      setSavingPedido(true)

      const mappedItems = pedidoForm.items
        .filter((item) => item.productoId && item.cantidad > 0)
        .map((item) => {
          const product = inventory.find((producto) => Number(producto.id) === Number(item.productoId))

          return {
            descripcion: product?.nombre || item.descripcion,
            // Persistimos precio desde inventario para evitar inconsistencias.
            precio: Number(product?.precio ?? item.precio),
            cantidad: Number(item.cantidad),
            productoId: product?.id,
          }
        })

      const missingProduct = mappedItems.find((item) => !item.productoId)
      if (missingProduct) {
        return showAlert('Cada item del pedido debe coincidir con un producto existente en Inventario', 'error')
      }

      const pedidoData = {
        cliente: pedidoForm.cliente || 'Sin nombre',
        mesa: Number(pedidoForm.mesa),
        total: pedidoTotal,
        items: mappedItems,
      }

      await pedidos.crear(pedidoData)
      await Promise.all([loadOrders(), loadMesas()])
      setPedidoModalOpen(false)
      showAlert('Pedido creado correctamente')
    } catch (error) {
      showAlert(error.message || 'Error creando pedido', 'error')
    } finally {
      setSavingPedido(false)
    }
  }

  const editarPedido = (pedido) => {
    setPedidoEdit({
      id: pedido.id,
      cliente: pedido.cliente || pedido.cliente_nombre || '',
      mesa: pedido.mesa || pedido.mesa_id || '',
      estado: pedido.estado || 'pendiente',
      items: (pedido.items || []).map((item) => {
        const byId = inventory.find((producto) => Number(producto.id) === Number(item.productoId || item.producto_id))
        const byName = inventory.find(
          (producto) => String(producto.nombre || '').trim().toLowerCase() === String(item.descripcion || item.nombre || '').trim().toLowerCase()
        )
        const product = byId || byName

        return {
          descripcion: product?.nombre || item.descripcion || item.nombre || '',
          cantidad: item.cantidad || 1,
          precio: Number(product?.precio ?? item.precio ?? item.precio_unitario ?? 0),
          productoId: product?.id || item.productoId || item.producto_id || null,
        }
      }),
    })
    setEditarPedidoModalOpen(true)
    document.body.style.overflow = 'hidden'
  }

  const guardarEdicionPedido = async (event) => {
    event.preventDefault()
    if (!pedidoEdit.mesa) return showAlert('Selecciona una mesa', 'error')

    try {
      setSavingPedidoEdit(true)
      await pedidos.actualizar(pedidoEdit.id, {
        cliente_nombre: pedidoEdit.cliente,
        mesa_id: Number(pedidoEdit.mesa),
        total: editarPedidoTotal,
        estado: pedidoEdit.estado
      })
      await Promise.all([loadOrders(), loadMesas()])
      setEditarPedidoModalOpen(false)
      showAlert('Pedido actualizado')
    } catch (error) {
      showAlert(error.message || 'Error actualizando pedido', 'error')
    } finally {
      setSavingPedidoEdit(false)
    }
  }

  const eliminarPedido = async () => {
    try {
      await pedidos.eliminar(pedidoEdit.id)
      await loadOrders()
      setEditarPedidoModalOpen(false)
      showAlert('Pedido eliminado')
    } catch (error) {
      showAlert(error.message || 'Error eliminando pedido', 'error')
    }
  }

  const cambiarEstadoPedido = async (pedido) => {
    const ciclo = ['pendiente', 'en-proceso', 'completado']
    const idx = ciclo.indexOf(pedido.estado)
    const nuevoEstado = ciclo[(idx === -1 ? 0 : idx + 1) % ciclo.length]
    try {
      await pedidos.actualizar(pedido.id, { estado: nuevoEstado })
      await loadOrders()
      showAlert(`Estado cambiado a ${nuevoEstado}`)
    } catch (error) {
      showAlert(error.message || 'Error actualizando estado', 'error')
    }
  }

  const updateReservaField = (field, value) => {
    setReservaForm((prev) => {
      const updated = { ...prev, [field]: value }
      if (field === 'juego') {
        const precios = {
          Billares: 15000,
          'Futbolín': 12000,
          Bolos: 20000,
          'Ping Pong': 10000,
        }
        updated.precioHora = precios[value] || 0
      }
      updated.total = updated.precioHora * updated.duracion
      return updated
    })
  }

  const guardarReservaJuego = async (event) => {
    event.preventDefault()
    if (!reservaForm.juego) return showAlert('Selecciona un juego', 'error')

    try {
      setSavingReserva(true)
      await reservasJuegos.crear({
        nombre: reservaForm.cliente || 'Sin nombre',
        telefono: reservaForm.telefono,
        juego: reservaForm.juego,
        fecha: reservaForm.fecha,
        hora: reservaForm.hora,
        duracion: reservaForm.duracion,
        precioHora: reservaForm.precioHora
      })
      await loadReservations()
      setReservaJuegoModalOpen(false)
      showAlert('Reserva confirmada')
    } catch (error) {
      showAlert(error.message || 'Error guardando reserva', 'error')
    } finally {
      setSavingReserva(false)
    }
  }

  const eliminarReservaJuego = async (id) => {
    try {
      await reservasJuegos.eliminar(id)
      await loadReservations()
      showAlert('Reserva eliminada')
    } catch (error) {
      showAlert(error.message || 'Error eliminando reserva', 'error')
    }
  }

  const editarProducto = (producto) => {
    setProductoForm({
      id: producto.id,
      nombre: producto.nombre || '',
      categoria: producto.categoria || 'Entradas',
      precio: producto.precio || 0,
      stock: producto.stock || 0,
      estado: producto.estado || 'disponible',
      descripcion: producto.descripcion || '',
      imagenPreview: producto.imagen_url || '',
      imagenData: producto.imagen_url || '',
    })
    setProductoModalOpen(true)
    document.body.style.overflow = 'hidden'
  }

  const guardarProducto = async (event) => {
    event.preventDefault()
    if (!productoForm.nombre.trim()) return showAlert('Nombre requerido', 'error')
    if (productoForm.precio < 0) return showAlert('Precio inválido', 'error')

    const productoData = {
      nombre: productoForm.nombre,
      categoria: productoForm.categoria,
      precio: productoForm.precio,
      stock: productoForm.stock,
      estado: productoForm.estado,
      descripcion: productoForm.descripcion,
      imagen_url: productoForm.imagenData,
    }

    try {
      setSavingProducto(true)
      if (productoForm.id) {
        await productos.actualizar(productoForm.id, productoData)
      } else {
        await productos.crear(productoData)
      }
      await loadInventory()
      setProductoModalOpen(false)
      setProductoForm(initialProductoForm)
      showAlert(productoForm.id ? 'Producto actualizado' : 'Producto agregado')
    } catch (error) {
      showAlert(error.message || 'Error guardando producto', 'error')
    } finally {
      setSavingProducto(false)
    }
  }

  const eliminarProducto = async (id) => {
    try {
      await productos.eliminar(id)
      await loadInventory()
      showAlert('Producto eliminado')
    } catch (error) {
      showAlert(error.message || 'Error eliminando producto', 'error')
    }
  }

  const handleProductoImage = (event) => {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      setProductoForm((prev) => ({ ...prev, imagenPreview: e.target.result, imagenData: e.target.result }))
    }
    reader.readAsDataURL(file)
  }

  const toggleMesa = async (mesa) => {
    // Esta función necesitaría una actualización en Supabase
    // Por ahora, mantendremos la funcionalidad básica
    const nuevoEstado = mesa.estado === 'ocupada' ? 'disponible' : 'ocupada'
    try {
      // await apiFetch(`mesas.php?id=${mesa.id}`, {
      //   method: 'PUT',
      //   body: JSON.stringify({ estado: nuevoEstado }),
      // })
      await loadMesas()
      showAlert(`Mesa ${mesa.numero || mesa.id} ${nuevoEstado}`)
    } catch (error) {
      showAlert(error.message || 'Error actualizando mesa', 'error')
    }
  }

  const resetMesas = async () => {
    // Esta función necesitaría una actualización en Supabase
    // Por ahora, mantendremos la funcionalidad básica
    try {
      // await apiFetch('mesas.php?reset=1', { method: 'PUT', body: JSON.stringify({}) })
      await loadMesas()
      showAlert('Mesas liberadas')
    } catch (error) {
      showAlert(error.message || 'Error reseteando mesas', 'error')
    }
  }

  const addFacturaItem = () => {
    setFacturaForm((prev) => ({
      ...prev,
      items: [...prev.items, { descripcion: '', cantidad: 1, valorUnitario: 0, productoId: null }],
    }))
  }

  const updateFacturaItem = (index, field, value) => {
    if (field === 'productoId') {
      const selectedId = Number(value)
      const productMatch = inventory.find((producto) => Number(producto.id) === selectedId)

      setFacturaForm((prev) => ({
        ...prev,
        items: prev.items.map((item, idx) =>
          idx === index
            ? {
              ...item,
              productoId: productMatch?.id || null,
              descripcion: productMatch?.nombre || '',
              valorUnitario: Number(productMatch?.precio || 0),
            }
            : item
        ),
      }))
      return
    }

    setFacturaForm((prev) => ({
      ...prev,
      items: prev.items.map((item, idx) =>
        idx === index ? { ...item, [field]: field === 'descripcion' ? value : Number(value) } : item
      ),
    }))
  }

  const updateConfigField = (field, value) => {
    setConfigForm((prev) => ({ ...prev, [field]: value }))
  }

  const guardarConfiguracion = async (event) => {
    event.preventDefault()
    try {
      setSavingConfig(true)
      await configuracion.guardar(configForm)
      await loadConfig()
      showAlert('Configuración guardada correctamente')
    } catch (error) {
      showAlert(error.message || 'Error guardando configuración', 'error')
    } finally {
      setSavingConfig(false)
    }
  }

  const guardarFactura = async (event) => {
    event.preventDefault()
    if (!facturaForm.items.length) return showAlert('Agrega al menos un item', 'error')
    if (!facturaForm.nombre.trim()) return showAlert('Nombre del cliente es requerido', 'error')

    const mappedItems = facturaForm.items
      .filter((item) => item.productoId && item.cantidad > 0)
      .map((item) => {
        const product = inventory.find((producto) => Number(producto.id) === Number(item.productoId))
        return {
          descripcion: product?.nombre || item.descripcion,
          cantidad: Number(item.cantidad),
          valorUnitario: Number(product?.precio ?? item.valorUnitario),
          productoId: product?.id,
        }
      })

    if (!mappedItems.length) {
      return showAlert('Selecciona al menos un producto de inventario en los items', 'error')
    }

    const facturaData = {
      tipoDoc: facturaForm.tipoDoc,
      numero: facturaForm.numero,
      nombre: facturaForm.nombre,
      email: facturaForm.email,
      telefono: facturaForm.telefono,
      direccion: facturaForm.direccion,
      items: mappedItems,
    }

    try {
      setSavingFactura(true)
      const nuevaFactura = await facturas.crear(facturaData)
      await loadInvoices()
      localStorage.setItem('factura_actual', JSON.stringify({
        numero: nuevaFactura.numero_factura,
        fecha: new Date().toLocaleString('es-CO'),
        cliente: facturaForm.nombre,
        documento: facturaForm.numero,
        direccion: facturaForm.direccion,
        items: facturaForm.items,
        subtotal: facturaTotales.subtotal,
        iva: facturaTotales.iva,
        total: facturaTotales.total,
        formaPago: 'Efectivo',
        cambio: '0',
      }))
      setFacturaModalOpen(false)
      window.location.hash = '#factura'
      showAlert('Factura generada')
    } catch (error) {
      showAlert(error.message || 'Error generando factura', 'error')
    } finally {
      setSavingFactura(false)
    }
  }

  return (
    <div className={`admin-layout${sidebarActive ? ' sidebar-open' : ''}`}>
      {alert.visible && (
        <div className={`toast toast-${alert.type}`}>
          {alert.message}
        </div>
      )}
      <aside className={`sidebar${sidebarActive ? ' active' : ''}`} id="sidebar">
        <div className="sidebar-header">
          <h2><i className="fas fa-crown"></i> PRIMITIVOS</h2>
          <p>Panel de Control</p>
        </div>
        <nav className="sidebar-nav">
          <button className={`nav-item${activeSection === 'dashboard' ? ' active' : ''}`} onClick={() => handleSectionChange('dashboard')}>
            <i className="fas fa-tachometer-alt"></i> Dashboard
          </button>
          <button className={`nav-item${activeSection === 'pedidos' ? ' active' : ''}`} onClick={() => handleSectionChange('pedidos')}>
            <i className="fas fa-shopping-cart"></i> Pedidos
            <span className="badge" style={{ display: orders.length ? 'inline-flex' : 'none' }}>{orders.length}</span>
          </button>
          <button className={`nav-item${activeSection === 'reservas-juegos' ? ' active' : ''}`} onClick={() => handleSectionChange('reservas-juegos')}>
            <i className="fas fa-gamepad"></i> Reservas Juegos
          </button>
          <button className={`nav-item${activeSection === 'inventario' ? ' active' : ''}`} onClick={() => handleSectionChange('inventario')}>
            <i className="fas fa-boxes"></i> Inventario
          </button>
          <button className={`nav-item${activeSection === 'facturacion' ? ' active' : ''}`} onClick={() => handleSectionChange('facturacion')}>
            <i className="fas fa-file-invoice-dollar"></i> Facturación
          </button>
          <button className={`nav-item${activeSection === 'clientes' ? ' active' : ''}`} onClick={() => handleSectionChange('clientes')}>
            <i className="fas fa-users"></i> Clientes
          </button>
          <button className={`nav-item${activeSection === 'mesas' ? ' active' : ''}`} onClick={() => handleSectionChange('mesas')}>
            <i className="fas fa-chair"></i> Mesas
          </button>
          <button className={`nav-item${activeSection === 'reportes' ? ' active' : ''}`} onClick={() => handleSectionChange('reportes')}>
            <i className="fas fa-chart-bar"></i> Reportes
          </button>
          <button className={`nav-item${activeSection === 'configuracion' ? ' active' : ''}`} onClick={() => handleSectionChange('configuracion')}>
            <i className="fas fa-cog"></i> Configuración
          </button>
        </nav>
        <div className="sidebar-footer">
          <button onClick={logout} className="btn-logout">
            <i className="fas fa-sign-out-alt"></i> Cerrar Sesión
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="top-header">
          <button className="btn-menu" onClick={toggleSidebar}><i className="fas fa-bars"></i></button>
          <div className="header-right">
            <div className="notifications">
              <i className="fas fa-bell"></i>
              <span className="notif-count" style={{ display: orders.filter((o) => o.estado === 'pendiente').length ? 'inline-flex' : 'none' }}>
                {orders.filter((o) => o.estado === 'pendiente').length}
              </span>
            </div>
            <div className="user-info">
              <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(adminName)}&background=FFD700&color=000&size=40`} alt="Admin" />
              <span id="adminName">{adminName}</span>
            </div>
          </div>
        </header>

        <section id="dashboard" className={activeSection === 'dashboard' ? 'section active' : 'section'}>
          <div className="section-header panel-header">
            <div>
              <h1>Dashboard</h1>
              <p>Resumen general - <span id="fechaHoy">{fechaHoy}</span></p>
            </div>
          </div>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg,#FFD700,#FF8C00)' }}><i className="fas fa-shopping-cart"></i></div>
              <div className="stat-info"><h3 id="statPedidosHoy">{stats.pedidosHoy}</h3><p>Pedidos / Juegos</p></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg,#00C851,#007E33)' }}><i className="fas fa-dollar-sign"></i></div>
              <div className="stat-info"><h3 id="statVentasHoy">{formatMoney(stats.ventasHoy)}</h3><p>Ventas Hoy</p></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg,#2979FF,#1565C0)' }}><i className="fas fa-users"></i></div>
              <div className="stat-info"><h3 id="statClientesHoy">{stats.clientesHoy}</h3><p>Clientes Hoy</p></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg,#FF1744,#D50000)' }}><i className="fas fa-chair"></i></div>
              <div className="stat-info"><h3 id="statMesasOcupadas">{stats.mesasOcupadas}</h3><p>Mesas Ocupadas</p></div>
            </div>
          </div>
          <div className="dashboard-grid">
            <div className="card">
              <div className="card-header"><h3><i className="fas fa-clock"></i> Actividad Reciente</h3></div>
              <div className="card-body" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {orders.length > 0 ? orders.slice(0, 6).map((pedido) => (
                  <div key={pedido.id} style={{ marginBottom: '14px' }}>
                    <strong>Pedido #{pedido.id}</strong>
                    <div style={{ color: '#a0a0a0', fontSize: '0.9rem' }}>{pedido.cliente_nombre || pedido.cliente || 'Anónimo'} · Mesa {pedido.mesa || pedido.mesa_id || 'N/A'}</div>
                  </div>
                )) : <p style={{ textAlign: 'center', color: '#888', padding: '40px' }}>Sin actividad</p>}
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h3><i className="fas fa-gamepad"></i> Juegos Hoy</h3></div>
              <div className="card-body">
                <div className="mini-stats">
                  <div className="mini-stat"><i className="fas fa-bowling-ball" style={{ color: '#FF6B6B' }}></i><div><span>Bolos</span><strong id="miniBolos">{stats.bolos}</strong></div></div>
                  <div className="mini-stat"><i className="fas fa-futbol" style={{ color: '#4ECDC4' }}></i><div><span>Futbolín</span><strong id="miniFutbolin">{stats.futbolin}</strong></div></div>
                  <div className="mini-stat"><i className="fas fa-table-tennis" style={{ color: '#A8E6CF' }}></i><div><span>Ping Pong</span><strong id="miniPingPong">{stats.pingPong}</strong></div></div>
                  <div className="mini-stat"><i className="fas fa-circle" style={{ color: '#FFD93D' }}></i><div><span>Billares</span><strong id="miniBillares">{stats.billares}</strong></div></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="pedidos" className={activeSection === 'pedidos' ? 'section active' : 'section'}>
          <div className="section-header panel-header">
            <div><h1>Gestión de Pedidos</h1><p>Administra todos los pedidos</p></div>
            <button className="btn-primary panel-action-btn" type="button" onClick={() => openModal('pedidoModal')}><i className="fas fa-plus"></i> Nuevo Pedido</button>
          </div>
          <div className="filter-bar">
            <button className={`filter-btn${pedidoFilter === 'todos' ? ' active' : ''}`} onClick={() => setPedidoFilter('todos')}>Todos</button>
            <button className={`filter-btn${pedidoFilter === 'pendiente' ? ' active' : ''}`} onClick={() => setPedidoFilter('pendiente')}><span className="badge badge-pendiente">Pendientes</span></button>
            <button className={`filter-btn${pedidoFilter === 'en-proceso' ? ' active' : ''}`} onClick={() => setPedidoFilter('en-proceso')}><span className="badge badge-en-proceso">En Proceso</span></button>
            <button className={`filter-btn${pedidoFilter === 'completado' ? ' active' : ''}`} onClick={() => setPedidoFilter('completado')}><span className="badge badge-completado">Completados</span></button>
          </div>
          <div className="card">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th># Pedido</th>
                    <th>Cliente</th>
                    <th>Mesa</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Fecha</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.length === 0 ? (
                    <tr><td colSpan="8" style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Sin pedidos</td></tr>
                  ) : filteredOrders.map((pedido) => (
                    <tr key={pedido.id}>
                      <td>{pedido.id}</td>
                      <td>{pedido.cliente_nombre || pedido.cliente || 'Anónimo'}</td>
                      <td>{pedido.mesa || pedido.mesa_id || 'N/A'}</td>
                      <td>{(pedido.items || []).length}</td>
                      <td>{formatMoney(pedido.total)}</td>
                      <td>{pedido.estado}</td>
                      <td>{pedido.fecha_pedido ? new Date(pedido.fecha_pedido).toLocaleDateString('es-CO') : '-'}</td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn-secondary" type="button" onClick={() => editarPedido(pedido)}>Editar</button>
                        <button className="btn-secondary" type="button" onClick={() => cambiarEstadoPedido(pedido)}>Estado</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="reservas-juegos" className={activeSection === 'reservas-juegos' ? 'section active' : 'section'}>
          <div className="section-header panel-header">
            <div><h1>Reservas de Juegos</h1><p>Gestiona bolera, futbolín, billares y ping pong</p></div>
            <button className="btn-primary panel-action-btn" type="button" onClick={() => openModal('reservaJuegoModal')}><i className="fas fa-plus"></i> Nueva Reserva</button>
          </div>
          <div className="stats-grid" style={{ marginBottom: '20px' }}>
            <div className="stat-card"><div className="stat-icon" style={{ background: 'linear-gradient(135deg,#FF6B6B,#EE5A5A)' }}><i className="fas fa-bowling-ball"></i></div><div className="stat-info"><h3 id="statBolos">{stats.bolos}</h3><p>Bolos</p></div></div>
            <div className="stat-card"><div className="stat-icon" style={{ background: 'linear-gradient(135deg,#4ECDC4,#44BDAD)' }}><i className="fas fa-futbol"></i></div><div className="stat-info"><h3 id="statFutbolin">{stats.futbolin}</h3><p>Futbolín</p></div></div>
            <div className="stat-card"><div className="stat-icon" style={{ background: 'linear-gradient(135deg,#A8E6CF,#88D8B0)' }}><i className="fas fa-table-tennis"></i></div><div className="stat-info"><h3 id="statPingPong">{stats.pingPong}</h3><p>Ping Pong</p></div></div>
            <div className="stat-card"><div className="stat-icon" style={{ background: 'linear-gradient(135deg,#FFD93D,#FFC93C)' }}><i className="fas fa-circle"></i></div><div className="stat-info"><h3 id="statBillares">{stats.billares}</h3><p>Billares</p></div></div>
          </div>
          <div className="card">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th># Reserva</th>
                    <th>Juego</th>
                    <th>Cliente</th>
                    <th>Fecha/Hora</th>
                    <th>Duración</th>
                    <th>Personas</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {reservations.length === 0 ? (
                    <tr><td colSpan="9" style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Sin reservas</td></tr>
                  ) : reservations.map((reserva) => (
                    <tr key={reserva.id}>
                      <td>{reserva.id}</td>
                      <td>{reserva.juego}</td>
                      <td>{reserva.cliente_nombre || reserva.cliente}</td>
                      <td>{[reserva.fecha, reserva.hora].filter(Boolean).join(' ')}</td>
                      <td>{reserva.duracion}h</td>
                      <td>{reserva.personas}</td>
                      <td>{formatMoney(reserva.total)}</td>
                      <td>{reserva.estado}</td>
                      <td><button className="btn-secondary" type="button" onClick={() => eliminarReservaJuego(reserva.id)}>Eliminar</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="inventario" className={activeSection === 'inventario' ? 'section active' : 'section'}>
          <div className="section-header panel-header inventory-header">
            <div className="inventory-heading"><h1>Inventario</h1><p>Control de productos y stock</p></div>
            <button className="btn-primary panel-action-btn inventory-add-btn" type="button" onClick={() => openModal('productoModal')}><i className="fas fa-plus"></i> Agregar Producto</button>
          </div>
          <div className="card">
            <div className="table-container">
              <table className="data-table inventory-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Stock</th>
                    <th>Precio</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="inventory-empty-row">
                        <i className="fas fa-box-open" /> Sin productos
                      </td>
                    </tr>
                  ) : inventory.map((producto) => (
                    <tr key={producto.id}>
                      <td>
                        <div className="inventory-product-cell">
                          <div className="inventory-thumb">
                            {producto.imagen_url ? (
                              <>
                                <img
                                  src={producto.imagen_url}
                                  alt={producto.nombre}
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none'
                                    const fallback = e.currentTarget.nextElementSibling
                                    if (fallback) fallback.style.display = 'flex'
                                  }}
                                />
                                <span className="thumb-fallback" style={{ display: 'none' }}>
                                  <i className="fas fa-image" />
                                </span>
                              </>
                            ) : (
                              <span className="thumb-fallback" style={{ display: 'flex' }}>
                                <i className="fas fa-image" />
                              </span>
                            )}
                          </div>
                          <strong>{producto.nombre}</strong>
                        </div>
                      </td>
                      <td>{producto.categoria}</td>
                      <td>{producto.stock} uds</td>
                      <td>{formatMoney(producto.precio)}</td>
                      <td>
                        <span className={`badge ${producto.estado === 'agotado' ? 'badge-agotado' : 'badge-disponible'}`}>
                          {producto.estado || 'disponible'}
                        </span>
                      </td>
                      <td>
                        <div className="inventory-actions">
                          <button className="inventory-icon-btn" type="button" onClick={() => editarProducto(producto)} aria-label="Editar producto" title="Editar">
                            <i className="fas fa-pen-to-square" />
                          </button>
                          <button className="inventory-icon-btn danger" type="button" onClick={() => eliminarProducto(producto.id)} aria-label="Eliminar producto" title="Eliminar">
                            <i className="fas fa-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="facturacion" className={activeSection === 'facturacion' ? 'section active' : 'section'}>
          <div className="section-header panel-header">
            <div><h1>Facturación Electrónica</h1><p>Conforme a normativa DIAN Colombia</p></div>
            <button className="btn-primary panel-action-btn" type="button" onClick={() => openModal('facturaModal')}><i className="fas fa-file-invoice"></i> Nueva Factura</button>
          </div>
          <div className="card" style={{ marginBottom: '20px' }}>
            <div className="card-header"><h3><i className="fas fa-building"></i> Datos del Establecimiento</h3></div>
            <div className="card-body">
              <div className="info-grid">
                <div><strong>Razón Social:</strong> Primitivos Restaurante Bar SAS</div>
                <div><strong>NIT:</strong> 901.234.567-8</div>
                <div><strong>Régimen:</strong> Responsable de IVA</div>
                <div><strong>Resolución DIAN:</strong> 18740012345678 del 2024</div>
                <div><strong>Dirección:</strong> Centro Comercial Multiplaza, Bogotá</div>
                <div><strong>Teléfono:</strong> 300 750 9970</div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>N° Factura</th>
                    <th>Cliente</th>
                    <th>NIT/CC</th>
                    <th>Subtotal</th>
                    <th>IVA (19%)</th>
                    <th>Total</th>
                    <th>CUFE</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.length === 0 ? (
                    <tr><td colSpan="8" style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Sin facturas</td></tr>
                  ) : invoices.map((factura) => (
                    <tr key={factura.id}>
                      <td>{factura.numero_factura || factura.numero}</td>
                      <td>{factura.cliente_nombre || factura.cliente}</td>
                      <td>{(factura.tipo_documento || factura.tipoDoc) + ' ' + (factura.numero_documento || factura.numero)}</td>
                      <td>{formatMoney(factura.subtotal)}</td>
                      <td>{formatMoney(factura.iva)}</td>
                      <td>{formatMoney(factura.total)}</td>
                      <td><code style={{ fontSize: '.7rem', color: 'var(--color-text-muted)' }}>{(factura.cufe || '').substring(0, 20)}...</code></td>
                      <td><span className="badge badge-completado">{factura.estado || 'emitida'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="clientes" className={activeSection === 'clientes' ? 'section active' : 'section'}>
          <div className="section-header panel-header"><div><h1>Base de Datos de Clientes</h1><p>Historial y datos</p></div></div>
          <div className="card">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Documento</th>
                    <th>Teléfono</th>
                    <th>Email</th>
                    <th>Total Compras</th>
                    <th>Última Visita</th>
                  </tr>
                </thead>
                <tbody>
                  {mergedClients.length === 0 ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Sin clientes</td></tr>
                  ) : mergedClients.map((cliente, index) => (
                    <tr key={index}>
                      <td>{cliente.nombre}</td>
                      <td>{cliente.numero_documento || cliente.documento}</td>
                      <td>{cliente.telefono}</td>
                      <td>{cliente.email}</td>
                      <td>{formatMoney(cliente.total_compras || cliente.totalCompras || 0)}</td>
                      <td>{cliente.ultima_visita ? new Date(cliente.ultima_visita).toLocaleDateString('es-CO') : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="mesas" className={activeSection === 'mesas' ? 'section active' : 'section'}>
          <div className="section-header panel-header">
            <div><h1>Control de Mesas</h1><p>Estado actual</p></div>
            <button className="btn-secondary panel-action-btn" type="button" onClick={resetMesas}><i className="fas fa-redo"></i> Resetear Todas</button>
          </div>
          <div className="mesas-grid" id="mesasGrid">
            {mesas.length === 0 ? (
              <div style={{ padding: '40px', color: '#888' }}>Sin mesas cargadas</div>
            ) : mesas.map((mesa) => (
              <div key={mesa.id} className={`mesa-card ${mesa.estado}`} onClick={() => toggleMesa(mesa)}>
                <h4>Mesa {mesa.numero || mesa.id}</h4>
                <div className="mesa-info">{mesa.capacidad || mesa.personas || 0} personas</div>
                <div className="estado">{mesa.estado === 'ocupada' ? 'Ocupada' : 'Disponible'}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="reportes" className={activeSection === 'reportes' ? 'section active' : 'section'}>
          <div className="section-header panel-header"><div><h1>Reportes</h1><p>Análisis de ventas</p></div></div>
          <div className="reportes-grid">
            <div className="card"><div className="card-header"><h3><i className="fas fa-trophy"></i> Más Vendidos</h3></div><div className="card-body" id="productosMasVendidos">
              {orders.length === 0 ? <p style={{ textAlign: 'center', color: '#888', padding: '30px' }}>Sin datos</p> : null}
            </div></div>
            <div className="card"><div className="card-header"><h3><i className="fas fa-chart-pie"></i> Por Categoría</h3></div><div className="card-body" id="reporteCategorias">
              {orders.length === 0 ? <p style={{ textAlign: 'center', color: '#888', padding: '30px' }}>Sin datos</p> : null}
            </div></div>
          </div>
        </section>

        <section id="configuracion" className={activeSection === 'configuracion' ? 'section active' : 'section'}>
          <div className="section-header panel-header"><div><h1>Configuración</h1><p>Datos e impuestos</p></div></div>
          <div className="card"><div className="card-body">
            <form id="configForm" onSubmit={guardarConfiguracion}>
              <h3>Datos del Establecimiento</h3>
              <div className="form-row">
                <div className="form-group"><label>Razón Social</label><input type="text" value={configForm.razon_social} onChange={(e) => updateConfigField('razon_social', e.target.value)} /></div>
                <div className="form-group"><label>NIT</label><input type="text" value={configForm.nit} onChange={(e) => updateConfigField('nit', e.target.value)} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Resolución DIAN</label><input type="text" value={configForm.resolucion_dian} onChange={(e) => updateConfigField('resolucion_dian', e.target.value)} /></div>
                <div className="form-group"><label>Fecha</label><input type="date" defaultValue="2024-01-01" /></div>
              </div>
              <h3>Impuestos</h3>
              <div className="form-row">
                <div className="form-group"><label>IVA (%)</label><input type="number" value={configForm.iva_porcentaje} onChange={(e) => updateConfigField('iva_porcentaje', e.target.value)} /></div>
                <div className="form-group"><label>Retención (%)</label><input type="number" value={configForm.retencion_fuente} onChange={(e) => updateConfigField('retencion_fuente', e.target.value)} /></div>
              </div>
              <button type="submit" className="btn-primary" style={{ marginTop: '20px' }} disabled={savingConfig}>
                {savingConfig ? 'Guardando...' : 'Guardar'}
              </button>
            </form>
          </div></div>
        </section>
      </main>

      {pedidoModalOpen && (
        <div id="pedidoModal" className="modal active" onClick={(e) => e.target.id === 'pedidoModal' && closeModal('pedidoModal')}>
          <div className="modal-content modal-large">
            <div className="modal-header"><h2><i className="fas fa-shopping-cart"></i> Nuevo Pedido</h2><button className="modal-close" onClick={() => closeModal('pedidoModal')}>&times;</button></div>
            <div className="modal-body">
              <form id="pedidoForm" onSubmit={guardarPedido}>
                <div className="form-row">
                  <div className="form-group"><label>Cliente</label><input value={pedidoForm.cliente} onChange={(e) => setPedidoForm((prev) => ({ ...prev, cliente: e.target.value }))} required /></div>
                  <div className="form-group"><label>Mesa</label><select value={pedidoForm.mesa} onChange={(e) => setPedidoForm((prev) => ({ ...prev, mesa: e.target.value }))} required>
                    <option value="">Seleccionar</option>
                    {mesas.map((mesa) => (<option key={mesa.id} value={mesa.id} disabled={mesa.estado === 'ocupada'}>Mesa {mesa.numero || mesa.id} — cap. {mesa.capacidad || mesa.personas || 0} ({mesa.estado})</option>))}
                  </select></div>
                </div>
                <h3 style={{ color: 'var(--color-gold)', margin: '20px 0 15px' }}>Productos</h3>
                {pedidoForm.items.map((item, index) => (
                  <div className="editable-item" key={index}>
                    <select value={item.productoId || ''} onChange={(e) => updatePedidoItem(index, 'productoId', e.target.value)} required>
                      <option value="">Seleccionar producto</option>
                      {inventory.map((producto) => (
                        <option key={producto.id} value={producto.id}>
                          {producto.nombre} - {formatMoney(producto.precio)}
                        </option>
                      ))}
                    </select>
                    <input type="number" value={item.cantidad} min="1" onChange={(e) => updatePedidoItem(index, 'cantidad', e.target.value)} required />
                    <input type="number" value={item.precio} min="0" readOnly required />
                  </div>
                ))}
                <button type="button" className="btn-secondary" onClick={addPedidoItem} style={{ marginBottom: '15px' }}><i className="fas fa-plus"></i> Agregar</button>
                <div className="pedido-total"><h3>Total: {formatMoney(pedidoTotal)}</h3></div>
                <div className="modal-footer"><button type="button" className="btn-secondary" onClick={() => closeModal('pedidoModal')} disabled={savingPedido}>Cancelar</button><button type="submit" className="btn-primary" disabled={savingPedido}>{savingPedido ? 'Guardando...' : 'Guardar'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editarPedidoModalOpen && (
        <div id="editarPedidoModal" className="modal active" onClick={(e) => e.target.id === 'editarPedidoModal' && closeModal('editarPedidoModal')}>
          <div className="modal-content modal-large">
            <div className="modal-header"><h2><i className="fas fa-edit"></i> Editar Pedido #{pedidoEdit.id}</h2><button className="modal-close" onClick={() => closeModal('editarPedidoModal')}>&times;</button></div>
            <div className="modal-body">
              <form id="editarPedidoForm" onSubmit={guardarEdicionPedido}>
                <div className="form-row">
                  <div className="form-group"><label>Cliente</label><input value={pedidoEdit.cliente} onChange={(e) => setPedidoEdit((prev) => ({ ...prev, cliente: e.target.value }))} required /></div>
                  <div className="form-group"><label>Mesa</label><select value={pedidoEdit.mesa} onChange={(e) => setPedidoEdit((prev) => ({ ...prev, mesa: e.target.value }))} required>
                    <option value="">Seleccionar</option>
                    {mesas.map((mesa) => (<option key={mesa.id} value={mesa.id}>Mesa {mesa.numero || mesa.id}</option>))}
                  </select></div>
                </div>
                <h3 style={{ color: 'var(--color-gold)', margin: '20px 0 15px' }}>Productos</h3>
                {pedidoEdit.items.map((item, index) => (
                  <div className="editable-item" key={index}>
                    <select value={item.productoId || ''} onChange={(e) => updatePedidoItem(index, 'productoId', e.target.value, true)} required>
                      <option value="">Seleccionar producto</option>
                      {inventory.map((producto) => (
                        <option key={producto.id} value={producto.id}>
                          {producto.nombre} - {formatMoney(producto.precio)}
                        </option>
                      ))}
                    </select>
                    <input type="number" value={item.cantidad} min="1" onChange={(e) => updatePedidoItem(index, 'cantidad', e.target.value, true)} required />
                    <input type="number" value={item.precio} min="0" readOnly required />
                  </div>
                ))}
                <button type="button" className="btn-secondary" onClick={addPedidoEditItem} style={{ marginBottom: '15px' }}><i className="fas fa-plus"></i> Agregar</button>
                <div className="pedido-total"><h3>Total: {formatMoney(editarPedidoTotal)}</h3></div>
                <div className="form-group"><label>Estado</label><select value={pedidoEdit.estado} onChange={(e) => setPedidoEdit((prev) => ({ ...prev, estado: e.target.value }))}>
                  <option value="pendiente">Pendiente</option>
                  <option value="en-proceso">En Proceso</option>
                  <option value="completado">Completado</option>
                  <option value="cancelado">Cancelado</option>
                </select></div>
                <div className="modal-footer"><button type="button" className="btn-danger" onClick={eliminarPedido} disabled={savingPedidoEdit}>Eliminar</button><button type="button" className="btn-secondary" onClick={() => closeModal('editarPedidoModal')} disabled={savingPedidoEdit}>Cancelar</button><button type="submit" className="btn-primary" disabled={savingPedidoEdit}>{savingPedidoEdit ? 'Guardando...' : 'Guardar'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {reservaJuegoModalOpen && (
        <div id="reservaJuegoModal" className="modal active" onClick={(e) => e.target.id === 'reservaJuegoModal' && closeModal('reservaJuegoModal')}>
          <div className="modal-content">
            <div className="modal-header"><h2><i className="fas fa-gamepad"></i> Nueva Reserva</h2><button className="modal-close" onClick={() => closeModal('reservaJuegoModal')}>&times;</button></div>
            <div className="modal-body">
              <form id="reservaJuegoForm" onSubmit={guardarReservaJuego}>
                <div className="form-group"><label>Juego</label><select value={reservaForm.juego} onChange={(e) => updateReservaField('juego', e.target.value)} required>
                  <option value="">Seleccionar</option>
                  <option value="Billares">Billares - $15.000/h</option>
                  <option value="Futbolín">Futbolín - $12.000/h</option>
                  <option value="Bolos">Bolos - $20.000/h</option>
                  <option value="Ping Pong">Ping Pong - $10.000/h</option>
                </select></div>
                <div className="form-row"><div className="form-group"><label>Cliente</label><input value={reservaForm.cliente} onChange={(e) => updateReservaField('cliente', e.target.value)} required /></div><div className="form-group"><label>Teléfono</label><input value={reservaForm.telefono} onChange={(e) => updateReservaField('telefono', e.target.value)} required /></div></div>
                <div className="form-row"><div className="form-group"><label>Fecha</label><input type="date" value={reservaForm.fecha} onChange={(e) => updateReservaField('fecha', e.target.value)} required /></div><div className="form-group"><label>Hora</label><input type="time" value={reservaForm.hora} onChange={(e) => updateReservaField('hora', e.target.value)} required /></div></div>
                <div className="form-row"><div className="form-group"><label>Duración (h)</label><select value={reservaForm.duracion} onChange={(e) => updateReservaField('duracion', Number(e.target.value))}>
                  <option value={1}>1 hora</option>
                  <option value={2}>2 horas</option>
                  <option value={3}>3 horas</option>
                  <option value={4}>4 horas</option>
                </select></div><div className="form-group"><label>Personas</label><input type="number" min={1} max={20} value={reservaForm.personas} onChange={(e) => updateReservaField('personas', Number(e.target.value))} /></div></div>
                <div className="factura-totales"><div className="total-row"><span>Precio/hora:</span><span>{formatMoney(reservaForm.precioHora)}</span></div><div className="total-row total-final"><span>TOTAL:</span><span>{formatMoney(reservaForm.total)}</span></div></div>
                <div className="modal-footer"><button type="button" className="btn-secondary" onClick={() => closeModal('reservaJuegoModal')} disabled={savingReserva}>Cancelar</button><button type="submit" className="btn-primary" disabled={savingReserva}>{savingReserva ? 'Guardando...' : 'Confirmar'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {productoModalOpen && (
        <div id="productoModal" className="modal active" onClick={(e) => e.target.id === 'productoModal' && closeModal('productoModal')}>
          <div className="modal-content">
            <div className="modal-header"><h2><i className="fas fa-box"></i> {productoForm.id ? 'Editar Producto' : 'Agregar Producto'}</h2><button className="modal-close" onClick={() => closeModal('productoModal')}>&times;</button></div>
            <div className="modal-body">
              <form id="productoForm" onSubmit={guardarProducto}>
                <div className="form-group"><label>Nombre</label><input value={productoForm.nombre} onChange={(e) => setProductoForm((prev) => ({ ...prev, nombre: e.target.value }))} required /></div>
                <div className="form-row"><div className="form-group"><label>Categoría</label><select value={productoForm.categoria} onChange={(e) => setProductoForm((prev) => ({ ...prev, categoria: e.target.value }))} required>
                  <option value="Entradas">Entradas</option>
                  <option value="Platos">Platos Principales</option>
                  <option value="Cócteles">Cócteles</option>
                  <option value="Bebidas">Bebidas</option>
                  <option value="Postres">Postres</option>
                </select></div><div className="form-group"><label>Precio ($)</label><input type="number" min={0} value={productoForm.precio} onChange={(e) => setProductoForm((prev) => ({ ...prev, precio: Number(e.target.value) }))} required /></div></div>
                <div className="form-row"><div className="form-group"><label>Stock</label><input type="number" min={0} value={productoForm.stock} onChange={(e) => setProductoForm((prev) => ({ ...prev, stock: Number(e.target.value) }))} required /></div><div className="form-group"><label>Estado</label><select value={productoForm.estado} onChange={(e) => setProductoForm((prev) => ({ ...prev, estado: e.target.value }))}>
                  <option value="disponible">Disponible</option>
                  <option value="agotado">Agotado</option>
                </select></div></div>
                <div className="form-group"><label>Descripción</label><textarea rows={2} value={productoForm.descripcion} onChange={(e) => setProductoForm((prev) => ({ ...prev, descripcion: e.target.value }))} /></div>
                <div className="form-group"><label>Imagen</label><input type="file" accept="image/*" onChange={handleProductoImage} />
                  {productoForm.imagenPreview && (<img src={productoForm.imagenPreview} alt="Preview" style={{ maxWidth: '100%', maxHeight: '150px', marginTop: '10px', borderRadius: '8px' }} />)}
                </div>
                <div className="modal-footer"><button type="button" className="btn-secondary" onClick={() => closeModal('productoModal')} disabled={savingProducto}>Cancelar</button><button type="submit" className="btn-primary" disabled={savingProducto}>{savingProducto ? 'Guardando...' : 'Guardar'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {facturaModalOpen && (
        <div id="facturaModal" className="modal active" onClick={(e) => e.target.id === 'facturaModal' && closeModal('facturaModal')}>
          <div className="modal-content modal-large">
            <div className="modal-header"><h2><i className="fas fa-file-invoice"></i> Generar Factura</h2><button className="modal-close" onClick={() => closeModal('facturaModal')}>&times;</button></div>
            <div className="modal-body">
              <form id="facturaForm" onSubmit={guardarFactura}>
                <div className="form-row"><div className="form-group"><label>Tipo Doc</label><select value={facturaForm.tipoDoc} onChange={(e) => setFacturaForm((prev) => ({ ...prev, tipoDoc: e.target.value }))} required>
                  <option value="CC">CC</option>
                  <option value="NIT">NIT</option>
                  <option value="CE">CE</option>
                </select></div><div className="form-group"><label>Número</label><input value={facturaForm.numero} onChange={(e) => setFacturaForm((prev) => ({ ...prev, numero: e.target.value }))} required /></div></div>
                <div className="form-row"><div className="form-group"><label>Nombre</label><input value={facturaForm.nombre} onChange={(e) => setFacturaForm((prev) => ({ ...prev, nombre: e.target.value }))} required /></div><div className="form-group"><label>Email</label><input type="email" value={facturaForm.email} onChange={(e) => setFacturaForm((prev) => ({ ...prev, email: e.target.value }))} required /></div></div>
                <div className="form-row"><div className="form-group"><label>Teléfono</label><input value={facturaForm.telefono} onChange={(e) => setFacturaForm((prev) => ({ ...prev, telefono: e.target.value }))} required /></div><div className="form-group"><label>Dirección</label><input value={facturaForm.direccion} onChange={(e) => setFacturaForm((prev) => ({ ...prev, direccion: e.target.value }))} required /></div></div>
                <h3>Items</h3>
                {facturaForm.items.map((item, index) => (
                  <div className="editable-item" key={index}>
                    <select value={item.productoId || ''} onChange={(e) => updateFacturaItem(index, 'productoId', e.target.value)} required>
                      <option value="">Seleccionar producto</option>
                      {inventory.map((producto) => (
                        <option key={producto.id} value={producto.id}>
                          {producto.nombre} - {formatMoney(producto.precio)}
                        </option>
                      ))}
                    </select>
                    <input type="number" value={item.cantidad} min="1" onChange={(e) => updateFacturaItem(index, 'cantidad', e.target.value)} required />
                    <input type="number" value={item.valorUnitario} min="0" readOnly required />
                  </div>
                ))}
                <button type="button" className="btn-secondary" onClick={addFacturaItem} style={{ marginBottom: '15px' }}><i className="fas fa-plus"></i> Agregar Item</button>
                <div className="factura-totales"><div className="total-row"><span>Subtotal:</span><span>{formatMoney(facturaTotales.subtotal)}</span></div><div className="total-row"><span>IVA (19%):</span><span>{formatMoney(facturaTotales.iva)}</span></div><div className="total-row total-final"><span>TOTAL:</span><span>{formatMoney(facturaTotales.total)}</span></div></div>
                <div className="modal-footer"><button type="button" className="btn-secondary" onClick={() => closeModal('facturaModal')} disabled={savingFactura}>Cancelar</button><button type="submit" className="btn-primary" disabled={savingFactura}>{savingFactura ? 'Generando...' : 'Generar'}</button></div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Admin