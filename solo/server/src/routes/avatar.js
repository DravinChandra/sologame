import { Router } from 'express';
import { z } from 'zod';
import { Quest, ResearchProject } from '../models.js';
import { levelOf } from '../services/game.js';
const r = Router();
const STAGES = [
  { name: 'Beginner', from: 1, unlocks: ['Basic suit', 'Visor'] },
  { name: 'Explorer', from: 6, unlocks: ['Shoulder pads', 'Glowing wristbands', 'Orbiting orb'] },
  { name: 'Advanced', from: 11, unlocks: ['Chest armor', 'Energy ring', 'Cape'] },
  { name: 'Expert', from: 21, unlocks: ['Helmet crest', 'Animated aura'] },
  { name: 'Master', from: 31, unlocks: ['Light wings', 'Enhanced particles'] },
  { name: 'Ultimate', from: 51, unlocks: ['Halo', 'Triple orbit rings', 'Legendary gold trim'] }];
const COLORS = [{ name: 'Neon Blue', hex: '#3fb2ff', stage: 1 }, { name: 'Violet', hex: '#9a6bff', stage: 1 }, { name: 'Emerald', hex: '#43e0a5', stage: 2 }, { name: 'Crimson', hex: '#ff5c7a', stage: 3 }, { name: 'Gold', hex: '#ffc857', stage: 5 }];
const stageOf = (l) => STAGES.reduce((a, s, i) => (l >= s.from ? i + 1 : a), 1);
async function view(u) {
  const L = levelOf(u.xp), stage = stageOf(L.level), nx = STAGES[stage];
  const [done, coding, research] = await Promise.all([Quest.countDocuments({ userId: u._id, status: 'done' }), Quest.countDocuments({ userId: u._id, status: 'done', category: 'Coding' }), ResearchProject.countDocuments({ userId: u._id, submitted: true })]);
  return { name: u.name, xp: u.xp, level: L.level, into: L.into, next: L.next, stage, stageName: STAGES[stage - 1].name, seenStage: u.avatar?.seenStage ?? 1,
    unlocks: STAGES.slice(0, stage).flatMap((s) => s.unlocks), nextStage: nx ? { name: nx.name, level: nx.from, unlocks: nx.unlocks } : null,
    colors: COLORS.map((c) => ({ ...c, unlocked: stage >= c.stage })), prefs: { color: u.avatar?.color ?? 0 },
    badges: [['First Blood', done >= 1], ['Code Warrior', coding >= 20], ['Researcher', research >= 1], ['7-Day Streak', u.streak >= 7], ['Level 10', L.level >= 10]].map(([n, got]) => ({ name: n, got })) };
}
r.get('/', async (req, res) => res.json(await view(req.user)));
r.put('/', async (req, res) => { const { color } = z.object({ color: z.number().int().min(0).max(COLORS.length - 1) }).parse(req.body);
  if (stageOf(levelOf(req.user.xp).level) < COLORS[color].stage) return res.status(403).json({ error: 'Color not unlocked yet' });
  req.user.avatar = { ...(req.user.avatar?.toObject?.() ?? {}), color }; await req.user.save(); res.json(await view(req.user)); });
r.post('/seen', async (req, res) => { req.user.avatar = { ...(req.user.avatar?.toObject?.() ?? {}), seenStage: stageOf(levelOf(req.user.xp).level) }; await req.user.save(); res.json({ ok: true }); });
export default r;