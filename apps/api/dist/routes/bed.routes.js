"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bed_controller_1 = require("../controllers/bed.controller");
const router = (0, express_1.Router)();
router.post('/update', bed_controller_1.BedController.updateBed);
router.get('/:hospitalId', bed_controller_1.BedController.getBeds);
exports.default = router;
