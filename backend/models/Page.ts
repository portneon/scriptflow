// @ts-nocheck
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

export class Page extends Model {
  public id!: string | number;
  public projectId!: string | number;
  public pageNumber!: number;
  public readonly created_at!: Date;
}

Page.init({
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },
  projectId: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  pageNumber: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  sequelize,
  tableName: 'pages',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  paranoid: true,
  deletedAt: 'deleted_at'
});
