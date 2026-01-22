"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BedController = void 0;
const bed_service_1 = require("../services/bed.service");
const shared_1 = require("@medijoints/shared");
class BedController {
    static async updateBed(req, res) {
        try {
            const { hospitalId, type, count } = shared_1.BedUpdateSchema.parse(req.body);
            const result = await bed_service_1.BedService.updateBed(hospitalId, type, count);
            res.json(result);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    static async getBeds(req, res) {
        try {
            const { hospitalId } = req.params;
            const result = await bed_service_1.BedService.getBeds(hospitalId);
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    }
}
exports.BedController = BedController;
