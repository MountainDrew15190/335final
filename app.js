require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const recordsRouter = require('./routes/records');
const weatherRouter = require('./routes/weather');

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.use('/records', recordsRouter);
app.use('/weather', weatherRouter);

// Home — dashboard
app.get('/', async (req, res) => {
  try {
    const Record = require('./models/Record');
    const totalRecords = await Record.countDocuments();
    const recentRecords = await Record.find().sort({ createdAt: -1 }).limit(4);
    res.render('index', { totalRecords, recentRecords });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
