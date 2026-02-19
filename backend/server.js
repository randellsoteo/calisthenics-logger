const express = require('express');
const cors = require('cors');
const session = require('express-session');
const mongoose = require('mongoose'); // 1. Import Mongoose

const app = express();
const PORT = 5000;

// Middleware
app.use(express.json());
app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));

app.use(session({
    secret: 'super_secret_key_bro',
    resave: false,
    saveUninitialized: false, 
    cookie: { secure: false, maxAge: 60000 * 60 } 
}));

// --- 2. MONGODB CONNECTION & SCHEMA ---

// Connect to local MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/calisthenics-db')
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Error:', err));

// Define the Workout Structure (Schema)
const WorkoutSchema = new mongoose.Schema({
    title: { type: String, required: true },
    exercise: { type: String, required: true },
    type: String,     // 'reps-weight', 'duration', etc.
    sets: Number,
    reps: Number,     // Optional
    weight: Number,   // Optional
    distance: Number, // Optional
    calories: Number, // Optional
    duration: Number, // Optional
    date: { type: Date, default: Date.now } // Auto-add date
});

const Workout = mongoose.model('Workout', WorkoutSchema);

// --- AUTH ROUTES (Keep these simple/in-memory for now) ---
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === '1234') {
        req.session.user = { username };
        return res.json({ message: 'Success', user: req.session.user });
    }
    res.status(401).json({ message: 'Invalid credentials' });
});

app.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logged out' });
});

app.get('/me', (req, res) => {
    if (req.session.user) res.json({ loggedIn: true, user: req.session.user });
    else res.json({ loggedIn: false });
});

// --- 3. CRUD ROUTES (Using MongoDB) ---

const protect = (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ message: 'Unauthorized' });
    next();
};

// GET (Read all)
app.get('/workouts', protect, async (req, res) => {
    try {
        // Find all workouts and sort by newest first
        const workouts = await Workout.find().sort({ date: -1 });
        // Map _id to id so frontend doesn't break
        const formatted = workouts.map(w => ({ ...w._doc, id: w._id }));
        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST (Create)
app.post('/workouts', protect, async (req, res) => {
    try {
        const newWorkout = new Workout(req.body);
        const saved = await newWorkout.save(); // Save to DB
        res.json({ ...saved._doc, id: saved._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT (Update)
app.put('/workouts/:id', protect, async (req, res) => {
    try {
        const updated = await Workout.findByIdAndUpdate(
            req.params.id, 
            req.body, 
            { new: true } // Return the updated version
        );
        res.json({ ...updated._doc, id: updated._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE (Remove)
app.delete('/workouts/:id', protect, async (req, res) => {
    try {
        await Workout.findByIdAndDelete(req.params.id);
        res.json({ message: 'Deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));