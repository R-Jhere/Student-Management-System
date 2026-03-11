const db = require('../db');

const initializeDatabase = () => {
  // First, create database if it doesn't exist
  const createDbQuery = `CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`;
  
  // Use a connection without database specified
  const mysql = require('mysql2');
  const tempConnection = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS
  });

  tempConnection.query(createDbQuery, (err) => {
    if (err) {
      console.error('Error creating database:', err);
      return;
    }
    console.log('✅ Database created/verified');
    
    // Switch to using the database
    tempConnection.changeUser({ database: process.env.DB_NAME }, (err) => {
      if (err) {
        console.error('Error switching database:', err);
        return;
      }
      
      // Now create tables one by one
      createTables(tempConnection);
    });
  });
};

const createTables = (connection) => {
  // Create tables one by one to avoid SQL syntax issues
  const tables = [
    `CREATE TABLE IF NOT EXISTS students (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      roll_no VARCHAR(20) NOT NULL UNIQUE,
      class VARCHAR(50) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    
    `CREATE TABLE IF NOT EXISTS parents (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(100) NOT NULL,
      student_id INT,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    
    `CREATE TABLE IF NOT EXISTS marks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT,
      subject VARCHAR(100) NOT NULL,
      marks INT NOT NULL,
      total INT DEFAULT 100,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    
    `CREATE TABLE IF NOT EXISTS attendance (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT,
      date DATE NOT NULL,
      status ENUM('Present', 'Absent') NOT NULL,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`
  ];

  let currentTable = 0;

  const createNextTable = () => {
    if (currentTable >= tables.length) {
      console.log('✅ All tables created/verified');
      // Close temporary connection
      connection.end();
      // Wait a bit for the connection to close properly
      setTimeout(insertSampleData, 100);
      return;
    }

    connection.query(tables[currentTable], (err) => {
      if (err) {
        console.error(`Error creating table ${currentTable + 1}:`, err);
        return;
      }
      console.log(`✅ Table ${currentTable + 1} created/verified`);
      currentTable++;
      createNextTable();
    });
  };

  createNextTable();
};

const insertSampleData = () => {
  // Use the main database connection
  const db = require('../db');
  
  // Check if sample data already exists
  const checkStudents = 'SELECT COUNT(*) as count FROM students';
  
  db.query(checkStudents, (err, results) => {
    if (err) {
      console.error('Error checking sample data:', err);
      return;
    }

    if (results[0].count === 0) {
      console.log('📝 Inserting sample data...');
      
      // Insert sample students
      const students = [
        ['Alice Johnson', 'STU001', 'Grade 5A'],
        ['Bob Smith', 'STU002', 'Grade 5A'],
        ['Carol Davis', 'STU003', 'Grade 5B']
      ];
      
      let studentIndex = 0;
      const insertNextStudent = () => {
        if (studentIndex >= students.length) {
          // All students inserted, now insert parents
          insertParents();
          return;
        }

        const student = students[studentIndex];
        db.query(
          'INSERT IGNORE INTO students (name, roll_no, class) VALUES (?, ?, ?)',
          student,
          (err) => {
            if (err) {
              console.error('Error inserting student:', err);
              return;
            }
            console.log(`✅ Student ${student[0]} inserted`);
            studentIndex++;
            insertNextStudent();
          }
        );
      };

      const insertParents = () => {
        const parents = [
          ['John Johnson', 'john@email.com', 'password123', 1],
          ['Sarah Smith', 'sarah@email.com', 'password123', 2],
          ['Mike Davis', 'mike@email.com', 'password123', 3]
        ];
        
        let parentIndex = 0;
        const insertNextParent = () => {
          if (parentIndex >= parents.length) {
            // All parents inserted, now insert marks
            insertMarks();
            return;
          }

          const parent = parents[parentIndex];
          db.query(
            'INSERT IGNORE INTO parents (name, email, password, student_id) VALUES (?, ?, ?, ?)',
            parent,
            (err) => {
              if (err) {
                console.error('Error inserting parent:', err);
                return;
              }
              console.log(`✅ Parent ${parent[0]} inserted`);
              parentIndex++;
              insertNextParent();
            }
          );
        };

        insertNextParent();
      };

      const insertMarks = () => {
        const marks = [
          [1, 'Mathematics', 85, 100],
          [1, 'Science', 92, 100],
          [1, 'English', 78, 100],
          [1, 'History', 88, 100],
          [2, 'Mathematics', 91, 100],
          [2, 'Science', 87, 100],
          [3, 'Mathematics', 76, 100],
          [3, 'Science', 82, 100]
        ];
        
        db.query(
          'INSERT IGNORE INTO marks (student_id, subject, marks, total) VALUES ?',
          [marks],
          (err) => {
            if (err) {
              console.error('Error inserting marks:', err);
              return;
            }
            console.log('✅ Marks inserted');
            insertAttendance();
          }
        );
      };

      const insertAttendance = () => {
        const attendance = [];
        const today = new Date();
        
        for (let i = 0; i < 15; i++) {
          const date = new Date();
          date.setDate(today.getDate() - i);
          const formattedDate = date.toISOString().split('T')[0];
          
          // Student 1 attendance (mostly present)
          attendance.push([1, formattedDate, Math.random() > 0.1 ? 'Present' : 'Absent']);
          
          // Student 2 attendance
          attendance.push([2, formattedDate, Math.random() > 0.15 ? 'Present' : 'Absent']);
          
          // Student 3 attendance
          attendance.push([3, formattedDate, Math.random() > 0.2 ? 'Present' : 'Absent']);
        }
        
        db.query(
          'INSERT IGNORE INTO attendance (student_id, date, status) VALUES ?',
          [attendance],
          (err) => {
            if (err) {
              console.error('Error inserting attendance:', err);
              return;
            }
            console.log('✅ Attendance records inserted');
            console.log('🎉 Sample data setup completed successfully!');
          }
        );
      };

      // Start inserting students
      insertNextStudent();
    } else {
      console.log('✅ Sample data already exists');
    }
  });
};

module.exports = initializeDatabase;