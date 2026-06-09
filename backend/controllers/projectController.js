// @ts-nocheck
import { Project } from '../models/index.js';
export const projectController = {
    async getProjects(req, res, user, sendJson) {
        try {
            let userProjects = await Project.findAll({ where: { userId: user.id } });
            if (userProjects.length === 0) {
                const newProj = await Project.create({
                    userId: user.id,
                    title: 'Untitled Screenplay',
                    fountainText: 'INT. SCENE HEADING - DAY\n\nWrite action text here.',
                    lastModified: new Date().toISOString(),
                    cardSynopses: {},
                    characters: [],
                    locations: []
                });
                userProjects = [newProj];
            }
            sendJson(200, userProjects);
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    },
    async saveProject(req, res, user, readBody, sendJson) {
        try {
            const body = await readBody();
            const p = JSON.parse(body);
            let dbProject;
            let created = false;
            const projectId = Number(p.id);
            if (!isNaN(projectId) && projectId > 0) {
                dbProject = await Project.findByPk(projectId);
            }
            if (!dbProject) {
                dbProject = await Project.create({
                    userId: user.id,
                    title: p.title,
                    fountainText: p.fountainText,
                    lastModified: p.lastModified,
                    cardSynopses: p.cardSynopses,
                    characters: p.characters,
                    locations: p.locations
                });
                created = true;
            }
            else {
                dbProject.userId = user.id;
                dbProject.title = p.title;
                dbProject.fountainText = p.fountainText;
                dbProject.lastModified = p.lastModified;
                dbProject.cardSynopses = p.cardSynopses;
                dbProject.characters = p.characters;
                dbProject.locations = p.locations;
                await dbProject.save();
            }
            sendJson(200, { success: true, id: dbProject.id });
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    }
};
