import { Request, Response } from 'express';
import { BedService } from '../services/bed.service';
import { BedUpdateSchema } from '@medijoints/shared';

export class BedController {
    static async updateBed(req: Request, res: Response) {
        try {
            const { hospitalId, type, count } = BedUpdateSchema.parse(req.body);
            const result = await BedService.updateBed(hospitalId, type, count);
            res.json(result);
        } catch (err: any) {
            res.status(400).json({ error: err.message });
        }
    }

    static async getBeds(req: Request, res: Response) {
        try {
            const { hospitalId } = req.params;
            const result = await BedService.getBeds(hospitalId);
            res.json(result);
        } catch (err: any) {
            res.status(500).json({ error: err.message });
        }
    }
}
