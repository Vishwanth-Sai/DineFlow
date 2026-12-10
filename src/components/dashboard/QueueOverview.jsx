import { useState } from 'react'
const QueueOverview = () => {
    const [name, setName] = useState('')
    const [guests, setGuests] = useState('')
    const [customers, setCustomers] = useState([
        { id: 1, name: 'Rahul', guests: 2, wait: 12, status: 'Waiting' },
        { id: 2, name: 'Priya', guests: 4, wait: 18, status: 'Seated' },
        { id: 3, name: 'Arjun', guests: 3, wait: 25, status: 'Completed' },
    ])
    const addCustomer = () => {
        if (name.trim() === '' || guests === '' || Number(guests) <= 0) {
            return;
        }
        const newCustomer = {
            id: Date.now(),
            name: name,
            guests: Number(guests),
            wait: 0
        }
        setCustomers((prev) => [...prev, newCustomer])
        setName('')
        setGuests('')
        return;
    }
    const removeCustomer = (id) => {
        setCustomers((prev) => {
            return prev.filter((item) => item.id !== id)
        })
    }
    const updateStatus = (id, status) => {
        setCustomers((prev) => {
            return prev.map((item) => {
                if (item.id === id) {
                    return { ...item, status: status }
                }
                return item
            })
        })
    }
    return (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row">
                <input
                    type="text"
                    placeholder="Customer name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500"
                />
                <input
                    type="number"
                    placeholder="Number of guests"
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500 sm:w-52
                    "
                />
                <button
                    onClick={addCustomer}
                    className="rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-600"
                >
                    Add Customer
                </button>
            </div>
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">
                        Current Queue
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Customers currently waiting for a table
                    </p>
                </div>
                <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-600">
                    {customers.length} Waiting
                </span>
            </div>
            <div className="space-y-3">
                {customers.map((item) => {
                    return (
                        <div key={item.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-4 transition hover:bg-slate-50">
                            <div>
                                <h3 className="font-semibold text-slate-800">
                                    {item.name}
                                </h3>
                                <p className="mt-1 text-xs text-slate-500">
                                    {item.status}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Customer ID: #{item.id}
                                </p>
                            </div>
                            <div className="flex items-center gap-6 text-sm">
                                <div className="text-right">
                                    <p className="font-semibold text-slate-700">
                                        {item.guests}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Guests
                                    </p>
                                </div>
                                <div className="min-w-16 text-right">
                                    <p className="font-semibold text-orange-600">
                                        {item.wait} min
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Waiting
                                    </p>
                                </div>
                                <button
                                    onClick={() => removeCustomer(item.id)}
                                    className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                                >
                                    Remove
                                </button>
                                {item.status === 'Waiting' && (
                                    <button
                                        onClick={() => updateStatus(item.id, 'Seated')}
                                        className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-600 hover:bg-emerald-100"
                                    >
                                        Seat
                                    </button>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
export default QueueOverview
