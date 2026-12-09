import { Router } from 'express';
import { Quest, PenaltyRecord, AccountabilityReport } from '../models.js';
import { EXCUSED } from '../services/game.js';
const r = Router();
async function build(uid, days) {
  const since = new Date(Date.now() - days * 864e5), qs = await Quest.find({ userId: uid, deadline: { $gte: since }, recoveryOf: null });
  const done = qs.filter((q) => q.status === 'done').length, pens = await PenaltyRecord.find({ userId: uid, createdAt: { $gte: since } });
  const counted = pens.filter((p) => p.status !== 'appealed' && !EXCUSED.includes(p.reason)).length;
  const recovered = await Quest.countDocuments({ userId: uid, status: 'done', recoveryOf: { $ne: null }, updatedAt: { $gte: since } });
  const rate = done + counted ? Math.round(done / (done + counted) * 100) : null, tips = [];
  if (counted >= 3) tips.push('Plan fewer quests per day.'); tips.push('Keep one full rest day each week.');
  return { period: `last ${days} days`, completionRate: rate, missedQuests: counted, recoveredQuests: recovered, recommendations: tips };
}
r.get('/weekly', async (req, res) => res.json(await build(req.user._id, 7)));
r.post('/review', async (req, res) => res.status(201).json(await AccountabilityReport.create({ userId: req.user._id, ...(await build(req.user._id, 7)), accepted: !!req.body.accepted })));
export default r;
