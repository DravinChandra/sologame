import { Router } from 'express';
import { z } from 'zod';
import { Quest, RecoveryQuest, PenaltyRecord } from '../models.js';
import { generateDaily, award, XP, levelOf } from '../services/game.js';
const r = Router();
const own = (req) => ({ _id: req.params.id, userId: req.user._id });
const body = z.object({ title: z.string().min(1).max(100), difficulty: z.enum(Object.keys(XP)), minutes: z.number().int().min(5).max(480).default(30), attr: z.number().int().min(0).max(5).default(0), deadline: z.string().datetime() });
r.get('/', async (req, res) => res.json({ quests: await Quest.find({ userId: req.user._id }).sort('-createdAt').limit(200), level: levelOf(req.user.xp), xp: req.user.xp, streak: req.user.streak, attr: req.user.attr }));
r.post('/', async (req, res) => { const b = body.parse(req.body);
  res.status(201).json(await Quest.create({ ...b, userId: req.user._id, xp: Math.min(XP[b.difficulty], 50), deadline: new Date(b.deadline), criteria: 'Self-verified' })); });
r.post('/generate', async (req, res) => res.json(await generateDaily(req.user)));
r.post('/:id/complete', async (req, res) => { const q = await Quest.findOne(own(req)); if (!q || q.status !== 'active') return res.status(404).json({ error: 'Not found' });
  q.status = 'done'; await q.save(); const gained = await award(req.user, q);
  if (q.recoveryOf) await PenaltyRecord.updateMany({ userId: req.user._id, questId: q.recoveryOf }, { status: 'resolved', resolvedAt: new Date() });
  res.json({ quest: q, gained, level: levelOf(req.user.xp) }); });
r.post('/:id/skip', async (req, res) => res.json(await Quest.findOneAndUpdate({ ...own(req), status: 'active' }, { status: 'skipped' }, { new: true })));
r.post('/:id/reschedule', async (req, res) => { const q = await Quest.findOne(own(req)); if (!q) return res.sendStatus(404);
  q.deadline = new Date(Date.now() + 864e5); q.postponed++; q.status = 'active'; await q.save(); res.json(q); });
r.post('/:id/recover', async (req, res) => { const q = await Quest.findOne(own(req)); if (!q || q.status !== 'missed') return res.status(400).json({ error: 'Only missed quests can be recovered' });
  const parts = q.difficulty === 'Epic' ? 3 : 1, made = [];
  for (let i = 0; i < parts; i++) { const sub = await Quest.create({ userId: req.user._id, title: `${parts > 1 ? `Milestone ${i + 1}/3` : 'Recovery'}: ${q.title}`, category: q.category, difficulty: 'Easy',
    minutes: Math.max(10, Math.ceil(q.minutes / (parts > 1 ? 3 : 2))), xp: Math.max(5, Math.round(q.xp / (parts > 1 ? 3 : 2))), attr: q.attr, deadline: new Date(Date.now() + (2 + i) * 864e5), recoveryOf: q._id, criteria: q.criteria });
    made.push(await RecoveryQuest.create({ originalQuestId: q._id, userId: req.user._id, recoveryDescription: sub.title, deadline: sub.deadline, reward: sub.xp, questId: sub._id })); }
  await PenaltyRecord.updateMany({ userId: req.user._id, questId: q._id }, { status: 'recovering' }); res.status(201).json(made); });
export default r;
