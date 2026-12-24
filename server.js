
const express = require("express");
const Database = require("better-sqlite3");
const bcrypt = require("bcrypt");
const session = require("express-session");
const path = require("path");

const app = express();

// Connect to database
const db = new Database("hospital.db");

console.log("Database connected!");

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: "barwaaqo-hospital-secret",
    resave: false,
    saveUninitialized: false
}));

function requireDoctor(req, res, next) {
    if (!req.session.doctorId) {
        return res.redirect("/Dalmar.html");
    }

    next();
}
// Serve your website files
app.use(express.static("."));

// Protect doctor dashboard
app.get("/doctor-dashboard.html", requireDoctor, (req, res) => {
    res.sendFile(path.join(__dirname, "protected", "doctor-dashboard.html"));
});
// Create database tables
db.exec(`
    CREATE TABLE IF NOT EXISTS doctors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        doctor_id TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        specialty TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER,
        doctor_id TEXT NOT NULL,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        message TEXT,
        status TEXT DEFAULT 'pending',

        FOREIGN KEY (customer_id) REFERENCES customers(id)
    );
`);

console.log("Database tables ready!");
// Add doctors to the database
const addDoctor = db.prepare(`
    INSERT OR IGNORE INTO doctors
    (doctor_id, name, specialty, email, password)
    VALUES (?, ?, ?, ?, ?)
`);
const doctorPassword = bcrypt.hashSync("DoctorPassword123!", 10);

addDoctor.run(
    "sahra",
    "Dr. Sahra Nuur",
    "Dhakhtar Guud",
    "sahra@barwaaqohospital.com",
    doctorPassword
);
addDoctor.run(
    "warsame",
    "Dr. Warsame",
    "Dhakhtarka Carruurta",
    "warsame@barwaaqohospital.com",
    doctorPassword
);

addDoctor.run(
    "ayaan",
    "Dr. Ayaan Xasan",
    "Dhakhtarka Haweenka",
    "ayaan@barwaaqohospital.com",
    doctorPassword
);

console.log("Doctors added!");

app.post("/doctor-login", async (req, res) => {

    const { email, password } = req.body;

    // Get appointments for the logged-in doctor
    app.post("/doctor-login", async (req, res) => {

        const { email, password } = req.body;
    
        try {
            const doctor = db.prepare(
                "SELECT * FROM doctors WHERE email = ?"
            ).get(email);
    
            if (!doctor) {
                return res.status(401).send("Invalid email or password.");
            }
    
            const passwordCorrect = await bcrypt.compare(
                password,
                doctor.password
            );
    
            if (!passwordCorrect) {
                return res.status(401).send("Invalid email or password.");
            }
    
            req.session.doctorId = doctor.doctor_id;
            req.session.doctorName = doctor.name;
    
            res.redirect("/doctor-dashboard.html");
    
        } catch (error) {
            console.error("Login error:", error);
            res.status(500).send("Something went wrong.");
        }
    });

    try {
        const doctor = db.prepare(
            "SELECT * FROM doctors WHERE email = ?"
        ).get(email);

        if (!doctor) {
            return res.status(401).send("Invalid email or password.");
        }

        const passwordCorrect = await bcrypt.compare(
            password,
            doctor.password
        );

        if (!passwordCorrect) {
            return res.status(401).send("Invalid email or password.");
        }

        req.session.doctorId = doctor.doctor_id;
        req.session.doctorName = doctor.name;

        res.redirect("/doctor-dashboard.html");

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).send("Something went wrong.");
    }
});
console.log("Doctors added!");

// Get logged-in doctor's information
app.get("/doctor-me", requireDoctor, (req, res) => {
    const doctor = db.prepare(` 
        SELECT doctor_id, name, specialty, email
        FROM doctors
        WHERE doctor_id = ?
    `).get(req.session.doctorId);

    if (!doctor) {
        return res.status(404).json({
            error: "Doctor not found"
        });
    }

    res.json(doctor);
});

// Get appointments for the logged-in doctor
app.get("/doctor-appointments", requireDoctor, (req, res) => {
    const appointments = db.prepare(`
        SELECT id, doctor_id, date, time, message, status
        FROM appointments
        WHERE doctor_id = ?
        ORDER BY date, time
    `).all(req.session.doctorId);

    res.json(appointments);
});
// Signup
app.post("/signup", async (req, res) => {

    const {
        fullname,
        email,
        password,
        phone
    } = req.body;

    console.log("New signup:");
    console.log({
        fullname,
        email,
        phone
    });

    try {

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Save customer
        const addCustomer = db.prepare(`
            INSERT INTO customers
            (name, phone, email, password)
            VALUES (?, ?, ?, ?)
        `);

        addCustomer.run(
            fullname,
            phone || "",
            email,
            hashedPassword
        );

        res.send("Account created successfully!");

    } catch (error) {

        console.error(error);

        res.status(400).send(
            "Could not create account. Email may already be registered."
        );

    }
    console.log("LOGIN EMAIL:", req.body.email);
    console.log("PASSWORD RECEIVED:", !!req.body.password);
});
// Appointments
app.post("/appointments", (req, res) => {

    const {
        name,
        phone,
        email,
        doctor_id,
        date,
        time,
        message
    } = req.body;

    console.log("New appointment:");
    console.log(req.body);

    // Check that the doctor exists
    const doctor = db.prepare(`
        SELECT * FROM doctors
        WHERE doctor_id = ?
    `).get(doctor_id);

    if (!doctor) {
        return res.status(400).send("Doctor not found.");
    }

    // Save appointment
    const appointment = db.prepare(`
        INSERT INTO appointments
        (doctor_id, date, time, message)
        VALUES (?, ?, ?, ?)
    `);

    appointment.run(
        doctor_id,
        date,
        time,
        message
    );

    res.send("Appointment saved successfully!");

});
app.post("/doctor-logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error("Logout error:", err);
            return res.status(500).send("Could not log out.");
        }

        res.redirect("/Dalmar.html");
    });
});

// Start server
app.listen(3000, () => {

    console.log("Server running on port 3000");

});