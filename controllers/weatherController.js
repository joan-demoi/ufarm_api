const axios = require('axios');

exports.getCurrentWeather = async (req, res) => {
    const { lat, lon } = req.query;
    const apiKey = process.env.WEATHER_API_KEY;

    try {
        const response = await axios.get(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
        );

        const temp = response.data.main.temp;
        const hour = new Date().getHours();
        let greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

        res.status(200).json({
            greeting: `${greeting}, Farmer!`,
            temperature: `${temp}°C`,
            condition: response.data.weather[0].description
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching weather data." });
    }
};

exports.getPlantingRecommendation = async (req, res) => {
    const { lat, lon } = req.query;
    const apiKey = process.env.WEATHER_API_KEY;

    try {
        const response = await axios.get(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
        );

        const { temp, humidity } = response.data.main;

        let recommendation = "Not ideal for planting right now.";
        if (temp > 15 && temp < 30 && humidity > 40) {
            recommendation = "Great weather! It is currently a good time for planting.";
        }

        res.status(200).json({ recommendation });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error generating recommendation." });
    }
};