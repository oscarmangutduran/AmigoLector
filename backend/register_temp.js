const { Sequelize, DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

const sequelize = new Sequelize('amigolector_db', 'root', '', {
  host: 'localhost',
  dialect: 'mysql',
  logging: false,
});

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  lastName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  nickname: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
}, {
  tableName: 'users',
});

async function registerUser() {
  try {
    await sequelize.authenticate();
    const email = 'mangutduranoscar@gmail.com';
    const password = '12345';
    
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
