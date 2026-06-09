// @ts-nocheck
import { User } from './User.js';
import { Project } from './Project.js';
import { Transaction } from './Transaction.js';
import { Page } from './Page.js';
import { Statement } from './Statement.js';
import { ProjectVersion } from './ProjectVersion.js';

// Setup relationships
User.hasMany(Project, { foreignKey: 'userId', onDelete: 'CASCADE' });
Project.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(Transaction, { foreignKey: 'userId', onDelete: 'CASCADE' });
Transaction.belongsTo(User, { foreignKey: 'userId' });

Project.hasMany(Page, { foreignKey: 'projectId', onDelete: 'CASCADE' });
Page.belongsTo(Project, { foreignKey: 'projectId' });

Page.hasMany(Statement, { foreignKey: 'pageId', onDelete: 'CASCADE' });
Statement.belongsTo(Page, { foreignKey: 'pageId' });

Project.hasMany(Statement, { foreignKey: 'projectId', onDelete: 'CASCADE' });
Statement.belongsTo(Project, { foreignKey: 'projectId' });

Project.hasMany(ProjectVersion, { foreignKey: 'projectId', onDelete: 'CASCADE' });
ProjectVersion.belongsTo(Project, { foreignKey: 'projectId' });

export { User, Project, Transaction, Page, Statement, ProjectVersion };
