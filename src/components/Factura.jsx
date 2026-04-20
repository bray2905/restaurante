import { useEffect, useMemo, useState } from 'react'

const emptyInvoice = {
  numero: 'POS - 14',
  fecha: new Date().toLocaleString('es-CO'),
  cliente: 'CLIENTE GENERAL',
  documento: '',
  direccion: '',
  items: [],
  formaPago: 'Efectivo',
  cambio: '0',
}

function Factura() {
  const [invoiceData, setInvoiceData] = useState(emptyInvoice)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const rawData = params.get('data') || localStorage.getItem('factura_actual') || ''

    if (!rawData) {
      return
    }

    try {
      const parsed = JSON.parse(rawData)
      setInvoiceData((prev) => ({
        ...prev,
        numero: parsed.numero || prev.numero,
        fecha: parsed.fecha || prev.fecha,
        cliente: parsed.cliente ? parsed.cliente.toUpperCase() : prev.cliente,
        documento: parsed.documento || prev.documento,
        direccion: parsed.direccion ? parsed.direccion.toUpperCase() : prev.direccion,
        items: Array.isArray(parsed.items) ? parsed.items : prev.items,
        formaPago: parsed.formaPago || prev.formaPago,
        cambio: parsed.cambio || prev.cambio,
      }))
    } catch (error) {
      console.error('Factura inválida:', error)
    }
  }, [])

  const subtotal = useMemo(() => {
    return invoiceData.items.reduce((sum, item) => {
      const quantity = Number(item.cantidad) || 0
      const unit = Number(item.valorUnitario) || 0
      return sum + quantity * unit
    }, 0)
  }, [invoiceData.items])

  const formattedSubtotal = subtotal.toLocaleString('es-CO')

  return (
    <div className="factura-page">
      <button className="btn-imprimir" type="button" onClick={() => window.print()}>
        <i className="fas fa-print" /> Imprimir / PDF
      </button>
      <div className="factura-container" id="facturaContent">
        <div className="empresa-header">
          <div className="empresa-nombre">SIIGO S.A.S</div>
          <div className="empresa-nit">800200100-0</div>
          <div className="empresa-direccion">Call 54 32 71</div>
          <div className="empresa-telefono">Bogotá - Tels: / 41512108</div>
          <div className="resolucion">Resolución DIAN 191816549/8156</div>
          <div className="prefijo-pos">
            Autorizada el: 2019/01/22 :<br />Prefijo POS Del: I Al: 1000000<br />Responsable de IVA
          </div>
        </div>

        <div className="factura-titulo">
          Factura de venta : <span id="facturaNumero">{invoiceData.numero}</span>
        </div>

        <div className="info-cliente">
          <div className="info-row">
            <span className="info-label">Fecha</span>
            <span className="info-value">: <span id="facturaFecha">{invoiceData.fecha}</span></span>
          </div>
          <div className="info-row">
            <span className="info-label">Cliente</span>
            <span className="info-value">: <span id="facturaCliente">{invoiceData.cliente}</span></span>
          </div>
          <div className="info-row">
            <span className="info-label">C.C / NIT</span>
            <span className="info-value">: <span id="facturaDocumento">{invoiceData.documento}</span></span>
          </div>
          <div className="info-row">
            <span className="info-label">Dirección</span>
            <span className="info-value">: <span id="facturaDireccion">{invoiceData.direccion}</span></span>
          </div>
        </div>

        <table className="items-table">
          <thead>
            <tr>
              <th className="cantidad">CT</th>
              <th className="descripcion">Descripción</th>
              <th className="valor">Valor</th>
            </tr>
          </thead>
          <tbody id="facturaItems">
            {invoiceData.items.length > 0 ? (
              invoiceData.items.map((item, index) => {
                const quantity = Number(item.cantidad) || 0
                const unit = Number(item.valorUnitario) || 0
                const total = quantity * unit
                return (
                  <tr key={index}>
                    <td className="cantidad">{quantity}</td>
                    <td className="descripcion">{item.descripcion}</td>
                    <td className="valor">{total.toLocaleString('es-CO')}</td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan="3" style={{ textAlign: 'center', padding: '10px 0' }}>
                  No hay items cargados.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="linea-total">
          <div className="total-row">
            <span>SUBTOTAL:</span>
            <span id="facturaSubtotal">{formattedSubtotal}</span>
          </div>
          <div className="total-row total-final">
            <span>Total:</span>
            <span id="facturaTotal">{formattedSubtotal}</span>
          </div>
        </div>

        <div className="pago-info">
          <div>Forma de Pago</div>
          <div style={{ marginTop: '5px' }}><span id="facturaPago">{invoiceData.formaPago}</span></div>
          <div className="cambio">
            Cambio: <span id="facturaCambio">{invoiceData.cambio}</span>
          </div>
        </div>

        <div className="footer">
          <div>Elaborado por: SIIGO/POS</div>
          <div>www.siigo.com Nit:830.048.145</div>
        </div>
      </div>
    </div>
  )
}

export default Factura
