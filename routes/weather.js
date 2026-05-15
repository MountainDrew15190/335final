const express = require('express');
const router = express.Router();
const axios = require('axios');
 
const DEFAULT_CITIES = ['New York,US'];
const API_KEY = process.env.OPENWEATHER_API_KEY;
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';
const ONE_CALL_URL = 'https://api.openweathermap.org/data/2.5/onecall';
 
// Step 1: Fetch current weather for a city — returns current data + lat/lon
async function fetchCurrentWeather(city) {
  const url = `${BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=imperial`;
  const { data } = await axios.get(url);
  return {
    city: data.name,
    country: data.sys.country,
    temp: Math.round(data.main.temp),
    feels_like: Math.round(data.main.feels_like),
    description: data.weather[0].description,
    icon: data.weather[0].icon,
    humidity: data.main.humidity,
    wind: Math.round(data.wind.speed),
    lat: data.coord.lat,
    lon: data.coord.lon,
  };
}
 
// Step 2: Fetch hourly + daily forecast using lat/lon from Step 1
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast'; // free tier

async function fetchForecast(lat, lon) {
  const url = `${FORECAST_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=imperial&cnt=40`;
  const { data } = await axios.get(url);

  return {
    hourly: data.list.slice(0, 8).map(h => ({   // 8 × 3hr slots ≈ 24hrs
      time: h.dt,
      temp: Math.round(h.main.temp),
      description: h.weather[0].description,
      icon: h.weather[0].icon,
      humidity: h.main.humidity,
      wind: Math.round(h.wind.speed),
    })),
    daily: data.list.filter((_, i) => i % 8 === 0).map(d => ({  // one per day
      date: d.dt,
      temp_min: Math.round(d.main.temp_min),
      temp_max: Math.round(d.main.temp_max),
      description: d.weather[0].description,
      icon: d.weather[0].icon,
      humidity: d.main.humidity,
      wind: Math.round(d.wind.speed),
    })),
  };
}
 
// Combined: fetch current weather then use lat/lon for the One Call forecast
async function fetchWeather(city) {
  const current = await fetchCurrentWeather(city);
  const { lat, lon } = current;
  const forecast = await fetchForecast(lat, lon);
 
  return {
    city: current.city,
    country: current.country,
    temp: current.temp,
    feels_like: current.feels_like,
    description: current.description,
    icon: current.icon,
    humidity: current.humidity,
    wind: current.wind,
    hourly: forecast.hourly,
    daily: forecast.daily,
  };
}
 
// GET /weather — show weather dashboard
router.get('/', async (req, res) => {
  try {
    const cities = req.query.cities
      ? req.query.cities.split('|').map(c => c.trim())
      : DEFAULT_CITIES;
 
    const weatherData = await Promise.all(cities.map(fetchWeather));
    res.render('weather/index', { weatherData, error: null, cities: cities.join(', ') });
  } catch (err) {
    console.error('Weather API error:', err.message);
    res.render('weather/index', {
      weatherData: [],
      error: 'Could not fetch weather data. Check your API key or city names.',
      cities: DEFAULT_CITIES.join('| '),
    });
  }
});
 
// GET /weather/api — JSON endpoint (for front-end fetch calls)
router.get('/api', async (req, res) => {
  try {
    const cities = req.query.cities
      ? req.query.cities.split(',').map(c => c.trim())
      : DEFAULT_CITIES;
 
    const weatherData = await Promise.all(cities.map(fetchWeather));
    res.json({ success: true, data: weatherData });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
 
module.exports = router;
