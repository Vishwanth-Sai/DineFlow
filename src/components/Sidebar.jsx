
import {
  LayoutDashboard,
  Users,
  Armchair,
  CalendarDays,
  ClipboardList,
  ChartNoAxesCombined,
  Settings,
  HelpCircle,
  Utensils,
  LogOut,
  X
} from 'lucide-react'
import Dashboard from '../pages/Dashboard'

const menuItems = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Queue Management', icon: Users },
  { name: 'Table Management', icon: Armchair },
  { name: 'Reservations', icon: CalendarDays },
  { name: 'Customers', icon: ClipboardList },
  { name: 'Analytics', icon: ChartNoAxesCombined },
]

export default function Sidebar({ active, setActive, open, setOpen, dashboardRef, queueRef, tableRef, reservationsRef, customersRef}) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#17243A] text-white transition-transform duration-300 lg:fixed lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'
        }`}>

        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500">
              <Utensils size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">DineFlow</h1>
              <p className="text-xs text-slate-400">Restaurant Management</p>
            </div>
          </div>

          <button className="lg:hidden" onClick={() => setOpen(false)}>
            <X size={21} />
          </button>
        </div>

        <div className="px-4 pt-8">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Workspace
          </p>

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon
              const selected = active === item.name

              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActive(item.name)
                    setOpen(false)
                    if (item.name === 'Dashboard') {
                      dashboardRef.current.scrollIntoView({
                        behavior: 'smooth'
                      })
                    }
                    if (item.name === 'Queue Management') {
                      queueRef.current.scrollIntoView({
                        behavior: 'smooth'
                      })
                    }
                    if (item.name === 'Table Management') {
                      tableRef.current.scrollIntoView({
                        behavior: 'smooth'
                      })
                    }
                    if (item.name === 'Reservations') {
                      reservationsRef.current.scrollIntoView({
                        behavior: 'smooth'
                      })
                    }
                    if (item.name === 'Customers') {
                      customersRef.current.scrollIntoView({
                        behavior: 'smooth'
                      })
                    }
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${selected
                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <Icon size={19} />
                  {item.name}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="mt-auto space-y-1 px-4 pb-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Support
          </p>

          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 hover:bg-white/5 hover:text-white">
            <Settings size={19} />
            Settings
          </button>

          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 hover:bg-white/5 hover:text-white">
            <HelpCircle size={19} />
            Help Center
          </button>

          <div className="my-4 border-t border-white/10" />

          <div className="flex items-center gap-3 rounded-lg p-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500/20 font-semibold text-orange-400">
              VS
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">Restaurant Admin</p>
              <p className="text-xs text-slate-400">Manager</p>
            </div>
            <LogOut size={18} className="text-slate-400" />
          </div>
        </div>
      </aside>
    </>
  )
}
