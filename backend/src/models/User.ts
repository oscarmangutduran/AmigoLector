import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

class User extends Model {
  declare id: number;
  declare email: string;
  declare password?: string;
  declare name: string;
  declare lastName?: string;
  declare nickname: string;
  declare profilePicture?: string;
  declare bookPreferences?: string;
  declare googleId?: string;
  declare goodreadsId?: string;
  declare resetPasswordToken?: string;
  declare resetPasswordExpires?: Date;
  declare pin: string;
  
  // timestamps
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    googleId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    goodreadsId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    lastName: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    nickname: {
      type: DataTypes.STRING,
      allowNull: true, // true until we migrate existing users, but ideally false
      unique: true,
    },
    profilePicture: {
      type: DataTypes.TEXT('long'),
      allowNull: true,
    },
    bookPreferences: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    resetPasswordToken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    resetPasswordExpires: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    pin: {
      type: DataTypes.STRING(6),
      allowNull: true, // true until migration runs
      unique: true,
    },
  },
  {
    sequelize,
    tableName: 'users',
  }
);

export default User;
