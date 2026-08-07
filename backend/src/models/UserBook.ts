import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

class UserBook extends Model {
  declare id: number;
  declare userId: number;
  declare bookTitle: string;
  declare bookAuthor: string | null;
  declare bookCoverUrl: string | null;
  declare status: 'reading' | 'favorite' | 'read';
  declare isFavorite: boolean;
  
  // timestamps
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

UserBook.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    bookTitle: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    bookAuthor: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    bookCoverUrl: {
      type: DataTypes.STRING(1000), // Usamos 1000 por si las URLs son muy largas
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM('reading', 'favorite', 'read'),
      allowNull: false,
      defaultValue: 'reading',
    },
    isFavorite: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    }
  },
  {
    sequelize,
    tableName: 'user_books',
  }
);

import User from './User';

User.hasMany(UserBook, { foreignKey: 'userId', as: 'books' });
UserBook.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export default UserBook;
