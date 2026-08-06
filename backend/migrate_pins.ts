import sequelize from './src/config/database';
import User from './src/models/User';
import crypto from 'crypto';

function generatePin(): string {
  return '#' + crypto.randomBytes(3).toString('hex').toUpperCase(); // e.g. #A1B2C3
}

async function migrateUsers() {
  try {
    console.log('Syncing User table...');
    await User.sync({ alter: true });
    
    console.log('Fetching users without a PIN...');
    const users = await User.findAll({ where: { pin: null } });
    console.log(`Found ${users.length} users to update.`);

    for (const user of users) {
      let pinAssigned = false;
      while (!pinAssigned) {
        const pin = generatePin();
        try {
          user.pin = pin;
          await user.save();
          pinAssigned = true;
          console.log(`Assigned PIN ${pin} to user ID ${user.id}`);
        } catch (e: any) {
          if (e.name !== 'SequelizeUniqueConstraintError') {
            throw e;
          }
          // if not unique, try again
        }
      }
    }
    
    console.log('Migration completed successfully.');
  } catch (e) {
    console.error('Error in migration:', e);
  } finally {
    process.exit(0);
  }
}

migrateUsers();
