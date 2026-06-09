// @ts-nocheck
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

export class ProjectVersion extends Model {
  public id!: string | number;
  public projectId!: string | number;
  public title!: string;
  public fountainText!: string;
  public versionName!: string;
  public readonly created_at!: Date;
}

ProjectVersion.init({
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },
  projectId: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  fountainText: {
    type: DataTypes.TEXT('long'),
    allowNull: false
  },
  versionName: {
    type: DataTypes.STRING(255),
    allowNull: false
  }
}, {
  sequelize,
  tableName: 'project_versions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});
