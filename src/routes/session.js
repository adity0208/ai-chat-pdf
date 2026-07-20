import express from 'express';
import { deleteSession, getSession } from '../services/ephemeral.js';

const router = express.Router();

// DELETE /session/:id - delete an ephemeral session
router.delete('/session/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return res.status(400).json({ success: false, error: 'Missing session id' });

    const exists = getSession(id);
    if (!exists) return res.status(404).json({ success: false, error: 'Session not found or already expired' });

    const ok = deleteSession(id);
    if (!ok) return res.status(500).json({ success: false, error: 'Failed to delete session' });

    console.log(`🗑️ Deleted ephemeral session ${id}`);
    res.json({ success: true, sessionId: id, deleted: true });
  } catch (err) {
    console.error('❌ Error deleting session:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;