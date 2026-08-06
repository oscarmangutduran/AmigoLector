import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';
import User from './User';
import Room from './Room';

class RoomMember extends Model {
  public id!: number;
  public roomId!: number;
  public userId!: number;
  
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

RoomMember.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    roomId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'room_members',
  }
);

Room.hasMany(RoomMember, { foreignKey: 'roomId', as: 'members' });
RoomMember.belongsTo(Room, { foreignKey: 'roomId', as: 'room' });

User.hasMany(RoomMember, { foreignKey: 'userId', as: 'roomMemberships' });
RoomMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export default RoomMember;
