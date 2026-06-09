// @ts-nocheck
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

export class Project extends Model {
  public id!: string | number;
  public userId!: string | number;
  public title!: string;
  public fountainText!: string;
  public lastModified!: string;
  public cardSynopses!: any;
  public characters!: any;
  public locations!: any;
}

Project.init({
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  fountainText: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  lastModified: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  cardSynopses: {
    type: DataTypes.TEXT,
    get() {
      const val = this.getDataValue('cardSynopses');
      return val ? JSON.parse(val) : {};
    },
    set(val) {
      this.setDataValue('cardSynopses', JSON.stringify(val || {}));
    }
  },
  characters: {
    type: DataTypes.TEXT,
    get() {
      const val = this.getDataValue('characters');
      return val ? JSON.parse(val) : [];
    },
    set(val) {
      this.setDataValue('characters', JSON.stringify(val || []));
    }
  },
  locations: {
    type: DataTypes.TEXT,
    get() {
      const val = this.getDataValue('locations');
      return val ? JSON.parse(val) : [];
    },
    set(val) {
      this.setDataValue('locations', JSON.stringify(val || []));
    }
  }
}, {
  sequelize,
  tableName: 'projects',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  paranoid: true,
  deletedAt: 'deleted_at'
});
