import sequelize from './src/config/database';
import UserBook from './src/models/UserBook';
import Recommendation from './src/models/Recommendation';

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
