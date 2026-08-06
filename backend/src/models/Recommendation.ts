import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

class Recommendation extends Model {
  declare id: number;
  declare senderId: number;
  declare receiverId: number;
  declare bookTitle: string;
  declare message?: string;
  declare type: 'recommendation' | 'room_invite';
  declare isRead: boolean;
  
  // timestamps
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Recommendation.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    senderId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    receiverId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    bookTitle: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    message: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    type: {
      type: DataTypes.ENUM('recommendation', 'room_invite'),
      allowNull: false,
      defaultValue: 'recommendation',
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    }
  },
  {
    sequelize,
    tableName: 'recommendations',
  }
);

import User from './User';

User.hasMany(Recommendation, { foreignKey: 'senderId', as: 'sentRecommendations' });
User.hasMany(Recommendation, { foreignKey: 'receiverId', as: 'receivedRecommendations' });
Recommendation.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Recommendation.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

export default Recommendation;
