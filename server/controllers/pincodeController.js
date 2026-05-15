const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'https://api.postalpincode.in';

// Load Indian states data
const statesDataPath = path.join(__dirname, '../data/indianStates.json');
let statesData = null;

try {
  if (fs.existsSync(statesDataPath)) {
    statesData = JSON.parse(fs.readFileSync(statesDataPath, 'utf8'));
  }
} catch (error) {
  console.error('Failed to load Indian states data:', error);
}

// GET /api/pincode/:pincode
const getByPincode = async (req, res) => {
  const { pincode } = req.params;

  // Validate pincode
  if (!/^\d{6}$/.test(pincode)) {
    return res.status(400).json({ success: false, message: 'Invalid pincode. Must be 6 digits.' });
  }

  try {
    const response = await axios.get(`${BASE_URL}/pincode/${pincode}`);
    const data = response.data;

    if (data[0].Status !== 'Success') {
      return res.status(404).json({ success: false, message: 'Pincode not found' });
    }

    const postOffices = data[0].PostOffice;

    return res.status(200).json({
      success: true,
      state: postOffices[0].State,
      district: postOffices[0].District,
      region: postOffices[0].Region,
      pincode: pincode,
      postOffices: postOffices.map((p) => ({
        name: p.Name,
        branchType: p.BranchType,
        deliveryStatus: p.DeliveryStatus,
      })),
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// GET /api/pincode/city/:cityname
const getByCity = async (req, res) => {
  const { cityname } = req.params;

  if (!cityname || cityname.trim() === '') {
    return res.status(400).json({ success: false, message: 'City name is required' });
  }

  try {
    const response = await axios.get(`${BASE_URL}/postoffice/${cityname}`);
    const data = response.data;

    if (data[0].Status !== 'Success') {
      return res.status(404).json({ success: false, message: 'City not found' });
    }

    const postOffices = data[0].PostOffice;

    // Extract unique pincodes
    const uniquePincodes = [...new Set(postOffices.map((p) => p.Pincode))];

    return res.status(200).json({
      success: true,
      city: cityname,
      totalResults: postOffices.length,
      pincodes: uniquePincodes,
      postOffices: postOffices.map((p) => ({
        name: p.Name,
        pincode: p.Pincode,
        state: p.State,
        district: p.District,
      })),
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// GET /api/pincode/state/:state
const getByState = async (req, res) => {
  try {
    if (!statesData) {
      return res.status(500).json({ success: false, message: 'States data not available' });
    }

    const states = statesData.states.map((s) => s.name);

    return res.status(200).json({
      success: true,
      states: states.sort(),
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// GET /api/pincode/state/:state/cities
const getCitiesByState = async (req, res) => {
  const { state } = req.params;

  if (!state || state.trim() === '') {
    return res.status(400).json({ success: false, message: 'State name is required' });
  }

  try {
    if (!statesData) {
      return res.status(500).json({ success: false, message: 'States data not available' });
    }

    // Find the state in the data
    const stateData = statesData.states.find((s) => 
      s.name.toLowerCase() === state.toLowerCase()
    );

    if (!stateData) {
      return res.status(404).json({ success: false, message: 'State not found' });
    }

    return res.status(200).json({
      success: true,
      state: stateData.name,
      cities: stateData.districts.sort(),
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

module.exports = { getByPincode, getByCity, getByState, getCitiesByState };
