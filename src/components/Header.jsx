
import { Search, Bell, Menu, ChevronDown } from 'lucide-react'

export default function Header({ setOpen }) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">

      <div className="flex items-center gap-4">
        <button
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div>
          <h2 className="text-lg font-bold text-slate-800">Dashboard</h2>
          <p className="hidden text-xs text-slate-400 sm:block">
            Welcome back! Here's what's happening today.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        <button className="hidden rounded-lg border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50 sm:block">
          <Search size={19} />
        </button>

        <button className="relative rounded-lg border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50">
          <Bell size={19} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-orange-500" />
        </button>

        <div className="flex items-center gap-2">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-700">Admin</p>
            <p className="text-xs text-slate-400">Manager</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 font-semibold text-orange-600">
            A
          </div>
          <ChevronDown size={16} className="hidden text-slate-400 sm:block" />
        </div>
      </div>

    </header>
  )
}
