import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseKey)

// Funciones de autenticación
export const auth = {
  // Login de administrador
  async loginAdmin(username, password) {
    try {
      // Buscar usuario en la tabla usuarios
      const { data: user, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('username', username)
        .eq('activo', true)
        .single()

      if (error || !user) {
        throw new Error('Usuario no encontrado')
      }

      // Aquí deberías verificar la contraseña hasheada
      // Por ahora, como es un ejemplo, aceptamos cualquier contraseña
      // En producción, usa bcrypt o similar para verificar el hash
      if (password !== 'admin123') { // Cambia esto por verificación real
        throw new Error('Contraseña incorrecta')
      }

      // Actualizar último acceso
      await supabase
        .from('usuarios')
        .update({ ultimo_acceso: new Date().toISOString() })
        .eq('id', user.id)

      return { success: true, user }
    } catch (error) {
      console.error('Error en login:', error)
      throw error
    }
  }
}

// Funciones para reservas de juegos
export const reservasJuegos = {
  async crear(data) {
    try {
      const { data: reserva, error } = await supabase
        .from('reservas_juegos')
        .insert([{
          cliente_nombre: data.nombre,
          telefono: data.telefono,
          juego: data.juego,
          fecha: data.fecha,
          hora: data.hora,
          duracion: data.duracion,
          precio_hora: data.precioHora,
          estado: 'confirmada'
        }])
        .select()
        .single()

      if (error) throw error
      return reserva
    } catch (error) {
      console.error('Error creando reserva:', error)
      throw error
    }
  },

  async listar() {
    try {
      const { data, error } = await supabase
        .from('reservas_juegos')
        .select('*')
        .order('fecha', { ascending: false })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error listando reservas:', error)
      throw error
    }
  },

  async eliminar(id) {
    try {
      const { error } = await supabase
        .from('reservas_juegos')
        .delete()
        .eq('id', id)

      if (error) throw error
    } catch (error) {
      console.error('Error eliminando reserva:', error)
      throw error
    }
  }
}

// Funciones para productos
export const productos = {
  async listar() {
    try {
      const { data, error } = await supabase
        .from('productos')
        .select('*')
        .order('fecha_creacion', { ascending: false })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error listando productos:', error)
      throw error
    }
  },

  async crear(producto) {
    try {
      const { data, error } = await supabase
        .from('productos')
        .insert([producto])
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error creando producto:', error)
      throw error
    }
  },

  async actualizar(id, producto) {
    try {
      const { data, error } = await supabase
        .from('productos')
        .update({ ...producto, fecha_actualizacion: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error actualizando producto:', error)
      throw error
    }
  },

  async eliminar(id) {
    try {
      const { error } = await supabase
        .from('productos')
        .delete()
        .eq('id', id)

      if (error) throw error
      return true
    } catch (error) {
      console.error('Error eliminando producto:', error)
      throw error
    }
  }
}

// Funciones para resultados de Tetrix
export const tetrixResultados = {
  async guardar(data) {
    try {
      const { data: resultado, error } = await supabase
        .from('tetrix_resultados')
        .insert([{
          nombre_jugador: data.nombre,
          puntaje: data.puntaje,
          nivel: data.nivel,
          lineas_eliminadas: data.lineas,
          fecha_juego: new Date().toISOString()
        }])
        .select()
        .single()

      if (error) throw error
      return resultado
    } catch (error) {
      console.error('Error guardando resultado de Tetrix:', error)
      throw error
    }
  },

  async listar() {
    try {
      const { data, error } = await supabase
        .from('tetrix_resultados')
        .select('*')
        .order('puntaje', { ascending: false })
        .limit(10)

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error listando resultados de Tetrix:', error)
      throw error
    }
  }
}

// Funciones para pedidos
export const pedidos = {
  async listar() {
    try {
      const { data, error } = await supabase
        .from('pedidos')
        .select(`
          *,
          detalle_pedidos (*)
        `)
        .order('fecha_pedido', { ascending: false })

      if (error) throw error
      return (data || []).map((pedido) => ({
        ...pedido,
        // Normaliza para que el frontend lea siempre desde "items".
        items: Array.isArray(pedido.detalle_pedidos)
          ? pedido.detalle_pedidos.map((detalle) => ({
            id: detalle.id,
            descripcion: detalle.producto_nombre,
            cantidad: detalle.cantidad,
            precio: detalle.precio_unitario,
            productoId: detalle.producto_id,
          }))
          : [],
      }))
    } catch (error) {
      console.error('Error listando pedidos:', error)
      throw error
    }
  },

  async crear(pedido) {
    try {
      // Crear pedido
      const { data: nuevoPedido, error: errorPedido } = await supabase
        .from('pedidos')
        .insert([{
          cliente_nombre: pedido.cliente,
          mesa_id: pedido.mesa,
          total: pedido.total,
          estado: 'pendiente'
        }])
        .select()
        .single()

      if (errorPedido) throw errorPedido

      // Crear detalles del pedido
      const detalles = pedido.items.map(item => ({
        pedido_id: nuevoPedido.id,
        producto_id: item.productoId,
        producto_nombre: item.descripcion,
        cantidad: item.cantidad,
        precio_unitario: item.precio
      }))

      const { error: errorDetalles } = await supabase
        .from('detalle_pedidos')
        .insert(detalles)

      if (errorDetalles) throw errorDetalles

      return nuevoPedido
    } catch (error) {
      console.error('Error creando pedido:', error)
      throw error
    }
  },

  async actualizar(id, pedido) {
    try {
      const payload = {
        fecha_actualizacion: new Date().toISOString(),
      }

      if (pedido.cliente_nombre !== undefined) payload.cliente_nombre = pedido.cliente_nombre
      if (pedido.mesa_id !== undefined) payload.mesa_id = pedido.mesa_id
      if (pedido.total !== undefined) payload.total = pedido.total
      if (pedido.estado !== undefined) payload.estado = pedido.estado

      const { data, error } = await supabase
        .from('pedidos')
        .update(payload)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error actualizando pedido:', error)
      throw error
    }
  },

  async eliminar(id) {
    try {
      const { error } = await supabase
        .from('pedidos')
        .delete()
        .eq('id', id)

      if (error) throw error
    } catch (error) {
      console.error('Error eliminando pedido:', error)
      throw error
    }
  }
}

export const configuracion = {
  async listar() {
    try {
      const { data, error } = await supabase
        .from('configuracion')
        .select('clave, valor')

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Error listando configuracion:', error)
      throw error
    }
  },

  async guardar(campos) {
    try {
      const payload = Object.entries(campos).map(([clave, valor]) => ({
        clave,
        valor: String(valor ?? ''),
        fecha_actualizacion: new Date().toISOString(),
      }))

      const { error } = await supabase
        .from('configuracion')
        .upsert(payload, { onConflict: 'clave' })

      if (error) throw error
      return true
    } catch (error) {
      console.error('Error guardando configuracion:', error)
      throw error
    }
  },
}

// Funciones para mesas
export const mesas = {
  async listar() {
    try {
      const { data, error } = await supabase
        .from('mesas')
        .select('*')
        .order('numero')

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error listando mesas:', error)
      throw error
    }
  }
}

// Funciones para clientes
export const clientes = {
  async listar() {
    try {
      const { data, error } = await supabase
        .from('clientes')
        .select('*')
        .order('fecha_registro', { ascending: false })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error listando clientes:', error)
      throw error
    }
  }
}

// Funciones para facturas
export const facturas = {
  async listar() {
    try {
      const { data, error } = await supabase
        .from('facturas')
        .select(`
          *,
          detalle_facturas (*)
        `)
        .order('fecha_emision', { ascending: false })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error listando facturas:', error)
      throw error
    }
  },

  async crear(factura) {
    try {
      // Obtener configuración de IVA
      const { data: config, error: configError } = await supabase
        .from('configuracion')
        .select('valor')
        .eq('clave', 'iva_porcentaje')
        .single()

      if (configError) throw configError

      const ivaPorcentaje = parseFloat(config.valor) / 100
      const subtotal = factura.items.reduce((sum, item) => sum + (item.cantidad * item.valorUnitario), 0)
      const iva = subtotal * ivaPorcentaje
      const total = subtotal + iva

      // Crear factura
      const { data: nuevaFactura, error: errorFactura } = await supabase
        .from('facturas')
        .insert([{
          numero_factura: `FACT-${Date.now()}`,
          tipo_documento: factura.tipoDoc,
          numero_documento: factura.numero,
          cliente_nombre: factura.nombre,
          email: factura.email,
          telefono: factura.telefono,
          direccion: factura.direccion,
          subtotal,
          iva,
          total,
          cufe: generateCUFE(),
          estado: 'generada'
        }])
        .select()
        .single()

      if (errorFactura) throw errorFactura

      // Crear detalles de la factura
      const detalles = factura.items.map(item => ({
        factura_id: nuevaFactura.id,
        descripcion: item.descripcion,
        cantidad: item.cantidad,
        valor_unitario: item.valorUnitario
      }))

      const { error: errorDetalles } = await supabase
        .from('detalle_facturas')
        .insert(detalles)

      if (errorDetalles) throw errorDetalles

      return nuevaFactura
    } catch (error) {
      console.error('Error creando factura:', error)
      throw error
    }
  }
}

function generateCUFE() {
  return 'PRIM' + new Date().toISOString().replace(/[-:T.Z]/g, '').substring(0, 14) +
    Math.random().toString(36).substring(2, 10).toUpperCase()
}