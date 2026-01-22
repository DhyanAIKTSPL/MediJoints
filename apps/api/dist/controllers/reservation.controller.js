"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReservationController = void 0;
const reservation_service_1 = require("../services/reservation.service");
exports.ReservationController = {
    // Create reservation (customer)
    async create(req, res) {
        try {
            const { hospitalId, bedType, patientName, patientPhone, notes } = req.body;
            if (!hospitalId || !bedType || !patientName || !patientPhone) {
                return res.status(400).json({ error: 'All fields are required' });
            }
            const reservation = await reservation_service_1.ReservationService.create({
                customerId: req.user.userId,
                hospitalId,
                bedType,
                patientName,
                patientPhone,
                notes
            });
            res.status(201).json(reservation);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Get customer's reservation history
    async getCustomerHistory(req, res) {
        try {
            const reservations = await reservation_service_1.ReservationService.getCustomerHistory(req.user.userId);
            res.json(reservations);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Get hospital's reservations
    async getHospitalReservations(req, res) {
        try {
            const status = req.query.status;
            // Get hospital ID from the owner
            const { HospitalService } = await Promise.resolve().then(() => __importStar(require('../services/hospital.service')));
            const hospital = await HospitalService.getByOwnerId(req.user.userId);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            const reservations = await reservation_service_1.ReservationService.getHospitalReservations(hospital.id, status);
            res.json(reservations);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Confirm reservation (hospital)
    async confirm(req, res) {
        try {
            const { HospitalService } = await Promise.resolve().then(() => __importStar(require('../services/hospital.service')));
            const hospital = await HospitalService.getByOwnerId(req.user.userId);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            const reservation = await reservation_service_1.ReservationService.confirm(req.params.id, hospital.id);
            res.json(reservation);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Reject reservation (hospital)
    async reject(req, res) {
        try {
            const { reason } = req.body;
            const { HospitalService } = await Promise.resolve().then(() => __importStar(require('../services/hospital.service')));
            const hospital = await HospitalService.getByOwnerId(req.user.userId);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            const reservation = await reservation_service_1.ReservationService.reject(req.params.id, hospital.id, reason);
            res.json(reservation);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Cancel reservation (customer)
    async cancel(req, res) {
        try {
            const reservation = await reservation_service_1.ReservationService.cancel(req.params.id, req.user.userId);
            res.json(reservation);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Complete reservation (hospital marks patient discharged)
    async complete(req, res) {
        try {
            const { HospitalService } = await Promise.resolve().then(() => __importStar(require('../services/hospital.service')));
            const hospital = await HospitalService.getByOwnerId(req.user.userId);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            const reservation = await reservation_service_1.ReservationService.complete(req.params.id, hospital.id);
            res.json(reservation);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    }
};
