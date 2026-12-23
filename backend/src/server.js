const pool = require('./db')
const express = require('express')
const app = express()
app.use(express.json())
app.get('/', (req, res) => {
    res.send("Welcome to DineFlow Backend!")
})
app.get('/about', (req, res) => {
    res.send("DineFlow is a Smart Restaurant Management System!")
})
app.get('/customers', async (req, res) => {
    try {
        const page = Number(req.query.page) || 1
        const limit = Number(req.query.limit) || 10
        const offset = (page-1)*limit
        if(!Number.isInteger(page)||!Number.isInteger(limit)|| page <= 0 || limit <= 0 || limit > 100){
            return res.status(400).json({
                message: "Invalid input pages and limit"
            })
        }
        const data = await pool.query(
            `SELECT * FROM customers
            ORDER BY id
            LIMIT $1 OFFSET $2`,[limit, offset]
        )
        res.status(200).json({
            message: "all customers data retreived",
            page : page,
            limit: limit, 
            customers: data.rows
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve customers"
        })
    }
})
app.get('/customers/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid customer ID"
            })
        }
        const data = await pool.query(
            `SELECT * FROM customers
             WHERE id = $1`,
            [id]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Customer not found"
            })
        }
        return res.status(200).json({
            message: "Customer retrieved successfully",
            customer: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve customer"
        })
    }
})
app.put('/customers/:id', async (req,res) => {
    try{
        const id = Number(req.params.id)
        const {name, phone, email} = req.body
        if(!Number.isInteger(id) || id <= 0){
            return res.status(400).json({
                message: "Invalid customer id"
            })
        }
        if(!name || !phone){
            return res.status(400).json({
                message: "Inavlid name or phone"
            })
        }
        const data = await pool.query(
            `UPDATE customers
            SET name = $1, phone = $2, email = $3
            WHERE id = $4
            RETURNING *`,[name,phone,email||null,id]
        )
        if(data.rows.length === 0){
            return res.status(404).json({
                message : "customer not found"
            })
        }
        return res.status(200).json({
            message: "customer updated successfully",
            customer: data.rows[0]
        })
    }catch(error){
        console.error(error.message)
        return res.status(500).json({
            message:"Internal server error"
        })
    } 
})
app.delete('/customers/:id', async (req,res) => {
    try{
        const id = Number(req.params.id)
        if(!Number.isInteger(id)||id <= 0){
            return res.status(400).json({
                message: "invalid customer id input"
            })
        }
        const data = await pool.query(
            `DELETE FROM customers
            WHERE id = $1
            RETURNING *`,[id]
        )
        if(data.rows.length === 0){
            return res.status(404).json({
                message: "customer not found"
            })
        }
        return res.status(200).json({
            message: "customer deleted successfully!"
        })
    }catch(error){
        console.error(error.message)
        return res.status(500).json({
            message: "Internal server error"
        })
    }
})
app.post('/customers', async (req, res) => {
    try {
        const { name, phone, email } = req.body
        if (!name || !phone) {
            return res.status(400).json({
                message: "Inavlid name or phone"
            })
        }
        const result = await pool.query(
            `INSERT INTO customers(restaurant_id, name, phone, email)
            VALUES ($1,$2,$3,$4)
            RETURNING *`, [1, name, phone, email || null]
        )
        res.status(201).json({
            message: "customer created successfully!",
            customer: result.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        res.status(500).json({
            message: "failed to create customer"
        })
    }
})


app.get('/reservations', async (req, res) => {
    try {
        const data = await pool.query(
            `SELECT * FROM reservations
             ORDER BY reservation_date, start_time`
        )
        return res.status(200).json({
            message: "Reservations retrieved successfully",
            reservations: data.rows
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve reservations"
        })
    }
})
app.get('/reservations/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid reservation ID"
            })
        }
        const data = await pool.query(
            `SELECT * FROM reservations
             WHERE id = $1`,
            [id]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            })
        }
        return res.status(200).json({
            message: "Reservation retrieved successfully",
            reservation: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve reservation"
        })
    }
})
app.post('/reservations', async (req, res) => {
    try {
        const {
            customer_id,
            reservation_date,
            start_time,
            end_time,
            guest_count
        } = req.body
        if (
            !customer_id ||
            !reservation_date ||
            !start_time ||
            !end_time ||
            !guest_count
        ) {
            return res.status(400).json({
                message: "All reservation fields are required"
            })
        }
        if (
            !Number.isInteger(Number(customer_id)) ||
            Number(customer_id) <= 0 ||
            !Number.isInteger(Number(guest_count)) ||
            Number(guest_count) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid customer ID or guest count"
            })
        }
        if (start_time >= end_time) {
            return res.status(400).json({
                message: "End time must be after start time"
            })
        }
        const data = await pool.query(
            `INSERT INTO reservations
             (restaurant_id, customer_id, reservation_date,
              start_time, end_time, guest_count, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                1,
                Number(customer_id),
                reservation_date,
                start_time,
                end_time,
                Number(guest_count),
                'Confirmed'
            ]
        )
        return res.status(201).json({
            message: "Reservation created successfully",
            reservation: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to create reservation"
        })
    }
})
app.put('/reservations/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        const {
            customer_id,
            reservation_date,
            start_time,
            end_time,
            guest_count
        } = req.body
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid reservation ID"
            })
        }
        if (
            !customer_id ||
            !reservation_date ||
            !start_time ||
            !end_time ||
            !guest_count
        ) {
            return res.status(400).json({
                message: "All reservation fields are required"
            })
        }
        if (
            !Number.isInteger(Number(customer_id)) ||
            Number(customer_id) <= 0 ||
            !Number.isInteger(Number(guest_count)) ||
            Number(guest_count) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid customer ID or guest count"
            })
        }
        if (start_time >= end_time) {
            return res.status(400).json({
                message: "End time must be after start time"
            })
        }
        const data = await pool.query(
            `UPDATE reservations
             SET customer_id = $1,
                 reservation_date = $2,
                 start_time = $3,
                 end_time = $4,
                 guest_count = $5
             WHERE id = $6
             RETURNING *`,
            [
                Number(customer_id),
                reservation_date,
                start_time,
                end_time,
                Number(guest_count),
                id
            ]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            })
        }
        return res.status(200).json({
            message: "Reservation updated successfully",
            reservation: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to update reservation"
        })
    }
})
app.delete('/reservations/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid reservation ID"
            })
        }
        const data = await pool.query(
            `DELETE FROM reservations
             WHERE id = $1
             RETURNING *`,
            [id]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            })
        }
        return res.status(200).json({
            message: "Reservation deleted successfully",
            reservation: data.rows[0]
        })

    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to delete reservation"
        })
    }
})


app.get('/queue', async (req, res) => {
    try {
        const data = await pool.query(
            `SELECT
                q.*,
                c.name AS customer_name,
                c.phone AS customer_phone
             FROM queue_entries q
             JOIN customers c ON q.customer_id = c.id
             ORDER BY q.joined_at ASC`
        )
        return res.status(200).json({
            message: "Queue retrieved successfully",
            queue: data.rows
        })
    } catch (error) {
        console.error(error.message)

        return res.status(500).json({
            message: "Failed to retrieve queue"
        })
    }
})
app.post('/queue', async (req,res) => {
    let transactionStarted = false;
    let client;
    try{
        client = await pool.connect()
        const {name, phone, email, party_size} = req.body
        if(!name|| !phone || !party_size){
            return res.status(400).json({
                message: "inavlid name, phone or party size"
            })
        }
        if(!Number.isInteger(Number(party_size)) || Number(party_size) <= 0){
            return res.status(400).json({
                message: "invalid party size"
            })
        }
        await client.query('BEGIN')
        transactionStarted = true
        const customer = await client.query(
            `INSERT INTO customers (restaurant_id, name, phone, email)
            VALUES($1,$2,$3,$4) RETURNING *`,[1,name, phone, email||null]
        )
        const queueEntry = await client.query(
            `INSERT INTO queue_entries(restaurant_id, customer_id, party_size, status, joined_at)
            VALUES ($1,$2,$3,$4, NOW()) RETURNING*`,[1,customer.rows[0].id, Number(party_size), 'Waiting']
        )
        await client.query('COMMIT')
        transactionStarted = false
        return res.status(201).json({
            message: "Customer added to queue successfully",
            customer: customer.rows[0],
            queueEntry: queueEntry.rows[0]
        })
    }catch(error){
        if(transactionStarted){
            await client.query('ROLLBACK')
        }
        console.error(error.message)
        return res.status(500).json({
            message : "Failed to add customer to the queue"
        })

    }finally{
        client.release()
    }
    
})

app.put('/queue/:id', async (req, res) => {
    let client
    let transactionStarted = false
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid queue ID"
            })
        }
        client = await pool.connect()
        await client.query('BEGIN')
        transactionStarted = true
        await client.query(
            `SELECT id FROM restaurants
             WHERE id = $1
             FOR UPDATE`,
            [1]
        )
        const queueEntry = await client.query(
            `SELECT * FROM queue_entries
             WHERE id = $1 AND restaurant_id = $2
             FOR UPDATE`,
            [id, 1]
        )
        if (queueEntry.rows.length === 0) {
            await client.query('ROLLBACK')
            transactionStarted = false
            return res.status(404).json({
                message: "Queue entry not found"
            })
        }
        if (queueEntry.rows[0].status !== 'Waiting') {
            await client.query('ROLLBACK')
            transactionStarted = false
            return res.status(409).json({
                message: "Customer is not waiting in the queue"
            })
        }
        const partySize = queueEntry.rows[0].party_size
        const table = await client.query(
            `SELECT * FROM restaurant_tables
             WHERE restaurant_id = $1
               AND capacity >= $2
               AND status = 'Available'
             ORDER BY capacity ASC, table_number ASC
             LIMIT 1
             FOR UPDATE`,
            [1, partySize]
        )
        if (table.rows.length === 0) {
            await client.query('ROLLBACK')
            transactionStarted = false
            return res.status(409).json({
                message: "No suitable table available"
            })
        }
        const tableId = table.rows[0].id
        await client.query(
            `UPDATE restaurant_tables
             SET status = 'Occupied'
             WHERE id = $1`,
            [tableId]
        )
        const updatedQueue = await client.query(
            `UPDATE queue_entries
             SET status = 'Seated',
                 table_id = $1,
                 seated_at = NOW()
             WHERE id = $2
             RETURNING *`,
            [tableId, id]
        )
        await client.query('COMMIT')
        transactionStarted = false
        return res.status(200).json({
            message: "Customer seated successfully",
            queueEntry: updatedQueue.rows[0],
            table: table.rows[0]
        })
    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK')
        }
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to seat customer"
        })
    } finally {
        if (client) {
            client.release()
        }
    }
})
app.put('/queue/:id/complete', async (req,res) => {
    let client;
    let transactionStarted = false;
    try{
        client = await pool.connect()
        const id = Number(req.params.id)
        if(!Number.isInteger(id) || id <= 0){
            return res.status(400).json({
                message: "invalid id"
            })
        }
        await client.query('BEGIN')
        transactionStarted = true;
        await client.query(
            `SELECT* FROM restaurants
            WHERE id = $1 
            FOR UPDATE`,[1]
        )
        const queueEntry = await client.query(
            `SELECT * from queue_entries
            WHERE id = $1 AND restaurant_id = $2 FOR UPDATE`,[id,1] 
        )
        if(queueEntry.rows.length === 0){
            await client.query('ROLLBACK')
            transactionStarted = false
            return res.status(404).json({
                message : "Queue not found"
            })
        }
        const entry = queueEntry.rows[0]
        if(entry.status !== 'Seated' || !entry.table_id){
            await client.query('ROLLBACK')
            transactionStarted = false;
            return res.status(409).json({
                message: "customer is not seated"
            })
        }
        await client.query()
    }catch(error){
        console.error(error.message)
    }
})

pool.query('SELECT NOW()').then((result) => {
    console.log(result.rows[0])
    console.log("Database connected successfully!")
}).catch((error) => {
    console.log("Database failed to connect")
    console.error(error.message)
})
app.listen(5000, () => {
    console.log("Server running on port 5000")
})