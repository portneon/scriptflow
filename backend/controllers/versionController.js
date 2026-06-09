// @ts-nocheck
import { Project, ProjectVersion } from '../models/index.js';
export const versionController = {
    async getVersions(req, res, user, sendJson) {
        try {
            const url = new URL(req.url, 'http://localhost');
            const projectId = url.searchParams.get('projectId');
            if (!projectId) {
                sendJson(400, { error: 'projectId is required.' });
                return;
            }
            const project = await Project.findOne({ where: { id: projectId, userId: user.id } });
            if (!project) {
                sendJson(404, { error: 'Project not found or access denied.' });
                return;
            }
            const versions = await ProjectVersion.findAll({
                where: { projectId },
                order: [['created_at', 'DESC']]
            });
            sendJson(200, versions);
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    },
    async createVersion(req, res, user, readBody, sendJson) {
        try {
            const body = await readBody();
            const payload = JSON.parse(body);
            const { projectId, versionName } = payload;
            if (!projectId) {
                sendJson(400, { error: 'projectId is required.' });
                return;
            }
            const project = await Project.findOne({ where: { id: projectId, userId: user.id } });
            if (!project) {
                sendJson(404, { error: 'Project not found or access denied.' });
                return;
            }
            const version = await ProjectVersion.create({
                projectId,
                title: project.title,
                fountainText: project.fountainText,
                versionName: (versionName || '').trim() || `Backup - ${new Date().toLocaleString()}`
            });
            sendJson(200, { success: true, version });
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    },
    async restoreVersion(req, res, user, readBody, sendJson) {
        try {
            const body = await readBody();
            const payload = JSON.parse(body);
            const { projectId, versionId } = payload;
            if (!projectId || !versionId) {
                sendJson(400, { error: 'projectId and versionId are required.' });
                return;
            }
            const project = await Project.findOne({ where: { id: projectId, userId: user.id } });
            if (!project) {
                sendJson(404, { error: 'Project not found or access denied.' });
                return;
            }
            const version = await ProjectVersion.findOne({ where: { id: versionId, projectId } });
            if (!version) {
                sendJson(404, { error: 'Version not found.' });
                return;
            }
            project.title = version.title;
            project.fountainText = version.fountainText;
            project.lastModified = new Date().toISOString();
            await project.save();
            sendJson(200, { success: true, project });
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    }
};
