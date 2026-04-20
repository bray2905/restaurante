import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import Main from './components/Main.jsx'
import Footer from './components/Footer.jsx'
import Login from './components/Login.jsx'
import Factura from './components/Factura.jsx'
import Admin from './components/Admin.jsx'

function App() {
  const getPage = () => {
    if (typeof window === 'undefined') return 'home'
    const hash = window.location.hash
    if (hash === '#login') return 'login'
    if (hash.startsWith('#admin')) return 'admin'
    if (hash.startsWith('#factura')) return 'factura'
    return 'home'
  }

  const [page, setPage] = useState(getPage)

  useEffect(() => {
    const onHashChange = () => {
      setPage(getPage())
    }

    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  if (page === 'login') return <Login />
  if (page === 'admin') return <Admin />
  if (page === 'factura') return <Factura />

  return (
    <>
      <Header />
      <Main />
      <Footer />
    </>
  )
}

export default App
