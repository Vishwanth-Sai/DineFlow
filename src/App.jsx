
import { useState } from 'react'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Dashboard from './pages/Dashboard'

function App() {
  const [active, setActive] = useState('Dashboard')
  const [open, setOpen] = useState(false)

  
  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar
        active={active}
        setActive={setActive}
        open={open}
        setOpen={setOpen}
      />
      <div className="min-w-0 flex-1">
        <Header setOpen={setOpen} />
        <main>
          <Dashboard />
        </main>
      </div>
    </div>
  )

}

export default App
