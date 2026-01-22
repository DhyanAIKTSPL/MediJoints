import { Request, Response } from 'express';
import { HospitalService } from '../services/hospital.service';

export const HospitalController = {
    // Get all approved hospitals (public)
    async getApproved(req: Request, res: Response) {
        try {
            const hospitals = await HospitalService.getApprovedWithBeds();
            res.json(hospitals);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Get single hospital details (public)
    async getById(req: Request, res: Response) {
        try {
            const hospital = await HospitalService.getById(req.params.id);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            res.json(hospital);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Get my hospital (for hospital owners)
    async getMyHospital(req: Request, res: Response) {
        try {
            const hospital = await HospitalService.getByOwnerId(req.user!.userId);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            res.json(hospital);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Update bed count (hospital owner)
    async updateBedCount(req: Request, res: Response) {
        try {
            const { type, availableCount } = req.body;
            const hospital = await HospitalService.getByOwnerId(req.user!.userId);

            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            if (hospital.status !== 'approved') {
                return res.status(403).json({ error: 'Hospital not approved yet' });
            }

            const result = await HospitalService.updateBedCount(hospital.id, type, availableCount);
            res.json(result);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Admin: Get hospitals by status
    async getByStatus(req: Request, res: Response) {
        try {
            const status = req.query.status as string || 'pending';
            const hospitals = await HospitalService.getByStatus(status);
            res.json(hospitals);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Admin: Approve hospital
    async approve(req: Request, res: Response) {
        try {
            const hospital = await HospitalService.approve(req.params.id, req.user!.userId);
            res.json(hospital);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Admin: Reject hospital
    async reject(req: Request, res: Response) {
        try {
            const { reason } = req.body;
            const hospital = await HospitalService.reject(req.params.id, req.user!.userId, reason);
            res.json(hospital);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Get analytics (admin)
    async getAnalytics(req: Request, res: Response) {
        try {
            const analytics = await HospitalService.getAnalytics();
            res.json(analytics);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }
};
