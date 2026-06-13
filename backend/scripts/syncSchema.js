/**
 * Adds columns that exist in Sequelize models but are missing from MySQL tables.
 * Safe to run multiple times (skips columns that already exist).
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const { sequelize } = require('../models');

async function columnExists(table, column) {
  const [rows] = await sequelize.query(`DESCRIBE \`${table}\``);
  return rows.some((row) => row.Field === column);
}

async function addColumn(table, column, definition) {
  if (await columnExists(table, column)) {
    console.log(`  skip ${table}.${column} (exists)`);
    return;
  }
  await sequelize.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  console.log(`  added ${table}.${column}`);
}

async function getTableNames() {
  const [tables] = await sequelize.query('SHOW TABLES');
  return tables.map((t) => Object.values(t)[0]);
}

function hasTable(tableNames, name) {
  const target = name.toLowerCase();
  return tableNames.some((t) => String(t).toLowerCase() === target);
}

async function syncSchema() {
  console.log('Syncing database schema...\n');

  console.log('Skills:');
  await addColumn('Skills', 'isSwapAvailable', 'TINYINT(1) NOT NULL DEFAULT 1');
  await addColumn('Skills', 'isPaidAvailable', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColumn('Skills', 'price', 'DECIMAL(10,2) NULL');
  await addColumn('Skills', 'levelPlans', 'JSON NULL');

  console.log('\nRequests:');
  await addColumn(
    'Requests',
    'sessionMode',
    "ENUM('live', 'recorded') NULL DEFAULT 'live'",
  );
  await addColumn('Requests', 'scheduledAt', 'DATETIME NULL');
  await addColumn('Requests', 'recordingUrl', 'VARCHAR(255) NULL');
  await addColumn('Requests', 'recordingTitle', 'VARCHAR(255) NULL');
  await addColumn('Requests', 'recordingDescription', 'TEXT NULL');
  await addColumn('Requests', 'recordingUploadedAt', 'DATETIME NULL');

  console.log('\nPaidBookings:');
  await addColumn(
    'PaidBookings',
    'learningLevel',
    "ENUM('Beginner', 'Intermediate', 'Advanced') NULL",
  );
  await addColumn(
    'PaidBookings',
    'sessionMode',
    "ENUM('live', 'recorded') NULL DEFAULT 'live'",
  );
  await addColumn('PaidBookings', 'scheduledAt', 'DATETIME NULL');
  await addColumn('PaidBookings', 'recordingUrl', 'VARCHAR(255) NULL');
  await addColumn('PaidBookings', 'recordingTitle', 'VARCHAR(255) NULL');
  await addColumn('PaidBookings', 'recordingDescription', 'TEXT NULL');
  await addColumn('PaidBookings', 'recordingUploadedAt', 'DATETIME NULL');
  await addColumn('PaidBookings', 'completedModules', 'JSON NULL');

  console.log('\nUsers:');
  await addColumn('Users', 'availabilitySchedule', 'JSON NULL');

  console.log('\nReviews:');
  await addColumn('Reviews', 'bookingId', 'CHAR(36) NULL');

  console.log('\nMessages:');
  await addColumn('Messages', 'bookingId', 'CHAR(36) NULL');

  console.log('\nNew tables:');
  const tableNames = await getTableNames();

  if (!hasTable(tableNames, 'Wishlists')) {
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS Wishlists (
        id CHAR(36) NOT NULL PRIMARY KEY,
        userId CHAR(36) NOT NULL,
        skillId CHAR(36) NOT NULL,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        UNIQUE KEY wishlist_user_skill (userId, skillId)
      )
    `);
    console.log('  ensured Wishlists table');
  } else {
    console.log('  skip Wishlists (exists as wishlists/Wishlists)');
  }

  if (!hasTable(tableNames, 'Certificates')) {
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS Certificates (
        id CHAR(36) NOT NULL PRIMARY KEY,
        userId CHAR(36) NOT NULL,
        skillName VARCHAR(255) NOT NULL,
        sourceType ENUM('swap','paid') NOT NULL,
        sourceId CHAR(36) NOT NULL,
        learningLevel VARCHAR(255) NULL,
        issuedAt DATETIME NOT NULL,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL
      )
    `);
    console.log('  ensured Certificates table');
  } else {
    console.log('  skip Certificates (exists)');
  }

  if (await columnExists('Reviews', 'requestId')) {
    try {
      await sequelize.query('ALTER TABLE Reviews MODIFY requestId CHAR(36) NULL');
      console.log('  Reviews.requestId set nullable (for paid reviews)');
    } catch {
      console.log('  skip Reviews.requestId modify');
    }
  }

  console.log('\nSchema sync complete.');
}

module.exports = { syncSchema };

if (require.main === module) {
  syncSchema()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Schema sync failed:', err.message);
      process.exit(1);
    });
}
