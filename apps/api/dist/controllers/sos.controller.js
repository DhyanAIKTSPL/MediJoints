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
exports.SOSController = void 0;
const sos_service_1 = require("../services/sos.service");
exports.SOSController = {
    // Create SOS alert (customer)
    async create(req, res) {
        try {
            const { locationLat, locationLng, locationAddress, emergencyType } = req.body;
            if (!locationLat || !locationLng) {
                return res.status(400).json({ error: 'Location is required' });
            }
            const result = await sos_service_1.SOSService.create({
                customerId: req.user.userId,
                locationLat: parseFloat(locationLat),
                locationLng: parseFloat(locationLng),
                locationAddress,
                emergencyType
            });
            res.status(201).json(result);
        }
        catch (error) {
            console.error('SOS create error:', error);
            res.status(400).json({ error: error.message });
        }
    },
    // Respond to SOS (hospital)
    async respond(req, res) {
        try {
            const { HospitalService } = await Promise.resolve().then(() => __importStar(require('../services/hospital.service')));
            const hospital = await HospitalService.getByOwnerId(req.user.userId);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            if (hospital.status !== 'approved') {
                return res.status(403).json({ error: 'Hospital not approved' });
            }
            const result = await sos_service_1.SOSService.respond(req.params.id, hospital.id);
            res.json(result);
        }
        catch (error) {
            console.error('SOS respond error:', error);
            res.status(400).json({ error: error.message });
        }
    },
    // Resolve SOS (hospital)
    async resolve(req, res) {
        try {
            const { HospitalService } = await Promise.resolve().then(() => __importStar(require('../services/hospital.service')));
            const hospital = await HospitalService.getByOwnerId(req.user.userId);
            if (!hospital) {
                return res.status(404).json({ error: 'Hospital not found' });
            }
            const result = await sos_service_1.SOSService.resolve(req.params.id, hospital.id);
            res.json(result);
        }
        catch (error) {
            console.error('SOS resolve error:', error);
            res.status(400).json({ error: error.message });
        }
    },
    // Cancel SOS (customer)
    async cancel(req, res) {
        try {
            const result = await sos_service_1.SOSService.cancel(req.params.id, req.user.userId);
            res.json(result);
        }
        catch (error) {
            console.error('SOS cancel error:', error);
            res.status(400).json({ error: error.message });
        }
    },
    // Get active SOS alerts (hospital/admin)
    async getActive(req, res) {
        try {
            const alerts = await sos_service_1.SOSService.getActive();
            res.json(alerts);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Get customer's SOS history
    async getCustomerHistory(req, res) {
        try {
            const alerts = await sos_service_1.SOSService.getCustomerHistory(req.user.userId);
            res.json(alerts);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Get customer's active SOS (for status display)
    async getActiveForCustomer(req, res) {
        try {
            const alert = await sos_service_1.SOSService.getActiveForCustomer(req.user.userId);
            res.json(alert);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};
