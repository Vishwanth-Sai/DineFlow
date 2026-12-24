import { useState, useRef, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Dashboard from './pages/Dashboard'

function App() {
  const [active, setActive] = useState('Dashboard')
  const [open, setOpen] = useState(false)
  const dashboardRef = useRef(null)
  const queueRef = useRef(null)
  const tableRef = useRef(null)
  const reservationsRef = useRef(null)
  const customersRef = useRef(null)
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (entry.target === dashboardRef.current) {
            setActive('Dashboard')
          }
          if (entry.target === queueRef.current) {
            setActive('Queue Management')
          }
          if (entry.target === tableRef.current) {
            setActive('Table Management')
          }
          if (entry.target === reservationsRef.current) {
            setActive('Reservations')
          }
          if (entry.target === customersRef.current) {
            setActive('Customers')
          }
        }
      })
    }, {
      rootMargin: '-20% 0px -60% 0px'
    })
    observer.observe(dashboardRef.current)
    observer.observe(queueRef.current)
    observer.observe(tableRef.current)
    observer.observe(reservationsRef.current)
    observer.observe(customersRef.current)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar
        active={active}
        setActive={setActive}
        open={open}
        setOpen={setOpen}
        dashboardRef={dashboardRef}
        queueRef={queueRef}
        tableRef={tableRef}
        reservationsRef={reservationsRef}
        customersRef={customersRef}
      />
      <div className="min-w-0 flex-1 lg:ml-64">
        <Header setOpen={setOpen} />
        <main>
          <Dashboard
            dashboardRef={dashboardRef}
            queueRef={queueRef}
            tableRef={tableRef}
            reservationsRef={reservationsRef}
            customersRef={customersRef}
          />
        </main>
      </div>
    </div>
  )

}

export default App
