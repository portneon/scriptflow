// @ts-nocheck
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

export class Statement extends Model {
  public id!: string | number;
  public pageId!: string | number;
  public projectId!: string | number;
  public position!: number;
  public type!: 'SCENE_HEADING' | 'ACTION' | 'CHARACTER' | 'PARENTHETICAL' | 'DIALOGUE' | 'TRANSITION' | 'EMPTY';
  public content!: string;
  public readonly created_at!: Date;
}

Statement.init({
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },
  pageId: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  projectId: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  position: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  type: {
    type: DataTypes.ENUM('SCENE_HEADING', 'ACTION', 'CHARACTER', 'PARENTHETICAL', 'DIALOGUE', 'TRANSITION', 'EMPTY'),
    allowNull: false
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false
  }
}, {
  sequelize,
  tableName: 'statements',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  paranoid: true,
  deletedAt: 'deleted_at'
});
