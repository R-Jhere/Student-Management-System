const express = require('express');
const db = require('../db');
const router = express.Router();

// Add new student
router.post('/addStudent', (req, res) => {
  const { name, roll_no, class: studentClass } = req.body;

  if (!name || !roll_no || !studentClass) {
    return res.status(400).json({ error: 'Name, roll number, and class are required' });
  }

  const query = 'INSERT INTO students (name, roll_no, class) VALUES (?, ?, ?)';
  
  db.query(query, [name, roll_no, studentClass], (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    res.json({
      success: true,
      message: 'Student added successfully',
      studentId: results.insertId
    });
  });
});

// Add parent linked to student
router.post('/addParent', (req, res) => {
  const { name, email, password, student_id } = req.body;

  if (!name || !email || !password || !student_id) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const query = 'INSERT INTO parents (name, email, password, student_id) VALUES (?, ?, ?, ?)';
  
  db.query(query, [name, email, password, student_id], (err, results) => {
    if (err) {
      console.error('Database error:', err);
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: 'Email already exists' });
      }
      return res.status(500).json({ error: 'Internal server error' });
    }

    res.json({
      success: true,
      message: 'Parent added successfully',
      parentId: results.insertId
    });
  });
});

// Add marks for a student
router.post('/addMarks', (req, res) => {
  const { student_id, subject, marks, total = 100 } = req.body;

  if (!student_id || !subject || marks === undefined) {
    return res.status(400).json({ error: 'Student ID, subject, and marks are required' });
  }

  const query = 'INSERT INTO marks (student_id, subject, marks, total) VALUES (?, ?, ?, ?)';
  
  db.query(query, [student_id, subject, marks, total], (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    res.json({
      success: true,
      message: 'Marks added successfully',
      marksId: results.insertId
    });
  });
});

// Add attendance record
router.post('/addAttendance', (req, res) => {
  const { student_id, date, status } = req.body;

  if (!student_id || !date || !status) {
    return res.status(400).json({ error: 'Student ID, date, and status are required' });
  }

  const query = 'INSERT INTO attendance (student_id, date, status) VALUES (?, ?, ?)';
  
  db.query(query, [student_id, date, status], (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    res.json({
      success: true,
      message: 'Attendance added successfully',
      attendanceId: results.insertId
    });
  });
});

// Get all students
router.get('/students', (req, res) => {
  const query = 'SELECT * FROM students ORDER BY id';
  
  db.query(query, (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    res.json({
      success: true,
      students: results
    });
  });
});

module.exports = router;