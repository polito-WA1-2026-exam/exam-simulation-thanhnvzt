import express from 'express';
import { deleteStudyPlan, getStudyPlan, saveStudyPlan } from '../dao/study-plans-dao.mjs';
import { requireAuth } from '../middleware/errors.mjs';
import { validateSaveBody } from '../services/study-plan-rules.mjs';

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const plan = await getStudyPlan(req.user.id);
    res.json(plan);
  } catch (err) {
    next(err);
  }
});

router.put('/', async (req, res, next) => {
  try {
    validateSaveBody(req.body);
    const plan = await saveStudyPlan(req.user.id, req.body.planType, req.body.courseCodes);
    res.json(plan);
  } catch (err) {
    next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    await deleteStudyPlan(req.user.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
