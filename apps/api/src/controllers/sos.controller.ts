import { Request, Response } from 'express';
import { SOSService } from '../services/sos.service';

export const SOSController = {
    // Create SOS alert (customer)
    async create(req: Request, res: Response) {
        try {
            const { locationLat, locationLng, locationAddress, emergencyType } = req.body;
            if (!locationLat || !locationLng) {
                return res.status(400).json({ error: 'Location is required' });
            }

            const result = await SOSService.create({
                customerId: req.user!.userId,
                locationLat: parseFloat(locationLat),
                locationLng: parseFloat(locationLng),
                locationAddress,
                emergencyType
            });
            res.status(201).json(result);
        } catch (error: any) {
            console.error('SOS create error:', error);
            res.status(400).json({ error: error.message });
        }
    },

    // Respond to SOS (hospital)
    async respond(req: Request, res: Response) {
        try {
            const { HospitalService } = await import('../services/hospital.service');
            const hospital = await HospitalService.getByOwnerId(req.user!.userId);

            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            if (hospital.status !== 'approved') {
                return res.status(403).json({ error: 'Hospital not approved' });
            }

            const result = await SOSService.respond(req.params.id, hospital.id);
            res.json(result);
        } catch (error: any) {
            console.error('SOS respond error:', error);
            res.status(400).json({ error: error.message });
        }
    },

    // Resolve SOS (hospital)
    async resolve(req: Request, res: Response) {
        try {
            const { HospitalService } = await import('../services/hospital.service');
            const hospital = await HospitalService.getByOwnerId(req.user!.userId);

            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }

            const result = await SOSService.resolve(req.params.id, hospital.id);
            res.json(result);
        } catch (error: any) {
            console.error('SOS resolve error:', error);
            res.status(400).json({ error: error.message });
        }
    },

    // Cancel SOS (customer)
    async cancel(req: Request, res: Response) {
        try {
            const result = await SOSService.cancel(req.params.id, req.user!.userId);
            res.json(result);
        } catch (error: any) {
            console.error('SOS cancel error:', error);
            res.status(400).json({ error: error.message });
        }
    },

    // Get active SOS alerts (hospital/admin)
    async getActive(req: Request, res: Response) {
        try {
            const alerts = await SOSService.getActive();
            res.json(alerts);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Get customer's SOS history
    async getCustomerHistory(req: Request, res: Response) {
        try {
            const alerts = await SOSService.getCustomerHistory(req.user!.userId);
            res.json(alerts);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Get customer's active SOS (for status display)
    async getActiveForCustomer(req: Request, res: Response) {
        try {
            const alert = await SOSService.getActiveForCustomer(req.user!.userId);
            res.json(alert);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }
};
