import sequelize from './src/config/database';
import User from './src/models/User';
import bcrypt from 'bcryptjs';

async function registerUser() {
  try {
    await sequelize.authenticate();
    const email = 'mangutduranoscar@gmail.com';
    const password = '12345';
    
    // Check if user already exists
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      console.log('User already exists. Updating password...');
      const salt = await bcrypt.genSalt(10);
      existing.password = await bcrypt.hash(password, salt);
      await existing.save();
      console.log('Password updated successfully.');
    } else {
      console.log('Creating new user...');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      
      await User.create({
        email,
        password: hashedPassword,
        name: 'Oscar',
        lastName: 'Mangut Duran',
        nickname: 'oscar_md'
      });
      console.log('User created successfully.');
    }
  } catch (err) {
    console.error('Error:', err);
  } finally {
    process.exit(0);
  }
}

registerUser();
