const express = require('express');
const router = express.Router();
const Record = require('../models/Record');

// GET /records — list all records
router.get('/', async (req, res) => {
  try {
    const { category, status, search } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const records = await Record.find(filter).sort({ createdAt: -1 });
    res.render('records/index', { records, query: req.query });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// GET /records/new — show add form
router.get('/new', (req, res) => {
  res.render('records/new', { error: null });
});

// POST /records — save new record to MongoDB
router.post('/', async (req, res) => {
  try {
    const { name, email, category, location, notes } = req.body;
    const record = new Record({ name, email, category, location, notes });
    await record.save();
    res.redirect('/records');
  } catch (err) {
    console.error(err);
    // Pass validation errors back to the form
    const errorMsg = err.errors
      ? Object.values(err.errors).map(e => e.message).join(', ')
      : 'Something went wrong.';
    res.render('records/new', { error: errorMsg });
  }
});

// GET /records/:id — view single record
router.get('/:id', async (req, res) => {
  try {
    const record = await Record.findById(req.params.id);
    if (!record) return res.status(404).send('Record not found');
    res.render('records/show', { record });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// GET /records/:id/edit — edit form
router.get('/:id/edit', async (req, res) => {
  try {
    const record = await Record.findById(req.params.id);
    if (!record) return res.status(404).send('Record not found');
    res.render('records/edit', { record, error: null });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// POST /records/:id/update — update record
router.post('/:id/update', async (req, res) => {
  try {
    const { name, email, category, location, notes, status } = req.body;
    await Record.findByIdAndUpdate(
      req.params.id,
      { name, email, category, location, notes, status },
      { new: true, runValidators: true }
    );
    res.redirect('/records');
  } catch (err) {
    const record = await Record.findById(req.params.id);
    const errorMsg = err.errors
      ? Object.values(err.errors).map(e => e.message).join(', ')
      : 'Something went wrong.';
    res.render('records/edit', { record, error: errorMsg });
  }
});

// POST /records/:id/delete — delete record
router.post('/:id/delete', async (req, res) => {
  try {
    await Record.findByIdAndDelete(req.params.id);
    res.redirect('/records');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

module.exports = router;
