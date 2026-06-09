// @ts-nocheck
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

export class Transaction extends Model {
  public id!: string | number;
  public userId!: string | number;
  public paymentId!: string;
  public orderId!: string;
  public amount!: number;
  public status!: 'SUCCESS' | 'FAILED';
  public method!: string;
  public readonly created_at!: Date;
}

Transaction.init({
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  paymentId: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  orderId: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  amount: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('SUCCESS', 'FAILED'),
    allowNull: false
  },
  method: {
    type: DataTypes.STRING(50),
    allowNull: false
  }
}, {
  sequelize,
  tableName: 'transactions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});
