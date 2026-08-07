import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';
import User from './User';

class DirectMessage extends Model {
  public id!: number;
  public senderId!: number;
  public receiverId!: number;
  public content!: string;
  
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

DirectMessage.init(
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
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'direct_messages',
  }
);

User.hasMany(DirectMessage, { foreignKey: 'senderId', as: 'sentDirectMessages' });
DirectMessage.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });

User.hasMany(DirectMessage, { foreignKey: 'receiverId', as: 'receivedDirectMessages' });
DirectMessage.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

export default DirectMessage;
