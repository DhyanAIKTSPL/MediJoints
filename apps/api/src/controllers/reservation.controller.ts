import { Request, Response } from 'express';
import { ReservationService } from '../services/reservation.service';

export const ReservationController = {
    // Create reservation (customer)
    async create(req: Request, res: Response) {
        try {
            const { hospitalId, bedType, patientName, patientPhone, notes } = req.body;
            if (!hospitalId || !bedType || !patientName || !patientPhone) {
                return res.status(400).json({ error: 'All fields are required' });
            }

            const reservation = await ReservationService.create({
                customerId: req.user!.userId,
                hospitalId,
                bedType,
                patientName,
                patientPhone,
                notes
            });
            res.status(201).json(reservation);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Get customer's reservation history
    async getCustomerHistory(req: Request, res: Response) {
        try {
            const reservations = await ReservationService.getCustomerHistory(req.user!.userId);
            res.json(reservations);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Get hospital's reservations
    async getHospitalReservations(req: Request, res: Response) {
        try {
            const status = req.query.status as string | undefined;
            // Get hospital ID from the owner
            const { HospitalService } = await import('../services/hospital.service');
            const hospital = await HospitalService.getByOwnerId(req.user!.userId);

            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }

            const reservations = await ReservationService.getHospitalReservations(hospital.id, status);
            res.json(reservations);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Confirm reservation (hospital)
    async confirm(req: Request, res: Response) {
        try {
            const { HospitalService } = await import('../services/hospital.service');
            const hospital = await HospitalService.getByOwnerId(req.user!.userId);

            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }

            const reservation = await ReservationService.confirm(req.params.id, hospital.id);
            res.json(reservation);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Reject reservation (hospital)
    async reject(req: Request, res: Response) {
        try {
            const { reason } = req.body;
            const { HospitalService } = await import('../services/hospital.service');
            const hospital = await HospitalService.getByOwnerId(req.user!.userId);

            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }

            const reservation = await ReservationService.reject(req.params.id, hospital.id, reason);
            res.json(reservation);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Cancel reservation (customer)
    async cancel(req: Request, res: Response) {
        try {
            const reservation = await ReservationService.cancel(req.params.id, req.user!.userId);
            res.json(reservation);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Complete reservation (hospital marks patient discharged)
    async complete(req: Request, res: Response) {
        try {
            const { HospitalService } = await import('../services/hospital.service');
            const hospital = await HospitalService.getByOwnerId(req.user!.userId);

            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }

            const reservation = await ReservationService.complete(req.params.id, hospital.id);
            res.json(reservation);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    }
};
