const express = require('express');
const districtController = require('./district.controller');

const divisionRouter = express.Router();
divisionRouter.get('/', districtController.listDivisions);
divisionRouter.get('/:id', districtController.getDivisionById);

const districtRouter = express.Router();
districtRouter.get('/', districtController.listDistricts);
districtRouter.get('/:id', districtController.getDistrictById);

module.exports = {
  divisionRouter,
  districtRouter,
};
