const express = require('express');
const db = require('../db');
const router = express.Router();

// Parent login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const query = `
    SELECT p.*, s.id as student_id, s.name as student_name, s.roll_no, s.class 
    FROM parents p 
    JOIN students s ON p.student_id = s.id 
    WHERE p.email = ? AND p.password = ?
  `;

  db.query(query, [email, password], (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (results.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const parent = results[0];
    res.json({
      success: true,
      parent: {
        id: parent.id,
        name: parent.name,
        email: parent.email,
        student: {
          id: parent.student_id,
          name: parent.student_name,
          roll_no: parent.roll_no,
          class: parent.class
        }
      }
    });
  });
});

// Get child details with marks and attendance
router.get('/child/:parentId', (req, res) => {
  const parentId = req.params.parentId;

  // Get student info
  const studentQuery = `
    SELECT s.* FROM students s 
    JOIN parents p ON s.id = p.student_id 
    WHERE p.id = ?
  `;

  db.query(studentQuery, [parentId], (err, studentResults) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (studentResults.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const student = studentResults[0];

    // Get marks
    const marksQuery = 'SELECT * FROM marks WHERE student_id = ? ORDER BY subject';
    db.query(marksQuery, [student.id], (err, marksResults) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      // Get attendance
      const attendanceQuery = 'SELECT * FROM attendance WHERE student_id = ? ORDER BY date DESC LIMIT 30';
      db.query(attendanceQuery, [student.id], (err, attendanceResults) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }

        res.json({
          student: {
            id: student.id,
            name: student.name,
            roll_no: student.roll_no,
            class: student.class
          },
          marks: marksResults,
          attendance: attendanceResults
        });
      });
    });
  });
});

module.exports = router;