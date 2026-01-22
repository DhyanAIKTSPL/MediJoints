"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HospitalController = void 0;
const hospital_service_1 = require("../services/hospital.service");
exports.HospitalController = {
    // Get all approved hospitals (public)
    async getApproved(req, res) {
        try {
            const hospitals = await hospital_service_1.HospitalService.getApprovedWithBeds();
            res.json(hospitals);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Get single hospital details (public)
    async getById(req, res) {
        try {
            const hospital = await hospital_service_1.HospitalService.getById(req.params.id);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            res.json(hospital);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Get my hospital (for hospital owners)
    async getMyHospital(req, res) {
        try {
            const hospital = await hospital_service_1.HospitalService.getByOwnerId(req.user.userId);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            res.json(hospital);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Update bed count (hospital owner)
    async updateBedCount(req, res) {
        try {
            const { type, availableCount } = req.body;
            const hospital = await hospital_service_1.HospitalService.getByOwnerId(req.user.userId);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            if (hospital.status !== 'approved') {
                return res.status(403).json({ error: 'Hospital not approved yet' });
            }
            const result = await hospital_service_1.HospitalService.updateBedCount(hospital.id, type, availableCount);
            res.json(result);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Admin: Get hospitals by status
    async getByStatus(req, res) {
        try {
            const status = req.query.status || 'pending';
            const hospitals = await hospital_service_1.HospitalService.getByStatus(status);
            res.json(hospitals);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Admin: Approve hospital
    async approve(req, res) {
        try {
            const hospital = await hospital_service_1.HospitalService.approve(req.params.id, req.user.userId);
            res.json(hospital);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Admin: Reject hospital
    async reject(req, res) {
        try {
            const { reason } = req.body;
            const hospital = await hospital_service_1.HospitalService.reject(req.params.id, req.user.userId, reason);
            res.json(hospital);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Get analytics (admin)
    async getAnalytics(req, res) {
        try {
            const analytics = await hospital_service_1.HospitalService.getAnalytics();
            res.json(analytics);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};
