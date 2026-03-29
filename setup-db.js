const mysql = require('mysql2/promise');

async function setup() {
  const conn = await mysql.createConnection({
    host: 'gondola.proxy.rlwy.net',
    port: 21783,
    user: 'root',
    password: 'bQiNMFiQklrrLztZmleIfwbDWXAepcuv',
    database: 'railway'
  });

  console.log('Connected!');

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS Users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(100),
      email VARCHAR(100) UNIQUE NOT NULL,
      password_hash VARCHAR(255),
      phone_number VARCHAR(20),
      auth_provider VARCHAR(20) DEFAULT 'Email',
      otp VARCHAR(10),
      is_verified BOOLEAN DEFAULT FALSE,
      farm_size VARCHAR(50),
      location VARCHAR(100),
      crops VARCHAR(255),
      role VARCHAR(30) DEFAULT 'farmer',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('✅ Users table ready');

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS JournalEntries (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      date DATE NOT NULL,
      content TEXT NOT NULL,
      crop VARCHAR(100),
      photo_url VARCHAR(500),
      voice_url VARCHAR(500),
      voice_duration VARCHAR(20),
      ai_insight TEXT,
      from_calendar BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ JournalEntries table ready');

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS CalendarTasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(200) NOT NULL,
      description TEXT,
      crop VARCHAR(100),
      due_date DATE NOT NULL,
      is_completed BOOLEAN DEFAULT FALSE,
      ai_generated BOOLEAN DEFAULT FALSE,
      completed_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ CalendarTasks table ready');

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS AIUsage (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      prompts_used INT DEFAULT 0,
      uploads_used INT DEFAULT 0,
      usage_date DATE NOT NULL,
      UNIQUE KEY unique_user_date (user_id, usage_date),
      FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ AIUsage table ready');

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS Subscriptions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL UNIQUE,
      plan VARCHAR(50) DEFAULT 'free',
      payment_method VARCHAR(50),
      phone_number VARCHAR(20),
      amount INT,
      status VARCHAR(30) DEFAULT 'inactive',
      expires_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ Subscriptions table ready');

  await conn.end();
  console.log('🎉 All tables created successfully!');
}

setup().catch(console.error);