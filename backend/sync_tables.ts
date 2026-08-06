import sequelize from './src/config/database';
import UserBook from './src/models/UserBook';
import Recommendation from './src/models/Recommendation';
import Room from './src/models/Room';

async function syncNewTables() {
  try {
    await UserBook.sync({ alter: true });
    await Recommendation.sync({ alter: true });
    await Room.sync({ alter: true });
    console.log('Tables synced successfully');
  } catch (e) {
    console.error('Error syncing:', e);
  } finally {
    process.exit(0);
  }
}

syncNewTables();
