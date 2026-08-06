import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';
import User from './User';

class Room extends Model {
  public id!: number;
  public name!: string;
  public bookTitle!: string;
  public bookAuthor!: string | null;
  public bookCoverUrl!: string | null;
  public isPrivate!: boolean;
  public creatorId!: number;
  
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Room.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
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
      type: DataTypes.STRING(1000),
      allowNull: true,
    },
    isPrivate: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    creatorId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'rooms',
  }
);

Room.belongsTo(User, { foreignKey: 'creatorId', as: 'creator' });
User.hasMany(Room, { foreignKey: 'creatorId', as: 'createdRooms' });

export default Room;
