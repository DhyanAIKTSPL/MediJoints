import { Router } from 'express';
import { BedController } from '../controllers/bed.controller';

const router = Router();

router.post('/update', BedController.updateBed);
router.get('/:hospitalId', BedController.getBeds);

export default router;
