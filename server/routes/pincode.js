const express = require('express');
const router = express.Router();
const { getByPincode, getByCity, getByState, getCitiesByState } = require('../controllers/pincodeController');

// GET /api/pincode/state/:state/cities - Get cities by state (most specific)
router.get('/state/:state/cities', getCitiesByState);

// GET /api/pincode/city/:cityname - Get details by city
router.get('/city/:cityname', getByCity);

// GET /api/pincode/state/:state - Get all states
router.get('/state/:state', getByState);

// GET /api/pincode/:pincode - Get details by pincode (least specific)
router.get('/:pincode', getByPincode);

module.exports = router;
