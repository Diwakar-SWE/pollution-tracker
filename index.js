const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // Serve dashboard.html

// Mock city data
let cities = [
  { id: 1, name: 'Delhi', aqi: 182 },
  { id: 2, name: 'Mumbai', aqi: 95 }
];

// GET all cities
app.get('/cities', (req, res) => {
  res.json(cities);
});

// GET one city by ID
app.get('/cities/:id', (req, res) => {
  const city = cities.find(c => c.id === parseInt(req.params.id));
  if (!city) return res.status(404).send('City not found');
  res.json(city);
});

// POST new city
app.post('/cities', (req, res) => {
  const newCity = {
    id: cities.length + 1,
    name: req.body.name,
    aqi: req.body.aqi
  };
  cities.push(newCity);
  res.status(201).json(newCity);
});

// DELETE a city
app.delete('/cities/:id', (req, res) => {
  cities = cities.filter(c => c.id !== parseInt(req.params.id));
  res.send('City deleted');
});

// GET pollution data for a city
app.get('/pollution/:city', async (req, res) => {
  const city = req.params.city;
  const apiKey = '34e74574843443e5a2dec9720a0de41c'; // Your OpenWeather API key

  try {
    // Step 1: Get coordinates
    const geoRes = await fetch(`http://api.openweathermap.org/geo/1.0/direct?q=${city}&limit=1&appid=${apiKey}`);
    const geoData = await geoRes.json();
    if (!geoData.length) return res.status(404).send('City not found');

    const { lat, lon } = geoData[0];

    // Step 2: Get pollution data
    const pollutionRes = await fetch(`http://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`);
    const pollutionData = await pollutionRes.json();

    if (!pollutionData.list || !pollutionData.list.length) {
      return res.status(404).send('No pollution data available');
    }

    // Step 3: Format response
    const aqi = pollutionData.list[0].main.aqi;
    const components = pollutionData.list[0].components;

    res.json({
      city,
      aqi,
      level: ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'][aqi - 1],
      pollutants: components
    });
  } catch (error) {
    console.error('🔥 Error fetching pollution data:', error.message);
    res.status(500).send('Error fetching pollution data');
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});