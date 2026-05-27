import express from 'express';
import { listCourses } from '../dao/courses-dao.mjs';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const courses = await listCourses();
    res.json(courses);
  } catch (err) {
    next(err);
  }
});

export default router;
