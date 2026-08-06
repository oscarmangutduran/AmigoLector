import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';
import User from './User';

class Friendship extends Model {
  public id!: number;
  public senderId!: number;
  public receiverId!: number;
  public status!: 'pending' | 'accepted' | 'rejected';
  
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Friendship.init(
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
    status: {
      type: DataTypes.ENUM('pending', 'accepted', 'rejected'),
      defaultValue: 'pending',
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'friendships',
  }
);

// Asociaciones
User.hasMany(Friendship, { foreignKey: 'senderId', as: 'sentRequests' });
User.hasMany(Friendship, { foreignKey: 'receiverId', as: 'receivedRequests' });
Friendship.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Friendship.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

export default Friendship;
