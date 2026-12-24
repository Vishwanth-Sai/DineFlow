
import { useEffect, useState } from 'react'
import { apiRequest } from '../../lib/api'
import { Search, Pencil, Trash2, X } from 'lucide-react'

const Customers = () => {
    const [customers, setCustomers] = useState([])
    const [search, setSearch] = useState('')
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(false)
    const [loading, setLoading] = useState(false)

    const [editId, setEditId] = useState(null)
    const [name, setName] = useState('')
    const [phone, setPhone] = useState('')
    const [email, setEmail] = useState('')

    const loadCustomers = async () => {
        setLoading(true)

        try {
            const data = await apiRequest(
                `/customers?page=${page}&limit=10&search=${encodeURIComponent(search)}`
            )

            setCustomers(data.customers)
            setHasMore(data.customers.length === 10)
        } catch (error) {
            alert(error.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadCustomers()
    }, [page, search])

    const editCustomer = (customer) => {
        setEditId(customer.id)
        setName(customer.name)
        setPhone(customer.phone)
        setEmail(customer.email || '')
    }

    const resetForm = () => {
        setEditId(null)
        setName('')
        setPhone('')
        setEmail('')
    }

    const saveCustomer = async () => {
        if (!name.trim() || !phone.trim()) {
            alert('Name and phone are required')
            return
        }

        try {
            const data = await apiRequest(`/customers/${editId}`, {
                method: 'PUT',
                body: JSON.stringify({
                    name,
                    phone,
                    email
                })
            })

            setCustomers((prev) =>
                prev.map((item) =>
                    item.id === editId ? data.customer : item
                )
            )

            resetForm()
        } catch (error) {
            alert(error.message)
        }
    }

    const deleteCustomer = async (id) => {
        if (!window.confirm('Delete this customer?')) return

        try {
            await apiRequest(`/customers/${id}`, {
                method: 'DELETE'
            })

            setCustomers((prev) =>
                prev.filter((item) => item.id !== id)
            )
        } catch (error) {
            alert(error.message)
        }
    }

    return (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-bold text-slate-800">
                Customer Management
            </h2>

            {editId !== null && (
                <div className="mb-6 rounded-lg border border-orange-200 bg-orange-50 p-4">
                    <div className="mb-4 flex justify-between">
                        <h3 className="font-semibold">Edit Customer</h3>
                        <button onClick={resetForm}>
                            <X size={20} />
                        </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Name"
                            className="rounded-lg border p-3"
                        />
                        <input
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="Phone"
                            className="rounded-lg border p-3"
                        />
                        <input
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Email"
                            className="rounded-lg border p-3"
                        />
                    </div>

                    <button
                        onClick={saveCustomer}
                        className="mt-4 rounded-lg bg-orange-500 px-5 py-2 text-white"
                    >
                        Save Changes
                    </button>
                </div>
            )}

            <div className="mb-5 flex items-center gap-3">
                <Search size={20} className="text-slate-400" />
                <input
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value)
                        setPage(1)
                    }}
                    placeholder="Search by name or phone..."
                    className="w-full rounded-lg border p-3 outline-none focus:border-orange-500"
                />
            </div>

            {loading ? (
                <p className="py-8 text-center">Loading customers...</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500">
                            <tr>
                                <th className="p-4">ID</th>
                                <th className="p-4">Name</th>
                                <th className="p-4">Phone</th>
                                <th className="p-4">Email</th>
                                <th className="p-4">Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {customers.map((customer) => (
                                <tr key={customer.id} className="border-b">
                                    <td className="p-4">{customer.id}</td>
                                    <td className="p-4 font-medium">
                                        {customer.name}
                                    </td>
                                    <td className="p-4">{customer.phone}</td>
                                    <td className="p-4">
                                        {customer.email || '-'}
                                    </td>
                                    <td className="p-4">
                                        <div className="flex gap-3">
                                            <button
                                                onClick={() => editCustomer(customer)}
                                                className="text-blue-600"
                                            >
                                                <Pencil size={18} />
                                            </button>
                                            <button
                                                onClick={() => deleteCustomer(customer.id)}
                                                className="text-red-600"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {customers.length === 0 && (
                        <p className="py-8 text-center text-slate-500">
                            No customers found.
                        </p>
                    )}
                </div>
            )}

            <div className="mt-5 flex items-center justify-between">
                <button
                    disabled={page === 1 || loading}
                    onClick={() => setPage((prev) => prev - 1)}
                    className="rounded-lg bg-slate-100 px-4 py-2 disabled:opacity-40"
                >
                    Previous
                </button>

                <span className="text-sm text-slate-500">
                    Page {page}
                </span>

                <button
                    disabled={!hasMore || loading}
                    onClick={() => setPage((prev) => prev + 1)}
                    className="rounded-lg bg-slate-100 px-4 py-2 disabled:opacity-40"
                >
                    Next
                </button>
            </div>
        </div>
    )
}

export default Customers
