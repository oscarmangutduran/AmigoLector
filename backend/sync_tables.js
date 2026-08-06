const { Sequelize } = require('sequelize');
const UserBook = require('./src/models/UserBook').default;
const Recommendation = require('./src/models/Recommendation').default;

const sequelize = require('./src/config/database').default;

async function syncNewTables() {
  try {
    await UserBook.sync({ alter: true });
    await Recommendation.sync({ alter: true });
    console.log('Tables synced successfully');
  } catch (e) {
    console.error('Error syncing:', e);
  } finally {
    process.exit(0);
  }
}

syncNewTables();
