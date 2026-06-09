// @ts-nocheck
import { Transaction, User } from '../models/index.js';
export const paymentController = {
    async savePayment(req, res, user, readBody, sendJson) {
        try {
            const body = await readBody();
            const payload = JSON.parse(body);
            const { paymentId, orderId, amount, status, method } = payload;
            await Transaction.create({
                userId: user.id,
                paymentId,
                orderId,
                amount,
                status,
                method
            });
            if (status === 'SUCCESS') {
                const dbUser = await User.findByPk(user.id);
                if (dbUser) {
                    dbUser.is_premium = true;
                    await dbUser.save();
                }
            }
            sendJson(200, { success: true });
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    },
    async getTransactions(req, res, user, sendJson) {
        try {
            const rows = await Transaction.findAll({
                where: { userId: user.id },
                order: [['created_at', 'DESC']]
            });
            sendJson(200, rows);
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    }
};
